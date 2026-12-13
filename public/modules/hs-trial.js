import {closeCall} from './hs-calls.js';
import {ready} from './hs-stream.js';
import {trainingBench,signPractice} from './hs-training.js';
import {stageBase} from './hs-porter.js';

// Un témoin prend la même place et suit le même cycle que les autres
// petites palettes. Seuls son marquage et son retour hors commande diffèrent.
const specs={
  verrerie:['B','42','Casier 42'],
  brasserie:['A','28','Lot B–28'],
  froid:['B','09','Bac F–09'],
  appel:['A','04','Support témoin'],
  formation:['B','106','Support 106']
};
export const isWitness=id=>typeof id==='string'&&id.startsWith('temoin/');
export function prepareTrial(s,A){
  const l=s.line,c=s.canal;
  const site=l.call?'appel':c?.site&&c.active===c.site?c.site:
    trainingBench(s)&&s.training.repaired&&s.training.turned?'formation':null;
  if(!site||l.trial)return;
  const [station,num,label]=specs[site];
  const t=l.trial={site,station,id:'temoin/'+site+'/'+num,label,started:false,passed:false};
  l.orderTested=false;
  // La verrerie travaille déjà sur A quand on entre. L'arrêt de B retient
  // le 42 sur le transfert. Le magasin de A accumule ensuite les suivants.
  if(site==='verrerie'&&ready(A.state)&&!l.inA&&!l.inlet&&!l.buffer&&!l.inB&&!s.cabinets?.A?.open){
    l.inA=t.id;l.inlet='temoin/verrerie/43';l.stock.push('temoin/verrerie/44');
    l.stage='production';l.running=l.runA=true;
  }
}

function active(s){
  const t=s.line.trial;
  if(t&&(t.site==='appel'?s.line.call:t.site==='formation'?!s.canal&&!s.training?.ticket:s.canal?.active===t.site))return t;
}
export function checkTrial(s,A,B){
  const t=active(s);
  if(!t||!t.started&&!t.passed)return;
  const m=(t.station==='A'?A:B).state;
  if(ready(m)&&m.q2.closed&&m.q2.fuses.every(Boolean)&&!m.q2.blown.some(Boolean))return;
  t.started=t.passed=s.line.orderTested=false;
  if(t.site==='formation')delete s.training.verified;
  if(t.site==='appel')delete s.line.call.result;
  delete t.proof;
}

// N'attribuer le départ qu'après acceptation par le pupitre. Un retour
// d'alimentation, un S5 ou le départ de l'autre poste ne valent jamais essai.
export function trialCommand(s,k,id,line,m,notify){
  const t=active(s),l=s.line;
  if(!t||t.passed||!/^(start|auto|solo)[AB]$/.test(id))return false;
  if(t.station!==k){line.command('solo'+k,k);return true;}
  if(!ready(m)||s.cabinets?.[k]?.open||s.cabinets?.[k]?.progress||s.safety?.alert)return false;
  if(l.fallen.includes(t.id)||l.hands.includes(t.id)||l.floor.some(p=>p.ids.includes(t.id))){
    notify(t.label+' · Reprends le témoin et présente-le sur A.');return true;
  }
  if(k==='A'&&(l.stock.includes(t.id)||l.joLoad.includes(t.id))){
    notify(t.label+' · Récupère le témoin au stock pour le présenter sur A.');return true;
  }
  if(k==='A'&&!l.inA&&l.inlet!==t.id&&!l.stackA.includes(t.id)){
    if(l.buffer===t.id)l.buffer=null;
    if(l.buffer){notify('Transfert occupé. Dégage le lot sur B.');return true;}
    l.inA=t.id;
  }
  if(k==='B'){
    // Pendant la formation, une vraie charge déjà engagée compte pour
    // l'essai. Ne jamais écraser une palette ni créditer une dépose passée.
    if(t.site==='formation')t.id=l.inB||l.buffer||'temoin/formation/106';
    if(l.inA===t.id&&!l.runA||l.inlet===t.id||l.stackA.includes(t.id)||l.stock.includes(t.id)||l.joLoad.includes(t.id)){
      notify(t.label+' · Attends le transfert depuis A.');return true;
    }
    if(l.inA!==t.id&&!l.inB&&!l.buffer&&!l.load.includes(t.id))l.buffer=t.id;
    if(!l.baseB&&!l.manualBase&&!l.joBase)stageBase(s);
  }
  delete t.parked;
  line.command('solo'+k,k);
  t.started=!!l['run'+k];
  if(t.started)notify(t.label+' · Essai lancé sur '+k+'. Observe le transfert.');
  return true;
}

function operator(s,speak,text){
  const name='Lucie · Verrerie';
  s.messages.push({day:s.day,minute:Math.floor(s.minute),from:name,text});
  speak('resident0',text,{id:'residentCanalPorter',name,mentor:true});
}

export function followTrial(s,{line,A,B,speak,notify,work,checkpoint},pose){
  const t=active(s),l=s.line;
  if(!t||t.passed)return;
  if(t.site==='verrerie'){
    if(!t.greeted&&(!pose||pose.z<4)){
      t.greeted=true;
      operator(s,speak,'Le dernier casier qui est passé, c’était le 41. Le 42, on a eu le temps de lui donner un prénom.');
      checkpoint();
    }
    if(l.runA&&l.stackA.length>=2)line.hold('A');
  }
  const k=t.station,m=(k==='A'?A:B).state;
  if(!t.started||!ready(m)||s.cabinets?.[k]?.open||s.safety.alert)return;
  // Seul le capteur de sortie de A ou la fin du retour de fourche sur B
  // atteste du passage du bon objet. Le chronomètre n'intervient pas.
  if(k==='A'?l.buffer!==t.id:l.fork||!l.load.includes(t.id))return;
  if(!m.cycleComplete)return;
  line.hold(k);
  if(k==='B'&&isWitness(t.id)){
    t.parked={slot:l.load.indexOf(t.id),progress:0};
    l.load.splice(t.parked.slot,1);l.units=l.load.length;
  }
  t.passed=true;
  t.proof={day:s.day,station:k,id:t.id,cycle:m.cycles};
  if(t.site==='appel')notify(closeCall(s,m));
  else if(t.site==='formation'){
    if(!signPractice(s,m,work,notify)){
      t.started=t.passed=false;
      delete t.proof;
      notify('Le transfert fonctionne. Vérifie les traces du carnet avant de refaire l’essai.');
    }
  }else{
    l.orderTested=true;
    if(t.site==='verrerie'&&!t.saluted){
      t.saluted=true;operator(s,speak,'Salut, Dominique.');
    }else notify(t.label+' · Transfert confirmé en sortie de '+k+'.');
  }
  checkpoint();
}
