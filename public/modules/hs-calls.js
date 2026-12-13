import {serviceAction} from './hs-wiring.js';
import {discrepancies} from './ac60-q2.js';
import {fittedFuse} from './hs-fuse-shift.js';

const title='Elle ne repart plus';
const symptom='Jo · Le pupitre A est noir. Je l’ai regardé très fort. Rien.';
export function beginCall(s,number){
  const n=number==='random'?1+s.seed%3:Number(number);
  if(s.mode!=='free'||![1,2,3,4].includes(n))return;
  s.line.call={n,observations:[],installed:false};
  s.messages.push({day:s.day,minute:s.minute,from:'Jo',text:title+'. '+symptom.slice(5)});
}

// La cause ne se déduit jamais de l'intitulé de l'appel. Au premier
// chargement, agir une fois sur les pièces réellement montées.
export function installCall(s,inv,A){
  const c=s.line.call;
  if(!c||c.installed)return;
  const m=A.state,q=m.q2,o=fittedFuse(s,'A',1);
  c.installed=true;c.original=o?.id;
  if(c.n===1){
    inv.move(o,'retour fournisseur');
    q.fuses[1]='';q.blown[1]=false;
  }else if(c.n===3){
    serviceAction(A,'A','Q2','3','break');
  }else{
    q.blown[1]=true;
    if(c.n===4)m.reverser.KM3.contactFaults={'1-2':'welded'};
  }
  (s.line.partHistory??=[]).push({day:s.day,minute:s.minute,station:'A',event:'appel',n:c.n,id:o?.id});
  A.refreshService();
}

export function recordCall(s,r){
  const c=s.line.call;
  if(!c||c.result||r?.station!=='A'||r.tool!=='meter'||!r.ok||r.mode!=='probe'||!['Ω','CONT'].includes(r.range))return;
  const pair=[r.red,r.black].sort().join();
  // Un tiroir ouvert coupe les deux pôles quelle que soit la cartouche.
  // Une mesure après dépose ne documente donc pas l’incident d’origine.
  if(pair==='Q2:3,Q2:4'){
    const q=s.machines?.A?.state?.q2;
    if(!q?.closed||(c.n===1?q.fuses[1]:!q.blown[1]||fittedFuse(s,'A',1)?.id!==c.original))return;
  }
  const welded=pair==='KM3:1,KM3:2';
  if(welded?!(Number.isFinite(r.value)&&r.value<=1):r.status!=='open')return;
  if(!c.observations.includes(pair))c.observations.push(pair);
}

export function closeCall(s,m){
  const c=s.line.call;
  const observed=pair=>c.observations.includes(pair);
  const old=s.equipment.kit.items.find(o=>o.id===c.original);
  const open=old?.checked==='hs'||observed('Q2:3,Q2:4');
  const diagnosed=c.n===3?observed('Q1:T1,Q2:3'):c.n===4?open&&observed('KM3:1,KM3:2'):open;
  const errors=discrepancies(m.q2);
  c.result={diagnosed,conform:!errors.length,errors,service:true,day:s.day};
  const text='Essai réussi · '+(diagnosed?'diagnostic étayé':'diagnostic non démontré')+
    (errors.length?' · Écart au folio · '+errors.join(', '):' · Q2 conforme au folio.');
  s.messages.push({day:s.day,minute:Math.floor(s.minute),from:'Jo',text});
  return text;
}

export function callGoal(s){
  const {call,trial,isolatedA}=s.line,m=s.machines?.A?.state;
  if(!call||s.zone!=='plant'||s.safety?.alert)return;
  if(call.result&&trial?.passed)return ['Essai réussi · Poste A',
    (call.result.diagnosed?'Diagnostic étayé':'Diagnostic non démontré')+
    (call.result.conform?' · Q2 conforme.':' · Écart au folio, voir T.')];
  if(m?.reverser?.tripped&&m.controlPowered&&!isolatedA)
    return [title,'Transfert interrompu. Jo · « J’ai entendu un clac dans l’armoire. »'];
  if(trial&&m?.controlPowered&&!isolatedA&&s.line.fallen.includes(trial.id))
    return [title,'Support témoin au sol · reprends-le à l’entrée de A quand la pile est arrêtée.'];
  if(trial&&s.line.hands.includes(trial.id))return [title,'Présente le support témoin sur le convoyeur d’entrée de A.'];
  if(trial?.started&&s.line.runA)return [title,'Suis le témoin sur A jusqu’au transfert.'];
  if(m?.controlPowered&&!isolatedA&&!s.cabinets?.A?.open){
    return [title,m.armed?'Pupitre A · lance un essai pour vérifier la reprise.':'Poste A · vérifie la remise en service et le réarmement.'];
  }
  return [title,isolatedA?'Compare A et B. Le magasin est près de la machine à café.':symptom];
}
