import {lineControls} from './hs-process-controls.js';
import {useDuct} from './hs-ducts.js';
import {places} from './hs-places.js';
import {openCarnet} from './hs-carnet.js';
import {beginTraining,practiceList} from './hs-training.js';
import {arriveCanal,worldId,siteNames} from './hs-canal.js';
import {canalPlay} from './hs-canal-play.js';
import {beltItem,useBelt,activeBelt} from './hs-belt.js';
import {openConsole,freeRoller} from './hs-console.js';
import {readyForFinale,nextScene,finalTask,playScene} from './hs-finale.js';
import {vatPress} from './ac60-vat-action.js';
import {workbench} from './hs-workbench.js';
import {isParcel} from './hs-parcel-state.js';
import {openAlert} from './hs-incident.js';
import {actionFor,createGesture} from './hs-action.js';
import {advanceNeeds,satisfy} from './hs-needs.js';
import {handCount,dropLoad} from './hs-delivery.js';
import {createDawn} from './hs-dawn.js';
import {raining,tickShelter} from './hs-shelter-state.js';
import {intervention} from './hs-intervention.js';
import {createLife,placeBubble} from './hs-life.js';
import {handHint} from './hs-handles.js';
import {tickErrands,supplyMission} from './hs-errands-state.js';
import {createFpsControls} from './ac60-fps-controls.js';
import {mountCargo} from './ac60-cargo-ui.js';
import {collect,advanceTime,equipment,message,morning,saveGame,work,workGoal} from './hs-state.js';
import {ambience} from './hs-ambience.js';
import {createVoices} from './hs-actors.js';
import {createHUD,openRecap} from './hs-hud.js';
import {createPlant} from './hs-plant.js';
import {mountScene} from './hs-scene.js';
import {approach} from './hs-walk.js';
import {stockErrands} from './hs-errands-state.js';
import {encounters,nextTarget} from './hs-encounters.js';
import {preferences,sheet} from './hs-title.js';

export function play(host,s,opt,menu){
  const inv=equipment(s);stockErrands(s,inv);beginTraining(s);
  for(const n of [1,2])inv.object('document/'+n).station=n;
  const abort=new AbortController();
  const on=(target,type,fn,capture=false)=>target.addEventListener(type,fn,{signal:abort.signal,capture});
  const audio=ambience(opt),sound=audio.sound,voices=createVoices({volume:opt.voice});
  audio.start();voices.start();
  host.innerHTML='<article class="les"><div class="les-view"></div><div class="les-night"></div><div class="les-hud"></div>'+
    '<div class="les-control"><i></i></div><div class="les-utility"><button data-help>V · Lieux</button><button data-carnet>J · Carnet 004</button><button data-track hidden>Suivre le produit</button><button data-goal>G · Suivre</button><button data-kit hidden>O · Trousse</button><button data-test-vat hidden>TEST · VAT</button><button data-unpack hidden>O · Carton</button><button data-drop>X · Poser</button><button data-single>Poser une</button></div>'+
    '<div class="les-bubble" hidden><b></b><span></span></div><div class="les-cover" hidden><div class="les-poster"><small>GROUPE INTERNATIONAL</small><b>LA MAINTENANCE INDUSTRIELLE RECRUTE</b><em>On prend aussi les débutants.</em><strong>LES ATELIERS · EN FACE</strong></div></div>'+
    '<output class="les-mode" hidden></output><output class="les-scan" hidden></output><button class="les-skip" hidden>Passer l’intro</button><output class="les-error" role="alert" hidden></output></article>';
  const root=host.firstElementChild,q=sel=>root.querySelector(sel),stick=q('.les-control'),bubble=q('.les-bubble');
  const mode=q('.les-mode'),scan=q('.les-scan'),utility=q('.les-utility'),hudHost=q('.les-hud');
  let scene,controls,plant,hud,route=null,screen='',panel=null,layer,raf,ended=false,playtime=0,last=0;
  let drawnHand,lookIntent=false,scanUntil=0,modeUntil=0,staleAt=0,hadAim=false;
  let hint='',timeout=0,lines=null,spokenUntil=0,elapsed=0,walked=0,lastSave=0,lastHud=-1;
  const dawn=createDawn({root,s,inv,opt,audio,speak,save,notify,active});
  const walking=()=>!dawn.busy&&s.scene==='walk'&&!screen&&!ended;
  function notify(text){if(!text||typeof text!=='string')return;hint=text;timeout=playtime+4.5;lastHud=-1;}
  function present(label){
    const min=Math.floor(s.minute);
    scan.textContent='VISITEUR 004  •  '+Math.floor(min/60)+' h '+String(min%60).padStart(2,'0')+'\n'+label;
    scan.hidden=false;scanUntil=playtime+3;
  }
  function speak(id,text,opts={}){
    if(!text)return;
    if(s.canal&&!s.canal.production&&['jo','sylvie','bernard'].includes(id))return notify(text);
    if(id==='jo'&&!opts.mentor&&lines?.mentor&&spokenUntil>playtime&&!s.safety.alert)return;
    const voice=String(id).toLowerCase(),duration=voices.speak(voice,text,opts);
    lines={id:voice,text,...opts};spokenUntil=playtime+Math.max(3.9,duration,text.length/16);
    bubble.firstElementChild.textContent=opts.name||({dede:'Dédé',momo:'Momo',sylvie:'Sylvie',jo:'Jo',bernard:'Bernard'})[voice]||id;
    bubble.lastElementChild.textContent=text;
  }
  function save(){
    if(ended)return;
    if(controls)s.pose=controls.snapshot();
    lastSave=playtime;
    const ok=saveGame(s),out=q('.les-error');out.hidden=ok;
    if(!ok)out.textContent='Sauvegarde impossible. Garde cet onglet ouvert.';
    return ok;
  }
  function leave(){
    if(!save())return;
    bench.destroy();ended=true;abort.abort();cancelAnimationFrame(raf);
    clean();controls.destroy();scene.destroy();voices.destroy();audio.destroy();hud.destroy();menu();
  }
  function active(){
    const visible=walking();
    hudHost.hidden=utility.hidden=stick.hidden=!visible;
    if(visible){controls.resume({lock:lookIntent});lastHud=-1;}
    else {gesture.end(null,true);controls.suspend();mode.hidden=true;}
  }
  function clean(){
    if(typeof panel==='function')panel();else panel?.destroy?.();
    panel=null;layer?.remove();layer=null;
    screen='';
  }
  function modal(id,build){
    if(ended)return;
    if(s.training&&!s.canal&&(id==='phone'||id==='inventory'))s.training[id]=true;
    bench.cancel();clean();route=null;screen=id;active();save();
    const target=document.createElement('div');target.className='les-layer';target.dataset.panel=id;
    root.append(target);layer=target;
    const result=build(target);if(target===layer)panel=result;
  }
  function close(msg){
    const fromPause=screen==='pause'||screen==='preferences';
    clean();scene.items.sync();active();
    if(fromPause&&!document.hidden){audio.pause(false);voices.resume();}
    notify(msg);save();
  }
  function pause(){
    modal('pause',host=>{
      audio.pause(true);voices.pause();
      sheet(host,'Pause','Jour '+s.day+' · '+(s.canal?siteNames[s.canal.site]||'Le Canal':s.zone==='street'?'Les Ateliers':'Groupe International'),[
        ['Reprendre',()=>close(),'resume'],
        ['Commandes et options',()=>modal('preferences',host=>{
          audio.pause(true);voices.pause();
          preferences(host,opt,pause,()=>{
            voices.setVolume(opt.voice);root.classList.toggle('large',!!opt.large);
            hud.destroy();hud=createHUD(hudHost,{s,inv,options:opt,action});
          });
        }),'settings'],
        ['Sauvegarder et retourner au menu',leave,'leave']]);
    });
  }
  function back(){
    if(route){route=null;notify('Trajet interrompu.');return;}
    if(panel?.back)return panel.back();
    if(panel?.close)return panel.close();
    if(screen==='preferences')return pause();
    if(s.scene==='recap')return;
    if(screen)return close();
    if(bench.back())return;
    if(bench.stow())return;
    if(controls.looking){toggleLook();return;}
    if(inv.at('main')){inv.stow();save();}
  }
  function finaleView(){
    const stage=s.finale?.stage;
    if(stage==='end'){
      clean();
      if(arriveCanal(s,inv)){
        for(const e of s.envelopes)if(!e.collected)collect(s,e.day);
        changeZone('street',false,true);
        sound('phone');notify('Chapitre 2 · Le Canal. Inès t’attend au pont.');
      }
      return;
    }
    if(!['escort','aboard'].includes(stage))return;
    lines=null;bubble.hidden=true;scan.hidden=true;mode.hidden=true;
    modal('cinema',el=>playScene(el,{s,voices,sound,save,done(stage){
      nextScene(s,stage);
      if(stage==='exit'){
        message(s,'Jo','Ligne 4 pour Le Canal. Le ticket est pour toi. Regarde dehors !');
        hud.destroy();hud=createHUD(hudHost,{s,inv,options:opt,action});
        close('Bernard est en prison. Rejoins l’arrêt de la ligne 4.');
      }else finaleView();
    }}));
  }
  function opening(){
    if(!readyForFinale(s))return;
    nextScene(s,'summons');
    message(s,'Sylvie','Passe au bureau avant de pointer. La police vient chercher Bernard.');
  }
  function finalUse(id){
    if(!s.finale)return false;
    const {stage,elapsed}=s.finale;
    if(stage==='summons'){
      if(s.zone==='street'&&id==='door')changeZone('plant');
      else if(s.zone==='plant'&&['sylvie','bell'].includes(id)){
        nextScene(s,'escort');finaleView();
      }else notify(finalTask(s)[2]);
    }else if(stage==='exit'&&id==='exit'){
      nextScene(s,'bus');changeZone('street');sound('rollers');
    }else if(stage==='bus'&&id==='bus'){
      if(elapsed<4.5)notify('Le bus arrive. Attends l’ouverture des portes.');
      else{nextScene(s,'aboard');finaleView();}
    }else notify(finalTask(s)?.[2]);
    save();return true;
  }
  function recap(){
    modal('recap',host=>openRecap(host,{s,inv,options:opt,sound,done(choice){
      if(choice==='menu')return leave();
      if(!morning(s))return;
      opening();clean();dawn.morning();changeZone('street',false,true);notify('Jour '+s.day+' · '+workGoal(s,inv)[1]);
    }}));
  }
  const life=createLife({s,inv,sound,notify,speak});
  const safety=intervention({s,inv,plant:()=>plant,save,speak,sound,notify,work:id=>work(s,id)});
  const interaction=encounters({s,inv,options:opt,voices,sound,speak,save,notify,modal,close,changeZone,plant:()=>plant,
    rain:()=>raining(s)&&!scene.dry(controls.pose),recap:()=>dawn.sleep(recap),aim:()=>controls.aim(),help,present});
  const district=canalPlay({s,inv,notify,save,sound,modal,close,changeZone,help});
  const production=lineControls({s,inv,plant:()=>plant,scene:()=>scene,modal,close,notify,sound,save,help,changeZone,speak,safety});
  function storageInReach(target){
    if(target?.item?.id==='A004/case')return 'case';
    if(target?.support&&inv.grid(target.support)[target.index]?.[0]?.id==='A004/case')return 'case';
    return target?.storage||target?.support||null;
  }
  const bench=workbench({s,inv,plant:()=>plant,safety,modal,close,notify,save,sound,pose:()=>controls.pose,walking,incident,apply:t=>execute(actionFor(s,inv,t,!!route),true),scene:()=>scene,free(){if(controls.looking)toggleLook();}});
  function incident(){
    lines=null;bubble.hidden=true;hint='';timeout=0;
    modal('incident',host=>openAlert(host,{s,speak,save,sound,opt,close:text=>{
      lines=null;bubble.hidden=true;close(text);
    }}));
  }
  function resolve(){
    const a=actionFor(s,inv,controls.aim(),!!route);
    if(a.kind==='item'&&performance.now()-staleAt<410)return {kind:'blocked',label:'Cible perdue · vise à nouveau'};
    return a;
  }
  const gesture=createGesture({resolve,execute,cancel:()=>notify('Sortie annulée · maintiens pour pointer.')});
  function execute(a,pointed=false){
    if(!walking())return;
    if(a.kind==='cancel'){route=null;notify('Trajet interrompu.');return;}
    if(a.kind==='none')return;
    if(a.kind==='blocked')return notify(a.label);
    if(a.kind==='self')return bench.self();
    if(a.kind==='read')return bench.dial();
    if(a.kind==='item')return isParcel(inv.at('main'))?bench.parcel():interaction.useItem();
    if(a.kind==='place')return drop(false);
    const t=a.target;
    if(t.hidden||!pointed&&controls.aim()!==t)return;
    const id=t.id;
    if(t.duct){const result=useDuct(s,inv,t);notify(result.text);if(result.ok){sound('click');save();}return;}
    if(finalUse(id)||production.use(id)||district.use(id))return;
    if(s.mode==='free'&&id==='clock')return notify('Jeu libre · pas de pointage.');
    if(s.mode==='free'&&id==='exit'&&!s.safety.loan)return changeZone('street');
    scene.hands.take(scene.renderer.project(t.p));sound('click');
    if((id==='startA'||id==='startB')&&plant.machines[id.at(-1)].controlPowered&&!handCount(s)){
      return modal('console',host=>openConsole(host,{id,s,inv,plant,close,sound}));
    }
    if(id===s.line.jam&&!handCount(s)){
      return modal('roller',host=>freeRoller(host,{id,plant,close,sound}));
    }
    if(t.item){
      if(t.item.ground?.zone!==worldId(s))return;
      if(!inv.pickup(t.item.id))return notify(inv.reason||'Barre pleine · I pour ranger');
      notify(t.item.ref+' en main.');
      scene.items.sync();
    }else if(!s.canal&&id==='jo'&&supplyMission(s)){
      interaction.interact(id);
    }else if(!bench.use(t)&&!safety.use(id)&&(s.canal||!life.use(id,{satisfy}))){
      interaction.interact(id==='bell'?'sylvie':id);
    }
    if(s.safety.alert)incident();
    lastHud=-1;save();
  }
  function useMouse(t){
    if(!route&&controls.looking&&t){
      // La souris capturée ne peut pas faire glisser un objet sous le curseur.
      const hint=handHint(t,s);
      if(hint){
        toggleLook();notify(hint);
        return;
      }
    }
    gesture.begin('mouse');
  }
  function announceLook(state){
    if(state==='off')return;
    mode.dataset.look=state;
    mode.textContent=state==='locked'?'Tab · Vue libre':state==='fallback'?'Capture refusée · Tab pour revenir au curseur':
      state==='free'?'Tab · Souris libre':'Tab · Curseur · Glisser pour viser';
    mode.hidden=matchMedia('(pointer:coarse)').matches;
    modeUntil=playtime+(state==='fallback'?5:2.1);
  }
  function toggleLook(){
    lookIntent=!lookIntent;
    controls.suspend();controls.resume({lock:lookIntent});
  }
  function changeZone(zone,keep=false,waking=false,arrivalPose){
    const first=!scene,oldPose=keep?controls?.snapshot():null;
    route=null;
    bench.destroy();controls?.destroy();scene?.destroy();
    s.zone=zone;
    if(!plant||keep||s.canal)plant=createPlant({s,inv,notify,save,work:id=>work(s,id),speak,sound,canUse:safety.canUse,warn:safety.warn});
    scene=mountScene(q('.les-view'),{s,inv,opt,plant,voices,life});
    if(s.mode==='canal'){
      const url=new URL(location.href);
      url.searchParams.set('parcours','canal');
      if(plant.flow)url.searchParams.set('usine',plant.flow.id);
      else url.searchParams.delete('usine');
      if(location.href!==url.href)history.replaceState(null,'',url);
    }
    q('[data-track]').hidden=!plant.flow;
    q('[data-carnet]').textContent=plant.flow?'J · Ligne et incidents':'J · Carnet 004';
    controls=createFpsControls({surface:scene.canvas,stick,stickKnob:stick.firstElementChild,world:scene.world,
      getSensitivity:()=>opt.sensitivity,toolCount:8,getTool:()=>activeBelt(s,inv)||1,canCycle:i=>beltItem(s,inv,i).available,
      captureOnClick:false,handleInteractKey:false,onLookMode:announceLook,
      onAim:t=>{if(hadAim&&!t)staleAt=performance.now();hadAim=!!t;},
      onUse:useMouse,onRelease:()=>gesture.end('mouse'),onTool:index=>action('slot',index),onPause:()=>{if(walking())pause();}});
    if(first&&s.pose){
      // R14 et antérieures · le compresseur occupe un ancien passage.
      const {x,z}=s.pose;
      if(!controls.restore(s.pose)&&zone==='plant'&&x>=-7.25&&x<=-5.8&&z>=-.04&&z<=1.54)
        controls.restore({...s.pose,x:-5.2,z:.75});
    }
    else if(oldPose)controls.restore(oldPose);
    else if(arrivalPose)controls.restore(arrivalPose);
    else if(!first&&!waking&&!s.canal&&zone==='street')controls.restore({x:.7,z:-4.4,yaw:Math.PI,pitch:-.03});
    if(!first){hint='';timeout=0;lines=null;bubble.hidden=true;sound('click');}
    active();mode.hidden=true;save();
  }
  const waitForJo=id=>id==='estopA'&&!s.line.incident&&s.machines?.A?.state?.armed;
  function carnet(){
    if(plant.flow)return production.book();
    const practice=s.canal||s.training?.ticket||s.mode==='free'?[]:practiceList(s);
    modal('carnet',host=>openCarnet(host,{s,save,sound,close,practice,guide:id=>{
      close();
      if(id==='practice'||id==='cupboard'||id==='doorA'||id==='startA'||id==='borrow004')return help();
      if(s.zone==='street'&&id!=='pockets')return help('door');
      help(id);
    }}));
  }
  function help(targetId){
    bench.cancel();
    if(route){route=null;return;}
    let id=targetId||(plant.flow?production.goal().id:finalTask(s)?.[0]||nextTarget(s,inv));
    if(id==='toolCase'&&s.safety.loan){
      if(inv.caseCarried())return bench.kit();
      const bag=inv.object('A004/case');
      id=bag.ground?'lost/'+bag.id:'banc/'+bag.place;
    }
    if(id==='pockets')return action(!s.training?.inventory?'inventory':'phone');
    if(id==='dossier')return interaction.reader();
    if(id==='carnet')return carnet();
    if(id==='vatSelf')return notify('VAT en main · clic gauche ou bouton TEST.');
    const target=scene.world.targets.find(t=>t.id===id&&!t.hidden)||
      (id==='sylvie'&&scene.world.targets.find(t=>t.id==='bell'&&!t.hidden));
    if(!target)return notify('Regarde autour de toi. '+workGoal(s,inv)[1]);
    if(controls.aim()===target)return notify(waitForJo(id)?'Regarde Jo sans appuyer.':'Tu es en face. '+target.label+'.');
    let step=approach(scene.world,controls.pose,target),anchor=target.p.slice(),wait=0;
    route=step&&((dt)=>{
      wait+=dt;
      if(wait>.38&&Math.hypot(anchor[0]-target.p[0],anchor[2]-target.p[2])>.46){
        anchor=target.p.slice();wait=0;step=approach(scene.world,controls.pose,target);
      }
      return step&&step(dt);
    });
    notify(route?'Trajet · '+target.label:'Approche-toi de '+target.label+'.');
  }
  function drop(toss,one=false){
    if(route){route=null;return;}
    if(handCount(s)){
      notify(dropLoad(s,controls.pose,one,scene.world));sound('step');save();return;
    }
    bench.cancel();
    const t=controls.aim();
    if(!toss&&t?.support&&inv.at('main')){
      const ok=inv.put(t.support+'/'+t.index,controls.pose.yaw);
      if(ok){save();sound('step');}
      return notify(ok?'Objet posé.':'Emplacement occupé.');
    }
    if(!inv.at('main'))return notify('Tu as les mains libres.');
    if(!scene.items.drop(controls.pose,toss))return notify('Pas assez de place. Vise une zone libre.');
    sound('step');save();
  }
  function action(key,index){
    if(!walking())return;
    if(key==='use'){
      gesture.begin('hud');gesture.end('hud');
    }else if(key==='pause')pause();
    else if(key==='phone')interaction.phone();
    else if(key==='inventory'){
      const storage=storageInReach(controls.aim());
      inv.openStorage(storage);
      modal('inventory',el=>mountCargo(el,inv,{state:s,storage,change:save,close:()=>close(),
        openKit:bench.kit,openParcel:bench.parcel}));
    }
    else if(key==='slot'){
      if(handCount(s))return notify('En mains · pose les palettes avant de changer d’outil.');
      bench.cancel();
      if(!useBelt(s,inv,index))notify(beltItem(s,inv,index).label+' · I pour organiser tes cases.');
      else {sound('click');save();}
    }else if(key==='help'){
      const id=plant.flow?production.goal().id:finalTask(s)?.[0]||nextTarget(s,inv);
      if(route){route=null;return;}
      const labels=plant.flow?scene.world.targets.filter(t=>t.process&&!t.hidden).map(t=>[t.label,t.id]):places(s);
      for(const t of scene.world.targets)if(!t.hidden&&(t.item||t.loadPile))labels.push([t.label,t.id]);
      modal('guide',el=>sheet(el,'Se repérer','Le trajet t’amène à portée. À toi de faire le geste.',[
        ['Prochain objectif',()=>{close();help(id);},'goal'],
        ...labels.filter(([,name])=>scene.world.targets.some(t=>t.id===name&&!t.hidden)).map(([label,name])=>[label,()=>{close();help(name);},name]),
        ['Retour',()=>close(),'back']]));
    }
  }
  function onKey(e){
    if(ended||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    const key=e.code;
    if(e.target.closest?.('input,textarea,select,[contenteditable=true]')&&key!=='Escape')return;
    if(s.scene==='intro'){
      if(key==='Escape'||key===opt.interact){
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat){if(key==='Escape')dawn.skip();else dawn.use();}
      }
      return;
    }
    if(screen){
      if(e.repeat)return;
      if(panel?.key?.(e))return;
      if(key==='KeyJ'&&['carnet','line'].includes(screen)){e.preventDefault();back();return;}
      if(key==='KeyO'&&['kit','parcel'].includes(screen)){e.preventDefault();back();return;}
      if(screen==='phone'&&key===opt.phone){
        e.stopImmediatePropagation();e.preventDefault();if(panel?.close)panel.close();else close();
      }else if(key==='Escape'||screen==='inventory'&&key===opt.inventory){
        e.stopImmediatePropagation();e.preventDefault();back();
      }else if(key===opt.interact&&['talk','incident'].includes(screen)){e.preventDefault();e.stopImmediatePropagation();panel?.next?.();}
      return;
    }
    if(!walking())return;
    if(/^(Key[WAZQSD]|Arrow)/.test(key))route=null;
    if(key===opt.interact||key==='KeyU'){
      e.stopImmediatePropagation();e.preventDefault();gesture.begin(key,e.repeat);return;
    }
    if(e.repeat)return;
    if(key==='KeyO')isParcel(inv.at('main'))?bench.parcel():bench.kit();
    else if(key==='KeyR'&&s.safety.loan)bench.kit();
    else if(vatPress(s.safety.held,e))bench.self();
    else if(key===opt.phone)action('phone');
    else if(key===opt.inventory)action('inventory');
    else if(key==='KeyC')plant.flow?production.book('report'):interaction.reader();
    else if(key==='KeyJ')carnet();
    else if(key==='KeyG')help();
    else if(key==='KeyV')action('help');
    else if(key==='KeyX'||key==='KeyF')drop(key==='KeyF',e.shiftKey);
    else if(key==='Tab'){e.preventDefault();toggleLook();}
    else if(key==='Escape'){e.stopImmediatePropagation();e.preventDefault();pause();}
  }
  on(window,'keydown',onKey,true);
  on(window,'keyup',e=>gesture.end(e.code),true);
  let pressing=null,clickTest=null,useClick=false;
  // Normal view and captured view share the same self-test. A swipe to aim
  // with the free cursor must not count as a press on the instrument.
  on(root,'pointerdown',e=>{
    if(!walking()||route||e.target!==scene.canvas||e.button!==0||controls.looking)return;
    if(vatPress(s.safety.held,e))clickTest={id:e.pointerId,x:e.clientX,y:e.clientY};
  },true);
  on(window,'pointermove',e=>{if(bench.slide(e))e.stopImmediatePropagation();},true);
  for(const name of ['pointerup','pointercancel'])on(window,name,e=>{
    if(bench.release(e)){e.stopImmediatePropagation();return;}
    if(e.pointerId===clickTest?.id){
      const start=clickTest;clickTest=null;
      if(name==='pointerup'&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<5)bench.self();
    }
  },true);
  on(root,'pointerdown',e=>{
    // The HUD disappears on press. Chromium can then deliver the same
    // finger's click to a different button under it in the new panel.
    useClick=!!e.target.closest?.('.hh-use');
    if(!walking()||!useClick||e.button!==0||pressing!==null)return;
    e.preventDefault();pressing=e.pointerId;
    gesture.begin('use-button');
  },true);
  const releaseButton=e=>{if(e.pointerId===pressing){pressing=null;gesture.end('use-button');}};
  on(window,'pointerup',releaseButton,true);on(window,'pointercancel',releaseButton,true);
  on(root,'click',e=>{
    if(e.detail&&(useClick||e.target.closest?.('.hh-use'))){
      useClick=false;e.preventDefault();e.stopImmediatePropagation();
    }
  },true);
  on(root,'contextmenu',e=>{e.preventDefault();back();});
  on(root,'pointerdown',e=>{
    if(route&&(e.target===stick||e.target===scene.canvas)){
      route=null;notify('Trajet interrompu.');e.stopImmediatePropagation();e.preventDefault();return;
    }
    audio.start();voices.start();
  },true);
  on(window,'pagehide',save);
  on(document,'visibilitychange',()=>{
    last=0;
    if(document.hidden){save();audio.pause(true);voices.pause();}
    else if(!['pause','preferences'].includes(screen)){audio.pause(false);voices.resume();}
  });
  q('[data-kit]').onclick=bench.kit;
  q('[data-test-vat]').onclick=bench.self;
  q('[data-unpack]').onclick=()=>bench.parcel();
  q('[data-carnet]').onclick=carnet;
  q('[data-track]').onclick=production.track;
  q('[data-help]').onclick=()=>action('help');
  q('[data-goal]').onclick=()=>help();
  q('[data-single]').onclick=()=>drop(false,true);
  q('[data-drop]').onclick=()=>drop(false);
  function frame(now){
    if(ended)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden){last=0;return;}
    const raw=last?(now-last)/1000:0;
    if(last&&raw<(screen&&!['talk','roof','tracking'].includes(screen)?.055:.015))return;
    last=now;const dt=Math.min(.25,raw);
    if(['pause','preferences'].includes(screen))return;
    if(dawn.busy&&!screen)dawn.frame(dt);
    const pose=controls.pose,playing=walking();
    if(plant.flow&&(screen==='tracking'||screen==='rail')){
      plant.tick(dt);playtime+=dt;
      if(playtime-lastSave>1.3)save();
    }
    if(['talk','roof','cinema','tracking'].includes(screen))panel?.tick?.(dt);
    if(playing&&s.finale){
      const f=s.finale,previous=f.elapsed;
      f.elapsed+=dt;
      if(f.stage==='bus'&&previous<4.5&&f.elapsed>=4.5){sound('wash');notify('Ligne 4 · Portes ouvertes.');}
    }
    if(playing||s.scene==='intro')playtime+=dt;
    elapsed+=dt;
    if(playtime>scanUntil)scan.hidden=true;
    if(playtime>modeUntil)mode.hidden=true;
    if(playing){
      const x=pose.x,z=pose.z;
      if(route&&!route(dt)){route=null;const t=controls.aim();notify(waitForJo(t?.id)?'Regarde Jo sans appuyer.':'À toi de jouer · '+(t?.label||'Vise la cible'));}
      controls.update(dt);
      const target=controls.aim();
      inv.openStorage(storageInReach(target));
      gesture.tick(dt);
      if(!walking())return;
      const distance=Math.hypot(x-pose.x,z-pose.z);
      walked+=distance;
      if(walked>.81){walked=0;sound('step');}
      const count=s.line.passed;
      if(s.canal)s.minute=Math.min(s.minute>=1320?1439:1019,s.minute+dt/2);
      if(!s.canal||s.zone==='plant')plant.tick(dt,s.zone==='plant'?pose:null);
      if(!s.canal&&!count&&s.line.passed&&s.mode!=='free'&&!s.facts.joFuses){notify('Première palette · Jo a une course à te proposer.');sound('coin');}
      const normal=s.mode!=='free'&&!s.finale&&!s.canal;
      if(normal){
        const previous=s.jobs.jo;
        tickErrands(s,inv,speak);
        if(previous!==s.jobs.jo&&supplyMission(s)){sound('paper');save();}
      }
      const event=normal?advanceTime(s,dt):'';
      if(event==='soon')notify('16 h 30 · Encore une demi-heure de service.');
      if(event==='closed'){notify('17 h · Le travail reprendra demain.');save();}
      const dry=scene.dry(pose),rain=raining(s);
      audio.update(s.zone==='plant',dry,plant.flow?plant.flow.stations.some(p=>p.running):s.line.running,{rain});
      if(normal||s.canal)advanceNeeds(s,dt,{distance,load:handCount(s),rain:rain&&!dry});
      if(normal)tickShelter(s,dt,sound,pose);
      if(!s.canal)life.tick(dt,pose,{jo:plant.actors().find(a=>a.id==='jo'),busy:!!(lines&&playtime<spokenUntil||timeout>playtime||s.safety.loan),
        invite:()=>normal&&interaction.talk('invitation')});
      if(playtime-lastSave>1.3)save();
      if(now-lastHud>=80||lastHud<0){
        const a=resolve(),lineGoal=plant.flow&&production.goal(),goal=lineGoal?[lineGoal.title,lineGoal.text]:finalTask(s)?.slice(1)||workGoal(s,inv);
        const aim=gesture.progress?'Maintenir · '+Math.floor(gesture.progress*100)+' %':a.label;
        hud.update({goal,hint:timeout>playtime&&(!opt.subtitles||!lines||playtime>=spokenUntil)?hint:'',aim});
        const box=isParcel(inv.at('main'));
        q('[data-unpack]').hidden=!box;
        q('[data-kit]').hidden=!s.safety.loan||box;
        q('[data-test-vat]').hidden=!!plant.flow||s.safety.held!=='tester';
        q('[data-drop]').hidden=!inv.at('main')&&!handCount(s);
        q('[data-single]').hidden=handCount(s)<2;
        lastHud=now;
      }
    }
    // Continue the conversation and the faces, never the shift clock behind a menu.
    const hand=inv.at('main')?.id;
    if(['orders','bed','market','carnet','book','phone','inventory','recap','guide','kit','parcel','carrier'].includes(screen)&&drawnHand===hand)return;
    drawnHand=hand;
    const actors=scene.draw(pose,{aim:playing&&controls.aim()?.support?{...controls.aim(),yaw:pose.yaw}:null,t:elapsed,dt,talk:screen==='talk'?panel:null,dawn:dawn.state,dialog:screen});
    bench.draw(playing&&s.zone==='plant'&&!plant.flow&&!route,controls.looking);
    production.draw(playing&&!route,controls.looking,pose);
    if(screen==='rail')panel?.draw?.();
    q('.les-night').style.opacity=String(s.zone==='plant'?Math.max(0,Math.min(.13,(s.minute-960)/1350)):0);
    bubble.hidden=!playing||!opt.subtitles||!lines||playtime>=spokenUntil;
    if(!bubble.hidden)placeBubble({bubble,root,scene,pose,actors,lines});
  }
  root.classList.toggle('large',!!opt.large);
  hud=createHUD(hudHost,{s,inv,options:opt,action});
  changeZone(s.zone);
  if(s.scene==='recap')recap();else if(s.safety.alert)incident();else finaleView();
  raf=requestAnimationFrame(frame);
}
