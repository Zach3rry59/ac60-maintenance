import {activeCheck} from './hs-checks.js';
import {markWire} from './hs-wire-study.js';
import {lessonProgress} from './hs-carnet.js';
import {fitted} from './hs-lock-state.js';
import {keysOnPanel} from './hs-energy.js';
import {serviceFault} from './hs-wiring.js';
import {hasPhone} from './hs-personal.js';

// Le carnet est un historique d’actions. Aucun de ses boutons n’agit sur la machine.
export function beginTraining(s){
  if(s.training||s.finale||s.canal||s.mode==='free')return;
  // Les parties qui avaient déjà gagné leur ticket en R15 le conservent.
  if(paid(s)>=3&&s.safety?.complete&&!s.safety.loan){s.training={lessons:{},ticket:true};return;}
  s.training={lessons:{},legacyStock:!!(s.safety?.complete&&!s.facts.fusesStored)};
}
const paid=s=>new Set(s.envelopes.filter(e=>e.amount>0).map(e=>e.day)).size;
const shipped=s=>!!(s.payroll?.departures?.length||s.line.shipped);
const fuse=s=>s.training?.legacyStock||s.line.issues?.some(e=>e.kind==='fuseA'&&e.phase==='done');
const signed=s=>s.safety?.complete&&!s.safety.loan&&!fitted(s.safety,'powerB')&&!fitted(s.safety,'tagB');
const goal=(id,text,title='Jo · Le fil 106')=>({id,text,title});
const realTrial=s=>s.training&&!s.training.ticket&&!s.canal&&!s.finale&&s.mode!=='free'&&s.day>=3&&fuse(s)&&shipped(s);
export function trainingComplete(s){
  if(s.canal)return false;
  if(!s.training||s.training.ticket)return true;
  const t=s.training,p=lessonProgress(s);
  return !!(signed(s)&&t.verified&&t.distribution&&t.inventory&&t.phone&&fuse(s)&&shipped(s)&&p.done===p.total);
}
export function trainingBench(s){
  return realTrial(s)&&!s.training.verified&&s.safety.complete&&s.zone==='plant'&&s.shift==='active'&&s.facts.dressed;
}
export function practiceVat(s){
  const check=activeCheck(s,'B');
  return !!(trainingBench(s)&&s.line.isolatedB&&fitted(s.safety,'powerB')&&fitted(s.safety,'keys')&&
    check?.training&&check.after&&check.before<check.contact&&check.contact<check.after);
}
export function recordPractice(s,station,component,pin,op,lead){
  if(!trainingBench(s)||station!=='B'||component!=='Q2'||String(pin)!=='3'||!s.line.isolatedB||
     !fitted(s.safety,'powerB')||!fitted(s.safety,'keys'))return;
  const t=s.training;
  if(op==='cut'){
    t.repaired=t.turned=false;
    t.snipped=practiceVat(s)&&String(lead)==='106';
    t.vat=t.snipped?{...activeCheck(s,'B')}:null;
    if(t.snipped)markWire(s,'B','106','cabinet');
  }
  if(op==='repair'&&t.snipped)t.repaired=true;
  if(op==='turn'&&t.repaired)t.turned=true;
}
export function signPractice(s,m,work,notify){
  if(!trainingBench(s)||!s.line.trial?.passed||s.line.trial.station!=='B'||!s.training.vat?.after||!s.training.repaired||!s.training.turned||s.line.isolatedB||!s.line.connectedB||
      s.cabinets?.B?.open||!m?.armed||!m.controlPowered||serviceFault(m)||!m.q2.closed)return false;
  s.training.verified=s.day;
  work('formation/106');
  notify('Jo · B répond ! Rends la trousse puis termine ton carnet avec J.');
  return true;
}
export function practiceList(s){
  const t=s.training||{},a=s.safety;
  const list=[
    ['Accueil et badge','Passe à l’accueil, signe le contrat, prends le badge et enfile la tenue.',s.facts.dressed,'locker'],
    ['Téléphone et inventaire','Ouvre le téléphone avec T et les poches avec I. Le carnet garde tes réponses.',t.inventory&&t.phone,'pockets'],
    ['Magasin et colis','Décharge le camion, parle à Jo puis range les deux fusibles du colis.',s.facts.fusesStored||t.legacyStock,'cupboard'],
    ['Premier dépannage','Casier 004, balisage, retenue, énergies, VAT, raccord puis restitution.',a.complete||s.facts['diagnostic/raccordA'],'borrow004'],
    ['Expédier un lot','Produis une paire, appelle Sylvie, valide le bon et libère le quai.',shipped(s),'startA'],
    ['Panne du lendemain','Compare les cartouches de Q2. Le rechange vient du magasin central.',fuse(s),'doorA'],
    ['Lire la distribution','Dans C · Distribution A / B, sélectionne le 106 sur B. Retrouve sa bague dans l’armoire avec tes pointes ou ta pince.',t.distribution,'rackB'],
    ['Jo et le fil 106','Au troisième jour, suis G sur B. Vérifie le VAT de cet exercice, coupe, remplace, resserre puis lance un essai.',t.verified,'practice'],
    ['Trois services payés','Maintiens E devant la pointeuse après le travail. Dors au 0 bis pour changer de jour.',paid(s)>=3,'clock']
  ];
  return list.map(([title,text,done,id])=>({title,text,done:!!done,id}));
}
export function practiceGoal(s,inv){
  const t=s.training,h=s.safety;
  if(!t||t.ticket||s.canal||s.finale||s.mode==='free'||s.scene!=='walk'||h.alert)return;
  const p=lessonProgress(s);
  if(s.shift==='closed'&&paid(s)>=3&&t.verified&&p.done<p.total)
    return goal('carnet','J · Termine les fiches avant le départ.','Carnet 004 · '+p.done+' / '+p.total);
  if(s.shift!=='active'||!s.facts.dressed||s.zone!=='plant'||!h.complete||h.returning)return;
  if(!realTrial(s)||s.line.issues?.some(e=>e.phase!=='done')||s.line.pickup)return;
  if(s.line.hands.length)return goal('palletStock','Pose les palettes au stock ou avec X.');
  if(!t.inventory||!t.phone){
    if(!t.phone&&!hasPhone(s))return goal('exit','Va récupérer ton téléphone au 0 bis.');
    return goal('pockets',!t.inventory?'I · Ouvre tes poches et repère les raccourcis.':'T · Consulte les messages de Sylvie.','Les outils de poche');
  }
  if(!t.distribution&&!t.wireOnSheet){
    const book=inv.kit.items.find(o=>o.kind==='book'&&inv.carried(o));
    if(book)return goal('dossier','C · Distribution A / B. Touche le fil 106 du poste B.','Comparer les postes');
    if(h.held)return goal('toolCase','Clic droit pour ranger ton outil.','Comparer les postes');
    const rack=['rackB','rackA'].find(id=>inv.at(id));
    return goal(rack||'sylvie',rack?'Prends le dossier dans la pochette du pupitre.':'Demande un dossier à Sylvie.','Comparer les postes');
  }
  if(t.verified){
    if(h.loan)return goal('case004','Rends la trousse au casier 004.');
    if(p.done<p.total)return goal('carnet','J · Termine tes fiches avec Jo.','Carnet 004 · '+p.done+' / '+p.total);
    return goal('clock','Maintiens E pour pointer. Demain, Sylvie t’attend.','Formation terminée');
  }
  const m=s.machines?.B?.state,door=s.cabinets?.B?.open;
  const trial=s.line.trial;
  if(trial?.station==='B'&&!trial.passed&&m?.armed&&!door&&!serviceFault(m)&&t.vat?.after)
    return goal('startB',trial.started&&s.line.runB?'Suis le témoin jusqu’en sortie.':'Lance l’essai sur le pupitre de B.');
  if(!h.loan)return goal('borrow004','Prends la trousse 004. Jo a préparé un exercice sur B.');
  if(s.line.runB)return goal('startB','Dans le pupitre de B, demande Pause B.');
  if(!t.vat?.after||!t.repaired||!t.turned||serviceFault(m)){
    if(fitted(h,'power'))return goal('bowPowerA','Le cadenas 004 est encore sur A. Récupère-le.');
    if(!s.line.isolatedB)return goal('cutB','Sur le flanc de B, glisse la poignée rouge de Q1 vers la gauche.');
    if(!h.bows.powerB)return goal('bowPowerB','Sur B, fais glisser l’anse vers le bas.');
    if(!fitted(h,'powerB'))return goal('bowPowerB','O · Cadenas électrique. Clique sur l’anse de B.');
    if(!fitted(h,'keys'))return goal(keysOnPanel(h)?'lockA':'lockB','Décroche les clés et garde-les à la ceinture.');
    if(!door)return goal('doorB','Ouvre la porte de B. Exercice sur la borne 3 de Q2.');
    const fault=Object.entries(m?.service||{}).find(([k])=>k!=='Q2:3');
    if(fault)return goal('cab/B/'+fault[0].split(':')[0],fault[0]+(fault[1].cut?' · Fil coupé. Reprends la pince.':' · Vis desserrée. Reprends le tournevis.'));
    const cut=m?.service?.['Q2:3']?.cut,loose=m?.q2?.tight?.['3']===false;
    if(!cut&&m?.q2?.positions?.[106]==='')return goal('cab/B/Q2','Pince · le fil est garé. Ramène le 106 sur la borne 3.');
    if(!cut&&serviceFault(m)&&!loose)return goal('cab/B/Q2',serviceFault(m)+' · vérifie la position et le serrage.');
    if(cut)return goal('cab/B/Q2','Pince · Sur Q2, glisse la borne 3 vers le haut pour remplacer le fil.');
    if(m?.q2?.positions?.[106]!=='3')return goal('cab/B/Q2','Retrouve la bague du 106 et sa position dans le dossier avant l’exercice.');
    if(!t.snipped||!t.vat?.after){
      if(loose)return goal('cab/B/Q2','Tournevis · resserre la vis 3 de Q2 avant de reprendre l’exercice.');
      if(!practiceVat(s)){
        const control=activeCheck(s,'B');
        if(h.held!=='tester')return goal('toolCase','O · Prends le VAT pour le contrôle simulé sur B.');
        if(!control?.training||control.contact)return goal('vatSelf',control?.training?'B · F pour l’autotest après contrôle.':'Devant B · F pour l’autotest du VAT.');
        return goal('cab/B/Q2','VAT · Exercice B. Touche les bornes 1 et 3 de Q2.');
      }
    }
    if(!t.vat?.after||!t.repaired)return goal('cab/B/Q2','O → Pince. Clique sur Q2 de B puis glisse le fil 106 de la borne 3 vers le bas.');
    return goal('cab/B/Q2','Tournevis · Glisse de côté sur la vis 3 de Q2 pour la '+(loose?'resserrer.':'desserrer, puis resserre-la.'));
  }
  if(door)return goal('doorB','Referme la porte de B.');
  if(fitted(h,'tagB'))return goal('lockB','Reprends l’étiquette.');
  if(fitted(h,'powerB'))return goal('bowPowerB','Reprends le cadenas avec ta clé.');
  if(h.bows.powerB)return goal('bowPowerB','Repousse l’anse vers le haut.');
  if(!s.line.connectedB)return goal('plugB','La fiche B est encore sur son support.');
  if(s.line.isolatedB)return goal('cutB','Ramène la poignée de B sur I.');
  if(m?.estop)return goal('estopB','Le bouton rouge de B est verrouillé.');
  return goal('resetB','Réarme B avec le bouton bleu S5. Le départ reste volontaire.');
}
