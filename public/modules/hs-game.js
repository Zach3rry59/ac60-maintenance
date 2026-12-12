import {createFpsControls} from './ac60-fps-controls.js';
import {mountCargo} from './ac60-cargo-ui.js';
import {advanceTime,equipment,morning,saveGame,work,workGoal} from './hs-state.js';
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
  const inv=equipment(s);stockErrands(s,inv);
  for(const n of [1,2])inv.object('document/'+n).station=n;
  const abort=new AbortController();
  const on=(target,type,fn,capture=false)=>target.addEventListener(type,fn,{signal:abort.signal,capture});
  const audio=ambience(opt),sound=audio.sound,voices=createVoices({volume:opt.voice});
  audio.start();voices.start();
  host.innerHTML='<article class="les"><div class="les-view"></div><div class="les-night"></div><div class="les-hud"></div>'+
    '<div class="les-control"><i></i></div><div class="les-utility"><button data-help>G · Aide</button><button data-item-use>Utiliser</button><button data-drop>X · Poser</button></div>'+
    '<div class="les-bubble" hidden><b></b><span></span></div><div class="les-cover" hidden><div class="les-poster"><small>GROUPE INTERNATIONAL</small><b>LA MAINTENANCE INDUSTRIELLE RECRUTE</b><em>On prend aussi les débutants.</em><strong>LES ATELIERS · EN FACE</strong></div></div>'+
    '<button class="les-skip" hidden>Passer l’intro</button><output class="les-error" role="alert" hidden></output></article>';
  const root=host.firstElementChild,q=sel=>root.querySelector(sel),stick=q('.les-control'),bubble=q('.les-bubble');
  const cover=q('.les-cover'),skip=q('.les-skip'),utility=q('.les-utility'),hudHost=q('.les-hud');
  let scene,controls,plant,hud,route=null,screen='',panel=null,layer,raf,ended=false,playtime=0,last=0;
  let drawnHand;
  let hint='',timeout=0,lines=null,spokenUntil=0,elapsed=0,walked=0,lastSave=0,intro=0,lastHud=-1;
  const walking=()=>s.scene==='walk'&&!screen&&!ended;
  function notify(text){if(!text||typeof text!=='string')return;hint=text;timeout=playtime+4.5;lastHud=-1;}
  function speak(id,text){
    if(!text)return;
    const voice=String(id).toLowerCase(),duration=voices.speak(voice,text);
    lines={id:voice,text};spokenUntil=playtime+Math.max(3.9,duration,text.length/16);
    bubble.firstElementChild.textContent=({dede:'Dédé',momo:'Momo',sylvie:'Sylvie',jo:'Jo',bernard:'Bernard'})[voice]||id;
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
    ended=true;abort.abort();cancelAnimationFrame(raf);
    clean();controls.destroy();scene.destroy();voices.destroy();audio.destroy();hud.destroy();menu();
  }
  function active(){
    const visible=walking();
    hudHost.hidden=utility.hidden=stick.hidden=!visible;
    if(visible){controls.resume({lock:false});lastHud=-1;}
    else controls.suspend();
  }
  function clean(){
    if(typeof panel==='function')panel();else panel?.destroy?.();
    panel=null;layer?.remove();layer=null;
    screen='';
  }
  function modal(id,build){
    if(ended)return;
    clean();route=null;screen=id;active();save();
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
      sheet(host,'Pause','Jour '+s.day+' · '+(s.zone==='street'?'Les Ateliers':'Groupe International'),[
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
    if(controls.looking){controls.suspend();controls.resume({lock:false});return;}
    if(inv.at('main')){inv.stow();save();}
  }
  function recap(){
    modal('recap',host=>openRecap(host,{s,inv,options:opt,sound,done(choice){
      if(choice==='menu')return leave();
      if(!morning(s))return;
      clean();changeZone('street',false,true);notify('Jour '+s.day+' · '+workGoal(s,inv)[1]);
    }}));
  }
  const interaction=encounters({s,inv,options:opt,voices,sound,speak,save,notify,modal,close,changeZone,plant:()=>plant,
    rain:()=>!scene.dry(controls.pose),recap});
  function use(t){
    if(!walking()||!t||t.hidden||route)return;
    scene.hands.take(scene.renderer.project(t.p));sound('click');
    if(t.item){
      if(t.item.ground?.zone!==s.zone)return;
      inv.hold(t.item);scene.items.sync();notify(t.item.ref+' en main.');
    }else interaction.interact(t.id==='bell'?'sylvie':t.id);
    lastHud=-1;save();
  }
  function changeZone(zone,keep=false,waking=false){
    const first=!scene,oldPose=keep?controls?.snapshot():null;
    route=null;
    controls?.destroy();scene?.destroy();
    s.zone=zone;
    if(!plant||keep)plant=createPlant({s,inv,notify,save,work:id=>work(s,id),speak,sound});
    scene=mountScene(q('.les-view'),{s,inv,opt,plant,voices});
    controls=createFpsControls({surface:scene.canvas,stick,stickKnob:stick.firstElementChild,world:scene.world,
      getSensitivity:()=>opt.sensitivity,toolCount:8,getTool:()=>inv.kit.active||1,canCycle:i=>inv.quick(i).available,
      onUse:use,onTool:index=>action('slot',index),onPause:()=>{if(walking())pause();}});
    if(first&&s.pose)controls.restore(s.pose);
    else if(oldPose)controls.restore(oldPose);
    else if(!first&&!waking&&zone==='street')controls.restore({x:.7,z:-4.4,yaw:Math.PI,pitch:-.03});
    if(!first){lines=null;bubble.hidden=true;sound('click');}
    active();save();
  }
  const waitForJo=id=>id==='estopA'&&!s.line.incident&&s.machines?.A?.state?.armed;
  function help(targetId){
    if(route){route=null;return;}
    const id=targetId||nextTarget(s,inv);
    const target=scene.world.targets.find(t=>t.id===id&&!t.hidden);
    if(!target)return notify('Regarde autour de toi. '+workGoal(s,inv)[1]);
    if(controls.aim()===target)return notify(waitForJo(id)?'Regarde Jo sans appuyer.':'Tu es en face. '+target.label+'.');
    route=approach(scene.world,controls.pose,target);
    notify(route?'Vers '+target.label+' · Clic droit pour interrompre':'Approche-toi de '+target.label+'.');
  }
  function drop(toss){
    if(!inv.at('main'))return notify('Tu as les mains libres.');
    if(!scene.items.drop(controls.pose,toss))return notify('Pas assez de place. Vise une zone libre.');
    sound('step');save();
  }
  function action(key,index){
    if(!walking())return;
    if(key==='use'){
      if(route){route=null;return;}
      if(controls.aim())use(controls.aim());else interaction.useItem();
    }else if(key==='pause')pause();
    else if(key==='phone')interaction.phone();
    else if(key==='inventory')modal('inventory',el=>mountCargo(el,inv,{change:save,close:()=>close()}));
    else if(key==='slot'){
      if(!inv.equipSlot(index))notify(inv.quick(index).label+' · I pour organiser tes cases.');
      else {sound('click');save();}
    }else if(key==='help'){
      const id=nextTarget(s,inv);
      if(route){route=null;return;}
      const labels=s.zone==='street'?
        [['Porte','door'],['Mon carton','bed'],['Momo','momo'],['Dédé','dede'],['Recyc’Thune','recycler'],['Téléphone','phone']]:
        [['Accueil','sylvie'],['Bernard','bernard'],['Pointeuse','clock'],['Jo','jo'],['Magasin','parcel'],['Café','coffee'],['Poste A','startA'],['Poste B','startB'],['Sortie','exit']];
      modal('guide',el=>sheet(el,'Se repérer','Le trajet t’amène à portée. À toi de faire le geste.',[
        ['Prochain objectif',()=>{close();help(id);},'goal'],
        ...labels.filter(([,name])=>scene.targets[name]&&!scene.targets[name].hidden).map(([label,name])=>[label,()=>{close();help(name);},name]),
        ['Retour',()=>close(),'back']]));
    }
  }
  function begin(){
    if(s.scene!=='intro')return;
    s.scene='walk';skip.hidden=cover.hidden=true;scene.canvas.style.opacity='1';
    const poster=inv.object('poster');inv.hold(poster);inv.assign(4,'poster');
    sound('paper');active();save();
    speak('jo','Ah, nickel. Ça fait deux mois qu’on essaie de toucher les gens du quartier.');
    notify('G pour trouver ton chemin · Le téléphone vibre à gauche.');
  }
  function opening(dt){
    const was=intro;intro=Math.min(18,intro+dt);
    for(const t of [1.18,2.52,4.4,10.5,13.4])if(was<t&&intro>=t)sound(t<6?'drip':'paper');
    if(was<2.6&&intro>=2.6)scene.hands.take({visible:true,x:scene.canvas.clientWidth*.53,y:scene.canvas.clientHeight*.49});
    scene.canvas.style.opacity=String(Math.min(1,.08+intro*.86));
    if(intro>11.8){
      cover.hidden=false;
      const k=Math.min(1,(intro-11.8)/3.3);
      cover.firstElementChild.style.transform='translate('+((1-k)*16)+'%, '+((1-k)*-12)+'%) scale('+(.025+.975*k*k)+') rotate('+((1-k)*144-5)+'deg)';
      if(k===1)skip.textContent='Décoller l’affiche · E';
    }
  }
  function onKey(e){
    if(ended||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    const key=e.code;
    if(e.target.closest?.('input,textarea,select,[contenteditable=true]')&&key!=='Escape')return;
    if(s.scene==='intro'){
      if(['Escape','Enter','Space',opt.interact].includes(key)){e.preventDefault();e.stopImmediatePropagation();begin();}
      return;
    }
    if(screen){
      if(e.repeat)return;
      if(key==='Escape'||screen==='phone'&&key===opt.phone||screen==='inventory'&&key===opt.inventory){
        e.stopImmediatePropagation();e.preventDefault();back();
      }else if(key===opt.interact&&screen==='talk'){e.preventDefault();e.stopImmediatePropagation();panel?.next?.();}
      return;
    }
    if(!walking())return;
    if(/^(Key[WAZQSD]|Arrow)/.test(key))route=null;
    if(key==='KeyE'&&opt.interact!=='KeyE'){e.stopImmediatePropagation();return;}
    if(e.repeat)return;
    if(key===opt.interact&&key!=='KeyE'){e.preventDefault();action('use');}
    else if(key===opt.phone)action('phone');
    else if(key===opt.inventory)action('inventory');
    else if(key==='KeyC')interaction.reader();
    else if(key==='KeyG')help();
    else if(key==='KeyV')action('help');
    else if(key==='KeyX'||key==='KeyF')drop(key==='KeyF');
    else if(key==='KeyU')interaction.useItem();
    else if(key==='Tab'){e.preventDefault();if(controls.looking)back();else controls.resume();}
    else if(key==='Escape'){e.stopImmediatePropagation();e.preventDefault();pause();}
  }
  on(window,'keydown',onKey,true);
  on(root,'contextmenu',e=>{e.preventDefault();back();});
  on(root,'pointerdown',e=>{
    if(s.scene==='intro'&&e.target!==skip&&intro>=15){e.preventDefault();e.stopPropagation();begin();return;}
    if(e.target===stick||e.target===scene.canvas&&route)route=null;
    audio.start();voices.start();
  },true);
  on(window,'pagehide',save);
  on(document,'visibilitychange',()=>{
    last=0;
    if(document.hidden){save();audio.pause(true);voices.pause();}
    else if(!['pause','preferences'].includes(screen)){audio.pause(false);voices.resume();}
  });
  skip.onclick=begin;
  q('[data-help]').onclick=()=>action('help');
  q('[data-item-use]').onclick=()=>interaction.useItem();
  q('[data-drop]').onclick=()=>drop(false);
  function frame(now){
    if(ended)return;
    raf=requestAnimationFrame(frame);
    if(document.hidden){last=0;return;}
    const raw=last?(now-last)/1000:0;
    if(last&&raw<(screen&&screen!=='talk'?.09:.015))return;
    last=now;const dt=Math.min(.25,raw);
    if(['pause','preferences'].includes(screen))return;
    const pose=controls.pose,playing=walking();
    if(screen==='talk')panel?.tick?.(dt);
    if(playing||s.scene==='intro')playtime+=dt;
    if(playing||s.scene==='intro'||screen==='talk')elapsed+=dt;
    if(s.scene==='intro')opening(dt);
    if(playing){
      const x=pose.x,z=pose.z;
      if(route&&!route(dt)){route=null;const t=controls.aim();notify(waitForJo(t?.id)?'Regarde Jo sans appuyer.':'À toi de jouer · '+(t?.label||'Vise la cible'));}
      controls.update(dt);
      walked+=Math.hypot(x-pose.x,z-pose.z);
      if(walked>.81){walked=0;sound('step');}
      const count=s.line.units;
      plant.tick(dt,s.zone==='plant'?pose:null);
      if(count===0&&s.line.units===1){
        notify('Première palette ! V pour rejoindre la pointeuse ou parler à Jo.');
        sound('coin');
      }
      const event=advanceTime(s,dt);
      if(event==='soon')notify('16 h 30 · Encore une demi-heure de service.');
      if(event==='closed'){notify('17 h · Le travail reprendra demain.');save();}
      const dry=scene.dry(pose);
      audio.update(s.zone==='plant',dry,s.line.running);
      if(!dry&&s.home.hygiene<35)s.home.hygiene=Math.min(35,s.home.hygiene+dt*.09);
      if(!s.facts.phoneBuzz&&s.zone==='street'&&inv.object('phone').place==='home'&&playtime>2){
        s.facts.phoneBuzz=true;sound('phone');
      }
      if(playtime-lastSave>1.3)save();
      if(now-lastHud>=80||lastHud<0){
        const aim=controls.aim(),goal=workGoal(s,inv);
        if(s.zone==='street'&&!s.contract&&inv.object('phone').place==='home')goal[1]='Prends le téléphone à gauche ou traverse vers l’accueil.';
        hud.update({goal,hint:timeout>playtime&&(!opt.subtitles||!lines||playtime>=spokenUntil)?hint:'',aim:route?'Interrompre le trajet':aim?.label||''});
        q('[data-drop]').hidden=q('[data-item-use]').hidden=!inv.at('main');
        lastHud=now;
      }
    }
    // Refresh a paused shop once on handover, without advancing the clock or machines.
    const hand=inv.at('main')?.id;
    if(screen&&screen!=='talk'&&!['choice','guide'].includes(screen)&&drawnHand===hand)return;
    drawnHand=hand;
    const actors=scene.draw(pose,{t:elapsed,dt:playing?dt:0,talk:screen==='talk'?panel:null,intro:s.scene==='intro'?intro:0,dialog:screen});
    q('.les-night').style.opacity=String(Math.max(0,Math.min(.52,(s.minute-960)/385))*(s.zone==='plant'?.24:1));
    bubble.hidden=!playing||!opt.subtitles||!lines||playtime>=spokenUntil;
    if(!bubble.hidden){
      const speaker=actors.find(a=>a.id===lines.id);
      const p=speaker&&scene.renderer.project([speaker.x,1.96,speaker.z]);
      const half=bubble.offsetWidth/2+12;
      bubble.style.left=Math.max(half,Math.min(root.clientWidth-half,p?.visible?p.x:root.clientWidth/2))+'px';
      bubble.style.top=Math.max(bubble.offsetHeight+88,Math.min(root.clientHeight-110,p?.visible?p.y:root.clientHeight*.32))+'px';
    }
  }
  root.classList.toggle('large',!!opt.large);
  hud=createHUD(hudHost,{s,inv,options:opt,action});
  changeZone(s.zone);
  if(s.scene==='intro')skip.hidden=false;
  if(s.scene==='recap')recap();
  raf=requestAnimationFrame(frame);
}
