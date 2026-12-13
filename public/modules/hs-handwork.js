import {ductOpen} from './hs-ducts.js';
import {identifyLead} from './hs-wire-study.js';
import {hintLevel} from './hs-canal.js';
import {canFitFuse,fusePending,handFuse} from './hs-fuse-shift.js';
import {cabinetPins,cabinetPoint,cabinetPin,cabinetWire,cabinetHandle,cabinetFuse} from './hs-cabinet.js';
import {terminalState} from './hs-wiring.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const empty='empty';
const pinText=(p,i)=>p==='N amont'?'N am.':p==='N aval'?'N av.':p.length<=4?p:/^[QI]0\./.test(p)?p.slice(1):String(i+1);
const descriptions={
  latch:'Tire le clip de rail vers le bas ou repousse-le vers le haut.',
  turn:'Glisse de côté pour tourner la vis.',
  cut:'Tire vers le bas pour couper le fil.',
  repair:'Glisse vers le haut pour remplacer le fil coupé.',
  pull:'Tire la poignée vers le bas.',
  shut:'Pousse la poignée vers le haut.',
  remove:'Tire la cartouche vers le bas pour la sortir.',
  insert:'Glisse la cartouche en main dans le logement vide.',
  move:'Glisse le fil garé sur une borne libre.',
  empty:'Glisse un fil garé ici.',
  slot:'Glisse ici une cartouche de 10 × 38.'
};

// Retain the hit volumes on screen without rescaling the 3D assembly.
// Thin lines lead from the enlarged grips back to the real screw centres.
export function spreadPins(n,index,origin,w,h){
  const pitch=n>40?27:n>16?35:45;
  const cols=Math.min(n===73?25:8,Math.ceil(n/2));
  const rows=Math.ceil(n/cols);
  const step=Math.min(pitch,(w-54)/Math.max(1,cols-1));
  const row=Math.floor(index/cols);
  const col=index%cols;
  const x=clamp(origin.x,cols*step/2+6,w-cols*step/2-6);
  const mid=Math.ceil(rows/2);
  const y=clamp(origin.y,70+(mid-1)*pitch,h-86-(rows-mid-1)*pitch);
  return [x+(col-(cols-1)*.5)*step,y+(row<mid?-48+(row-mid+1)*pitch:48+(row-mid)*pitch)];
}

export function handStroke(op,dx,dy,detachable=false){
  if(op==='latch')return Math.abs(dy)>=27?'latch':'';
  if(op==='turn')return Math.abs(dx)>=26?'turn':'';
  if(op==='cut'&&detachable&&Math.abs(dx)>=32&&Math.abs(dx)>Math.abs(dy))return 'detach';
  if(op==='cut'&&Math.abs(dx)>Math.abs(dy))return '';
  if(['pull','remove','cut'].includes(op))return dy>=27?op:'';
  if(['repair','shut'].includes(op))return dy<=-27?op:'';
  return '';
}

// A parked lead and a cut lead both have an empty position in the circuit.
// Only the unbroken one may be dragged to a different Q2 terminal.
export function terminalGrip(m,component,pin,tool){
  const {cut,loose}=terminalState(m,component,pin);
  if(tool==='driver')return {op:'turn',loose};
  const part=component==='Q2'?m.q2:m.reverser?.[component];
  if(!part?.positions)return {op:cut?'repair':'cut',loose};
  const lead=Object.keys(part.positions).find(id=>part.positions[id]===pin);
  const op=cut?'repair':lead?'cut':empty;
  return {op,loose,lead,detachable:!!(lead&&loose&&!cut)};
}

const art={
  screw:'<circle r="8" fill="#c6d2d3" stroke="#718a8e" stroke-width="1.7"/><path d="M-6 0H6" stroke="#1b303a" stroke-width="3"/>',
  cut:'<path d="M0 -10V10" stroke="#ffc452" stroke-width="5"/><path d="M-7 -4L-1 0L-7 4M7 -4L1 0L7 4" fill="none" stroke="#fff" stroke-width="2"/>',
  repair:'<path d="M0 -11V-5M0 5V11" stroke="#ff8156" stroke-width="6"/><path d="M0 -5V5" stroke="#ffd277" stroke-width="2" stroke-dasharray="3 4"/>',
  wire:'<path d="M-8 9Q-8 -3 0 -3V-10" stroke="#ffc455" stroke-width="5" fill="none"/><rect x="-4" y="-10" width="8" height="5" rx="1" fill="#eee"/>',
  fuse:'<rect x="-5" y="-13" width="10" height="26" rx="2" fill="#f3f0e2"/><path d="M-3 -8V8" stroke="#b1b8b2" stroke-width="3"/><path d="M-6 -11H6M-6 11H6" stroke="#8ca1ab" stroke-width="6"/><path d="M0 -11H4M0 11H4" stroke="#e1edee" stroke-width="6"/>',
  slot:'<rect x="-6" y="-13" width="12" height="26" rx="2" stroke="#ffe0a2" stroke-width="1.7" fill="none" stroke-dasharray="3 2"/>',
  pull:'<path d="M-10 -4L0 5L10 -4" fill="none" stroke="#fff3cd" stroke-width="3" />',
  shut:'<path d="M-10 4L0 -5L10 4" fill="none" stroke="#fff3cd" stroke-width="3" />'
};

function grip(op,label,symbol){
  const b=document.createElement('button');
  b.type='button';b.dataset.handwork=op;
  b.innerHTML='<svg viewBox="-16 -16 32 32" aria-hidden="true">'+art[symbol]+'</svg><span></span>';
  b.lastChild.textContent=label;
  return b;
}

export function createHandwork({host,s,plant,station,component,project,sound,act,done,save,notify}){
  const root=document.createElement('div'),h=s.safety;
  root.className='hs-handwork';
  root.dataset.component=component;root.dataset.station=station;
  root.innerHTML='<svg aria-hidden="true"><path/><path/></svg><output aria-live="polite"></output>';
  const [lines,focus]=root.querySelectorAll('path'),caption=root.lastElementChild;
  host.append(root);
  let entries=[],drag=null,hover=null,signature='',dead=false,defaultHint='';
  const q2=component==='Q2';
  const independent=s.canal?.site&&s.canal.site===s.canal.active&&hintLevel(s)<3;
  const target=cabinetPoint(station,component);
  const machine=()=>plant.machines[station];
  function hint(item){
    const e=drag?.item||item;
    if(independent&&e?.pin){
      caption.textContent=component+' · '+e.label+' · '+(h.held==='pliers'?'Haut · remplacer  /  Bas · couper  /  Côté · garer':'Glisse de côté pour tourner la vis.');
      return;
    }
    caption.textContent=component+' · '+(e?
      (e.label?e.label+' · ':'')+descriptions[e.op]+(e.detachable?' Tire de côté pour le garer.':''):defaultHint);
  }
  function add(op,label,symbol,position,world,meta={}){
    const opaque=independent&&meta.pin;
    const b=grip(opaque&&op==='repair'?'cut':op,label,opaque&&op==='repair'?'cut':symbol),item={b,op,label,position,world,...meta};
    for(const k of ['index','lead','pin'])if(item[k]!=null)b.dataset[k]=item[k];
    b.setAttribute('aria-label',component+' · '+(item.label||'')+(opaque?'':' '+descriptions[op]));
    b.onpointerenter=()=>{hover=item;hint(item);};
    b.onpointerleave=()=>{hover=null;hint(null);};
    b.onfocus=()=>hint(item);b.onblur=()=>hint(null);
    b.onpointerdown=e=>begin(e,item);
    b.onpointermove=move;
    b.onpointerup=e=>end(e,true);
    b.onpointercancel=b.onlostpointercapture=e=>end(e,false);
    entries.push(item);root.append(b);
  }
  const offset=(x,y)=>(origin,w,h)=>[clamp(origin.x,145,w-145)+x,clamp(origin.y,80,h-145)+y];
  function fuses(q){
    if(!q.mounted)return;
    const op=q.closed?'pull':'shut';
    add(op,'',op,offset(0,43),cabinetHandle(station,!q.closed),{index:1,label:'Poignée'});
    let missing=false;
    if(!q.closed){
      q.fuses.forEach((value,i)=>{
        const x=i===0?-32:32,label=i===0?'1–2':'3–4';
        add(value?'remove':'slot',label,value?'fuse':'slot',offset(x,-45),cabinetFuse(station,i),{index:i,label:'Cartouche '+label});
        if(!value){
          if(!canFitFuse(s,station,i)){missing=true;return;}
          const held=handFuse(s);
          add('insert',held.rating||held.ref,'fuse',offset(x*3.5,-45),null,{index:i,label:held.ref+' en main'});
        }
      });
    }
    defaultHint=missing?'Sélectionne une cartouche 10 × 38 dans ta barre. Rechanges au magasin.':q.closed?descriptions.pull:
      q.fuses.some(v=>!v)?descriptions.insert:'Tire une cartouche ou remonte la poignée.';
  }
  function terminals(m){
    const q=m.q2,pliers=h.held==='pliers',pins=cabinetPins(component);
    root.classList.toggle('hw-dense',pins.length>16);
    root.classList.toggle('hw-strip',pins.length>40);
    pins.forEach(({name:pin},i)=>{
      const fault=m.service?.[component+':'+pin];
      const concealed=pliers&&fault?.duct&&(fault.hidden||!ductOpen(s,station,fault.lane));
      const grip=terminalGrip(m,component,pin,h.held);
      const {loose,lead,detachable}=grip,op=concealed?'cut':grip.op;
      const world=pliers?cabinetWire(station,component,pin):cabinetPin(station,component,pin);
      const label=pin+(lead?' · fil '+lead:'');
      add(op,pinText(pin,i),!pliers?'screw':op===empty?'slot':op,
        (origin,w,h)=>spreadPins(pins.length,i,origin,w,h),world,
        {pin,label,detachable,concealed});
      entries.at(-1).b.classList.toggle('hw-loose',!independent&&loose);
    });
    if(!pliers&&['KM3','KM4'].includes(component)&&m.reverser[component].mounted){
      const lower=m.reverser[component].latched;
      add('latch',lower?'↓':'↑',lower?'pull':'shut',offset(0,101),[target[0],target[1]-.041,target[2]-.008],{label:lower?'Déclipser':'Verrouiller',lower});
    }
    const severed=new Set(pins.map(({name})=>m.service?.[component+':'+name]).filter(f=>f?.cut).map(f=>f.lead));
    const part=q2?q:m.reverser?.[component];
    const parked=pliers&&part?.positions?Object.keys(part.positions).filter(id=>!part.positions[id]&&!severed.has(id)):[];
    for(const [i,lead] of parked.entries()){
      const cols=Math.min(5,parked.length);
      add('move',lead,'wire',offset(((i%cols)-(cols-1)/2)*52,101+Math.floor(i/cols)*47),null,{lead,label:'Fil '+lead});
    }
    const mark=s.line.wireMark;
    defaultHint=q2&&mark?.station===station?'Fil '+mark.wire+' retenu · touche une borne pour lire sa bague.':
      independent&&pliers?'Haut · remplacer  /  Bas · couper  /  Côté · garer':parked.length?descriptions.move:!pliers?descriptions.turn:
      entries.some(e=>e.detachable)?'Glisse de côté pour garer un fil desserré, vers le bas pour couper.':
      entries.some(e=>e.op==='repair')?descriptions.repair:descriptions.cut;
  }
  function rebuild(){
    cancel();hover=null;
    for(const {b} of entries)b.remove();
    entries=[];
    if(['driver','pliers'].includes(h.held))terminals(machine());
    else if(q2&&!h.held)fuses(machine().q2);
    hint();
  }
  function begin(e,item){
    if(e.button!==0||drag||dead)return;
    e.preventDefault();e.stopPropagation();
    if(item.op===empty||item.op==='slot'){hint(item);return;}
    item.b.setPointerCapture(e.pointerId);
    drag={item,id:e.pointerId,x:e.clientX,y:e.clientY};
    item.b.classList.add('hw-grab');
    hint(item);
  }
  function destination(e){
    const a=drag.item;
    return entries.find(b=>(a.op==='move'?b.op===empty:b.op==='slot'&&a.index===b.index)&&
      Math.hypot(e.clientX-b.x,e.clientY-b.y)<25);
  }
  function move(e){
    if(drag?.id!==e.pointerId)return;
    e.stopPropagation();
    const {item,x,y}=drag,dx=e.clientX-x,dy=e.clientY-y,{op,b}=item;
    const transfer=op==='insert'||op==='move';
    const action=item.concealed&&dy<0?handStroke('repair',dx,dy):handStroke(op,dx,dy,item.detachable);
    const ready=transfer?destination(e):action;
    b.classList.toggle('hw-ready',!!ready);
    if(transfer||action==='detach'||op==='remove'){
      b.style.translate=dx+'px '+dy+'px';
    }else if(op==='turn'){
      b.style.setProperty('--spin',clamp(dx*4,-180,180)+'deg');
    }else{
      b.style.translate='0 '+clamp(dy,-34,34)+'px';
    }
    let text=action==='detach'?'Garer le fil':action==='cut'?'Couper le fil':'Relâche pour valider';
    if(ready)caption.textContent=component+' · '+text;else hint(item);
  }
  function cancel(){
    if(!drag)return;
    const {item:{b},id}=drag;drag=null;
    if(b.hasPointerCapture(id))b.releasePointerCapture(id);
    b.classList.remove('hw-grab','hw-ready');
    b.style.removeProperty('--spin');b.style.removeProperty('translate');
    hint(hover);
  }
  function end(e,commit){
    if(e.pointerId!==drag?.id)return;
    e.stopPropagation();
    const {item,x,y}=drag,{op,pin,index,lead}=item;
    const transfer=op==='insert'||op==='move';
    const to=transfer&&destination(e);
    const operation=item.concealed&&e.clientY<y?'repair':op;
    const action=transfer?to&&op:handStroke(operation,e.clientX-x,e.clientY-y,item.detachable);
    cancel();
    if(dead||!commit||h.held!==tool)return;
    if(!action){
      const observation=pin&&identifyLead(s,station,component,pin,true);
      if(observation){notify(observation);save();caption.textContent=observation;}
      else hint(item);
      return;
    }
    const arg=op==='move'?{id:lead,pin:to.pin}:pin??index;
    if(action==='latch'){
      if(item.lower!==(e.clientY>y))return;
      const r=plant.appliance(station,component,'latch');
      caption.textContent=component+' · '+r.text;
      if(!r.ok)return;
      sound('click');signature='';draw();return;
    }
    if(!act(action,arg)||dead)return;
    sound('click');
    if(action==='shut'){done();return;}
    signature='';draw();
  }
  let tool;
  function draw(){
    if(dead)return;
    const origin=project(target),m=machine();
    if(!origin||origin.visible===false||!m){root.hidden=true;cancel();return;}
    const state=[h.held,handFuse(s)?.id,m.q2?.closed,m.q2?.fuses.join(','),m.q2?.mounted].join('|');
    if(state!==signature){tool=h.held;signature=state;rebuild();}
    root.hidden=!entries.length;
    const w=host.clientWidth||innerWidth,height=host.clientHeight||innerHeight;
    let path='',hi='';
    for(const item of entries){
      const {b,position,world}=item;
      const [x,y]=position(origin,w,height);
      const u=Math.round(x),v=Math.round(y);
      if(u!==item.x||v!==item.y){
        item.x=u;item.y=v;b.style.left=u+'px';b.style.top=v+'px';
      }
      if(!world)continue;
      const p=project(world);
      const d='M'+Math.round(p.x)+' '+Math.round(p.y)+'L'+u+' '+v;
      if(item===(drag?.item||hover))hi=d;
      else if(entries.length<25)path+=d;
    }
    lines.setAttribute('d',path);focus.setAttribute('d',hi);
    const gap=entries.length>24||entries.some(e=>e.lead)?168:116;
    const top=origin.y>height-130-gap?origin.y-gap:origin.y+gap;
    caption.style.top=clamp(top,40,height-124)+'px';
    caption.style.left=clamp(origin.x,Math.min(w/2,220),Math.max(w/2,w-220))+'px';
  }
  function destroy(){dead=true;cancel();root.remove();}
  draw();
  return {draw,cancel,destroy};
}
