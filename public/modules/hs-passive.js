import {networkBuilder} from './ac60-network.js';
import {contactOhms,coilOhms,addLeads,probeContact} from './ac60-passive-parts.js';
import {isOhms,ranges} from './ac60-instruments.js';

// Fictional MécaTélé fixture. Its terminal numbering and coil resistance
// do not identify a real reference or modify the safety relay in the AC60.
export const K_DEFINITION=Object.freeze({
  label:'MécaTélé K · 3 NO + 1 NF',
  pins:Object.freeze(['A1','13','23','33','41','A2','14','24','34','42']),
  coil:Object.freeze(['A1','A2',240]),
  contacts:Object.freeze([['13','14',false],['23','24',false],['33','34',false],['41','42',true]].map(Object.freeze))
});
const holders={F1:[['1','2']],F2:[['1','2'],['3','4']]};

export function createBench(ref='K',definition=K_DEFINITION){
  const supports={};
  for(const [name,poles] of Object.entries(holders)){
    supports[name]={open:false,contacts:{},cartridges:poles.map((_,i)=>({
      id:ref+'-'+name+'-'+(i+1),ref:'1 A aM',blown:false
    }))};
  }
  return {ref,definition,actuated:false,stuck:false,coilFault:'',contacts:{},paths:[],broken:{},
    tray:null,holders:supports};
}

export function benchTerminals(bench){
  const tagged=pin=>bench.ref+':'+pin;
  const nodes=bench.definition.pins.map(tagged);
  nodes.push('X:1','X:2');
  for(const [name,pairs] of Object.entries(holders)){
    for(const pair of pairs)for(const pin of pair)nodes.push(name+':'+pin);
  }
  if(bench.tray)nodes.push('TRAY:1','TRAY:2');
  return nodes;
}

export function readBench(bench,red,black,{leads=.2,range='Ω',seated}={}){
  const nodes=benchTerminals(bench),ohms=isOhms(range);
  const reading=(status,value=null)=>({status,value,red,black,range,unit:ohms?'Ω':'V',
    ok:status==='value'||status==='open'});
  if(!probeContact(seated,leads))return reading('contact');
  if(!ranges.includes(range)||red===black||!nodes.includes(red)||!nodes.includes(black))return reading('incomplete');
  if(bench.live)return reading('live');
  if(!ohms)return reading('value',0); // isolated and passive by construction
  const {join,resistor,finish}=networkBuilder(nodes);
  const key=pin=>bench.ref+':'+pin;
  const [a,b,r]=bench.definition.coil;
  resistor(key(a),key(b),coilOhms(r,bench.coilFault));
  if(!bench.broken['X:1'])join('X:1',key(a));
  if(!bench.broken['X:2'])join('X:2',key(b));
  const actuated=!!bench.actuated&&!bench.stuck;
  for(const [left,right,nc] of bench.definition.contacts){
    const fault=bench.contacts[left+'-'+right];
    resistor(key(left),key(right),contactOhms(actuated!==nc,fault));
  }
  for(const [name,pairs] of Object.entries(holders)){
    const h=bench.holders[name];
    for(const [i,[p,q]] of pairs.entries()){
      const fuse=h.cartridges[i];
      if(!h.open&&fuse&&!fuse.blown)resistor(name+':'+p,name+':'+q,contactOhms(true,h.contacts?.[i]));
    }
  }
  if(bench.tray&&!bench.tray.blown)join('TRAY:1','TRAY:2');
  for(const [p,q,ohm] of bench.paths){
    if(nodes.includes(p)&&nodes.includes(q))resistor(p,q,ohm);
  }
  const graph=finish(),value=graph.ohms(graph.root(red),graph.root(black));
  return Number.isFinite(value)?reading('value',addLeads(value,leads)):reading('open');
}
