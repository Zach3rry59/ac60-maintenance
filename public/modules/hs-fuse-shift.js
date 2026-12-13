import {ratings,manipulateQ2} from './ac60-q2.js';

// Les alvéoles constituent une projection électrique du contenu réel.
// Hors du support, chaque cartouche conserve le défaut et les relevés.
const items=s=>s.equipment?.kit?.items||[];
const spares=s=>items(s).filter(o=>o.kind==='fuse'&&/^parcel\/fuse[12]$/.test(o.id));
const spareInCase=s=>spares(s).find(o=>['main','ceinture','coffret 004'].includes(o.place));
const slot=(s,k,i)=>(s.canal?.site||'poste')+'/'+k+'/Q2/'+i;
const ratingOf=o=>o?.rating||o?.ref;
const compatible=o=>o?.kind==='fuse'&&(ratings.includes(ratingOf(o))||ratingOf(o)==='6 A aM')&&o.format?.replaceAll(' ','')==='10×38';
export const handFuse=s=>items(s).find(o=>o.place==='main'&&o.kind==='fuse');
export const fittedFuse=(s,k,i)=>items(s).find(o=>o.place===slot(s,k,i)&&o.kind==='fuse');
export const canFitFuse=(s,k,i)=>!!(s.safety.loan&&['A','B'].includes(k)&&[0,1].includes(i)&&compatible(handFuse(s)));

function details(o,rating,origin,mounted=false){
  if(!o.rating){
    Object.assign(o,{rating,type:'aM',format:'10×38',owner:'company',origin,provenance:origin,
      used:mounted,blown:false,damaged:false,checked:mounted?'inconnu':'neuf'});
  }
  return o;
}
function reserve(inv,id,place,ref,rating=ratings[0]){
  if(inv.object(id))return;
  details(inv.add(id,'fuse',place,ref),rating,'Magasin des Ateliers');
}
export function supplyStore(s,inv){
  if(s.canal)return;
  // La cartouche de secours existe dès le début, indépendamment de la
  // fausse manœuvre du raccord. Le colis reste le stock du quart de Jo.
  reserve(inv,'magasin/secours','magasin/0','Fusible Q2 · 1 A aM');
  if(s.mode!=='free')return;
  reserve(inv,'magasin/reserve','magasin/1','Fusible Q2 · 1 A aM');
  reserve(inv,'magasin/power','magasin/4','Cartouche · 6 A aM','6 A aM');
  reserve(inv,'magasin/2A','magasin/5','Cartouche · 2 A aM','2 A aM');
  for(const [i,k] of ['KM3','KM4'].entries()){
    const id='magasin/'+k;
    if(inv.object(id))continue;
    const o=inv.add(id,'contactor','magasin/'+(i+2),k+' · 24 V CC · 3P + 1 NF');
    Object.assign(o,{slot:k,model:'24 DC',owner:'company',origin:'Magasin des Ateliers',checked:'neuf'});
  }
}
function journal(s,k,i,event,o){
  const events=s.line.partHistory??=[];
  events.push({day:s.day,minute:Math.floor(s.minute),station:k,part:'Q2',index:i,event,id:o.id});
}
export function syncFuses(s,inv,k,q){
  if(!q||s.canal&&!s.canal.site)return;
  q.fuses.forEach((rating,i)=>{
    if(!rating)return;
    const place=slot(s,k,i);
    let o=inv.at(place);
    if(!o){
      // Une sauvegarde antérieure ne connaissait que le calibre et le bit
      // de fusion. Ne pas déplacer une ancienne pièce déjà sortie du support.
      const id='origine/'+place;
      if(inv.object(id))return;
      o=inv.add(id,'fuse',place,'Cartouche · '+rating);
    }
    details(o,rating,place,true);
    if(o.blown!==!!q.blown[i]){
      o.blown=o.damaged=!!q.blown[i];
      o.checked='inconnu';delete o.lastCheck;
      delete s.safety.checkedFuse?.[k]?.[i];
      journal(s,k,i,o.blown?'fusion':'remise en état',o);
    }
  });
}
// Le mainteneur apporte son propre stock au cours de l'intervention
// déléguée. La cartouche usée va au rebut avec son historique intact.
export function replaceByMaintenance(s,inv,q,issue){
  const place=slot(s,'B',1),old=inv.at(place);
  if(old&&q.fuses[1]&&!q.blown[1])return;
  if(old){
    inv.move(old,'rebut/'+old.id);
    journal(s,'B',1,'rebut',old);
    issue.removed=old.id;
  }
  const fresh=details(inv.add('maintenance/'+issue.id,'fuse',place,'Cartouche · '+ratings[0]),
    ratings[0],'Maintenance du poste B',true);
  issue.installed=fresh.id;
  q.fuses[1]=fresh.rating;q.blown[1]=false;
  delete s.safety.checkedFuse?.B?.[1];
  journal(s,'B',1,'remplacement',fresh);
}
export function exchangeFuse(s,inv,q,k,i,op){
  if(!q.mounted||q.closed||![0,1].includes(i)||!['insert','remove'].includes(op))return false;
  const remove=op==='remove',place=slot(s,k,i);
  if(!!q.fuses[i]!==remove)return false;
  const o=remove?inv.at(place):inv.at('main');
  if(!o||remove&&(!inv.canPickup(o.id)||o.kind!=='fuse')||!remove&&!canFitFuse(s,k,i))return false;
  // Valider le mouvement mécanique avant toute écriture dans le jeu.
  const next={...q,fuses:[...q.fuses],blown:[...q.blown]};
  if(!manipulateQ2(next,'fuse',String(i),'hand',ratingOf(o)).ok)return false;
  const known=s.safety.checkedFuse?.[k]?.[i];
  if(remove){
    if(typeof known==='boolean')inv.inspect(o.id,known?'hs':'ok',known?'Coupée':'Passante');
    if(!inv.move(o,'dépose'))return false;
    if(!inv.pickup(o.id)){inv.move(o,place);return false;}
    o.from=place;
  }else{
    if(!inv.move(o,place))return false;
    o.used=true;
    if(o.checked==='neuf')o.checked='inconnu';
    next.blown[i]=!!o.blown;
  }
  q.fuses[i]=next.fuses[i];q.blown[i]=next.blown[i];
  delete s.safety.checkedFuse?.[k]?.[i];
  journal(s,k,i,op,o);
  const e=k==='A'&&i===1&&pending(s);
  if(e){
    if(remove){delete e.installed;e.removed=o.id;e.diagnosed=known===true;}
    else if(!o.blown)e.installed=o.id;
  }
  return true;
}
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
  if(s.canal||s.line.hands.length||s.safety?.alert)return '';
  if(!e&&s.mode!=='free'&&!s.safety.blown)return '';
  if(!s.safety.loan)return 'Emprunte la trousse 004 au vestiaire pour transporter la cartouche.';
  if(s.safety.held)return 'Range ton outil avant de prendre un fusible.';
  if(e&&spareInCase(s))return 'Tu as déjà une cartouche du colis. Sélectionne-la dans la barre.';
  const spare=e?spares(s).find(o=>o.place==='closet'):items(s).find(o=>o.kind==='fuse'&&/^magasin\/[01]$/.test(o.place));
  if(!spare)return 'Plus de cartouche dans le magasin.';
  details(spare,ratings[0],e?'Colis de Jo':'Magasin des Ateliers');
  if(!inv.pickup(spare.id))return inv.reason||'Barre pleine · I pour ranger';
  s.facts.closet=true;
  return spare.ref+' en main.';
}
const cold=s=>s.canal?.site==='froid'&&s.canal.active==='froid';
const spareId='canal/froid/rechange';
export function takeColdSpare(s,inv){
  if(!cold(s))return 'Magasin du site · aucun rechange réservé.';
  if(!s.safety.loan)return 'Emprunte la trousse 004 au vestiaire.';
  const o=inv.object(spareId);
  if(o?.place==='magasin/froid'){
    details(o,ratings[0],'Froid des Docks');
    return inv.pickup(o.id)?'Cartouche F–09 en main. Retour à B.':inv.reason;
  }
  return 'Rechange déjà retiré du magasin.';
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
