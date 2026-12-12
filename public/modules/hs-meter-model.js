import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {device,terminalPosition} from './ac60-hardware.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {ranges,isOhms} from './ac60-instruments.js';

const cord='X-A';
export function meterTerminals(component){
  // The cord is upstream of the dark, unplugged machine. Its two local
  // sockets share the geometry of the plate alongside the plug, not Q2.
  if(component===cord)return [-1,1].map((side,i)=>({
    ref:cord+':'+(i+1),name:String(i+1),node:'SRC_L'+(i+1),p:[side*.077,.012,.08]
  }));
  const item=device(component);
  if(!item||item.section!=='cabinet')return [];
  return item.pins.map(({name,page},i)=>{
    const ref=component+':'+name;
    const node=ac60ProbeForTerminal(page,/^[IQ]0\./.test(name)?name:ref);
    const p=terminalPosition(i,item.pins.length);
    if(component==='X2')p[1]+=.112;
    return {ref,name,node,p};
  }).filter(pin=>pin.node);
}

export function readMeter({s,plant,station,tool,component,mode,range,red,black}){
  const pair=mode==='raccord'?cord:component;
  const tester=tool==='tester';
  const base={mode,station,tool,component:pair,red,black,range:tester?'VAT':range,
    ok:false,zero:false,expected:false,value:null,unit:null};
  const state=plant.machines?.[station];
  const pins=meterTerminals(pair),a=pins.find(p=>p.ref===red),b=pins.find(p=>p.ref===black);
  if(!state||!a||!b||a===b||!['A','B'].includes(station)||!['probe','raccord'].includes(mode)||
    pair===cord&&(station!=='A'||mode!=='raccord')||!tester&&(tool!=='meter'||!ranges.includes(range)))
    return {...base,status:'incomplete'};
  const expected=pair===cord||pair==='Q2'&&[a.name,b.name].sort().join()==='1,3';
  const sample=unit=>{
    if(isOhms(unit)){
      const h=s.safety;
      if(state.power||pair===cord&&!s.line.isolatedA)return {status:'live'};
      if(station!=='A'||!s.line.isolatedA||!h?.locked||!h.authorized||h.proof!==2)return {status:'unsafe'};
      // No fictitious resistance or continuity between source conductors.
      if(pair===cord)return {status:'unavailable'};
    }
    if(pair===cord&&s.line.isolatedA)return {status:'value',unit:'V',value:0};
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
  return {...base,...result,expected,zero,ok:tester?zero:valid||result.status==='open'};
}
