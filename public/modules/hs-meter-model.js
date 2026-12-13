import {branchPins} from './ac60-branches.js';
import {addLeads,probeContact} from './ac60-passive-parts.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {device,terminalPosition,connections} from './ac60-hardware.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {terminalState} from './hs-wiring.js';
import {leads,poles} from './ac60-q2.js';
import {ranges,isOhms} from './ac60-instruments.js';

// Les renvois directs reprennent un potentiel déjà calculé. Une borne de
// réserve ou un réseau absent du modèle ne fournit jamais un faux zéro.
function terminalNode(component,name,page,ref){
  if(branchPins.has(ref))return ref;
  const node=ac60ProbeForTerminal(page,/^[IQ]0\./.test(name)?name:ref);
  if(node)return node;
  const ends=connections(component,name);
  if(ends.length===1)return ac60ProbeForTerminal(ends[0].page,ends[0].other);
  return null;
}
export function meterTerminals(component,all=false){
  const item=device(component);
  if(!item||(item.section!=='cabinet'&&component!=='Q1'))return [];
  return item.pins.map(({name,page},i)=>{
    const ref=component+':'+name;
    const node=terminalNode(component,name,page,ref);
    const p=terminalPosition(i,item.pins.length);
    if(component==='X2')p[1]+=.112;
    return {ref,name,node,p,component};
  }).filter(pin=>all||pin.node);
}

// Resolve the two *physical* screws separately. The current view is a camera
// choice, never the source of either endpoint or of a work authorization.
const pinsByDevice=new Map();
function resolve(ref){
  if(typeof ref!=='string')return;
  const key=ref.split(':')[0];
  if(!pinsByDevice.has(key)){
    const list=meterTerminals(key,true);
    if(!list.length)return;
    pinsByDevice.set(key,new Map(list.map(pin=>[pin.ref,pin])));
  }
  return pinsByDevice.get(key).get(ref);
}

export function readMeter({s,plant,station,tool,component,mode,range,red,black,leads:leadOhms=0,seated}){
  const tester=tool==='tester';
  const base={mode,station,tool,component,red,black,range:tester?'VAT':range,
    ok:false,zero:false,expected:false,value:null,unit:null};
  const machine=plant.machines?.[station];
  // Legacy saves predate the separate plug and Q1 states on the machine.
  const state=machine&&station==='A'&&machine.supplyConnected==null&&typeof s?.line?.connected==='boolean'
    ?{...machine,supplyConnected:s.line.connected,q1Closed:!s.line.isolatedA}:machine;
  const a=resolve(red),b=resolve(black);
  if(!state||!a?.node||!b?.node||a===b||!['A','B'].includes(station)||mode!=='probe'||
    !tester&&(tool!=='meter'||!ranges.includes(range)))return {...base,status:'incomplete'};
  const mounted=key=>(key==='Q2'?state.q2:state.reverser?.[key])?.mounted!==false;
  if(!mounted(a.component)||!mounted(b.component))return {...base,status:'incomplete'};
  if(!probeContact(seated,leadOhms))return {...base,status:'contact'};
  const same=a.component===b.component;
  base.component=same?a.component:a.component+' / '+b.component;
  const q2=same&&a.component==='Q2';
  const expected=q2&&[a.name,b.name].sort().join()==='1,3';
  const unavailable=(key,pin)=>{
    const end=terminalState(state,key,pin);
    return end.cut||end.loose||end.parked;
  };
  const missingPole=i=>!circuit.q1PoleIntact(state,i);
  const externalGap=!![a,b].some(({component:key,name})=>{
    if((key==='XP1'||key==='Q3')&&missingPole(['N','1','2'].includes(name)?0:3))return true;
    // A broken feed can leave the other phase on both ends through U1.
    // That is not evidence that the two incoming leads are de-energized.
    if(expected){
      const input=leads.find(l=>(state.q2?state.q2.positions[l.id]:l.pin)===name);
      if(input?.remote.startsWith('Q1:T')&&missingPole(+input.remote.at(-1)))return true;
    }
    if(key==='XP1'&&(name==='phase'?['3','4']:['1','2']).some(p=>unavailable('Q3',p)))return true;
    if(key==='Q3'&&['2','4'].includes(name)&&unavailable('Q3',String(+name-1)))return true;
    return unavailable(key,name);
  });
  const ohms=!tester&&isOhms(range);
  // A lead released from a jaw is not a failed probe on that jaw. The
  // resistive circuit already separates these terminals from their wires.
  const separate=pin=>branchPins.has(pin.ref)||circuit.wireTerminals.has(pin.ref)||
    ['Q1','Q2','Q4','KM3','KM4'].includes(pin.component);
  const disconnected=externalGap&&!(ohms&&[a,b].every(pin=>separate(pin)||!unavailable(pin.component,pin.name)));
  const sample=unit=>{
    if(isOhms(unit)){
      if(state.power)return {status:'live'};
      if(base.component!=='Q1'&&station==='A'&&state.q1Closed)return {status:'unsafe'};
    }
    if(disconnected)return {status:'floating'};
    return circuit.measure(state,unit==='CONT'?'Ω':unit,a.node,b.node);
  };
  let result;
  if(tester){
    const values=['VAC','VDC'].map(sample);
    const invalid=values.find(v=>v.status!=='value'||!Number.isFinite(v.value));
    result=invalid||{status:'value',unit:'V',value:Math.max(...values.map(v=>Math.abs(v.value)))};
  }else result=sample(range);
  const valid=result.status==='value'&&Number.isFinite(result.value);
  const zero=valid&&result.unit==='V'&&result.value===0;
  const reading={...base,...result,expected,zero,disconnected,ok:tester?zero:valid||result.status==='open'};
  if(valid&&ohms)reading.value=addLeads(result.value,leadOhms);
  // A reading is not proof of fuse condition on an open support, empty
  // socket, loose jaw, or across two similarly numbered devices.
  const q=state.q2;
  if(q2&&!externalGap&&reading.ok&&ohms&&q?.mounted&&q.closed){
    const i=poles.findIndex(pair=>pair.includes(a.name)&&pair.includes(b.name));
    if(i>=0&&q.fuses[i]&&(q.blown[i]?result.status==='open':valid&&result.value===0)){
      reading.fuseIndex=i;reading.fuseOpen=!!q.blown[i];
    }
  }
  return reading;
}
