import {factoryKey,readJson} from './ac60-shift.js';
import {createInventory} from './ac60-inventory.js';
import {createWallet,post} from './hs-wallet.js';

export const key=factoryKey('formation')+':les-ateliers';
export const settingsKey=key+':options';
export const rate=3000;
export const options=()=>({voice:.72,ambient:.4,sensitivity:1,quality:'auto',subtitles:true,
  reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,
  large:false,phone:'KeyT',interact:'KeyE',inventory:'KeyI',...readJson(settingsKey,{})});

export const freshLine=(order=1,shipped=0)=>({
  order,shipped,units:0,stage:'idle',progress:0,plug:+(order>1),jo:0,incident:order>1,
  connected:order>1,running:false,stock:[order+'-1',order+'-2'],carrier:null,load:[],received:false
});
export function newGame(){
  return {version:1,day:1,minute:400,zone:'street',scene:'intro',pose:null,shift:'off',earned:false,
    contract:null,facts:{},envelopes:[],wallet:createWallet(),line:freshLine(),
    jobs:{jo:'off',bernard:'off'},home:{tarp:false,floor:false,hygiene:0},recycler:{pending:0,coins:0},
    messages:[],contacts:[],pinned:'work',equipment:{},events:[],today:{units:0,shipped:0}};
}
export function equipment(s){
  const inv=createInventory(s.equipment,{initial:[],issue:false});
  if(!s.facts.issued){
    s.facts.issued=true;
    inv.kit.slots.splice(0,8,'hand','','','','','','','');
    for(const [id,kind,place,ref] of [
      ['poster','paper','wind','Affiche de recrutement'],['phone','phone','home','Téléphone fêlé'],
      ['badge','badge','office','004 · Opérateur'],['copy','paper','office','Contrat 004'],
      ['sign','sign','beam','Pancarte du quai'],['document/1','book','rackA','A · AC60 KE50 · rév. G'],
      ['document/2','book','rackB','B · AC60 KE50 · rév. G · complément quai']
    ])inv.add(id,kind,place,ref);
  }
  return inv;
}
export function loadGame(){
  const s=readJson(key,null);
  return s?.version===1&&s.equipment&&s.wallet&&s.line&&s.facts&&Array.isArray(s.envelopes)?s:null;
}
export function saveGame(s){
  try{localStorage.setItem(key,JSON.stringify(s));return true;}catch{return false;}
}
export function message(s,from,text){
  s.messages.push({day:s.day,minute:Math.floor(s.minute),from,text});
}
export function signContract(s,inv,name){
  if(s.contract)return false;
  s.contract={day:s.day,name:String(name||'Alex').trim().slice(0,18)||'Alex',rate};
  s.facts.welcome=true;
  inv.move(inv.object('copy'),'ceinture');inv.move(inv.object('badge'),'desk');
  message(s,'Sylvie','Contrat 004 • Recto et horaires au dos dans le portefeuille.');
  return true;
}
export function inService(s){return s.shift==='active'&&s.minute<1020;}
export function clockIn(s,inv){
  if(s.scene!=='walk'||!s.contract||!inv.carried(inv.object('badge'))||s.shift!=='off'||s.minute>=1020)return false;
  s.shift='active';s.minute=Math.max(420,s.minute);
  if(s.line.stage==='gone'){
    // Only the order changes. Both machines keep their safety states and B may still need a restart.
    const {order,shipped,pausedB}=s.line;
    s.line=freshLine(order+1,shipped);
    if(pausedB)s.line.pausedB=true;
  }
  return true;
}
export function work(s,id){
  if(!inService(s)||!s.contract||s.facts[id])return false;
  s.facts[id]=s.day;
  s.earned=true;s.events.push({id,day:s.day,minute:s.minute});
  return true;
}
export function finish(s){
  if(s.shift!=='active')return false;
  s.shift='closed';s.minute=Math.max(s.minute,1020);
  if(s.day===1)s.facts.firstDeparture=true;
  s.line.running=false;
  if(s.earned&&!s.envelopes.some(e=>e.day===s.day)){
    s.envelopes.push({day:s.day,amount:s.contract.rate,collected:false,paidOn:null});
  }
  return true;
}
export function collect(s,day){
  const e=s.envelopes.find(e=>e.day===day);
  if(!e||e.collected||!post(s,{id:'pay/'+day,kind:'wage',amount:e.amount,label:'Service du jour '+day}))return false;
  e.collected=true;e.paidOn=s.day;return true;
}
export function advanceTime(s,dt){
  if(s.scene!=='walk'||!Number.isFinite(dt)||dt<=0||dt>.5)return '';
  s.minute=Math.min(1380,s.minute+dt/2);
  if(s.shift==='active'){
    if(s.minute>=1020){finish(s);return 'closed';}
    if(s.minute>=990&&s.warned!==s.day){s.warned=s.day;return 'soon';}
  }
  return '';
}
export function sleep(s){
  if(s.scene!=='walk'||s.zone!=='street')return false;
  finish(s);s.minute=Math.max(s.minute,1230);s.scene='recap';return true;
}
export function morning(s){
  if(s.scene!=='recap')return false;
  s.day++;s.minute=400;s.earned=false;s.shift='off';s.scene='walk';s.zone='street';s.pose=null;
  s.today={units:0,shipped:0};
  return true;
}
export const numberOf=s=>String(s.line.order).padStart(6,'0');
export function workGoal(s,inv){
  const f=s.facts,l=s.line;
  if(s.scene==='recap')return ['Fin de journée','Retrouve le bilan de ton service.'];
  if(s.shift==='closed'||s.minute>=1020){
    if(s.envelopes.some(e=>!e.collected))return ['Jour de paie','Récupère ton enveloppe à l’accueil.'];
    return ['Quartier libre','Explore la rue ou dors sous ta couette.'];
  }
  if(!s.contract){
    if(!f.welcome)return ['À deux pas de chez vous',s.zone==='street'?'Traverse le parking. Entre à l’accueil.':'Sonne au comptoir de Sylvie.'];
    return ['Entretien express',s.zone==='street'?'Retourne à l’accueil.':'Va voir Bernard au bureau.'];
  }
  const badge=inv.object('badge');
  if(!inv.carried(badge))return ['Visiteur 004',badge.place==='desk'?'Prends le badge sur le bureau.':'Retrouve ton badge ou parle à Sylvie.'];
  if(s.shift==='off')return ['Prise de poste','Présente ton badge à la pointeuse.'];
  if(!f.dressed)return ['Tenue de travail','Au vestiaire, prends ta tenue.'];
  if(!l.connected)return ['Hier elle marchait','Compare les deux postes et leurs arrivées.'];
  if(!l.incident&&!s.machines?.A?.state?.armed&&!s.machines?.A?.state?.estop)return ['Préparation','Consulte le pupitre A et prépare le poste.'];
  if(!l.incident)return ['Laisse, je connais le bouton','Recule d’un pas et regarde le bouton rouge de A.'];
  if(s.machines?.A?.state?.estop)return ['A à l’arrêt','Examine le bouton que Jo vient de toucher.'];
  if(!s.machines?.A?.state?.armed)return ['Poste A','Vérifie les commandes avant de repartir.'];
  if(l.stage==='gone')return ['Commande expédiée','Termine ton service à la pointeuse.'];
  if(l.pausedB||(!l.running&&['loading','truck'].includes(l.stage)))return ['Reprise au quai','Consulte le pupitre B avant de reprendre.'];
  if(['loading','truck'].includes(l.stage))return ['Expédition','Suis le lot jusqu’au départ du camion.'];
  if(l.units===1&&!l.running)return ['Première palette réussie','Reprends sur A ou termine à la pointeuse.'];
  if(l.units===2)return ['Au quai','Regarde l’état du pupitre B et du quai.'];
  if(l.running)return ['On palettise des palettes',l.passed?'Première palette réussie. Tu peux finir ton service.':'Suis la palette jusqu’au poste B.'];
  return ['Commande '+numberOf(s),'Lis le pupitre A et observe ses commandes.'];
}
