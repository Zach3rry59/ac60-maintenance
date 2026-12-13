import {fusePending} from './hs-fuse-shift.js';
import {handCount} from './hs-delivery.js';
import {hasBadge} from './hs-personal.js';

// A gesture is bound to the target seen on press. A moving target can cancel it,
// but cannot turn it into consumption of the item underneath.
export function actionFor(s,inv,target,guiding=false){
  if(guiding)return {kind:'cancel',label:'Interrompre le trajet'};
  const held=inv.at('main'),load=handCount(s);
  if(!target||target.hidden){
    if(load)return {kind:'place',label:'Poser la charge'};
    if(s.safety?.held==='tester')return {kind:'self',label:'VAT · Autotest'};
    if(s.safety?.held==='meter')return {kind:'read',label:'Multimètre · Tourner le sélecteur'};
    if(!held)return {kind:'none',label:''};
    const label=['order','parcel'].includes(held.kind)?'Ouvrir le carton':held.kind==='book'?'Consulter '+held.ref:held.kind==='paper'?'Lire '+held.ref:
      held.kind==='sign'?'Poser la pancarte':'Utiliser · '+held.ref;
    return {kind:held.kind==='sign'?'place':'item',label,held:held.id};
  }
  const {id}=target;
  const action={kind:target.item?'pick':'use',id,label:target.label,target};
  if(s.safety?.loan&&s.safety.held&&(/^(inbound|palletStock|inletA|baseRack|fallenA|rack[AB]|wrap|floorLoad\/|sign|hanger|coffee|cupboard)/.test(id)))
    return {kind:'blocked',label:'Range ton outil · clic droit ou O'};
  if(id==='clock'){
    if(s.shift==='active'){
      action.hold=.62;action.label='Maintenir · Finir le service';
    }else if(!s.contract)action.label='Consulter la pointeuse';
    else if(!hasBadge(s))action.label='Badge requis · bureau';
    else if(s.shift==='off'&&s.minute<1020)action.label='Pointer · VISITEUR 004';
    else action.label='Consulter la paie';
  }
  if(id==='jo'&&held?.kind==='beer')action.label='Offrir la bière à Jo';
  if(id==='cupboard'){
    action.label=s.mode==='free'?s.facts.closet?'Fermer le magasin':'Ouvrir le magasin':s.canal?s.canal.site==='froid'?'Magasin · F–09':'Magasin du site':fusePending(s)?'Prendre un fusible Q2':s.facts.joFuses&&!s.facts.fusesStored?
      s.jobs.jo==='paid'?'Ranger les fusibles Q2':s.jobs.jo==='accepted'?'Magasin · rayon Q2 vide':'Vérifier le stock de fusibles':
      s.facts.closet?'Magasin central · étagère':'Tirer la poignée';
  }
  if(id==='inbound'&&load<2)action.stack=true;
  if(load&&(target.item||/^(rack[AB]|sign|hanger|wrap|parcel|cupboard|plugA|socketA|bed|roof|wc|sink|coffee|badge)$/.test(id))){
    return {kind:'blocked',label:'Mains occupées · X pour poser'};
  }
  if(held&&/^(inbound|palletStock|momoYard|wrap|floorLoad\/)/.test(id)){
    return {kind:'blocked',label:'Range '+held.ref+' · clic droit ou I'};
  }
  return action;
}

export function createGesture({resolve,execute,cancel}){
  let press=null;
  function end(key,interrupted=false){
    if(!press||key&&press.key!==key)return;
    const old=press;press=null;
    if(old.action.hold&&!old.done&&!interrupted)cancel();
  }
  function begin(key,repeat=false){
    if(press||repeat)return;
    const action=resolve();
    press={action,key,time:0,done:false};
    if(!action.hold)execute(action);
  }
  function tick(dt){
    if(!press||press.done)return;
    const a=press.action;
    if(!a.hold&&!a.stack)return;
    const current=resolve();
    if(current.id!==a.id||current.kind!==a.kind||current.hold!==a.hold)return end();
    press.time+=dt;
    if(press.time>=(a.hold||.45)){
      press.done=true;
      if(a.hold||current.stack)execute(current);
    }
  }
  return {begin,end,tick,get progress(){return press?.action.hold&&!press.done?press.time/press.action.hold:0;}};
}
