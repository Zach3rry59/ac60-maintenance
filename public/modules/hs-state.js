import {beginCall,callGoal} from './hs-calls.js';
import {practiceGoal} from './hs-training.js';
import {canalGoal} from './hs-canal.js';
import {finalTask} from './hs-finale.js';
import {factoryKey,readJson} from './ac60-shift.js';
import {createInventory} from './ac60-inventory.js';
import {organizePack} from './hs-pack.js';
import {createWallet,post} from './hs-wallet.js';

import {migratePay,rate,sealPay} from './hs-pay.js';
import {normalizePersonal,hasBadge,acquirePhone,attachBadge} from './hs-personal.js';
import {prepareShelter,protectedBed,afterNight} from './hs-shelter-state.js';
import {createIntervention,safetyGoal} from './hs-intervention.js';
import {supplyMission,errandGoal} from './hs-errands-state.js';
import {normalizeNeeds,sleepNeeds} from './hs-needs.js';
import {prepareLine,arrival,closeLine,lineGoal} from './hs-delivery.js';
export {rate,paySummary,recordShipment} from './hs-pay.js';
export const key=factoryKey('formation')+':les-ateliers';
export const freeKey=key+':libre';
export const canalKey=key+':canal';
const slot=mode=>mode==='canal'?canalKey:mode==='free'?freeKey:key;
export const settingsKey=key+':options';
export const options=()=>({voice:.72,ambient:.4,sensitivity:1,quality:'auto',subtitles:true,
  reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,
  large:false,phone:'KeyT',interact:'KeyE',inventory:'KeyI',...readJson(settingsKey,{})});

export const freshLine=(order=1,shipped=0)=>({
  order,shipped,units:0,stage:'idle',progress:0,plug:+(order>1),jo:0,incident:order>1,
  connected:order>1,running:false,stock:[],carrier:null,load:[],received:false
});
export function newGame(){
  return {version:2,seed:Math.floor(Math.random()*4294967296),day:1,minute:400,zone:'street',scene:'intro',pose:null,shift:'off',earned:false,
    contract:null,facts:{},envelopes:[],wallet:createWallet(),line:freshLine(),
    jobs:{jo:'off',bernard:'off'},home:{tarp:false,floor:false,hygiene:0},recycler:{pending:0,coins:0},
    messages:[],contacts:[],pinned:'work',equipment:{},events:[],today:{units:0,shipped:0}};
}
// Même atelier et mêmes exemplaires que la carrière, à la prise de poste.
export function newFreeGame(fault=false){
  const s=newGame();
  Object.assign(s,{mode:'free',zone:'plant',scene:'walk',minute:480});
  if(fault!==true)Object.assign(s.line,{connected:true,plug:1,incident:true});
  const inv=equipment(s);
  signContract(s,inv,'Alex');
  attachBadge(s,inv);
  acquirePhone(s,inv);
  s.facts.dressed=true;
  clockIn(s,inv);
  s.messages=[];
  const h=s.safety;
  h.loan=true;
  h.inspection=fault!==true;h.started=true;
  if(fault?.call)beginCall(s,fault.call);
  for(const item of h.kit){
    if(item.place==='casier 004')item.place=item.kind==='case'?'dos':'coffret';
  }
  return s;
}
export function equipment(s){
  const inv=createInventory(s.equipment,{initial:[],issue:false});
  if(!s.facts.issued){
    s.facts.issued=true;
    inv.kit.slots.fill('');
    for(const [id,kind,place,ref] of [
      ['poster','paper','wind','Affiche de recrutement'],['phone','phone','home','Téléphone fêlé'],
      ['badge','badge','office','004 · Visiteur'],['copy','paper','office','Contrat 004'],
      ['sign','sign','beam','Pancarte du quai'],['document/1','book','rackA','A · AC60 KE50 · rév. G'],
      ['document/2','book','rackB','B · AC60 KE50 · rév. G · complément quai']
    ])inv.add(id,kind,place,ref);
  }
  migratePay(s);
  prepareLine(s);
  normalizePersonal(s,inv);
  normalizeNeeds(s);
  prepareShelter(s,inv);
  createIntervention(s);
  if(s.version===1){
    // Identical saves get the same weather, residents and incident sequence.
    s.seed??=((s.contract?.name||'004')+s.day).split('').reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
    if(s.scene==='intro'&&s.facts.phone){
      s.scene='walk';
      const poster=inv.object('poster');
      if(poster?.place==='wind')inv.move(poster,inv.at('main')?'ceinture':'main');
    }
    s.version=2;
  }
  return organizePack(s,inv);
}
export function loadGame(mode){
  const free=mode==='free';
  const s=readJson(slot(mode),null);
  if((mode==='canal')!==(s?.mode==='canal'))return null;
  if((s?.mode==='free')!==free)return null;
  return [1,2].includes(s?.version)&&s.equipment&&s.wallet&&s.line&&s.facts&&Array.isArray(s.envelopes)?s:null;
}
export function saveGame(s){
  try{localStorage.setItem(slot(s.mode),JSON.stringify(s));return true;}catch{return false;}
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
  if(s.scene!=='walk'||!s.contract||!hasBadge(s)||s.shift!=='off'||s.minute>=1020)return false;
  s.shift='active';s.minute=Math.max(420,s.minute);
  if(s.payroll.legacyDay!==undefined&&s.payroll.legacyDay<s.day)s.contract.rate=rate;
  arrival(s);
  return true;
}
export function work(s,id){
  if(!inService(s)||!s.contract||s.facts[id])return false;
  s.facts[id]=s.day;
  s.earned=true;s.events.push({id,day:s.day,minute:s.minute});
  return true;
}
export function finish(s){
  if(s.mode==='free')return false;
  if(s.shift!=='active')return false;
  s.shift='closed';s.minute=Math.max(s.minute,1020);
  if(s.day===1)s.facts.firstDeparture=true;
  closeLine(s);
  sealPay(s);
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
  if(s.mode==='free')return false;
  if(s.scene!=='walk'||s.zone!=='street')return false;
  finish(s);s.minute=Math.max(s.minute,1230);s.scene='recap';return true;
}
export function morning(s){
  if(s.scene!=='recap')return false;
  sleepNeeds(s,protectedBed(s));afterNight(s);
  s.day++;s.minute=400;s.earned=false;s.shift='off';s.scene='walk';s.zone='street';s.pose=null;
  s.today={units:0,shipped:0};
  return true;
}
export const numberOf=s=>String(s.line.order).padStart(6,'0');
export function workGoal(s,inv){
  if(s.canal){const g=canalGoal(s);return [g.title,g.text];}
  if(s.finale)return finalTask(s)?.slice(1)||[s.finale.stage==='end'?'Fin du prologue':'Le dernier matin','Ligne 4 · Le Canal'];
  if(s.mode==='free'&&s.safety?.complete){
    const call=callGoal(s);if(call)return call;
    if(s.zone==='street')return ['Jeu libre','Explore le quartier ou retourne à l’usine.'];
    const l=s.line;
    if(!l.connected||l.isolatedA||l.connectedB===false||l.isolatedB||l.jam||l.fallen.length||l.pickup||l.pausedB||l.runB&&!l.runA||l.runA&&!l.runB){
      const goal=lineGoal(s,inv);
      if(goal)return [goal.title,goal.text];
    }
    if(l.running)return ['Production · '+l.output.length+' / 9','Pile A · '+l.stackA.length+' / 4     Support B · '+l.load.length+' / 2'];
    return ['Jeu libre',l.output?.length?'T pour appeler Sylvie ou pupitre A pour une autre livraison.':'V → Poste A pour lancer la ligne. O ouvre la trousse.'];
  }
  const f=s.facts;
  if(s.scene==='recap')return ['Fin de journée','Retrouve le bilan de ton service.'];
  if(supplyMission(s)){
    const supply=errandGoal(s,inv,'jo');
    if(supply)return supply;
  }
  const assist=practiceGoal(s,inv)||safetyGoal(s,inv);
  if(assist)return [assist.title,assist.text];
  if(s.shift==='closed'||s.minute>=1020){
    if(s.envelopes.some(e=>!e.collected))return ['Jour de paie','Récupère ton enveloppe à l’accueil.'];
    return ['Quartier libre','Explore la rue ou dors sous ta couette.'];
  }
  if(!s.contract){
    if(!f.welcome)return ['À deux pas de chez vous',s.zone==='street'?'Traverse le parking. Entre à l’accueil.':'Sonne au comptoir de Sylvie.'];
    return ['Entretien express',s.zone==='street'?'Retourne à l’accueil.':'Va voir Bernard au bureau.'];
  }
  const badge=inv.object('badge');
  if(!hasBadge(s))return ['Visiteur 004',badge.place==='desk'?'Prends le badge sur le bureau.':'Retrouve ton badge ou parle à Sylvie.'];
  if(s.shift==='off')return ['Prise de poste','Présente ton badge à la pointeuse.'];
  if(!f.dressed)return ['Tenue de travail','Au vestiaire, prends ta tenue.'];
  const goal=lineGoal(s,inv);
  return goal?[goal.title,goal.text]:['Commande '+numberOf(s),'Observe la ligne et le quai.'];
}
