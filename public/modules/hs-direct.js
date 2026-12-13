import {behindSolid} from './ac60-fps-controls.js';
import {createCoupler} from './hs-coupler.js';
import {createHandles} from './hs-handles.js';
import {canFitFuse} from './hs-fuse-shift.js';
import {createEnergy} from './hs-energy.js';
import {createProbes} from './hs-probes.js';
import {createHandwork} from './hs-handwork.js';
import {heldTool} from './hs-toolkit.js';

// Les surfaces sous le curseur suivent les pièces du hall. Le réticule et
// le pointeur appellent la même interaction, même pendant un autotest.
export function direct({s,scene,plant,pose,free,save,sound,notify,incident,safety,grip,use}){
  let panel,energy,coupler,handles,focus,host,selected;
  const h=s.safety;
  const project=p=>scene().renderer.project(p);
  const reach=t=>{
    if(!t||t.hidden)return false;
    const {x,y,z}=pose(),d=Math.hypot(t.p[0]-x,t.p[1]-y,t.p[2]-z);
    const facing=t.q1?x<t.p[0]-.13:t.solid==='energyA'?x>t.p[0]+.13:
      t.id==='cupboard'?z<t.p[2]:z>t.p[2]-.1;
    return d<=t.range&&facing&&!behindSolid([x,y,z],t,d,scene().world);
  };
  function end(){
    focus?.destroy();focus=selected=null;
    host?.classList.remove('in-use');
  }
  function cancel(){coupler?.cancel();handles?.cancel();energy?.cancel();end();}
  function destroy(){cancel();energy?.destroy();energy=handles=coupler=null;host?.remove();host=panel=null;}
  function action(station,component,op,pin){
    const machine=plant(),q=machine.machines[station].q2;
    if(['turn','cut','repair'].includes(op)){
      const r=machine.service(station,component,pin,op);
      if(r.ok&&r.live){
        safety.shock(station,op==='cut'?'wire':'live',component==='Q1'&&/^L[123]$/.test(pin));incident();
      }else notify(r.text);
      return r.ok;
    }
    if(component!=='Q2')return false;
    if(op==='detach'||op==='move'){
      const step=(what,arg)=>machine.terminal(what,arg,'pliers',station);
      let r=op==='detach'?step('terminal',pin):step('lead',pin.id);
      if(op==='move'&&r.ok)r=step('terminal',pin.pin);
      notify(r.text);return r.ok;
    }
    const ok=machine.cartridge(op,pin,station);
    if(!ok){
      if(op==='insert'&&!canFitFuse(s,station,pin)){notify('Magasin central · prends la cartouche de rechange.');return false;}
      if(machine.machines[station].power)notify('Le tiroir reste verrouillé sous tension.');
      else if(op==='remove'){
        if(h.checkedFuse[station]?.[pin]===false)notify('Tu as mesuré cette cartouche · elle est bonne.');
        else {notify('Referme le tiroir et mesure cette cartouche au multimètre en Ω.');safety.warn('fuse');}
      }else notify('Vérifie les quatre fils et les vis de Q2.');
      return false;
    }
    if(op==='shut'&&station==='A'&&h.blown&&q.fuses[1]&&!q.blown[1])safety.use('cab/A/Q2');
    else notify(({pull:'Tiroir ouvert.',remove:'Cartouche déposée.',insert:'Cartouche neuve en place.',shut:'Tiroir refermé.'})[op]);
    return true;
  }
  function select(t){
    if(!reach(t))return;
    if(!h.loan||s.line.hands.length)return notify(t.label+' · '+(h.loan?'Pose ta charge.':'Emprunte la trousse 004.'));
    const tool=heldTool(h)?.kind;
    const probe=tool==='meter'||tool==='vat';
    if(!probe&&!['driver','pliers'].includes(tool)&&(tool||t.component!=='Q2')){
      end();return notify(t.label+' · O pour choisir un outil.');
    }
    if(!host)mount();
    end();free();energy.cancel();selected=t;host.classList.add('in-use');
    const {station,component}=t;
    const options={host,plant:plant(),s,station,component,project,save,sound,notify,done:end};
    focus=probe?createProbes({...options,result:r=>{
      if(r.tool==='tester'&&r.status==='value'&&!r.zero)scene().hands.signal?.();
      return safety.measurement(r);
    }}):createHandwork({...options,act:(op,pin)=>action(station,component,op,pin)});
    focus?.draw();
  }
  function mount(){
    host=document.createElement('div');host.className='hs-direct';
    scene().canvas.parentElement.append(host);
    panel=document.createElement('div');panel.className='hs-picks';host.append(panel);
    const byId=new Map(scene().world.targets.map(t=>[t.id,t]));
    energy=createEnergy({host:panel,s,project,notify,sound,reachable:id=>reach(byId.get(id)),act:(op,key)=>{
      end();
      const ok=safety.energy(op,key);
      if(h.alert)incident();
      return ok;
    }});
    const actions={host:panel,s,project,notify,sound,world:scene().world,reach,use:t=>{end();use(t);}};
    coupler=createCoupler(actions);
    handles=createHandles(actions);
    for(const t of scene().world.targets){
      const door=/^door[AB]$/.test(t.id);
      if(!door&&!t.component&&!['plateA','plateB','plugB','toolCase'].includes(t.id))continue;
      const b=document.createElement('button');
      b.type='button';b.dataset.cab=t.id;b.hidden=true;
      if(t.component)b.dataset.component=t.component;
      if(door)b.onpointerdown=e=>{end();grip(e,t.id.at(-1),b);};
      b.onclick=e=>{
        if(e.detail&&door||!reach(t))return;
        if(!t.component)end();
        use(t);
      };
      t.pick=b;panel.append(b);
    }
  }
  function draw(active,looking){
    if(!active){
      if(host&&!host.hidden){cancel();host.hidden=true;}
      return;
    }
    if(!host)mount();
    host.hidden=false;
    if(focus){
      if(looking||!reach(selected)||!project(selected.p)?.visible)end();
      else focus.draw();
    }
    panel.hidden=looking;
    if(looking){coupler.cancel();handles.cancel();energy.cancel();return;}
    const world=scene().world;
    const controls=panel.firstElementChild;
    if(!focus)energy.draw();
    else if(!controls.hidden){energy.cancel();controls.hidden=true;}
    handles.draw(!focus);coupler.draw();
    for(const t of world.targets){
      const b=t.pick;
      if(!b)continue;
      if(b.matches(':active')&&t.id.startsWith('door'))continue;
      b.hidden=t===selected||!reach(t);
      if(b.hidden)continue;
      const p=project(t.p);
      if(!p?.visible){b.hidden=true;continue;}
      const side=project(t.q1||t.solid==='energyA'?[t.p[0],t.p[1],t.p[2]+t.r]:[t.p[0]+t.r,t.p[1],t.p[2]]);
      const size=Math.max(15,Math.hypot(side.x-p.x,side.y-p.y)*(t.component?1.66:1.9));
      b.ariaLabel=b.dataset.hint=t.label;
      b.style.cssText='left:'+p.x+'px;top:'+p.y+'px;width:'+size+'px;height:'+(t.component==='X2'?size*.5:size)+'px';
    }
  }
  return {draw,select,cancel,destroy,energy(id){
    if(!host)mount();
    return energy.use(id);
  },back(){
    if(coupler?.cancel()||handles?.cancel())return true;
    if(!focus)return energy?.cancel();
    if(!focus.cancel())end();
    return true;
  }};
}
