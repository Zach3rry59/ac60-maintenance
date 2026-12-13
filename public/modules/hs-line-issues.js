import {fuseDue,fuseGoal,replaceByMaintenance} from './hs-fuse-shift.js';
import {joAway} from './hs-actors-availability.js';
import {dockSignal} from './hs-quai.js';

// The schedule has one outstanding entry at most. Only installation of the
// event changes the real component. No dice rolls during display or restore.
const symptoms={
  skew:['Jo','Stock · La pile dépasse des repères.'],
  scrap:['Sylvie','Quai 01 · B annonce une présence. Le camion est vide.'],
  cell:['Sylvie','Quai 01 · B annonce une présence. Le camion est vide.'],
  link:['Sylvie','Quai 01 · B annonce une présence. Le camion est vide.'],
  order:['Bernard','Poste B · Les références du bon et du lot diffèrent.'],
  q2:['Sylvie','Poste B · Écran noir, aucun voyant de commande.']
};
const bySpecialist=kind=>['cell','link','q2'].includes(kind);
export const currentIssue=l=>l.issues?.find(e=>e.phase!=='done');
export function delegatedB(l){
  const e=currentIssue(l);
  return !!e&&bySpecialist(e.kind)&&(e.phase==='service'||e.phase==='return');
}
const tag=id=>'incident/'+id;
export function planIssue(s){
  const l=s.line;
  if(s.canal||s.training&&s.day>=3&&!s.training.verified){l.plan=null;return;}
  l.issues??=[];
  if(currentIssue(l)||l.issues.at(-1)?.day===s.day||fuseDue(s))return;
  // Wait until the training shift is complete before allowing an electrical
  // fault. A interrupted load, a disabled B or a sign already across the beam
  // cannot be used to stage an additional ambiguous symptom.
  let choices=['order'];
  if(l.incident&&l.connected){
    const machine=s.machines?.B?.state;
    if(!joAway(s)&&!l.skew&&!l.joLoad.length)choices.push('skew');
    if(l.connectedB!==false&&!l.isolatedB&&!l.inB&&!l.fork&&!l.pausedB&&!machine?.estop&&machine?.power!==false){
      if(!s.equipment?.kit?.items?.some(o=>o.place==='beam'))choices.push('cell','link','scrap');
      if(!machine?.q2?.blown.some(Boolean))choices.push('q2');
    }
  }
  const last=l.issues.at(-1)?.kind;
  if(choices.length>1)choices=choices.filter(k=>k!==last);
  const salt=(s.seed??0)^Math.imul(s.day,0x9e3779b1);
  const hash=Math.imul(salt^(salt>>>16),0x45d9f3b)>>>0;
  const kind=choices[hash%choices.length];
  l.plan={day:s.day,kind,afterTutorial:!l.incident,hash};
}
function message(s,from,text){
  s.messages.push({day:s.day,minute:Math.floor(s.minute),from,text});
}
function startIssue(s,inv,B,notify){
  const l=s.line,plan=l.plan;
  if(!plan||plan.day!==s.day||currentIssue(l))return false;
  if(plan.afterTutorial&&!(l.incident&&l.shipped&&l.stage==='production'))return false;
  if(['loading','truck'].includes(l.stage))return false;
  let kind=plan.kind;
  if(kind==='skew'){
    if(joAway(s)||!l.deliveries.some(d=>d.ids.length)&&!l.joLoad.length&&!l.skew)kind='order';
    else if(!l.skew)return false;
  }
  if((bySpecialist(kind)||kind==='scrap')&&!B.state.power)kind='order';
  if(['cell','link','scrap'].includes(kind)&&dockSignal(l,inv).physical)kind='order';
  if(kind==='q2'&&(!B.state.q2.fuses[1]||B.state.q2.blown.some(Boolean)))kind='order';
  if(kind==='scrap')inv.add('loose-slip/'+s.day,'paper','beam','Étiquette du lot');
  if(kind==='link'||kind==='cell')l.quaFault=kind;
  if(kind==='order'){l.orderMismatch=true;l.ticket=false;}
  if(kind==='q2'){
    B.state.q2.blown[1]=true;
    B.setHiddenFaults([...B.hiddenFaults(),'q2-fuse']);
    l.pausedB=true;
  }
  const [from,text]=symptoms[kind];
  const station=kind==='skew'?'stock':'B';
  l.issues.push({id:station+'/'+s.day,station,day:s.day,minute:Math.floor(s.minute),kind,
    seed:plan.hash,phase:'open',text,from,readings:{}});
  l.plan=null;
  message(s,from,text);notify(from+' · '+text);
  return true;
}

function cleared(s,e,work,note){
  e.phase='done';e.completed=s.day;e.finish=Math.floor(s.minute);
  const assisted=bySpecialist(e.kind);
  s.today.diagnosis??={score:assisted?90:100,note:note+(assisted?' · Intervention déléguée (−10).':' · Résolu sur place.')};
  work(tag(e.id)+'/close');
  message(s,'Maintenance',note+' Aucun départ automatique.');
}

// A professional takes responsibility for the intervention after the
// player's inspection and report. Time advances only on a worked shift.
export function stepIssues(s,inv,B,dt,{notify,checkpoint}){
  const l=s.line;
  if(startIssue(s,inv,B,notify))checkpoint();
  const e=currentIssue(l);
  if(e?.phase!=='service')return;
  e.remaining=Math.max(0,e.remaining-dt);
  if(e.remaining)return;
  if(B.state.power)return;
  if(e.kind==='q2'){
    replaceByMaintenance(s,inv,B.state.q2,e);
    B.repairFault('q2-fuse');
  }else l.quaFault=null;
  e.phase='return';
  const text='B · Intervention terminée. Reprends le poste à l’interphone avant de réarmer.';
  message(s,'Maintenance',text);notify(text);checkpoint();
}

function bookStatus(s,inv){
  const books=inv.kit.items.filter(o=>o.kind==='book'&&(o.station===2||o.id==='document/2'));
  if(books.some(b=>b.reading?.pages?.[18]?.seenDay===s.day))return {read:true};
  const available=books.find(o=>inv.carried(o)||['rackA','rackB'].includes(o.place));
  if(!available)return {read:false};
  return {read:false,where:inv.carried(available)?'inputsB':available.place};
}
export function issueGoal(s,inv){
  const l=s.line,e=currentIssue(l);
  if(!e)return null;
  if(e.kind==='fuseA')return fuseGoal(s);
  const goal=(id,text)=>({id,title:e.from+' · '+(e.station==='B'?'poste B':'stock'),text});
  if(e.kind==='skew')return goal('skew','Compare la pile aux repères du support, côté passage.');
  if(e.kind==='scrap')return goal('sign','Observe la zone que voit la cellule QUA-1.');
  if(e.kind==='order')return e.readings.ticket?goal('slip','Compare le bon avec le double au quai d’entrée.'):goal('ticket','Contrôle la référence du bon sur B.');
  if(e.phase==='service')return goal('serviceB','Intervenant habilité sur B · '+Math.ceil(e.remaining)+' s. Le poste reste isolé.');
  if(e.phase==='return')return goal('serviceB','Confirme la remise à disposition du poste B.');
  if(e.kind==='q2'){
    if(!e.readings.startB)return goal('startB','Observe l’écran du poste B.');
    if(!e.readings.plugB)return goal('plugB','Observe l’arrivée de B sans intervenir.');
  }else{
    if(!e.readings.sensor)return goal('sensor','Relève le voyant de QUA-1, côté quai.');
    if(!e.readings.inputsB)return goal('inputsB','Compare le voyant à l’entrée du pupitre B.');
    const book=bookStatus(s,inv);
    if(!book.read&&book.where)return goal(book.where,book.where.startsWith('rack')?'Prends le dossier B, consulte le folio local B1 avec C.':'C · Dossier B, folio B1. Compare les deux indications.');
  }
  return goal('serviceB','Transmets tes observations à l’interphone de B.');
}

// Returns a message if the target has a specific gesture, otherwise the
// normal station control is still used. Samples are stamped, not live values.
export function inspectIssue(s,inv,B,id,work){
  const l=s.line,e=currentIssue(l);
  if(!e)return;
  const record=value=>{
    e.readings[id]={day:s.day,minute:Math.floor(s.minute),value};
    work(tag(e.id)+'/'+id);
  };
  if(e.kind==='fuseA'&&id==='startA'){
    record(!!s.machines?.A?.state?.controlPowered);
    return 'A · Écran noir, voyant de commande éteint. Vérifie la commande dans l’armoire.';
  }
  if(e.kind==='skew'&&id==='skew'){
    if(l.running||l.joLoad.length)return 'Attends l’arrêt et la fin du geste de Jo.';
    l.skew=null;
    cleared(s,e,work,'Petite palette recentrée au stock');
    return 'Pile alignée. Nouveau départ volontaire sur A.';
  }
  if(e.kind==='order'){
    if(id==='ticket'){
      record(l.order);return 'Bon n° '+(l.order+1)+' pour le lot n° '+l.order+'. Retrouve le double du chauffeur.';
    }
    if(id==='slip'){
      if(!e.readings.ticket)return 'Double du chauffeur · Lot n° '+l.order+'. Compare au bon sur B.';
      l.orderMismatch=false;
      cleared(s,e,work,'Bon du lot '+l.order+' rectifié');
      return 'Bon rectifié. Validation sur B quand le lot est prêt.';
    }
  }
  if(e.kind==='scrap'&&id==='sign'&&inv.at('beam')?.id==='loose-slip/'+e.day){
    if(l.running&&['loading','truck'].includes(l.stage))return 'Quai en mouvement. Attends l’arrêt.';
    inv.move(inv.at('beam'),'archives');
    cleared(s,e,work,'Étiquette retirée du faisceau');
    return 'Étiquette retirée. Vérifie le voyant du quai.';
  }
  if(!bySpecialist(e.kind))return;
  if(e.phase==='open'){
    if(e.kind==='q2'){
      if(id==='startB'){record(B.state.controlPowered);return 'B · Pupitre sans affichage. Voyant de commande éteint.';}
      if(id==='plugB'&&!e.readings.plugB&&l.connectedB){
        record(B.state.supplyConnected);
        return 'B · Fiche en place. '+(l.isolatedB?'Q1 est sur 0.':'Q1 est sur I.');
      }
    }else if(id==='sensor'||id==='inputsB'){
      const signal=dockSignal(l,inv);
      record(id==='sensor'?signal.detected:signal.input);
    }
  }
  if(id!=='serviceB')return;
  if(e.phase==='service')return 'Intervention sur B en cours · '+Math.ceil(e.remaining)+' s.';
  if(e.phase==='return'){
    if(B.state.power||l.connectedB&&!l.isolatedB&&!B.dispatch('power'))return 'Remise à disposition impossible. Préviens le responsable.';
    const note={q2:'Cartouche remplacée sur B',cell:'Cellule de quai remplacée',link:'Liaison de QUA-1 rétablie'}[e.kind];
    cleared(s,e,work,note);
    return note+' par un intervenant habilité. '+(!l.connectedB?'La fiche de B reste débranchée.':l.isolatedB?'Q1 de B reste sur 0.':'B attend le réarmement.');
  }
  const goal=issueGoal(s,inv);
  if(goal.id!=='serviceB')return goal.text;
  if(e.kind!=='q2'&&dockSignal(l,inv).physical)return 'Un objet coupe encore le faisceau. Vérifie d’abord la zone.';
  if(B.state.power&&!B.dispatch('power'))return 'Prise en charge impossible. Le poste reste indisponible.';
  e.phase='service';e.remaining=12;
  l.pausedB=true;l.runB=false;l.running=!!l.runA;
  work(tag(e.id)+'/report');
  return 'Intervenant habilité prévenu. B hors service pendant la prise en charge.';
}
export function reportUnresolved(s){
  const issue=currentIssue(s.line);
  if(issue)s.today.diagnosis??={score:0,note:issue.text+' · À reprendre au prochain service.'};
}
