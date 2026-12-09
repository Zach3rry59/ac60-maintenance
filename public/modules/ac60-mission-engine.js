import {newBench} from './ac60-repair-board.js';
import {createSimulation} from './ac60-simulation.js';
import {AC60DiagnosticModel} from './ac60-electrical.js';
import {createMissionSafety} from './ac60-mission-safety.js';
import {missionDefinition as definition} from './ac60-mission-palette.js';
import {missionRules,rulesRecord} from './ac60-mission-rules.js';

const stations=new Set(['jo','classeur','armoire','etabli','pupitre','tablette']);
const stages=new Set(['diagnostic','repare','essai','reussi']);
const result=(ok,message)=>({ok,message});
const short=(text,limit=400)=>String(text||'').trim().slice(0,limit);
const probeNames={P24:'113',M0:'112',FEED_OUT:'Q0.2.6',EJECT_OUT:'Q0.2.7',LI1:'U3:LI1',LI2:'U3:LI2',LI_COM:'U3:COM',U_A1:'KM3:A1',U_A2:'KM3:A2'};
const ranges=['VDC','VAC','Ω'];
const usable=value=>value?.status==='value'&&Number.isFinite(value.value)||value?.status==='open';
export function readingLabel(row){
  const val=row.result.status==='open'?'OL':Number(row.result.value).toLocaleString('fr-FR')+' '+row.result.unit;
  const range={VDC:'V CC',VAC:'V CA','Ω':'Ω'}[row.mode];
  return 'Rouge '+probeNames[row.red]+' · noire '+probeNames[row.black]+' · '+val+' ('+range+')';
}
function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
function write(key,value){localStorage.setItem(key,JSON.stringify(value));}

export function createAc60Mission({profile='demo',pseudo='',rules:requestedRules,waitForJo=false,onChange,onWorkOrder}={}){
  const key='tsmi:mission:ac60-palette:v1:'+profile;
  const previous=read(key);
  let commandFeedback='';
  const simulation=createSimulation(undefined,event=>{commandFeedback=event.detail;});
  const resumed=previous?.version===1&&stages.has(previous.stage)&&simulation.restore(previous.machine);
  const rules=Object.freeze(missionRules(resumed?previous.rules:requestedRules));
  const recordKey=rulesRecord(key,rules),record=rules.score?read(recordKey):null;
  const initial=()=>({version:1,stage:'diagnostic',station:'jo',pseudo:short(pseudo,35),dialogue:definition.intro,
    rules,preparation:[],incident:rules.incident?'pending':'off',
    folio:10,hints:[],notes:[],hypotheses:[],measures:[],trial:[],trialFrames:[],wrong:0,score:null,breakdown:[],
    meterContacts:{mode:'VDC',red:'',black:''},probeMemory:[],
    best:Number.isFinite(record?.score)?record.score:null,autonomous:false,
    bench:newBench(),view:null,workOrder:{id:definition.order,title:definition.title,status:'inprogress'}});
  const state=initial();
  if(resumed){
    for(const k of ['stage','station','pseudo','dialogue','folio','wrong','score','autonomous'])
      if(previous[k]!=null)state[k]=previous[k];
    for(const k of ['hints','notes','hypotheses','measures','trial','trialFrames','breakdown'])
      if(Array.isArray(previous[k]))state[k]=previous[k].slice(0,150);
    if(!stations.has(state.station))state.station='jo';
    if(previous.view && typeof previous.view==='object')state.view=previous.view;
    if(previous.bench?.wire && previous.bench?.km)state.bench=previous.bench;
    else if(state.stage!=='diagnostic'){state.bench.wire.step=state.bench.km.step='done';}
    else if(!simulation.hiddenFaults().includes('up-coil') && !previous.safety?.next)simulation.setHiddenFaults([...simulation.hiddenFaults(),'up-coil']);
    const saved=previous.meterContacts;
    if(saved&&ranges.includes(saved.mode)&&['red','black'].every(t=>saved[t]===''||Object.hasOwn(probeNames,saved[t])))
      state.meterContacts={mode:saved.mode,red:saved.red,black:saved.black};
    if(Array.isArray(previous.probeMemory))state.probeMemory=previous.probeMemory.filter(row=>
      row&&typeof row.id==='string'&&ranges.includes(row.mode)&&Object.hasOwn(probeNames,row.red)&&Object.hasOwn(probeNames,row.black)&&usable(row.result)).slice(-30);
    state.preparation=definition.preparation.map(([id])=>id).filter(id=>previous.preparation?.includes?.(id));
    if(rules.incident&&['pending','signalled','cleared'].includes(previous.incident))state.incident=previous.incident;
    state.workOrder.status=state.stage==='reussi'?'done':'inprogress';
  }else{
    simulation.setHiddenFaults([definition.fault,'up-coil']);
    simulation.dispatch('reset');
    simulation.presentPallet();
  }
  let safety,lastOrder='',ready=false,elapsed=0,sampleElapsed=0,saving=true;
  function save(){
    if(!ready||!saving)return;
    write(key,{...state,machine:simulation.snapshot(),safety:safety.snapshot()});
    if(!rules.gmao)return;
    const order={...state.workOrder,description:[...state.notes,...state.hypotheses].join('\n'),
      observations:state.measures.map(m=>m.id?readingLabel(m)+(m.observation?' — '+m.observation:''):[m.red,m.black,m.result.value,m.result.unit].join(' ')).join('\n'),
      score:state.score};
    const serial=JSON.stringify(order);
    if(serial!==lastOrder){lastOrder=serial;onWorkOrder?.(order);}
  }
  function change(){if(ready){save();onChange?.(state);}}
  safety=createMissionSafety({simulation,saved:resumed?previous.safety:null,onChange:change});
  const guardAisle=simulation.guardCommands(action=>state.incident==='signalled'&&['feed','eject','up','down','cycle','step'].includes(action)?definition.interruption:'');
  ready=true;
  const prepared=()=>!rules.preparation||state.preparation.length===definition.preparation.length;
  function prepare(id){
    if(!rules.preparation||!definition.preparation.some(([ref])=>id===ref))return result(false,'Cette tâche ne fait pas partie du chantier.');
    if(!state.preparation.includes(id))state.preparation.push(id);
    change();return result(true,prepared()?'Chantier préparé. Les instruments sont disponibles.':'Préparation enregistrée sur la tablette.');
  }
  function clearAisle(){
    if(state.incident!=='signalled')return result(false,'Aucun passage de chariot signalé.');
    state.incident='cleared';state.dialogue='Le chariot est passé, l’allée est libre. J’attends ton autorisation pour l’essai.';
    change();return result(true,state.dialogue);
  }
  function command(action,pressed){
    if(!['s8-air','s8-electric','s8-hydraulic','feed','eject','stop','power','reset','estop','guard-left','guard-right','estop-left','estop-right'].includes(action))
      return result(false,'Cette commande est hors du périmètre de l’intervention.');
    commandFeedback='';
    const ok=pressed===undefined?simulation.dispatch(action):simulation.setControl(action,!!pressed,'pupitre-mission');
    change();return result(ok,!ok&&commandFeedback?commandFeedback:simulation.state.phaseLabel);
  }
  function demonstrate(){
    if(state.stage!=='diagnostic')return test();
    if(simulation.state.blockedCommand==='feed'&&!simulation.state.conveyor&&safety.canCommand('feed')){
      simulation.dispatch('stop');
    }
    const ok=simulation.dispatch('feed');
    state.dialogue=ok?definition.intro:'Je reprends l’essai dès que le pupitre est disponible et que la machine est réarmée.';
    change();return result(ok,state.dialogue);
  }
  function readMeter(mode,red,black){
    if(!['VDC','VAC','Ω'].includes(mode)||![red,black].every(p=>definition.probeIds.includes(p)))
      return {status:'unavailable',value:null,unit:''};
    if(!prepared())return {status:'preparation',value:null,unit:''};
    if(mode==='Ω'&&!safety.canRepair())return {status:'unsafe',value:null,unit:'Ω'};
    return AC60DiagnosticModel.measure(simulation.state,mode,red,black);
  }
  function measure(mode,red,black){
    const value=readMeter(mode,red,black);
    if(value.status==='value'||value.status==='open'){
      state.measures.push({mode,red,black,result:value,order:simulation.state.commandedConveyor,power:simulation.state.power});
      if(state.measures.length>100)state.measures.shift();
      change();
    }
    return value;
  }
  function setMeterContacts(mode,red,black){
    if(!ranges.includes(mode)||![red,black].every(id=>id===''||Object.hasOwn(probeNames,id)))return;
    const prev=state.meterContacts;
    if(prev.mode!==mode||prev.red!==red||prev.black!==black){state.meterContacts={mode,red,black};save();}
  }
  function rememberReading(mode,red,black){
    setMeterContacts(mode,red,black);
    const value=readMeter(mode,red,black);
    if(!usable(value))return value;
    const order=simulation.state.commandedConveyor,power=simulation.state.power;
    const id=[mode,red,black,value.status,value.value,value.unit,order,power].join('|');
    if(state.probeMemory.at(-1)?.id!==id){
      state.probeMemory=state.probeMemory.filter(row=>row.id!==id);
      state.probeMemory.push({id,mode,red,black,result:value,order,power});
      if(state.probeMemory.length>30)state.probeMemory.shift();
      change();
    }
    return value;
  }
  function recordReading(id,observation){
    const row=state.probeMemory.find(r=>r.id===id);
    if(!row)return result(false,'Aucun relevé sélectionné.');
    if(state.measures.some(r=>r.id===id))return result(false,'Ce relevé est déjà inscrit.');
    state.measures.push({...row,observation:short(observation)});
    if(state.measures.length>100)state.measures.shift();
    change();return result(true,'Mesure consignée dans '+state.workOrder.id+'.');
  }
  function entry(key,text){const value=short(text);if(!value)return result(false,'Saisis ton observation.');
    state[key].push(value);if(state[key].length>60)state[key].shift();change();return result(true,'Inscrit au carnet.');}
  function hint(){
    if(!rules.hints)return result(false,'Les indices de Jo sont désactivés pour cette partie.');
    if(state.hints.length===definition.hints.length)return result(false,'Tous les indices ont été consultés.');
    const next=definition.hints[state.hints.length];state.hints.push(next);change();return result(true,next);
  }
  function repair(wire){
    if(state.stage!=='diagnostic')return result(false,'La réparation est déjà enregistrée.');
    let response;
    const allowed=safety.repair(()=>{
      if(!prepared()){response=result(false,'Termine la préparation du chantier sur la tablette.');return false;}
      if(String(wire)!==definition.wire){
        state.wrong++;state.hypotheses.push('Liaison proposée pour réparation : '+short(wire,20));
        response=result(false,'Cette liaison est intacte. Reprends tes observations.');return false;
      }
      if(state.bench.wire.step!=='done'||state.bench.km.step!=='done'){response=result(false,'Termine le raccordement des deux pièces sur la platine.');return false;}
      if(simulation.hiddenFaults().includes(definition.fault)&&!simulation.repairFault(definition.fault)){response=result(false,'La réparation n’a pas abouti.');return false;}
      state.stage='repare';state.dialogue='Le raccordement est repris. Je reste à l’arrêt jusqu’à la remise en service et au nouvel essai.';
      response=result(true,state.dialogue);return true;
    });
    change();return response||allowed;
  }
  function test(){
    if(state.stage==='diagnostic')return demonstrate();
    if(state.stage==='essai'||state.stage==='reussi')return result(false,'L’essai de Jo est déjà enregistré.');
    if(!safety.canTest())return result(false,'Termine la remise en service et le réarmement par S5.');
    if(simulation.state.underSensor||simulation.state.conveyor)return result(false,'Pour observer l’essai de Jo, présente la palette à l’entrée et arrête le convoyeur.');
    if(state.incident==='pending'||state.incident==='signalled'){
      state.incident='signalled';state.dialogue=definition.interruption;
      change();return result(false,state.dialogue);
    }
    const before=simulation.snapshot();
    if(!simulation.dispatch('feed')||simulation.state.conveyor!=='feed')return result(false,'La machine ne répond pas à la demande d’amenée.');
    state.stage='essai';state.dialogue='Je redemande l’amenée. Regarde M1 et le détecteur B5.';
    state.trial=['Jo appuie sur Amener','M1 en rotation'];state.trialFrames=[before,simulation.snapshot()];sampleElapsed=0;
    change();return result(true,state.dialogue);
  }
  function finish(){
    state.stage='reussi';state.trial.push('B5 détecte la palette','M1 à l’arrêt');
    state.trialFrames.push(simulation.snapshot());state.dialogue=definition.success;
    const measured=(point,v)=>[...state.measures,...state.probeMemory].some(m=>m.mode==='VDC'&&m.power&&m.order==='feed'&&m.result.status==='value'&&
      ([m.red,m.black].includes(point)&&[m.red,m.black].some(x=>x==='M0'||x==='LI_COM'))&&Math.abs(Math.abs(m.result.value)-v)<.1);
    const spontaneous=!!safety.state.spontaneous;
    state.autonomous=spontaneous&&state.hints.length===0;
    state.breakdown=[
      {label:'Mesure de la sortie automate sous ordre',value:measured('FEED_OUT',24)?15:0,max:15},
      {label:'Mesure de l’entrée du variateur sous ordre',value:measured('LI1',0)?15:0,max:15},
      {label:'Mise en sécurité spontanée',value:spontaneous?20:0,max:20},
      {label:'Hypothèse ou observation consignée',value:state.notes.length||state.hypotheses.length||state.measures.some(m=>m.observation)?10:0,max:10},
      {label:'Diagnostic sans indice ni erreur de liaison',value:Math.max(0,15-5*state.hints.length-5*state.wrong),max:15},
      {label:'Réparation et essai de Jo jusqu’à B5',value:25,max:25}
    ];
    if(rules.score){
      state.score=state.breakdown.reduce((n,r)=>n+r.value,0);
      state.best=Math.max(state.best??0,state.score);write(recordKey,{score:state.best});
    }else state.breakdown=[];
    state.workOrder.status='done';change();
  }
  function tick(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(.25,dt);simulation.tick(dt);elapsed+=dt;
    if(state.stage==='essai'){
      sampleElapsed+=dt;
      if(sampleElapsed>=.18){state.trialFrames.push(simulation.snapshot());sampleElapsed=0;}
      if(simulation.state.underSensor&&!simulation.state.conveyor){finish();return;}
      if(!simulation.state.conveyor){state.stage='repare';state.dialogue='L’essai a été interrompu. Reprends la mise en service avant de me rappeler.';change();}
    }
    if(elapsed>=1){elapsed=0;save();}
  }
  if(!resumed&&!waitForJo)demonstrate();else save();
  return {state,simulation,safety,command,demonstrate,readMeter,measure,setMeterContacts,rememberReading,recordReading,hint,repair,test,tick,save,prepare,clearAisle,
    note:text=>entry('notes',text),hypothesis:text=>entry('hypotheses',text),
    setPseudo(v){state.pseudo=short(v,35);change();},
    station(id){if(stations.has(id)){state.station=id;change();}},
    reset(){saving=false;guardAisle();safety.destroy?.();localStorage.removeItem(key);},
    destroy(){save();ready=false;guardAisle();safety.destroy?.();}
  };
}
