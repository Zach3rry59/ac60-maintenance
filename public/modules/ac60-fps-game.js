import {mountInduction} from './ac60-induction.js';
import {consoleDistance} from './ac60-pulpit.js';
import {bindBack} from './ac60-play-input.js';
import {blendCamera} from './ac60-camera.js';
import {factoryKey,readJson,shiftSummary} from './ac60-shift.js';
import {mountFactory} from './ac60-factory-view.js';
import {createAc60Mission} from './ac60-mission-engine.js';
import {createFpsRenderer} from './ac60-fps-renderer.js';
import {createFpsControls} from './ac60-fps-controls.js';
import {buildPlayer,animatePlayer,chaseCamera} from './ac60-fps-player.js';
import {buildFpsRoom,updateFpsRoom,fpsRoom,roomSigns,probeStations,probeCamera,pupitreCamera,
  interventionTargets,physicalTerminals,interventionCamera,openCabinetDoorTarget} from './ac60-fps-room.js';
import {buildFpsJo,animateFpsJo,createJoEncounter,mountJoBubble,JO} from './ac60-fps-jo.js';
import {createFpsPanels} from './ac60-fps-panels.js';
import {createProbeFocus} from './ac60-fps-probing.js';

const meterDrawSeconds=.58;
const exteriorControls=new Set(['feed','pupitre','q1','s5','s8']);
const componentTargets=new Set(['meter-plc','meter-drive']);
const aspectOf=canvas=>canvas.clientWidth/Math.max(1,canvas.clientHeight);



const tools=['Main','Multimètre','VAT','Tablette'];
const paths={
  hand:'M7 12V6a1.4 1.4 0 0 1 2.8 0v5-7a1.4 1.4 0 0 1 2.8 0v7-6a1.4 1.4 0 0 1 2.8 0v6-4a1.4 1.4 0 0 1 2.8 0v8c0 3-2.2 6-5.8 6h-1c-1.6 0-3.1-.9-4-2.2L3.8 13a1.5 1.5 0 0 1 2.4-1.7L8 13.5',
  meter:'M7 3h10v15H7z M9 6h6v3H9z M14.4 13a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0 M9 18v2a1.5 1.5 0 0 1-3 0v-3 M15 18v2a1.5 1.5 0 0 0 3 0v-3',
  vat:'m5 3 2 4 M7 7l2-1 4 9-3 1z M16 2l1 5 M16 7l2-.5 2 9-3 .7z M11.5 16c1.7 6.4 8.7 6 7.1.3',
  tablet:'M5 3h14v18H5z M8 6h8v11H8z M11 19h2',
  play:'m9 5 10 7-10 7z',pause:'M8 5v14 M16 5v14',back:'m13 5-7 7 7 7 M6 12h14',
  target:'m12 3 7 9-7 9-7-9z M12 9v4 M12 16h.01',close:'m6 6 12 12 M18 6 6 18',
  case:'M3 9h18v11H3z M8 9V6h8v3 M3 13h18 M10 13v2h4v-2'
};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const icons=['hand','meter','vat','tablet'];
const actions={s8:'Régler le sélecteur S8',jo:'Parler à Jo',feed:'Appuyer sur Amener',pupitre:'Utiliser le pupitre',q1:'Inspecter Q1',s5:'Appuyer sur S5',armoire:'Ouvrir l’armoire',classeur:'Ouvrir le classeur',etabli:'Prendre les instruments',tablette:'Prendre la tablette'};
function style(name){
  const href=new URL(name,import.meta.url).href;if(document.querySelector('link[href="'+href+'"]'))return;
  const el=document.createElement('link');el.rel='stylesheet';el.href=href;document.head.append(el);
}
function markup(){
  return `<article data-fps-game data-mode="menu" class="fp-game" aria-label="Simulation de maintenance AC60">
    <canvas class="fp-screen" data-fps-canvas tabindex="0" aria-label="Atelier en trois dimensions"></canvas>
    <div class="fp-corners" aria-hidden="true"></div>
    <div class="fp-mast"><span class="fp-logomark" aria-hidden="true"><i></i><i></i><i></i></span><b>Atelier <strong>TSMI</strong></b><span>AC60 · Maintenance</span></div>
    <div class="fp-titlecard" data-fps-title><div class="fp-titlecopy"><p class="fp-eyebrow"><i></i> Multitec · KE50</p><h1>Prise de<br><em>poste.</em></h1>
    <p>Deux machines. Une panne. Jo a déjà sa petite idée.</p>
    <a class="fp-primary shift-play" href="?parcours=voisine">${icon('play')}<span>C’est celle d’à côté</span></a>
    <button class="fp-secondary" type="button" data-fps-play><span>La palette refuse d’entrer</span></button>
    <button type="button" class="fp-secondary" data-fps-factory>Quart personnalisé</button>
    <a class="fp-return" href="#home">${icon('back')} Atelier TSMI</a></div></div>
    <div class="fp-hud" data-fps-hud hidden>
      <div class="fp-objective">${icon('target')}<div><small>Objectif</small><span data-fps-objective></span></div></div>
      <div class="fp-topactions"><button type="button" class="fp-tools-plan" data-fps-schema aria-label="Ouvrir le classeur de schémas (C)"><kbd>C</kbd> Schémas</button><button type="button" data-fps-tools title="Outils de formation (Tab)" aria-label="Outils de formation">${icon('case')}</button><button type="button" data-fps-pause title="Pause (Échap)" aria-label="Pause">${icon('pause')}</button></div>
      <span class="fp-marker" data-fps-marker hidden>Jo</span><div class="fp-aim" aria-hidden="true"></div>
      <div class="fp-invite" data-fps-invite hidden><kbd>E</kbd><span></span></div>
      <div class="fp-slots" aria-label="Équipement">${tools.map((label,i)=>`<button type="button" title="${label} (${i+1})" aria-label="${label}" data-fps-slot="${i+1}"><small>${i+1}</small>${icon(icons[i])}<span>${label}</span></button>`).join('')}</div>
      <div data-fps-stick class="fp-stick" aria-hidden="true"><span></span></div><button type="button" data-fps-use aria-label="Interagir" class="fp-touch-use">E</button>
      <p class="fp-walkhelp" data-fps-help><kbd>ZQSD</kbd> / <kbd>WASD</kbd> Marcher <b>·</b> Souris Regarder</p>
    </div>
    <div class="fp-bubbles" data-fps-bubbles></div>
    <div data-fps-probe-focus hidden></div>
    <div data-fps-panel></div><div class="fp-pause" data-fps-pausemenu hidden><div><p class="fp-eyebrow">Multitec</p><h2>En pause</h2><button class="fp-primary" type="button" data-fps-resume>${icon('play')} Reprendre</button><button class="fp-secondary" type="button" data-fps-open-tools>Outils de formation</button><a href="#home">Revenir à l’atelier</a></div></div>
    <p class="fp-status" data-fps-notice role="status" hidden></p>
  </article>`;
}

export function mountAc60Mission(host,options={}){
  for(const name of ['schema-full.css','multitec-wiring.css','schema-fps-panels.css','ac60-v2.css','schema-ac60-mission.css','ac60-fps-game.css','schema-ac60-fps-jo.css','ac60-fps-probing.css','ac60-factory.css','ac60-immersive.css','ac60-binder.css','ac60-game.css','ac60-contact-controls.css'])style(name);
  if(options.startTitle){
    let mounted=mountInduction(host,options,(id,lesson)=>{
      if(id==='lesson'){
        mounted=mountFactory(host,{...options,lesson,leave(){
          mounted();history.replaceState(null,'',location.pathname);
          mounted=mountAc60Mission(host,options);
        }});
        return;
      }
      mounted=mountAc60Mission(host,{...options,startTitle:false,returnToTitle:true});
      host.querySelector('[data-fps-'+id+']').click();
    });
    return ()=>mounted?.();
  }
  host.innerHTML=markup();
  const root=host.firstElementChild,q=s=>root.querySelector(s),by=s=>q('[data-fps-'+s+']');
  const lastShift=shiftSummary(readJson(factoryKey(options.profile),null));
  if(lastShift){const summary=document.createElement('small');summary.className='v2-resume';summary.textContent=lastShift;by('factory').after(summary);}
  const canvas=by('canvas'),hud=by('hud'),bubbleHost=by('bubbles');
  const world={...fpsRoom};
  const insideTargets=[...fpsRoom.targets.filter(t=>!exteriorControls.has(t.id)),...interventionTargets,openCabinetDoorTarget];
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let mode='menu',controls,panels,mission,renderer,encounter,bubble,probeFocus,restart,disposed=false,raf=0;
  let slot=1,walkingTool=1,met=false,cabinetOpen=false,aim=null,noticeTime=0,helpTime=0;
  let meterDraw=0,pendingFocus=null,probeView=null,lastCamera=null,transition=null;
  let openingTraining=false;
  let movement=0,gait=0,holdFeed=false,opened=false,refreshPending=false,dirtyAim=true;
  let lastTime=0,lastPaint=0,previousStage='',prevPose=null;
  const hooks=new AbortController(),on=(el,event,handler,settings)=>el.addEventListener(event,handler,{...settings,signal:hooks.signal});
  const show=(el,yes)=>{if(el.hidden===yes)el.hidden=!yes;};
  function notice(message){
    if(!message)return;by('notice').textContent=message;show(by('notice'),true);noticeTime=4.8;
  }
  function remember(){
    if(!mission||disposed||!controls||!opened)return;
    mission.state.view={camera:controls.snapshot(),met,cabinetOpen,tool:walkingTool};
  }
  function save(){remember();mission?.save();}
  function setMode(next){
    mode=next;root.dataset.mode=next;const playing=next==='play';
    show(by('title'),next==='menu');show(by('pausemenu'),next==='pause');show(hud,playing);
    show(bubbleHost,playing);show(by('notice'),noticeTime>0&&next!=='menu');
    dirtyAim=true;
    if(!playing)pendingFocus=null;
  }
  function setSlot(n){
    slot=n;root.querySelectorAll('[data-fps-slot]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===slot-1)));
    if(n===1||n===2)walkingTool=n;
    root.dataset.tool=String(n);
  }
  function setCabinet(open){
    cabinetOpen=open;world.targets=open?insideTargets:fpsRoom.targets;
    dirtyAim=true;
  }
  function walk(lock=true){
    if(disposed)return;opened=true;setMode('play');controls.resume({lock});save();
  }
  function openPanel(id){if(mode==='menu')return;panels.open(id);}
  function easeView(){
    transition=lastCamera&&!reducedMotion.matches?{from:{...lastCamera},elapsed:0}:null;
  }
  function enterProbe(kind,target){
    controls.suspend();
    const training=kind==='training';
    probeView={training,focusId:training?'':target==='meter-drive'?'LI1':'FEED_OUT',opened:false};
    setSlot(2);meterDraw=1;easeView();setMode('meter');
    root.dataset.meterView=kind;noticeTime=0;show(by('notice'),false);
    save();
  }
  function leaveProbe(){
    if(mode!=='meter')return;
    probeFocus.close();probeView=null;delete root.dataset.meterView;
    easeView();walk();
  }
  function measureHere(target){
    if(!cabinetOpen||!componentTargets.has(target?.id))return;
    if(meterDraw<1){pendingFocus=target.id;return;}
    enterProbe('components',target.id);
  }
  function stow(){if(mode==='meter')leaveProbe();else if(panels.active)panels.back();}
  function equip(n){
    if(mode!=='play')return;
    pendingFocus=null;
    if(n===2&&slot!==2)meterDraw=0;
    setSlot(n);
    if(n===4){openPanel('tablette');return;}
    if(n===3){openPanel('etabli');return;}
    if(n===2)measureHere(controls.aim());
    dirtyAim=true;save();
  }
  function pause(){if(mode!=='play')return;save();controls.suspend();setMode('pause');by('resume').focus();}
  function useJo(){
    if(encounter.busy){if(bubble.visible){bubble.skip();encounter.skip();}return;}
    if(!met||mission.state.stage==='repare'){startGesture();return;}
    openPanel(mission.state.stage==='reussi'?'debrief':'jo');
  }
  function startGesture(){bubble.skip();if(encounter.start()){met=true;dirtyAim=true;remember();}}
  function use(target){
    if(mode!=='play'||!target)return;
    if(componentTargets.has(target.id)){
      if(slot===2)measureHere(target);
      else{
        openPanel('armoire');
      }
      return;
    }
    switch(target.id){
      case 'sortie':
        save();controls.suspend();
        if(mission.state.stage==='reussi')openPanel('debrief');
        else {setMode('menu');notice('Mission sauvegardée. Tu peux reprendre ton quart depuis Jouer.');}
        break;
      case 'jo':useJo();break;
      case 'feed':case 's5':{
        const key=target.id==='feed'?'feed':'reset';holdFeed=key==='feed';
        const r=mission.command(key,true);if(!r.ok)notice(r.message);break;
      }
      case 's8':openPanel('pupitre');break;
      case 'armoire':
        setCabinet(true);save();
        if(slot===2)notice('Armoire ouverte. Vise le module de sorties ou le variateur.');
        else openPanel('armoire');
        break;
      case 'cabinet-door':setCabinet(false);save();break;
      default:if(Object.hasOwn(actions,target.id))openPanel(target.id);
    }
  }
  function release(target){if(target?.id==='feed'||target?.id==='s5'){holdFeed=false;mission.command(target.id==='feed'?'feed':'reset',false);}}
  function onPanelChange(id){
    if(!id)return;
    controls.suspend();if(id==='armoire')setCabinet(true);
    if(id==='pupitre'){setCabinet(false);easeView();}
    if(id==='tablette')setSlot(4);
    setMode('panel');root.dataset.post=id;save();
  }
  function closePanel(){
    if(disposed)return;delete root.dataset.post;
    if(openingTraining)return;
    if(slot===4||slot===3)setSlot(walkingTool);
    walk();
  }
  function newGame(rules){
    const pseudo=mission.state.pseudo;mission.reset();dispose();
    restart=mountAc60Mission(host,{...options,pseudo,rules});
  }
  function refresh(){
    if(disposed||!mission||!controls)return;
    const state=mission.state;
    let task='Rejoindre Jo au pupitre';
    if(met)task=state.stage==='diagnostic'?'Trouver pourquoi la palette reste immobile':state.stage==='repare'?'Remettre en service et rappeler Jo':state.stage==='essai'?'Observer l’essai de Jo':'Rejoindre la porte de sortie pour le bilan';
    if(mission.safety.canRepair() && state.stage==='diagnostic')task='Intervenir sur la platine de l’armoire';
    if(by('objective').textContent!==task)by('objective').textContent=task;
    panels?.refresh();
    if(previousStage!==state.stage){previousStage=state.stage;dirtyAim=true;}
  }
  function notifyChange(){
    if(refreshPending||disposed)return;refreshPending=true;queueMicrotask(()=>{refreshPending=false;refresh();});
  }
  mission=createAc60Mission({...options,waitForJo:true,onChange:notifyChange});
  const view=mission.state.view;
  met=view?.met===true||(!view&&mission.state.stage!=='diagnostic');setCabinet(view?.cabinetOpen===true);
  bubble=mountJoBubble(bubbleHost,{onSkip:()=>encounter.skip()});
  encounter=createJoEncounter({
    onPress:()=>mission.state.stage==='diagnostic'?mission.demonstrate():mission.test(),
    onPhase:()=>{dirtyAim=true;},
    onLine:(text,kind)=>{bubble.say(text,kind);dirtyAim=true;notifyChange();}
  });
  let anchor=JO.bubble;
  renderer=createFpsRenderer(canvas,{signs:roomSigns,
    buildWorld(g){buildFpsRoom(g);buildFpsJo(g);buildPlayer(g);},
    animate(parts,frame,camera,state){updateFpsRoom(parts,state,frame);anchor=animateFpsJo(parts,frame.jo)||JO.bubble;animatePlayer(parts,frame);}
  });
  controls=createFpsControls({surface:canvas,stick:by('stick'),stickKnob:by('stick').firstElementChild,world,
    getAimCamera:pose=>chaseCamera(pose,fpsRoom,canvas.clientWidth/Math.max(1,canvas.clientHeight)),
    getTool:()=>slot,
    onUse:use,onRelease:release,onPause:pause,onTool:equip,onAim:next=>{aim=next;dirtyAim=true;}
  });
  if(view?.camera)controls.restore(view.camera);
  panels=createFpsPanels(by('panel'),{...options,mission,onClose:closePanel,onPanelChange,onNewGame:newGame,
    onFinish(){
      save();openingTraining=true;panels.close();openingTraining=false;controls.suspend();setMode('menu');by('play').focus();
    },
    onTrainingMeter(){
      openingTraining=true;panels.close();openingTraining=false;enterProbe('training');
    },
    onJo(method,question){
      if(method==='talk'&&question){bubble.say(typeof question==='string'?question:question.reply,'talk');return;}
      startGesture();
    },notify:notice
  });
  setSlot(view?.tool===2?2:1);
  meterDraw=walkingTool===2?1:0;
  if(view?.camera)by('play').querySelector('span').textContent='Reprendre';
  probeFocus=createProbeFocus(by('probe-focus'),{
    onMeasure:(id,color)=>panels.placeProbe(id,color),
    onExit:leaveProbe,
    onRange:mode=>panels.setRange(mode),
    readMeter(){
      const {mode,red,black}=panels.meter;
      return {mode,red,black,value:red&&black?mission.readMeter(mode,red,black):null};
    }
  });
  function place(el,p){if(!p?.visible){el.hidden=true;return;}el.hidden=false;el.style.left=p.x+'px';el.style.top=p.y+'px';}
  function updateAim(){
    if(!dirtyAim)return;dirtyAim=false;
    root.dataset.aim=aim?.id||'';
    let text=actions[aim?.id];
    if(componentTargets.has(aim?.id))text=slot===2?'Mesurer':'Examiner la platine';
    if(aim?.id==='sortie')text=mission.state.stage==='reussi'?'Terminer et consulter le bilan':'Sortir et sauvegarder';
    if(aim?.id==='cabinet-door')text='Refermer l’armoire';
    if(aim?.id==='armoire'&&cabinetOpen)text='Examiner le câblage';
    if(aim?.id==='jo'&&mission.state.stage==='reussi')text='Voir le débrief';
    if(aim?.id==='jo'&&encounter.busy)text=bubble.visible?'Passer la réplique':'';
    show(by('invite'),!!text);if(text)by('invite').querySelector('span').textContent=text;
    by('use').disabled=!text;
  }
  function render(now){
    if(disposed)return;
    const dt=lastTime?Math.min(.1,(now-lastTime)/1000):0;lastTime=now;
    if(!document.hidden){
      if(mode==='play'){
        controls.update(dt);
        if(slot===2)meterDraw=Math.min(1,meterDraw+dt/meterDrawSeconds);
        if(pendingFocus!==null){
          if(aim?.id!==pendingFocus)pendingFocus=null;
          else if(meterDraw===1)measureHere(aim);
        }
      }
      const active=mode!=='menu'&&mode!=='pause';
      if(active){remember();mission.tick(dt);panels.tick(dt);bubble.tick(dt);}
      const pose=controls.pose,state=panels.sceneState||mission.simulation.state;
      const moving=prevPose&&dt?Math.min(1,Math.hypot(pose.x-prevPose.x,pose.z-prevPose.z)/(dt*2.35)):0;
      movement+=(moving-movement)*(1-Math.exp(-dt*12));gait+=dt*8.9*movement;
      prevPose={x:pose.x,z:pose.z};
      const jp=encounter.tick(active||mode==='menu'?dt:0,{camera:pose,machine:state,stage:mission.state.stage});
      if(mode==='play'){updateAim();helpTime+=dt;show(by('help'),helpTime<9&&!aim);}
      if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)show(by('notice'),false);}
      // The fixed close-ups never write to the saved locomotion camera.
      const post=panels.active,closeMeter=mode==='meter',closePup=mode==='panel'&&['pupitre','q1'].includes(post);
      const aspect=aspectOf(canvas);
      const tablet=mode==='panel'&&post==='tablette';
      let camera;
      if(closeMeter&&probeView.training){
        camera={...probeCamera,z:Math.max(probeCamera.z,.790+.54/(aspect*Math.tan(37.5*Math.PI/180)))};
      }else if(closeMeter)camera=interventionCamera(aspect);
      else if(closePup)camera=post==='pupitre'?{...pupitreCamera,y:1.425,pitch:0,z:consoleDistance(canvas)}:pupitreCamera;
      else if(tablet)camera=pose;
      else camera=chaseCamera(pose,world,aspect);
      if(transition){
        transition.elapsed+=dt;
        const t=Math.min(1,transition.elapsed/.36);
        camera=blendCamera(transition.from,camera,t);
        if(t===1)transition=null;
      }
      lastCamera=camera;
      const replay=post==='ralenti';
      if(!lastPaint||(mode!=='pause'&&(mode!=='panel'||closePup||replay||now-lastPaint>480))){
        const frame={player:pose,cameraMode:closeMeter||closePup||tablet?'first':'third',motion:movement,gait,jo:jp,
          meterDraw,trainingPanel:closeMeter&&probeView.training,
          cabinetOpen:closeMeter||cabinetOpen,feedPressed:replay?state.commandedConveyor==='feed':holdFeed||jp.buttonDepth>.2,
          buttonDepth:holdFeed?1:jp.buttonDepth,tool:slot};
        renderer.draw(camera,state,frame);lastPaint=now;
        if(post==='pupitre')panels.project(renderer.project);
        if(closeMeter&&!transition){
          if(!probeView.opened){
            const training=probeView.training;
            probeFocus.open({stations:training?probeStations:physicalTerminals,focusId:probeView.focusId,
              title:training?'Panneau pédagogique · 7 prises':'Armoire AC60 · Automate et variateur'});
            probeView.opened=true;
          }
          probeFocus.draw(renderer.project,canvas.clientWidth,canvas.clientHeight);
        }
        if(mode==='play'){
          const projected=renderer.project(anchor);bubble.position(projected);
          if(!met&&!bubble.visible)place(by('marker'),projected);else by('marker').hidden=true;
        }
      }
    }
    raf=requestAnimationFrame(render);
  }
  bindBack(root,()=>mode!=='menu',()=>{
    if(mode==='pause')walk();
    else if(mode!=='play')stow();
    else if(bubble.visible)bubble.skip();
    else if(walkingTool!==1)controls.setTool(1);
    else if(controls.looking){controls.suspend();walk(false);}
  },hooks.signal);
  const click=(key,fn)=>on(by(key),'click',fn);
  click('factory',()=>{
    dispose();
    restart=mountFactory(host,{...options,leave(){restart?.();if(options.returnToTitle)history.replaceState(null,'',location.pathname);restart=mountAc60Mission(host,{...options,startTitle:!!options.returnToTitle});}});
  });
  click('play',()=>{walk();helpTime=0;});click('resume',()=>walk());click('pause',pause);
  click('schema',()=>openPanel('classeur'));click('open-tools',()=>openPanel('outils'));click('tools',()=>openPanel('outils'));
  root.querySelectorAll('[data-fps-slot]').forEach(b=>on(b,'click',()=>controls.setTool(Number(b.dataset.fpsSlot))));
  on(by('use'),'pointerdown',e=>{e.preventDefault();by('use').setPointerCapture(e.pointerId);controls.interact();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(by('use'),event,()=>controls.release());
  on(by('use'),'click',e=>{if(!e.detail){controls.interact();controls.release();}});
  on(window,'keydown',e=>{
    if(disposed||e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;
    const k=e.key.toLowerCase();
    if(k==='escape'&&['panel','meter','pause'].includes(mode)){
      e.preventDefault();if(mode==='pause')walk(false);else stow();return;
    }
    if(mode==='meter'&&(k==='2'||k==='1')&&!e.repeat){
      e.preventDefault();leaveProbe();if(k==='1')equip(1);return;
    }
    if(mode!=='play'||e.repeat)return;
    if(k==='r'&&aim?.id==='jo'&&mission.state.stage!=='reussi'){e.preventDefault();startGesture();return;}
    if(k===' '&&bubble.visible){e.preventDefault();bubble.skip();encounter.skip();dirtyAim=true;return;}
    const post={tab:'outils',c:'classeur',t:'tablette',i:'meter',p:'pupitre'}[k];
    if(post){e.preventDefault();if(post==='meter')controls.setTool(2);else openPanel(post);}
  });
  on(window,'pagehide',save);refresh();setMode('menu');raf=requestAnimationFrame(render);
  function dispose(){
    if(disposed)return;save();disposed=true;hooks.abort();cancelAnimationFrame(raf);
    controls.destroy();probeFocus.destroy();panels.destroy();bubble.destroy();renderer.destroy();mission.destroy();root.remove();
  }
  return ()=>{dispose();restart?.();};
}
