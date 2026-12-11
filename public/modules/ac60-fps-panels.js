import {mountPulpit} from './ac60-pulpit.js';
import {mountBoard} from './ac60-repair-board.js';
import {bindAc60CommandGestures} from './ac60-workshop-state.js';
import {distributionDeviceInfo} from './ac60-pilot-distribution.js';
import {mountMissionBinder,mountMissionCabinet,mountMissionMeter,pointLabel,valueLabel} from './ac60-mission-instruments.js';
import {missionDefinition} from './ac60-mission-palette.js';
import {mountInterventionReport} from './ac60-mission-report.js';
import {mountFpsTablet} from './ac60-fps-tablet.js';

const stations={
  classeur:'Classeur de schémas',armoire:'Armoire de câblage',etabli:'Établi de mesure',
  vat:'Vérificateur d’absence de tension',pupitre:'Pupitre AC60',q1:'Sectionneur Q1',
  tablette:'Tablette de maintenance',jo:'Parler à Jo',debrief:'Bilan de l’intervention',
  ralenti:'Ralenti de l’essai',outils:'Accès aux postes'
};
const shortcuts=['classeur','etabli','vat','armoire','pupitre','tablette','jo'];
const folioPins={FEED_OUT:'Q0.2.6:6',EJECT_OUT:'Q0.2.7:7',LI1:'U3:LI1',LI2:'U3:LI2',LI_COM:'U3:COM'};
function style(file){
  const href=new URL(file,import.meta.url).href;
  if(document.querySelector('link[href="'+href+'"]'))return;
  const link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link);
}
function button(target,label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;target.append(b);return b;
}

export function createFpsPanels(host,{mission,onPanelChange,onClose,onNewGame,onFinish,onJo,onTrainingMeter,notify:announce,getWorkOrder,saveWorkOrder}){
  for(const css of ['schema-ac60-mission.css','schema-ac60-strips.css','schema-full.css','schema-fps-panels.css','ac60-repair-board.css'])style('./'+css);
  host.classList.add('fps-panel-layer');host.hidden=true;
  host.innerHTML='<section class="fps-panel-card" role="dialog" aria-modal="true" aria-labelledby="fps-panel-title">'+
    '<header class="fps-panel-heading"><h2 id="fps-panel-title"></h2><button type="button" class="fps-panel-dismiss" data-fps-panel-close aria-label="Fermer et revenir dans l’atelier"><span aria-hidden="true">×</span> Fermer</button></header>'+
    '<div class="fps-panel-scroll"><div class="ms-post fps-panel-content"></div></div>'+
    '<div class="fps-panel-message" role="status" aria-live="polite"></div></section>';
  const query=s=>host.querySelector(s),heading=query('#fps-panel-title'),post=query('.ms-post');
  const card=query('.fps-panel-card'),scroll=query('.fps-panel-scroll'),message=query('.fps-panel-message');
  const closer=query('[data-fps-panel-close]'),state=mission.state;
  const kit={...state.meterContacts,pins:{},tool:'',detail:'original',value:null,selected:null};
  for(const color of ['red','black'])if(folioPins[kit[color]])kit.pins[color]=folioPins[kit[color]];
  const trail=[];
  let projectPulpit=null,active='',clean=null,refreshBody=null,replay=null,lastStage='',isClosed=false,nextTip='red';
  function readState(){return replay?state.trialFrames[replay.index].state:mission.simulation.state;}
  function feedback(txt){
    if(active)message.textContent=txt||'';
    else announce?.(txt);
  }
  function cleanup(){
    clean?.();clean=null;projectPulpit=null;refreshBody=null;replay=null;
    post.replaceChildren();message.replaceChildren();
  }
  function close(){
    if(!active)return;
    mission.setMeterContacts(kit.mode,kit.red,kit.black);
    cleanup();trail.length=0;active='';host.hidden=true;delete host.dataset.fpsPanel;
    onPanelChange?.('');onClose?.();
  }
  function requestJo(method,line){
    close();
    onJo?.(method,line);
  }
  function stationButton(target,id){
    const b=button(target,stations[id],()=>open(id));b.dataset.msStation=id;return b;
  }
  function instrument(kind){
    const meter=kind==='etabli';
    if(meter){
      post.innerHTML='<div data-ms-meter></div><div data-ms-isolation></div>';
      mountMissionMeter(query('[data-ms-meter]'),kit,mission.measure,feedback);
      if(onTrainingMeter)button(query('[data-ms-meter]'),'Panneau pédagogique · 7 prises',onTrainingMeter);
      mission.safety.render(query('[data-ms-isolation]'));
    }else{
      post.innerHTML='<p class="fps-panel-lead">VAT bipolaire · poste de commande 24 V CC du convoyeur.</p><div data-ms-isolation></div>';
      mission.safety.render(query('[data-ms-isolation]'));
    }
  }
  function controls(id){
    const guarded={
      get state(){return readState();},
      setControl(action,down){
        const r=mission.command(action,down);
        if(!r.ok||down)feedback(r.message);
        return r.ok;
      }
    };
    const group=document.createElement('div');group.className='ms-controls fps-panel-switches';
    const output=document.createElement('p');output.className='fps-panel-live';output.dataset.msPupStatus='';
    if(id==='q1'){
      const plate=document.createElement('section');plate.className='fps-q1-label';
      const title=document.createElement('h3');title.textContent=distributionDeviceInfo('Q1');
      const pins=document.createElement('p');pins.textContent='Amont · N, L1, L2, L3. Aval · N, T1, T2, T3.';
      plate.append(title,pins);post.append(plate,output,group);
      const folio=button(post,'Retrouver Q1 sur la distribution',()=>{
        state.folio=2;kit.selected={page:2,part:'Q1'};kit.tool='';mission.save();open('classeur');
      });folio.dataset.msQ1Folio='';
      const key=button(group,'Manœuvrer la poignée de Q1',()=>{});
      key.dataset.ac60Act='power';
    }else{
      post.append(group,output);
      projectPulpit=mountPulpit(group,{sim:mission.simulation},true);
    }
    const detents=[...group.querySelectorAll('[data-detent]')].map(b=>{
      const mode=b.dataset.detent;
      b.onclick=()=>{feedback(mission.command('s8-'+mode).message);refreshBody?.();};
      return [mode,b];
    });
    clean=bindAc60CommandGestures(group,()=>guarded,()=>refreshBody?.());
    refreshBody=()=>{
      const s=mission.simulation.state;
      for(const [mode,b] of detents)b.setAttribute('aria-pressed',String(s.driveSelector===mode));
      output.textContent=id==='q1'?'Poignée Q1 · '+(s.power?'fermée':'ouverte')+' · amont alimenté':
        s.phaseLabel+' · M1 '+(s.conveyor?'en rotation':'arrêté')+' · B5 '+(s.underSensor?'occupé':'libre');
      for(const b of group.querySelectorAll('[data-ac60-act]'))b.classList.toggle('fps-held',s.heldControls?.includes(b.dataset.ac60Act));
    };
    if(state.stage==='repare'&&id==='pupitre'){
      const b=button(post,'Rappeler Jo pour l’essai',()=>requestJo('test'));b.dataset.msAction='test';
    }
  }
  function speak(){
    post.innerHTML='<blockquote data-ms-dialogue></blockquote><div class="ms-actions"></div><details data-ms-hints><summary>Indices facultatifs</summary><ol></ol></details>';
    const actions=post.querySelector('.ms-actions'),hints=post.querySelector('[data-ms-hints]');
    if(state.stage==='diagnostic'){
      for(const line of missionDefinition.conversation)button(actions,line.question,()=>requestJo('talk',line)).dataset.msAction='talk';
      button(actions,'Montre-moi encore',()=>requestJo('demonstrate')).dataset.msAction='demonstrate';
      button(actions,'Prendre la main',()=>open('pupitre')).dataset.msAction='take';
    }else if(state.stage==='repare')button(actions,'Faire essayer Jo',()=>requestJo('test')).dataset.msAction='test';
    else if(state.stage==='reussi')stationButton(actions,'debrief');
    hints.hidden=state.rules?.hints===false||state.stage!=='diagnostic';
    const hintButton=button(hints,'Consulter un indice',()=>{feedback(mission.hint().message);refresh();});
    hintButton.dataset.msAction='hint';
    refreshBody=()=>{
      post.querySelector('[data-ms-dialogue]').textContent=state.dialogue;
      hints.querySelector('ol').replaceChildren(...state.hints.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
      hintButton.hidden=state.hints.length>=missionDefinition.hints.length;
    };
  }
  function replayPanel(){
    replay={index:0,carry:0,playing:true};
    post.innerHTML='<div class="ms-actions"><button type="button" data-ms-pause>Pause</button><button type="button" data-ms-live>Revenir au débrief</button></div><label>Instant enregistré<input type="range" min="0" step="1" value="0" data-ms-scrub></label><output data-ms-frame></output><div data-ms-replay-sheet></div>';
    const slider=post.querySelector('[data-ms-scrub]'),toggle=post.querySelector('[data-ms-pause]'),output=post.querySelector('[data-ms-frame]');
    slider.max=String(state.trialFrames.length-1);
    slider.oninput=()=>{replay.index=Number(slider.value);replay.playing=false;refreshBody();};
    toggle.onclick=()=>{
      if(replay.index>=state.trialFrames.length-1)replay.index=0;
      replay.playing=!replay.playing;refreshBody();
    };
    post.querySelector('[data-ms-live]').onclick=()=>open('debrief');
    clean=mountMissionBinder(post.querySelector('[data-ms-replay-sheet]'),{mission,kit,notify:feedback,readState,replay:true,splitTools:true});
    refreshBody=()=>{
      const s=readState();output.textContent='Instant '+(replay.index+1)+' / '+state.trialFrames.length+' · M1 '+(s.conveyor?'en rotation':'arrêté')+' · B5 '+(s.underSensor?'occupé':'libre');
      slider.value=replay.index;toggle.textContent=replay.playing?'Pause':'Lecture';
    };
  }
  function build(){
    cleanup();lastStage=state.stage;
    if(active==='classeur'){
      clean=mountMissionBinder(post,{mission,kit,notify:feedback,readState,splitTools:true});
      stationButton(post,'armoire');
    }else if(active==='armoire'){
      mountBoard(post,mission,feedback,open);
      stationButton(post,'q1');
    }else if(active==='etabli'||active==='vat')instrument(active);
    else if(active==='pupitre'||active==='q1'){controls(active); if(active==='q1'){const box=document.createElement('div');post.append(box);mission.safety.render(box);}}
    else if(active==='tablette')refreshBody=mountFpsTablet(post,{mission,notify:feedback,onNewGame,getWorkOrder,saveWorkOrder});
    else if(active==='jo')speak();
    else if(active==='ralenti')replayPanel();
    else if(active==='debrief'){
      mountInterventionReport(post,mission,()=>open('ralenti'));
      if(onFinish)button(post,'Terminer et revenir à l’accueil',onFinish);
    }
    else if(active==='outils'){
      const nav=document.createElement('nav');nav.className='fps-panel-shortcuts';nav.setAttribute('aria-label','Postes de formation');
      for(const id of shortcuts)stationButton(nav,id);
      if(onTrainingMeter)button(nav,'Panneau pédagogique · 7 prises',onTrainingMeter);
      if(state.stage==='reussi')stationButton(nav,'debrief');
      post.append(nav);
    }
    refreshBody?.();
    scroll.scrollTop=0;
  }
  function back(){
    if(active==='armoire'){
      const detail=post.querySelector('[data-op=back]');
      if(detail){detail.click();return;}
    }
    if(trail.length)open(trail.pop(),true);else close();
  }
  function open(id,returning=false){
    if(isClosed||!Object.hasOwn(stations,id))return false;
    if(id==='ralenti'&&!state.trialFrames.length||id==='debrief'&&state.stage!=='reussi')return false;
    if(!returning&&active&&active!==id)trail.push(active);
    active=id;host.hidden=false;host.dataset.fpsPanel=id;heading.textContent=stations[id];
    if(shortcuts.includes(id)&&id!=='vat')mission.station(id);
    build();onPanelChange?.(id);closer.focus({preventScroll:true});return true;
  }
  function refresh(){
    if(!active||isClosed)return;
    if(lastStage!==state.stage&&['jo','pupitre'].includes(active))build();else refreshBody?.();
  }
  function tick(dt){
    if(!replay?.playing||!Number.isFinite(dt)||dt<=0)return;
    replay.carry+=dt;
    if(replay.carry>=.36){
      replay.index=Math.min(state.trialFrames.length-1,replay.index+Math.floor(replay.carry/.36));replay.carry%=.36;
      if(replay.index>=state.trialFrames.length-1)replay.playing=false;refreshBody();
    }
  }
  function trap(event){
    if(event.key!=='Tab'||!active)return;
    const controls=[...card.querySelectorAll('button:not(:disabled),a[href],input,select,textarea,summary,[tabindex="0"]')].filter(el=>el.getClientRects().length);
    const focused=document.activeElement,first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&focused===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&focused===last){event.preventDefault();first?.focus();}
  }
  function startMeter(){nextTip='red';}
  function setRange(mode){
    if(['VDC','VAC','Ω'].includes(mode)){
      kit.mode=mode;
      kit.value=kit.red&&kit.black?mission.rememberReading(mode,kit.red,kit.black):null;
      mission.setMeterContacts(mode,kit.red,kit.black);
    }
  }
  function applyContact(id,color,physical){
    if(!missionDefinition.probeIds.includes(id)||!['red','black'].includes(color))
      return {ok:false,color,next:nextTip,value:null,message:'Point de mesure indisponible.'};
    kit[color]=id;
    if(folioPins[id])kit.pins[color]=folioPins[id];else delete kit.pins[color];
    nextTip=physical?(kit.black?'red':'black'):(color==='red'?'black':'red');
    kit.value=null;
    mission.setMeterContacts(kit.mode,kit.red,kit.black);
    if(kit.red&&kit.black){
      if(physical)kit.value=mission.rememberReading(kit.mode,kit.red,kit.black);
      else if(color==='black')kit.value=mission.measure(kit.mode,kit.red,kit.black);
      else kit.value=mission.readMeter(kit.mode,kit.red,kit.black);
    }
    kit.refreshPins?.();refresh();
    const message=kit.value?valueLabel(kit.value):'Pointe '+(color==='red'?'rouge':'noire')+' sur '+pointLabel(id)+'.';
    return {ok:!kit.value||['value','open'].includes(kit.value.status),color,next:nextTip,value:kit.value,message};
  }
  closer.onclick=close;card.addEventListener('keydown',trap);
  return {open,close,back,project:project=>projectPulpit?.(project),refresh,tick,startMeter,setRange,
    placeProbe:(id,color=nextTip)=>applyContact(id,color,true),
    measurePin:(id,color=nextTip)=>applyContact(id,color,false),
    get meter(){return kit;},get sceneState(){return readState();},get active(){return active;},
    destroy(){isClosed=true;cleanup();card.removeEventListener('keydown',trap);host.replaceChildren();host.hidden=true;active='';}};
}
