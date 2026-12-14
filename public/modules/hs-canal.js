import {solved} from './hs-evidence.js';
import {sendCase,wakeCase,nightGoal,nightOpen} from './hs-after.js';
import {contracts,orderFee} from './hs-canal-board.js';
import {sleepNeeds,satisfy} from './hs-needs.js';
import {post,euro} from './hs-wallet.js';
import {fitted} from './hs-lock-state.js';
import {serviceAction,serviceFault} from './hs-wiring.js';

export const siteNames={verrerie:'Verrerie du Canal',brasserie:'Brasserie du Pont',froid:'Froid des Docks'};
export const locations=[['Inès · Les contrats','ines'],['Verrerie du Canal','verrerie'],['Brasserie du Pont','brasserie'],
  ['Froid des Docks','froid'],['Chez Nina · Épicerie','epicerie'],['Quincaillerie du Pont','quincaillerie'],
  ['Ma maison · 17','logis'],['Table du 17 · Registre','table004'],['Chambre · Dormir','bed'],['Radio','radio'],['Ligne 4','bus']];
const sms=(s,text,from='Inès')=>s.messages.push({day:s.day,minute:Math.floor(s.minute),from,text});
const trouble=h=>(h.shocks||0)+(h.trips||0);
const goal=(id,text,title='Le Canal')=>({id,title,text});
export const worldId=s=>s.canal?'canal/'+(s.canal.production||s.canal.site||'rue'):s.zone;
const complete=c=>Object.keys(c.finished).length===Object.keys(contracts).length;

// Les ateliers en veille gardent un instantané de la ligne existante. Les
// mains et la trousse ne sont jamais clonées en changeant d’établissement.
function park(s,inv,key){
  const {kit,held,...safety}=s.safety;
  s.canal.sites[key]={line:s.line,machines:s.machines,cabinets:s.cabinets,safety};
  for(const name of ['rackA','rackB']){
    const o=inv.at(name);
    if(o)inv.move(o,'archive/'+key+'/'+name);
  }
}
function loadSite(s,inv,key){
  const saved=s.canal.sites[key],h=s.safety;
  delete s.canal.sites[key];
  for(const name of Object.keys(h))if(name!=='kit')delete h[name];
  Object.assign(h,saved?.safety||{complete:true,loan:false,notice:null,posts:[false,false],errors:[],proof:0,bows:{},
    checkedFuse:{},separated:false,valveClosed:false,pressure:6,air:false,restraint:false,cordFault:false});
  h.held=null;
  s.line=saved?.line||{order:10+Object.keys(siteNames).indexOf(key),shipped:0,units:0,stage:'idle',progress:0,
    plug:1,jo:0,incident:true,connected:true,connectedB:true,isolatedA:false,isolatedB:false,running:false,
    stock:[],carrier:null,load:[],hands:[],received:false,issues:[],plan:null};
  s.machines=saved?.machines;s.cabinets=saved?.cabinets;
  if(key==='quai')return;
  if(key==='froid'&&!inv.object('canal/froid/rechange')){
    const fuse=inv.add('canal/froid/rechange','fuse','magasin/froid','F–09 · Cartouche de rechange');
    fuse.owner='company';
  }
  for(const k of ['A','B']){
    const place='rack'+k,id='canal/'+key+'/'+k,book=inv.at('archive/'+key+'/'+place);
    if(book)inv.move(book,place);
    else if(!inv.object(id)){
      const item=inv.add(id,'book',place,k+' · AC60 · '+siteNames[key]);
      item.station=k==='A'?1:2;item.owner='company';
    }
  }
}

export function arriveCanal(s,inv){
  if(s.canal||s.mode==='free'||s.finale?.stage!=='end')return false;
  openCanal(s,inv);
  return true;
}
export function openCanal(s,inv){
  s.canal={site:null,active:null,ready:false,finished:{},sites:{},choice:null,home:{lamp:false,radio:false,sofa:false}};
  park(s,inv,'ateliers');loadSite(s,inv,'quai');
  s.facts.bernardJailed=true;
  delete s.finale;
  s.scene='walk';s.zone='street';s.pose=null;s.pinned='work';s.shift='active';s.facts.dressed=true;
  s.minute=465;s.earned=false;
  s.today={units:0,shipped:0};
  if(s.life)s.life.jo=null;
  if(!s.contacts.includes('ines'))s.contacts.push('ines');
  sms(s,'Descends au Canal. Je suis près de l’arrêt de la ligne 4. Le 17 est à toi pour la durée de l’enquête.');
  return true;
}
export function acceptOrder(s,id){
  const c=s.canal;
  if(!c||c.site||c.active||!Object.hasOwn(contracts,id)||c.finished[id])return false;
  c.active=id;c.ready=false;c.errors=0;
  sms(s,siteNames[id]+' · Poste '+contracts[id].station+'. Prends la trousse au casier du site. Reviens me voir après l’essai.');
  return true;
}
export function enterSite(s,inv,id){
  const c=s.canal;
  if(!c||c.site||s.zone!=='street'||!Object.hasOwn(contracts,id)||s.safety.loan||s.line.hands?.length)return false;
  park(s,inv,'quai');loadSite(s,inv,id);
  c.site=id;s.zone='plant';s.pose=null;
  if(id==='froid'&&nightOpen(c))s.minute=Math.max(1320,s.minute);
  if(c.active===id){c.ready=false;c.atEntry=trouble(s.safety);}
  return true;
}

// L’incident est posé une seule fois dans le réseau AC60, avant le premier
// instantané. Revenir après un dépannage partiel ne recrée aucune panne.
export function installOrder(s,A,B){
  const c=s.canal;
  if(!c?.site||c.active!==c.site||s.line.workOrder)return;
  s.line.workOrder=c.site;
  if(c.site==='verrerie'){
    if(!B.state.service?.['Q2:3']?.cut)serviceAction(B,'B','Q2','3','cut');
  }else if(c.site==='brasserie'){
    if(!A.state.service?.['U1:+']?.loose)serviceAction(A,'A','U1','+','turn');
  }else{
    B.state.q2.blown[1]=true;
    delete s.safety.checkedFuse.B;
    B.refreshService();
  }
}
function tested(s,id){
  const k=contracts[id].station,m=s.machines?.[k]?.state;
  return !!(s.line.workOrder===id&&m?.armed&&m.controlPowered&&m.power&&!m.estop&&!serviceFault(m)&&
    m.q2.closed&&m.q2.fuses.every(Boolean)&&!m.q2.blown.some(Boolean)&&!s.cabinets?.[k]?.open&&
    s.line.trial?.site===id&&s.line.trial.proof?.station===k&&s.line.trial.passed&&
    s.line.orderTested&&!s.line['isolated'+k]);
}
export function siteExitReason(s){
  const h=s.safety;
  if(s.line.hands?.length)return 'Pose la charge avant de sortir.';
  if(h.alert)return 'Intervention interrompue.';
  if(['power','air','powerB','tag','tagB'].some(k=>fitted(h,k)))return 'La condamnation reste ici. Récupère les clés et le matériel du prêt.';
  if(h.loan)return 'Rends la trousse au casier 004 avant de quitter le site.';
  return '';
}
export function leaveSite(s,inv){
  const c=s.canal;
  if(!c?.site||c.production||s.zone!=='plant'||siteExitReason(s))return false;
  if(c.site===c.active){
    c.ready=tested(s,c.site);
    c.errors+=Math.max(0,trouble(s.safety)-c.atEntry);
    if(c.ready)sms(s,'Essai concluant. Je t’attends près du bus avec le registre.');
  }
  park(s,inv,c.site);loadSite(s,inv,'quai');
  c.site=null;s.zone='street';s.pose=null;
  return true;
}
export function reportOrder(s){
  const c=s.canal,id=c?.active;
  if(!id||c.site||!c.ready||c.finished[id]||s.zone!=='street')return false;
  const fee=orderFee(id,c.errors);
  if(!post(s,{id:'canal/'+id,kind:'wage',amount:fee,label:siteNames[id]+' · Intervention'}))return false;
  c.finished[id]={day:s.day,fee,errors:c.errors};
  c.active=null;c.ready=false;
  sms(s,siteNames[id]+' · '+euro(fee)+' versés. '+(complete(c)?solved(c)?'Tes trois rapprochements concordent. Passe me voir.':'À quelle date t’as signé, déjà ? Les copies sont sur ton téléphone, dans Missions.':'J’ai joint le relevé à ton dossier.'));
  return true;
}
export function decideCase(s,choice){
  const c=s.canal;
  if(!c||c.site||!complete(c)||!solved(c)||c.choice||!['public','union'].includes(choice))return false;
  sendCase(s,choice);
  return true;
}
export function nightAt17(s){
  if(!s.canal||s.canal.site||s.zone!=='street'||s.line.hands?.length)return false;
  sleepNeeds(s,true);satisfy(s,'wc');satisfy(s,'sink');
  s.day++;s.minute=420;s.today={units:0,shipped:0};
  if(s.canal.home.sofa)s.needs.energy=100;
  if(!wakeCase(s))sms(s,s.canal.active?'Le chantier reste en l’état. Le dossier t’attend.':'Le café est prêt au 17. Passe au quai quand tu veux.');
  return true;
}
// Un bon a sa propre aide, conservée avec la carrière même si le joueur
// quitte les lieux. Lire la mission et suivre G n'augmentent jamais ce niveau.
export function hintLevel(s){
  const c=s.canal;
  return c?.active&&c.site===c.active?c.hints?.[c.active]||0:0;
}
export function advanceHint(s){
  const c=s.canal;
  if(!c?.active||c.site!==c.active||!Object.hasOwn(contracts,c.site)||c.finished[c.site])return 0;
  return (c.hints??={})[c.site]=Math.min(3,hintLevel(s)+1);
}
export function diagnosisHints(s){
  const c=s.canal;
  if(!c?.site||c.active!==c.site)return [];
  const comparison={
    verrerie:'Sur le dessin de terrain, compare les conducteurs entre les deux premiers appareils de chaque armoire.',
    brasserie:'Compare les raccordements en sortie de l’alimentation des deux postes. Une vis peut sembler à sa place.',
    froid:'Compare séparément les deux branches protégées du même poste. Deux pièces identiques peuvent donner des lectures différentes.'
  };
  return [
    'Un pupitre noir est un symptôme. Suis son alimentation depuis l’arrivée et cherche ce qui diffère du poste voisin.',
    comparison[c.site],
    hintLevel(s)===3?canalGoal(s).text:''
  ].slice(0,hintLevel(s));
}
export function canalGoal(s){
  const c=s.canal;
  if(!c)return;
  const after=nightGoal(s);
  if(after)return after;
  const id=c.active;
  if(!c.site){
    if(c.ready)return goal('ines','Remets ton rapport à Inès, près de la ligne 4.','Essai concluant');
    if(id)return goal(id,'Rejoins '+siteNames[id]+'. Poste '+contracts[id].station+' à contrôler.',contracts[id].title);
    if(c.choice)return goal('logis','Le 17 est à toi. Explore les usines et les commerces.','Le Canal · Après l’enquête');
    if(complete(c)&&!solved(c))return goal('table004','Rapproche les pièces sur la table du 17 ou dans T · Missions.','Les nuits du 004');
    return goal('ines',complete(c)?'Trois relevés concordent. Décide avec Inès.':'Parle à Inès au bord du canal.','Le Canal · '+Object.keys(c.finished).length+' / 3');
  }
  const h=s.safety,l=s.line;
  if(h.loan&&h.returning)return goal('case004','Rends le matériel avant de quitter l’atelier.',siteNames[c.site]);
  if(c.site!==id&&h.loan)return goal('case004','Rends la trousse avant de quitter l’atelier.',siteNames[c.site]);
  if(c.site!==id)return goal('exit','V · Fabrication pour voir les produits, ou rejoins Inès au quai.',siteNames[c.site]);
  const k=contracts[id].station,m=s.machines?.[k]?.state,door=s.cabinets?.[k]?.open;
  const g=(target,text)=>goal(target,text,siteNames[id]+' · '+k);
  if(l.hands?.length)return g('palletStock','Dépose ta charge.');
  if(tested(s,id))return h.loan?g('case004','Essai réussi. Rends la trousse 004.'):g('exit','Retourne au quai avec le relevé.');
  if(l.trial?.station===k&&!l.trial.passed&&m?.armed&&m.controlPowered&&!door&&!serviceFault(m))
    return g('start'+k,l.trial.started&&l['run'+k]?'Suis le témoin jusqu’en sortie.':'Lance l’essai sur le pupitre '+k+'.');
  if(!h.loan)return g('borrow004','Emprunte la trousse du site au casier 004.');
  const fault=Object.keys(m?.service||{})[0];
  const q=m?.q2;
  const repair=fault||!q?.closed||q.blown.some(Boolean)||!q.fuses.every(Boolean)||serviceFault(m);
  if(repair){
    if(hintLevel(s)<3){
      const target=door?'cabinet'+k:'door'+k;
      const task=!door?'Observe le poste '+k+'.':!l['isolated'+k]?'Attention, poste non isolé.':'À toi de chercher.';
      return g(target,task+' C · Dossier   J · Aides facultatives');
    }
    if(!l['isolated'+k])return g('cut'+k,'Écran noir. Compare les deux circuits avec C. Q1 se trouve sur le flanc.');
    if(!door)return g('door'+k,'Ouvre l’armoire de '+k+'. Observe les bornes et les conducteurs.');
    if(fault){
      const ref=fault.split(':')[0];
      return g('cab/'+k+'/'+ref,ref+' · '+(m.service[fault].cut?'Pince · retrouve la coupure et glisse vers le haut.':'Tournevis · repère la vis desserrée et glisse de côté.'));
    }
    const diagnosed=h.checkedFuse?.[k]?.[1];
    if(id==='froid'&&(diagnosed||!q.fuses[1])&&s.equipment.kit.items.find(o=>o.id==='canal/froid/rechange')?.place==='magasin/froid')
      return g('cupboard',(h.held?'Range ton outil. ':'')+'Prends le rechange F–09 dans le magasin du site.');
    if(q.blown[1]&&!q.closed&&!diagnosed&&q.fuses[1])return g('cab/'+k+'/Q2','Referme le tiroir pour faire le diagnostic au multimètre.');
    return g('cab/'+k+'/Q2',!q.closed||diagnosed?'Main vide · manipule le tiroir de Q2.':'Multimètre · compare les deux cartouches de Q2 en Ω.');
  }
  if(door)return g('door'+k,'Referme l’armoire pour l’essai.');
  const slot=k==='B'?'powerB':'power';
  if(fitted(h,k==='B'?'tagB':'tag'))return g('lock'+k,'Reprends ton étiquette.');
  if(fitted(h,slot)&&!fitted(h,'keys'))return g('lock'+k,'Récupère les clés de ton cadenas.');
  if(fitted(h,slot)||h.bows[slot])return g('bowPower'+k,'Récupère le cadenas et repousse l’anse.');
  if(k==='A'?!l.connected:!l.connectedB)return g(k==='A'&&l.plug?'socketA':'plug'+k,'La fiche est encore débranchée.');
  if(l['isolated'+k])return g('cut'+k,'Q1 est ouvert. Prépare l’essai.');
  if(m.estop)return g('estop'+k,'Le bouton rouge est verrouillé.');
  return g('reset'+k,'Réarme le poste '+k+' avec S5. Il faudra encore lancer l’essai.');
}
