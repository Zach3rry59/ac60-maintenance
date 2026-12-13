import {cabinetLocations,device,terminalPosition} from './ac60-hardware.js';
import {cabinetMount} from './ac60-hardware-camera.js';
import {localPoint} from './ac60-mechanisms.js';
import {panels} from './hs-plant-line.js';

// Keep the fitted KE50 layout in metres. Only its origin changes between bays.
const pivotZ=-2.099,sweep=97*Math.PI/180;
export const cabinetOrigin=id=>[panels[id],cabinetMount.y,-2.164];
// Q1 is operated through the side wall. Its internal terminals sit above
// Q2. The folio lists pairs by pole, the two physical rows list by side.
export const cabinetKeys=[...cabinetLocations.keys(),'Q1'];
const q1Pins=[0,2,4,6,1,3,5,7].map(i=>device('Q1').pins[i]);
export const cabinetPins=key=>key==='Q1'?q1Pins:device(key).pins;
export function cabinetPoint(id,key){
  if(key==='Q1')return [panels[id]-.32,1.839,-2.116];
  const [x,y]=cabinetLocations.get(key);
  return [panels[id]+(x-cabinetMount.x),y,-2.116];
}
function terminal(id,key,pin){
  const pins=cabinetPins(key),index=pins.findIndex(p=>p.name===String(pin));
  if(index<0)return null;
  const [x,y]=cabinetPoint(id,key);
  if(key==='Q1'){
    const dir=index<4?1:-1;
    return {x:x+(index%4-1.5)*.04,y:y+dir*.044,z:-2.119,dir};
  }
  const [dx,dy,dz]=terminalPosition(index,pins.length);
  // X2 has a printed centre strip flanked by two screws. Aim at the
  // inward-facing screw, leaving the number visible above or below it.
  const k=cabinetMount.scale,dir=key==='X2'?(dy>0?-1:1):(dy>=0?1:-1);
  const height=key==='X2'?dy+dir*.112:dy;
  const depth=key==='X2'?.2135:dz+(pins.length<=18?.0095:.007);
  return {x:x+k*dx,y:y+k*height,z:cabinetOrigin(id)[2]+k*depth,dir};
}
export function cabinetPin(id,key,pin){
  const p=terminal(id,key,pin);
  return p?[p.x,p.y,p.z]:null;
}
export function cabinetWire(id,key,pin){
  const p=terminal(id,key,pin);
  if(!p)return null;
  const reach=key==='X2'?.012:device(key).pins.length>16?.007:.014;
  return [p.x,p.y+p.dir*reach,p.z+.001];
}
export function cabinetFuse(id,index){
  if(index!==0&&index!==1)return null;
  const [x,y]=cabinetPoint(id,'Q2');
  return [x+(index-.5)*.35*cabinetMount.scale,y,cabinetOrigin(id)[2]+.0376];
}
export const carrierTravel=[0,-.075,.012];
export function cabinetHandle(id,open){
  const [x,y]=cabinetPoint(id,'Q2');
  return [x,y+.016+(open?carrierTravel[1]:0),cabinetOrigin(id)[2]+.0425+(open?carrierTravel[2]:0)];
}
export const cabinetOpen=(s,id)=>s.cabinets?.[id]?.progress===1;
export function doorTransform(id,fraction){
  const x=panels[id]+.47,z=pivotZ,angle=fraction*sweep,c=Math.cos(angle),s=Math.sin(angle);
  return [c,0,-s,0,0,1,0,0,s,0,c,0,x-x*c-z*s,0,z+x*s-z*c,1];
}
// When open the player sees the inside latch. Keep the pick volume on both
// sides of the leaf so the front grip can still be caught from the aisle.
export const handlePoint=(id,fraction)=>localPoint(doorTransform(id,fraction),[panels[id]-.39,1.165,-2.015-.084*fraction]);

// The handle, door leaf and its collision boxes all use the same hinge.
// Test the player's body along the arc, even for an instant drag.
function clear(id,pose,from,to){
  if(!pose||from===to)return true;
  const dx=pose.x-panels[id]-.47,dz=pose.z-pivotZ;
  const n=Math.ceil(Math.abs(to-from)*28);
  for(let i=1;i<=n;i++){
    const angle=(from+(to-from)*i/n)*sweep;
    const c=Math.cos(angle),s=Math.sin(angle);
    const u=Math.max(0,Math.min(.95,-dx*c+dz*s));
    if(Math.hypot(dx+u*c,dz-u*s)<.26)return false;
  }
  return true;
}

export function installCabinets(world,s){
  s.cabinets??={};
  const leaves={},held=new Set();
  for(const [id,x] of Object.entries(panels)){
    const state=s.cabinets[id]??={open:false,progress:0};
    state.progress??=Number(state.open);
    const add=(name,label,p,r,solid='desk'+id)=>{
      const t={id:name,label,p,r,range:2.05,solid};
      world.targets.push(t);return t;
    };
    const handle=add('door'+id,'Poignée de l’armoire '+id,handlePoint(id,0),.105,'door'+id);
    const plate=add('cabinet'+id,'Platine électrique '+id,[x,1.839,-2.116],.116);
    const parts=cabinetKeys.map(key=>{
      const t=add('cab/'+id+'/'+key,key+' · '+device(key).label,cabinetPoint(id,key),key==='X2'?.119:key==='Q1'?.09:.064);
      t.component=key;t.station=id;
      return t;
    });
    const front=world.targets.filter(t=>['start','reset','estop','rack','inputs'].some(key=>t.id===key+id)||id==='B'&&t.id==='ticket');
    const solids=Array.from({length:6},()=>({id:'door'+id,box:[]}));
    leaves[id]={state,handle,plate,parts,front,solids};
  }
  function sync(id){
    const {state,handle,plate,parts,front,solids}=leaves[id];
    const t=state.progress,x=panels[id];
    handle.p=handlePoint(id,t);
    handle.r=.105+.027*t;
    handle.label=(state.open?'Fermer':'Ouvrir')+' l’armoire '+id;
    const unavailable=t<1||!state.open||held.has(id);
    plate.hidden=unavailable;
    for(const part of parts)part.hidden=unavailable;
    for(const target of front)target.hidden=t>0||state.open;
    const mounted=world.solids.includes(solids[0]);
    if(!t){
      if(mounted)for(const solid of solids)world.solids.splice(world.solids.indexOf(solid),1);
      return;
    }
    if(!mounted)world.solids.push(...solids);
    const mat=doorTransform(id,t);
    let [a,,b]=localPoint(mat,[x+.47,0,pivotZ]);
    for(const [i,solid] of solids.entries()){
      const [u,,v]=localPoint(mat,[x+.47-.95*(i+1)/solids.length,0,pivotZ]);
      solid.box=[Math.min(a,u)-.023,Math.max(a,u)+.023,.17,1.937,Math.min(b,v)-.023,Math.max(b,v)+.023];
      a=u;b=v;
    }
  }
  function set(id,open,pose){
    if(!leaves[id])return false;
    const {state}=leaves[id];
    held.delete(id);
    if(!clear(id,pose,state.progress,Number(open)))return false;
    state.open=!!open;sync(id);return true;
  }
  function drag(id,fraction,pose){
    if(!leaves[id]||!Number.isFinite(fraction))return false;
    const {state}=leaves[id],next=Math.max(0,Math.min(1,fraction));
    if(!clear(id,pose,state.progress,next))return false;
    held.add(id);state.progress=next;sync(id);return true;
  }
  function update(dt=0){
    for(const [id,{state}] of Object.entries(leaves)){
      const target=Number(state.open);
      if(!held.has(id)&&target!==state.progress&&dt>0){
        const step=dt/.53;
        state.progress=state.open?Math.min(1,state.progress+step):Math.max(0,state.progress-step);
      }
      sync(id);
    }
  }
  update();
  return {set,drag,update};
}
