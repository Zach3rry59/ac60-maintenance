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
export function identifyLead(s,station,component,pin){
  if(component!=='Q2'||!s.cabinets?.[station]?.open||s.cabinets[station].progress!==1)return;
  const m=s.machines?.[station]?.state;
  const id=Object.keys(m?.q2?.positions??{}).find(id=>m.q2.positions[id]===String(pin));
  if(!id)return;
  const matched=markWire(s,station,id,'cabinet');
  return station+' · Q2:'+pin+' · fil '+id+(matched?' · Correspondance vérifiée dans le dossier.':'');
}
