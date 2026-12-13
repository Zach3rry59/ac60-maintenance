// Une prise de souris reste liée à la pièce visée. Aucun geste inachevé
// ne rejoint l’inventaire, la sauvegarde ou le calcul des points.
const swing=new WeakMap();
export const storeOpening=s=>s.facts.closet?1:swing.get(s)??0;

export function handHint(t,s){
  if(t.id==='cupboard'&&!s.facts.closet)return 'Écarte les poignées à la souris pour ouvrir le magasin.';
  if(t.id==='plugA')return s.line.connected?'Tire la fiche vers le bas.':'Glisse la fiche vers l’embase.';
  if(t.id==='socketA')return 'Prends la fiche et glisse-la sur l’embase.';
  if(/^door[AB]$/.test(t.id))return 'Fais glisser la poignée de la porte.';
  if(['airCutA','cutA','cutB'].includes(t.id))return 'Fais tourner la poignée à la souris.';
  if(['bowPowerA','bowPowerB','bowAirA','lockA','lockB'].includes(t.id))return 'Saisis l’anse, le cadenas ou sa clé.';
  if(t.id==='purgeA')return 'Maintiens le bouton de purge.';
  if(t.id==='restraintA')return 'Fais coulisser la retenue.';
  if(t.id==='chainA'&&!s.safety.notice)return 'Vise le milieu de la chaîne et accroche la pancarte.';
  if(t.id==='markerLeft'||t.id==='markerRight')return 'Vise le carré jaune et pose le plot.';
}

export function createHandles({world,host,project,s,use,reach,notify}){
  let drag;
  const targets=world.targets.filter(t=>['markerLeft','markerRight','chainA','noticeA','cupboard'].includes(t.id));
  const buttons=new Map();
  function cancel(){
    if(!drag)return false;
    const {b,id}=drag;drag=null;
    swing.delete(s);
    b.classList.remove('hs-gripped','hs-ready');
    b.style.removeProperty('--lower');
    if(b.hasPointerCapture?.(id))b.releasePointerCapture(id);
    return true;
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {b,x,y,t}=drag;
    const dx=e.clientX-x,dy=e.clientY-y;
    drag.distance=Math.hypot(dx,dy);
    if(t.id==='cupboard'){
      const n=Math.min(1,Math.max(Math.abs(dx),dy)/Math.min(105,innerWidth*.2));
      if(!s.facts.closet)swing.set(s,n);
      drag.ready=n>=.62;
    }else{
      b.style.setProperty('--lower',Math.max(0,Math.min(42,dy))+'px');
      drag.ready=dy>22&&Math.abs(dx)<42;
    }
    b.classList.toggle('hs-ready',drag.ready);
  }
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    move(e);
    const {t,ready,distance,b}=drag;
    cancel();
    if(!reach(t))return;
    if(ready||distance<6)use(t);else notify(b.dataset.hint);
  }
  for(const t of targets){
    const b=document.createElement('button');
    b.type='button';b.hidden=true;b.dataset.grip=t.id;
    b.onpointerdown=e=>{
      if(e.button!==0||drag||!reach(t))return;
      e.preventDefault();e.stopPropagation();
      drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,t};
      b.setPointerCapture(e.pointerId);b.classList.add('hs-gripped');
    };
    b.onpointermove=move;b.onpointerup=release;
    b.onpointercancel=b.onlostpointercapture=e=>{if(e.pointerId===drag?.id)cancel();};
    b.onclick=e=>{if(!e.detail&&reach(t))use(t);};
    buttons.set(t,b);host.append(b);
  }
  function draw(active){
    for(const [t,b] of buttons){
      const p=active&&reach(t)&&project(t.p);
      b.hidden=!p?.visible;
      if(b.hidden){if(drag?.b===b)cancel();continue;}
      const store=t.id==='cupboard';
      const edge=project([t.p[0]+(store?s.facts.closet?.47:.17:t.r),t.p[1],t.p[2]]);
      const size=store&&s.mode==='free'&&s.facts.closet?42:Math.max(32,Math.min(236,Math.hypot(edge.x-p.x,edge.y-p.y)*2));
      b.ariaLabel=b.dataset.hint=handHint(t,s)||(store?'Magasin central · rayon Q2':t.label);
      b.style.left=p.x+'px';b.style.top=p.y+'px';
      b.style.width=size+'px';b.style.height=(store?Math.min(size*1.25,145):Math.max(30,size*.7))+'px';
    }
  }
  return {draw,cancel};
}
