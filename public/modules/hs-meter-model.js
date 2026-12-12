import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {device,terminalPosition,connections} from './ac60-hardware.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {terminalState} from './hs-wiring.js';
import {poles} from './ac60-q2.js';
import {ranges,isOhms} from './ac60-instruments.js';

// Les renvois directs reprennent un potentiel déjà calculé. Une borne de
// réserve ou un réseau absent du modèle ne fournit jamais un faux zéro.
function terminalNode(component,name,page,ref){
  const node=ac60ProbeForTerminal(page,/^[IQ]0\./.test(name)?name:ref);
  if(node)return node;
  if(component==='XP1'||component==='Q3')return ['N','1','2'].includes(name)?'Q1_N':'Q1_L3';
  const ends=connections(component,name);
  if(ends.length===1)return ac60ProbeForTerminal(ends[0].page,ends[0].other);
  return null;
}
export function meterTerminals(component,all=false){
  const item=device(component);
  if(!item||item.section!=='cabinet')return [];
  return item.pins.map(({name,page},i)=>{
    const ref=component+':'+name;
    const node=terminalNode(component,name,page,ref);
    const p=terminalPosition(i,item.pins.length);
    if(component==='X2')p[1]+=.112;
    return {ref,name,node,p};
  }).filter(pin=>all||pin.node);
}

export function readMeter({s,plant,station,tool,component,mode,range,red,black}){
  const tester=tool==='tester';
  const base={mode,station,tool,component,red,black,range:tester?'VAT':range,
    ok:false,zero:false,expected:false,value:null,unit:null};
  const state=plant.machines?.[station];
  const pins=meterTerminals(component),a=pins.find(p=>p.ref===red),b=pins.find(p=>p.ref===black);
  if(!state||!a||!b||a===b||!['A','B'].includes(station)||mode!=='probe'||
    !tester&&(tool!=='meter'||!ranges.includes(range)))
    return {...base,status:'incomplete'};
  const expected=component==='Q2'&&[a.name,b.name].sort().join()==='1,3';
  // Dans ce scénario uniquement, la paire d'entrée de Q2 représente aussi
  // l'alimentation du raccord. Le pupitre débranché reste bien hors tension.
  const supply=station==='A'&&expected&&!s.line.connected&&!s.line.isolatedA;
  const unavailable=(key,pin)=>{
    const end=terminalState(state,key,pin);
    return end.cut||end.loose;
  };
  const disconnected=[a,b].some(({name})=>{
    if(component==='XP1'&&(name==='phase'?['3','4']:['1','2']).some(p=>unavailable('Q3',p)))return true;
    if(component==='Q3'&&['2','4'].includes(name)&&unavailable('Q3',String(+name-1)))return true;
    const {cut,loose}=terminalState(state,component,name);
    return cut||loose;
  });
  const sample=unit=>{
    if(isOhms(unit)){
      if(state.power||supply)return {status:'live'};
      if(station==='A'&&!s.line.isolatedA)return {status:'unsafe'};
    }
    if(disconnected)return {status:'floating'};
    if(supply)return circuit.measure(state,unit,'SRC_L2','SRC_L1');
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
  // OL n'identifie une cartouche fondue que si les deux contacts visés
  // correspondent à cette cartouche et que le porte-fusibles est fermé.
  const q=state.q2;
  if(component==='Q2'&&reading.ok&&isOhms(reading.range)&&q?.mounted&&q.closed){
    const i=poles.findIndex(pair=>pair.includes(a.name)&&pair.includes(b.name));
    if(i>=0&&q.fuses[i]&&(q.blown[i]?result.status==='open':valid&&result.value===0)){
      reading.fuseIndex=i;reading.fuseOpen=!!q.blown[i];
    }
  }
  return reading;
}
