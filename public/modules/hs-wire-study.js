import {connections,device} from './ac60-hardware.js';
import {leads} from './ac60-q2.js';

// Les deux marque-pages sont des observations. Ils ne déplacent ni conducteur
// ni outil. Le bon numéro doit être lu sur le bon poste, dans les deux sens.
export function markWire(s,station,id,source){
  const wire=String(id);
  if(!['A','B'].includes(station)||!['sheet','cabinet'].includes(source)||
    !leads.some(l=>String(l.id)===wire))return false;
  s.line.wireMark={station,wire,source};
  const t=s.training;
  if(!t||s.canal||s.mode==='free'||station!=='B'||wire!=='106')return false;
  if(source==='sheet')t.wireOnSheet=true;
  else t.wireInCabinet=true;
  if(!t.distribution&&t.wireOnSheet&&t.wireInCabinet){
    t.distribution=true;
    return true;
  }
  return false;
}
export function identifyLead(s,station,component,pin,readAll=false){
  if(!s.cabinets?.[station]?.open||s.cabinets[station].progress!==1)return;
  const m=s.machines?.[station]?.state;
  if(component!=='Q2'){
    // A routine meter contact away from Q2 must not discard a folded page.
    // A deliberate tap with the tool reads the actual numbered ferrule.
    if(!readAll||!m||!device(component)?.pins?.some(p=>p.name===String(pin)))return;
    const endpoint=component+':'+pin,damage=m.service?.[endpoint];
    if(damage?.cut&&!damage.duct)return;
    const part=m.reverser?.[component],positions=part?.positions;
    const wire=positions?Object.keys(positions).find(id=>positions[id]===String(pin)):
      connections(component,String(pin)).find(c=>c.wire)?.wire;
    if(!wire||positions&&!part.mounted)return;
    s.line.wireMark={station,wire,source:'cabinet',endpoint};
    return station+' · '+endpoint+' · fil '+wire;
  }
  const id=Object.keys(m?.q2?.positions??{}).find(id=>m.q2.positions[id]===String(pin));
  if(!id)return;
  const matched=markWire(s,station,id,'cabinet');
  return station+' · Q2:'+pin+' · fil '+id+(matched?' · Correspondance vérifiée dans le dossier.':'');
}
