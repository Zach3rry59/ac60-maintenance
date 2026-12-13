// Le colis de Jo fournit deux exemplaires. Leurs emplacements vivent dans
// l'inventaire existant, le défaut électrique uniquement dans la machine A.
const items=s=>s.equipment?.kit?.items||[];
const spares=s=>items(s).filter(o=>o.kind==='fuse'&&/^parcel\/fuse[12]$/.test(o.id));
const caseSlot='coffret 004',fitted='poste/A/Q2/1';
const spareInCase=s=>spares(s).find(o=>o.place===caseSlot);
const history=s=>s.line.issues?.find(e=>e.kind==='fuseA');
const pending=s=>{
  const e=history(s);
  return e?.phase==='open'?e:null;
};
export const fusePending=s=>!!pending(s);

export function fuseDue(s){
  const day=s.facts?.fusesStored;
  return s.mode!=='free'&&Number.isInteger(day)&&day<s.day&&!history(s)&&
    spares(s).some(o=>o.place==='closet');
}

// Le premier quart suivant le rangement remplace le tirage aléatoire.
// Si un chantier est en cours, on attend sa remise à disposition.
export function startFuseShift(s,m,{damageA,notify}){
  const l=s.line,h=s.safety;
  if(!fuseDue(s)||s.shift!=='active'||!s.facts.dressed||!h?.complete||h.alert||h.blown||
    l.issues?.some(e=>e.phase!=='done')||l.isolatedA||!l.connected||!m.controlPowered||
    s.cabinets?.A?.open||!m.q2.closed||!m.q2.fuses[1]||m.q2.blown[1])return false;
  const from='Jo',text='Le pupitre A s’est éteint d’un coup. Chez B, tout s’allume encore. Tu regardes ?';
  const day=s.day,minute=Math.floor(s.minute);
  // damageA sauvegarde immédiatement, donc préparer le journal avant l'appel.
  const plan=l.plan;
  l.plan=null;
  (l.issues??=[]).push({id:'A/'+day,station:'A',kind:'fuseA',phase:'open',day,minute,from,text,readings:{}});
  s.messages.push({day,minute,from,text});
  h.blown=true;
  if(!damageA(true)){
    l.issues.pop();s.messages.pop();h.blown=false;l.plan=plan;
    return false;
  }
  notify(from+' · '+text);
  return true;
}

export function takeSpare(s,inv){
  const e=pending(s);
  if(!e||e.installed||s.shift!=='active'||s.zone!=='plant'||s.minute>=1020||!s.facts.dressed)return '';
  if(!s.safety.loan)return 'Emprunte la trousse 004 au vestiaire pour transporter la cartouche.';
  if(s.safety.held||s.line.hands.length)return 'Libère tes mains avant de prendre un fusible.';
  if(spareInCase(s))return 'Tu as déjà une cartouche dans la trousse 004.';
  const spare=spares(s).find(o=>o.place==='closet');
  if(!spare)return 'Plus de cartouche dans le magasin.';
  inv.move(spare,caseSlot);
  return spare.ref+' dans la trousse 004. Retour à l’armoire A.';
}

const cold=s=>s.canal?.site==='froid'&&s.canal.active==='froid';
const spareId='canal/froid/rechange';
export function takeColdSpare(s,inv){
  if(!cold(s))return 'Magasin du site · aucun rechange réservé.';
  if(!s.safety.loan)return 'Le rechange F–09 voyage dans la trousse 004.';
  const o=inv.object(spareId);
  if(o?.place==='magasin/froid'){
    inv.move(o,caseSlot);
    return 'Cartouche F–09 dans la trousse. Retour à B.';
  }
  return o?.place===caseSlot?'La cartouche est dans la trousse.':'Rechange déjà monté.';
}
export function canFitFuse(s,station,index){
  if(cold(s)&&station==='B'&&index===1)
    return !!s.safety.loan&&items(s).some(o=>o.id===spareId&&o.place===caseSlot);
  if(station!=='A'||index!==1||!fusePending(s))return true;
  return !!(s.safety.loan&&spareInCase(s));
}

export function recordFuseAction(s,inv,op,station,index){
  if(cold(s)&&station==='B'&&index===1&&op==='insert')inv.move(inv.object(spareId),'froid/B/Q2/1');
  if(s.canal)return;
  if(station!=='A'||index!==1)return;
  const e=pending(s);
  if(op==='remove'){
    const previous=spares(s).find(o=>o.place===fitted);
    if(previous)inv.move(previous,'bac');
    if(e)delete e.installed;
  }
  if(op!=='insert'||!e)return;
  const spare=spareInCase(s);
  inv.move(spare,fitted);
  e.installed=spare.id;
}

export function finishFuseShift(s,work){
  const e=pending(s);
  if(!e?.installed)return;
  e.phase='done';e.completed=s.day;e.finish=Math.floor(s.minute);
  work('incident/'+e.id+'/close');
  s.messages.push({day:s.day,minute:e.finish,from:'Jo',
    text:'La cartouche de Q2 était grillée. Heureusement que tu as rangé le colis ! Je garde la deuxième pour le goûter.'});
}

export function fuseGoal(s){
  const e=pending(s),h=s.safety;
  if(!e||s.shift!=='active'||s.zone!=='plant'||!s.facts.dressed||h.alert||h.returning)return null;
  const goal=(id,text,title='Pupitre A éteint')=>({id,title,text});
  if(s.line.hands.length)return goal('palletStock','Dépose tes palettes au stock ou pose-les avec X.');
  if(!h.loan){
    if(!h.complete)return null; // Jo garde la trousse d’un chantier interrompu.
    if(!e.readings.startA)return goal('startA','Jo signale un écran noir. Examine le pupitre A.');
    return goal('borrow004','Récupère la trousse 004 au vestiaire.');
  }
  const q=s.machines?.A?.state?.q2;
  const confirmed=h.checkedFuse?.A?.[1]===true||q&&!q.fuses[1];
  if(confirmed&&!e.installed&&!spareInCase(s))
    return goal('cupboard',(h.held?'Range ton outil. ':'')+'Va chercher un fusible dans l’armoire du magasin.','Cartouche défectueuse');
  if(h.complete)return goal('markerLeft','Commence le dépannage sur A. Pose tes plots autour du poste.');
  // Le guidage commun gère balisage, énergies, VAT et remise en service.
  if(!h.separated||h.proof!==2||!h.authorized)return null;
  if(!s.cabinets?.A?.open)return goal('doorA','Examine Q2 dans l’armoire A.');
  if(!q)return null;
  if(!q.closed&&q.blown[1]&&!confirmed)
    return goal('cab/A/Q2','Referme le tiroir avant de mesurer les cartouches.','Diagnostic de Q2');
  if(e.installed)return goal('cab/A/Q2','Remonte la poignée de Q2 pour refermer le tiroir.','Cartouche en place');
  if(confirmed)return goal('cab/A/Q2',q.closed?'Main vide, ouvre le tiroir de Q2.':
    q.fuses[1]?'Tire la cartouche défectueuse vers le bas.':'Glisse le fusible du colis dans le logement vide.','Rechange du magasin');
  return null;
}
