import {cabinetLocations,device,connections} from './ac60-hardware.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {leads} from './ac60-q2.js';
import {kmLeads} from './ac60-contactors.js';

// The KE50 already models each jaw and each loose end on these three devices.
// Keep the original conductor ID when an incident interrupts the connection.
const wiring={Q2:leads,...kmLeads};
const sockets=(m,key)=>key==='Q2'?m?.q2:m?.reverser?.[key];
const at=(part,pin)=>Object.keys(part.positions).find(id=>part.positions[id]===pin);

export function terminalState(m,component,pin){
  const fault=m?.service?.[component+':'+pin],part=sockets(m,component);
  // A parked lead from an older save can also be taken back to its empty socket.
  const empty=part?.mounted && Object.hasOwn(part.tight,pin) && !at(part,String(pin));
  return {cut:!!(fault?.cut||empty),loose:part?part.tight[pin]===false:!!fault?.loose};
}

export function serviceFault(m){
  for(const [tag,state] of Object.entries(m.service||{})){
    if(state.cut)return tag+' · fil coupé';
    if(state.loose)return tag+' · vis desserrée';
  }
  for(const [component,leads] of Object.entries(wiring)){
    const part=sockets(m,component);
    if(!part)continue;
    if(!part.mounted)return component+' · pièce déposée';
    for(const {id,pin} of leads){
      if(!part.positions[id])return component+':'+pin+' · fil '+id+' débranché';
      if(!part.tight[part.positions[id]])return component+':'+part.positions[id]+' · vis desserrée';
    }
  }
  return '';
}

// Read the network BEFORE opening a connection. A severed lead may still
// have a powered source end even though its screw no longer does.
function phasePresent(m,component,pin,page,lead){
  // Q1 can be open while its incoming conductors are still supplied.
  if(component==='Q1'&&/^L[123]$/.test(pin))return m.supplyConnected!==false;
  if(!m.power||m.supplyConnected===false||m.q1Closed===false)return false;
  const tag=/^[IQ]0\./.test(pin)?pin:component+':'+pin;
  const probe=ac60ProbeForTerminal(page,tag);
  const live=id=>Math.abs(circuit.potential(m,id))>50;
  if(probe&&live(probe))return true;
  if(component==='Q1'&&/^T[123]$/.test(pin))return live('SRC_L'+pin[1]);
  if(component==='Q2'&&lead)return live(leads.find(l=>l.id===lead)?.node);
  if(component==='Q3'&&['3','4'].includes(pin))return live('Q1_L3');
  if(component==='XP1'&&pin==='phase')return live('Q1_L3')&&!terminalState(m,'Q3','3').cut&&!terminalState(m,'Q3','4').cut;
  if(!m.armed||!circuit.controlPowered(m)||!circuit.safetyHealthy(m))return false;
  if(['KM3','KM4'].includes(component)&&['216','217','218'].includes(lead))return !m.reverser.open&&!m.reverser.tripped;
  if(['Q5','Q6','Q8','KM2'].includes(component)&&/^[1-6]$/.test(pin)){
    if(+pin%2===1)return true;
    if(component==='Q6')return !m.reverser?.open&&!m.reverser?.tripped;
    return component!=='KM2';
  }
  return component==='U3'&&['U','V','W'].includes(pin)&&!!m.conveyor&&circuit.drivePowered(m);
}

export function serviceAction(sim,station,component,pin,op){
  pin=String(pin);
  const m=sim?.state;
  const fail=text=>({ok:false,text,live:false});
  const spec=(component==='Q1'||cabinetLocations.has(component))&&device(component).pins.find(p=>p.name===pin);
  if(!m||!['A','B'].includes(station)||!spec||!['turn','cut','repair'].includes(op))return fail('Cible inconnue.');
  const part=sockets(m,component);
  if(op==='cut'&&!connections(component,pin).length)return fail(component+':'+pin+' · borne libre, aucun fil à couper.');
  if(part&&!part.mounted)return fail(component+' · pièce déposée.');
  const tag=component+':'+pin,record={...m.service?.[tag]};
  const lead=part&&(record.lead||at(part,pin)||wiring[component].find(l=>l.pin===pin)?.id);
  if(op==='cut'&&(record.cut||(part&&!at(part,pin))))return fail(tag+' · aucun fil à couper.');
  if(op==='repair'){
    if(!record.cut&&(!part||at(part,pin)))return fail(tag+' · fil intact.');
    if(part&&(!lead||!Object.hasOwn(part.positions,lead)||part.positions[lead]||at(part,pin)))return fail(tag+' · raccord déjà occupé.');
  }
  const live=phasePresent(m,component,pin,spec.page,lead);
  let text;
  if(op==='turn'){
    const loose=!terminalState(m,component,pin).loose;
    if(part)part.tight[pin]=!loose;
    else record.loose=loose;
    text=loose?'Vis desserrée.':'Vis serrée.';
  }else{
    const cut=op==='cut';
    record.cut=cut;
    if(part){
      part.positions[lead]=cut?'':pin;
      if(part.selectedLead===lead)part.selectedLead='';
      if(cut)record.lead=lead;
    }
    text='Fil '+(lead?lead+' ':'')+(cut?'coupé.':'réparé.');
  }
  m.service??={};
  if(record.cut||record.loose)m.service[tag]=record;
  else delete m.service[tag];
  sim.refreshService();
  return {ok:true,text:station+' · '+tag+' · '+text,live};
}
