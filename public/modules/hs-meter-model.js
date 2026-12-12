import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {device,terminalPosition} from './ac60-hardware.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {ranges,isOhms} from './ac60-instruments.js';

export function meterTerminals(component){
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
  const sample=unit=>{
    if(isOhms(unit)){
      const h=s.safety;
      if(state.power||supply)return {status:'live'};
      if(station!=='A'||!s.line.isolatedA||!h?.locked||!h.authorized||h.proof!==2)return {status:'unsafe'};
    }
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
  return {...base,...result,expected,zero,ok:tester?zero:valid||result.status==='open'};
}
