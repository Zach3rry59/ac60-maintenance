import {coupler,panels,clamp} from './hs-plant-line.js';

// Tant que la main n'a pas lâché, seule la transformation du câble change.
// Recharger, reculer ou annuler ne doit jamais valider un geste à moitié fait.
const previews=new WeakMap();
export const cableEnd=l=>previews.get(l)??coupler(panels.A,l.plug);

export function createCoupler({host,s,project,world,reach,notify,use}){
  const l=s.line;
  const target=id=>world.targets.find(t=>t.id===id);
  const plug=target('plugA'),socket=target('socketA');
  const button=t=>{
    const b=host.ownerDocument.createElement('button');
    b.type='button';b.dataset.cab=t.id;b.hidden=true;
    b.onclick=e=>{if(!e.detail&&reach(t))use(t);};
    host.append(b);
    return b;
  };
  const handle=button(plug),base=button(socket);
  const ring=host.ownerDocument.createElement('span');
  host.append(ring);ring.hidden=true;
  let drag;
  function cancel(){
    if(!drag)return false;
    const id=drag.id;
    drag=null;previews.delete(l);ring.hidden=true;
    if(handle.hasPointerCapture?.(id))handle.releasePointerCapture(id);
    return true;
  }
  function position(b,p,r){
    const c=project(p);
    if(!c?.visible){b.hidden=true;return;}
    const size=Math.max(24,2*r*scale(c,p));
    b.hidden=false;
    b.style.cssText='position:absolute;left:'+c.x+'px;top:'+c.y+'px;width:'+size+'px;height:'+size+'px;border-radius:50%';
  }
  function scale(c,p){
    const right=project([p[0]+.1,p[1],p[2]]);
    return 10*Math.hypot(right.x-c.x,right.y-c.y);
  }
  function draw(){
    if(drag&&(!reach(plug)||drag.out!==l.connected||l.connecting||s.safety?.alert))cancel();
    for(const [b,t] of [[base,socket],[handle,plug]]){
      b.hidden=l.connecting||!reach(t);
      if(b.hidden)continue;
      position(b,t===plug?cableEnd(l):t.p,t.r*.91);
      b.ariaLabel=t.label;b.dataset.hint=t.label;
    }
    if(!drag?.moved)return;
    const destination=coupler(panels.A,drag.out?0:1);
    position(ring,destination,.155);
    const color=drag.aligned?'#9df4c0':'#ffce69';
    ring.style.cssText+=';transform:translate(-50%,-50%);pointer-events:none;border:3px dashed '+color+';box-shadow:0 0 0 2px #12293188';
    handle.style.cursor='grabbing';
    handle.dataset.hint=drag.aligned?'Relâche':drag.out?'Tire vers le bas':'Aligne la fiche';
  }
  handle.onpointerdown=e=>{
    if(e.button!==0||drag||l.connecting||!reach(plug))return;
    if(s.line.hands.length||s.safety?.alert)return use(plug);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,out:l.connected,start:cableEnd(l)};
    handle.setPointerCapture(e.pointerId);
  };
  function move(e){
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    // Convertir le déplacement écran dans le plan de la fiche en tenant
    // compte de l’angle de vue, de la distance et de la taille de l’écran.
    const [x,y,z]=drag.start,o=project(drag.start);
    const side=project([x+.1,y,z]),up=project([x,y+.1,z]);
    const a=side.x-o.x,b=side.y-o.y,c=up.x-o.x,d=up.y-o.y,k=a*d-b*c;
    if(Math.abs(k)<.01)return cancel();
    const u=x+.1*(dx*d-dy*c)/k,v=y+.1*(dy*a-dx*b)/k;
    const [sx,sy]=coupler(panels.A,1);
    const q=clamp((v-.71)/.53);
    const goal=project(socket.p);
    drag.aligned=drag.out?v<=sy-.18:
      Math.hypot(o.x+dx-goal.x,o.y+dy-goal.y)<=Math.max(20,.17*scale(goal,socket.p));
    const p=coupler(panels.A,q);
    p[0]=Math.max(sx-.30,Math.min(sx+.19,u));
    if(!drag.out&&drag.aligned){p[0]=sx;p[1]=sy;}
    previews.set(l,p);
    draw();
  }
  handle.onpointermove=move;
  handle.onlostpointercapture=handle.onpointercancel=e=>{if(e.pointerId===drag?.id)cancel();};
  handle.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return;
    move(e);
    if(!drag)return;
    const {out,moved,aligned}=drag;
    cancel();
    if(l.connected!==out||!reach(plug)||l.connecting)return;
    if(!moved)return use(plug);
    if(!aligned)return notify(out?'Fiche toujours en place · tire vers le bas.':'Fiche décalée · vise le cercle de l’embase.');
    if(out)return use(plug);
    if(!reach(socket))return notify('Rapproche-toi de l’embase.');
    if(!l.plug)use(plug);
    if(!l.plug||l.connected||s.safety?.alert)return;
    use(socket);
    if(l.connecting)l.plug=.91;
  };
  base.onclick=()=>{if(!drag&&reach(socket))use(socket);};
  return {draw,cancel};
}
