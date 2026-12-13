// Les gestes n'existent que le temps de la prise. La simulation et le kit
// conservent les crans réellement franchis, l'air restant et les outils posés.
import {fitted,pressure} from './hs-lock-state.js';
import {kitItem} from './hs-toolkit.js';

// Les repères de construction restent communs à la 3D et à la visée.
// Compresseur face à l’allée (+X), Q1 fixés aux deux tôles de gauche (−X).
export const flankPoint=([x,y,z])=>[-6.43+(z+2),y,.75-(x+6.22)];
export const flankSolid=()=>({id:'energyA',box:[-6.98,-6.43,0,1.9,.27,1.23]});
export const q1Point=(station,[x,y,z])=>[(station==='A'?-5.55:-1.43)-(z+2),y,-2.385+(x+6.43)];
export const energyGrip=new WeakMap();
export const eyeX={power:-6.43,air:-6};
const clamp=n=>Math.max(0,Math.min(1,n));
const eye=key=>({powerBow:'power',powerBowB:'powerB',airBow:'air'})[key];
const site=key=>key.endsWith('B')?'B':'A';
const rotor=key=>key==='power'||key==='powerB'||key==='valve';
const open=(h,key)=>!!h.bows?.[key]||fitted(h,key);
export const keysOnPanel=(h,id='A')=>kitItem(h,'keys')?.place==='serrure '+id;
const setting=(s,h,key)=>Number(!!(key==='powerB'?s.line.isolatedB:key==='power'?h.separated:key==='valve'?h.valveClosed||h.air:
  key==='retain'?h.restraint:open(h,eye(key))));
const reading=h=>Number(pressure(h)).toFixed(1).replace('.',',')+' bar';
const targets={
  power:[eyeX.power,1.41,-1.92,.149],valve:[eyeX.air,1.41,-1.92,.149],
  powerBow:[eyeX.power,1.175,-1.93,.077],airBow:[eyeX.air,1.175,-1.93,.077],
  tag:[-6.22,1.122,-1.94,.09],keys:[-6.22,.976,-1.924,.068],
  retain:[-5.895,.755,-1.92,.105],vent:[-6.536,.755,-1.89,.084],gauge:[-6.22,.74,-1.91,.146]
};
const aimIds={power:'cutA',powerBow:'bowPowerA',keys:'lockA',tag:'lockA',
  valve:'airCutA',airBow:'bowAirA',retain:'restraintA',vent:'purgeA',gauge:'manometer'};
for(const key of ['power','powerBow','keys','tag']){
  targets[key+'B']=targets[key];aimIds[key+'B']=aimIds[key].slice(0,-1)+'B';
}
function caption(s,h,key){
  const k=eye(key);
  if(k){
    if(fitted(h,k))return 'Ouvrir avec les clés 004';
    if(open(h,k)&&['power','air'].includes(h.held))return 'Accrocher le cadenas';
    return open(h,k)?'↑ Repousser ou poser un cadenas':'↓ Tirer l’anse';
  }
  switch(key){
    case 'power':case 'powerB':case 'valve':return setting(s,h,key)?'↷ Glisse à droite vers I':'↶ Glisse à gauche vers 0';
    case 'retain':return h.restraint?'← Retirer la retenue':'→ Engager la retenue';
    case 'tag':case 'tagB':return fitted(h,key)?'Reprendre l’étiquette':'Accrocher l’étiquette';
    case 'keys':case 'keysB':return 'Garder les clés à la ceinture';
    case 'vent':return 'Maintenir · '+reading(h);
    case 'gauge':return 'Manomètre · '+reading(h);
  }
}

// Mesure le quart de tour depuis le pivot projeté. Saisir le centre
// de la poignée autorise également un balayage vers le repère imprimé.
export function energyTravel({key,x,y,cx,cy,r,from},px,py){
  const dx=px-x,dy=py-y;
  if(rotor(key)){
    // Le trait blanc décrit l’arc. Un glissement horizontal volontaire
    // fonctionne aussi quand on saisit le contrepoids de la poignée.
    if(Math.abs(dx)>Math.max(18,r*.56)&&Math.abs(dy)<Math.abs(dx)*.42){
      return clamp(from-dx/Math.max(22,r*.69));
    }
    if(Math.hypot(x-cx,y-cy)>r*.24&&Math.hypot(px-cx,py-cy)>r*.2){
      const cross=(y-cy)*(px-cx)-(x-cx)*(py-cy);
      const dot=(x-cx)*(px-cx)+(y-cy)*(py-cy);
      return clamp(from+Math.atan2(cross,dot)*2/Math.PI);
    }
    return clamp(from+(from?-Math.max(dx,-dy):-dx)/Math.max(22,r*.69));
  }
  if(key==='retain')return clamp(from+dx/Math.max(21,r*.99));
  return clamp(from+dy/Math.max(18,r*.82));
}

export function createEnergy({host,s,project,act,notify,sound,reachable}){
  const h=s.safety;
  const root=document.createElement('div'),buttons={},face={};
  root.className='he-controls';
  host.append(root);
  let drag=null;
  function press(key){
    const k=eye(key);
    if(k){
      if(fitted(h,k))return act('unlock',k);
      return open(h,k)&&['power','air'].includes(h.held)?act('fit',k):act('bow',k);
    }
    if(key==='keys'||key==='keysB')return act('keep',site(key));
    if(key==='tag'||key==='tagB')return act(fitted(h,key)?'untag':'tag',site(key));
    if(key==='gauge'){
      notify('Circuit A · '+reading(h)+(h.valveClosed?' · vanne fermée':' · vanne ouverte'));return true;
    }
    return key==='vent'?act('vent',2):act(key);
  }
  function use(id){
    if(id==='manometer'){press('gauge');return true;}
    if((!h.loan&&!/^cut[AB]$/.test(id))||h.alert)return false;
    let key=Object.keys(aimIds).find(k=>aimIds[k]===id);
    if(id==='lockA'||id==='lockB'){
      const end=id==='lockB'?'B':'';
      if(keysOnPanel(h,site(id)))key='keys'+end;
      else if(h.held==='tag'||fitted(h,'tag'+end))key='tag'+end;
      else key='powerBow'+end;
    }
    if(!key)return false;
    cancel();press(key);return true;
  }
  function cancel(){
    if(!drag)return false;
    const {el,pointer}=drag;
    drag=null;energyGrip.delete(h);
    el.classList.remove('he-drag');
    if(el.hasPointerCapture?.(pointer))el.releasePointerCapture(pointer);
    return true;
  }
  const enabled=key=>h.loan||key==='power'||key==='powerB'||key==='gauge';
  function down(key,e){
    if(e.button!==0||drag||!face[key]||!enabled(key)||h.alert)return;
    e.stopPropagation();e.preventDefault();
    const el=buttons[key],from=setting(s,h,key),now=performance.now();
    drag={key,el,pointer:e.pointerId,x:e.clientX,y:e.clientY,...face[key],from,amount:from,last:now};
    el.setPointerCapture(e.pointerId);el.classList.add('he-drag');
    if(key==='vent'){
      if(!h.valveClosed||!pressure(h)){cancel();act('vent',0);return;}
      energyGrip.set(h,{vent:1});sound('wipe');
    }
  }
  function move(e){
    if(e.pointerId!==drag?.pointer)return;
    e.stopPropagation();e.preventDefault();
    const {key,x,y}=drag,k=eye(key);
    if(!rotor(key)&&key!=='retain'&&(!k||fitted(h,k)))return;
    if(Math.hypot(e.clientX-x,e.clientY-y)<4&&!drag.moved)return;
    drag.moved=true;
    drag.amount=energyTravel(drag,e.clientX,e.clientY);
    energyGrip.set(h,{[key==='powerBowB'?'powerBBow':key]:drag.amount});
  }
  function finish(e){
    if(e.pointerId!==drag?.pointer)return;
    move(e);
    const {key,amount,from,moved}=drag,k=eye(key);
    cancel();
    if(key==='vent')return;
    if(!rotor(key)&&key!=='retain'&&(!k||fitted(h,k)||!moved&&open(h,k)&&['power','air'].includes(h.held)))return press(key);
    if(Math.abs(amount-from)<.63)return notify(caption(s,h,key));
    if(k)act('bow',k);else press(key);
  }
  for(const key of Object.keys(targets)){
    const el=buttons[key]=document.createElement('button');
    el.type='button';el.dataset.energy=key;
    el.hidden=true;el.onpointerdown=e=>down(key,e);
    el.onpointermove=move;el.onpointerup=finish;
    el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag?.pointer)cancel();};
    el.onclick=e=>{e.stopPropagation();if(e.detail===0)press(key);};
    root.append(el);
  }
  function draw(){
    const available=s.shift==='active'&&s.facts.dressed&&!h.alert&&!s.line.hands?.length&&!document.hidden;
    root.hidden=!available;
    if(!available){cancel();return;}
    if(drag?.key==='vent'){
      const now=performance.now(),dt=(now-drag.last)/1000;
      if(dt>.09){
        drag.last=now;
        if(!act('vent',Math.min(dt,.25))||!pressure(h))cancel();
      }
    }
    const bounds=host.getBoundingClientRect();
    for(const [key,el] of Object.entries(buttons)){
      const [x,y,z,size]=targets[key],k=eye(key),padlock=k&&fitted(h,k);
      const v=padlock?1.054:y;
      const onQ1=/^(power|keys|tag)/.test(key);
      const at=t=>project(onQ1?q1Point(site(key),[t,v,z]):flankPoint([t,v,z]));
      const show=enabled(key)&&(!key.startsWith('keys')||keysOnPanel(h,site(key)))&&reachable(aimIds[key]);
      const p=show&&at(x);
      el.hidden=!p?.visible;
      if(el.hidden){if(drag?.key===key)cancel();continue;}
      const side=at(x+size);
      const r=Math.max(11,Math.hypot(side.x-p.x,side.y-p.y));
      face[key]={cx:p.x+bounds.left,cy:p.y+bounds.top,r};
      const hgt=padlock?r*2.35:key==='retain'||key.startsWith('tag')?r*1.41:r*2;
      el.style.cssText='left:'+p.x+'px;top:'+p.y+'px;width:'+2*r+'px;height:'+hgt+'px';
      const text=caption(s,h,key);
      if(el.ariaLabel!==text){el.ariaLabel=text;el.dataset.hint=text;}
      el.classList.toggle('he-fit',!!k&&(padlock||open(h,k)&&h.held===(k==='powerB'?'power':k)));
    }
  }
  window.addEventListener('blur',cancel);
  return {draw,cancel,use,destroy(){cancel();window.removeEventListener('blur',cancel);root.remove();}};
}
