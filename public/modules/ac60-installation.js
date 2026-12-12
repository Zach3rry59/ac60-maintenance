import {conditionFor} from './ac60-condition.js';
import {devices,connections} from './ac60-hardware.js';
import {newPair} from './ac60-contactors.js';
import {newQ2} from './ac60-q2.js';

// A machine owns its physical instances, not the catalogue or an incident.
// A definition may occur on any number of machines. Only the definitions
// and reference pins are shared. Queries read the current circuit on demand.
export function assembleStation(station,definitions,{read,trace,condition}){
  const mounted=new Map(),zones=new Map();
  for(const definition of definitions){
    const {id,section}=definition;
    if(mounted.has(id))throw Error('Repère en double sur le poste '+station+' / '+id);
    const instance={
      ...definition,station,condition:condition?.(id),uid:String(station)+'/'+id,
      get state(){return read(id);},
      connections(pin){return trace(id,pin);}
    };
    mounted.set(id,instance);
    if(!zones.has(section))zones.set(section,[]);
    zones.get(section).push(instance);
  }
  return {
    size:mounted.size,
    get:id=>mounted.get(id),
    section:key=>zones.get(key)||[]
  };
}

const catalogue=devices.filter(item=>!['kp','kh'].includes(item.section));
for(const definition of catalogue){
  definition.pins.forEach(Object.freeze);
  Object.freeze(definition.pins);Object.freeze(definition.pages);Object.freeze(definition);
}

// Upgrade early saves once. Existing parts, including misplaced leads and
// blown cartridges, always win over the old incident description.
export function installKE50(id,sim,previous){
  const circuit=sim.state,faults=sim.hiddenFaults();
  if(!circuit.q2){
    circuit.q2=newQ2();
    circuit.q2.blown[1]=faults.includes('q2-fuse');
  }
  if(!circuit.reverser){
    circuit.reverser=newPair();
    for(const [fault,tag] of [['up-coil','KM3'],['down-coil','KM4']]){
      circuit.reverser[tag].damaged=faults.includes(fault)&&!previous?.[fault];
    }
  }
  const drivers={
    Q2:()=>circuit.q2,KM3:()=>circuit.reverser.KM3,KM4:()=>circuit.reverser.KM4,
    Q1:()=>circuit.power,S4:()=>circuit.estop,S5:()=>circuit.heldControls.includes('reset'),
    S6:()=>circuit.openGuards.includes('S6'),S7:()=>circuit.openGuards.includes('S7'),
    Q6:()=>circuit.reverser.tripped?'tripped':circuit.reverser.open?'open':'closed',
    S8:()=>circuit.driveSelector,M1:()=>circuit.conveyor,M3:()=>circuit.lift
  };
  return assembleStation(id,catalogue,{
    // A reference without a dynamic model intentionally exposes no fake state.
    condition:tag=>conditionFor(tag,sim),
    read:tag=>drivers[tag]?.(),
    trace:(tag,pin)=>connections(tag,pin,circuit.q2,circuit.reverser)
  });
}
