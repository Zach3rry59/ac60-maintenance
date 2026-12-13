import {createMentor,fieldTask} from './ac60-mentor.js';
import {vatPress} from './ac60-vat-action.js';
import {chapters} from './ac60-career.js';
import {cancelGrip,mountGesture,gestureKind,downstreamBar,rotary} from './ac60-gestures.js';
import {mountCargo} from './ac60-cargo-ui.js';
import {mountFreeKit} from './ac60-toolkit.js';
import {bookFor,restraintHint} from './ac60-site-assets.js';
import {mountBinder} from './ac60-binder.js';
import {createSimulation} from './ac60-simulation.js';
import {createFpsRenderer} from './ac60-fps-renderer.js';
import {buildFpsRoom,updateFpsRoom} from './ac60-fps-room.js';
import {buildFpsJo,animateFpsJo} from './ac60-fps-jo.js';
import {bindBack,bindToolTaps} from './ac60-play-input.js';
import {operatorLine} from './ac60-dialogue.js';
import {mountAc60NativeSheet} from './ac60-native-sheet.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';
import {createFactory,operatorSituation,equipment,machineName,operatorLocation,reply,pinName} from './ac60-factory.js';
import {createHall,bay,serviceObjects} from './ac60-hall.js';
import {factoryKey,readJson,scores,recordShift,shiftSummary,publishSummary,shiftNotice,shiftFeedback} from './ac60-shift.js';
import {showOriginal,dossier} from './ac60-original.js';
import {diagramSources} from './ac60-exercises.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {ranges,isOhms,displayReading,continuity,voltageTester} from './ac60-instruments.js';
import {valueLabel} from './ac60-mission-instruments.js';

import {showHardware} from './ac60-hardware-view.js';
import {sections,device} from './ac60-hardware.js';
import {tabletShell,tabletApps} from './ac60-tablet-shell.js';
import {atelierIcon} from './ac60-icons.js';
const belt=[
  ['orders','T','panels','Tablette'],['book','C','book','Schémas'],['meter','M','meter','Multimètre'],
  ['kit','O','inventory','Trousse'],['cargo','I','panels','Inventaire'],['directions','V','pin','Plan'],['workpoint','G','focus','Me guider']
];
const equipmentBar=belt.map(([action,key,icon,name])=>
  '<button data-do="'+action+'" aria-label="'+name+'" title="'+name+' ('+key+')"><kbd>'+key+'</kbd>'+atelierIcon(icon)+'<span>'+name+'</span>'+(action==='orders'?'<b data-badge></b>':'')+'</button>').join('');
const phases=[
  ['plate','begin'],['stop','stop'],['load','secure-load'],['q1','separate'],['q1','lock-electric'],
  ['valve','separate-air'],['valve','lock-air'],['vent','vent'],['gauge','check-air'],['plate','identify'],
  ['prover','prove-before'],['vat','vat'],['prover','prove-after'],['door','clear'],['valve','air-return'],
  ['load','release-load'],['q1','unlock'],['q1','return']
];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(act,caption)=>'<button type="button" data-do="'+act+'">'+caption+'</button>';
const option=(id,label)=>
  '<option value="'+esc(id)+'">'+esc(label)+'</option>';
const numbers=(max)=>Array.from({length:max},(_,i)=>option(i+1,i+1)).join('');
const sheets=new Map(diagramSources.map(f=>[f.page,f.title]));
const sheetName=i=>i===1?'Couverture électrique':i===15?'Couverture pneumatique':(i<15?'Élec. '+(i-1)+'/13':'Pneu. '+(i-15)+'/2')+' · '+sheets.get(i);
const duration=sec=>Math.floor(sec/60)+' min '+String(Math.floor(sec)%60).padStart(2,'0')+' s';
const gestures=['screwA','leadA','screwB','leadB','piece','bin','spare','piece','leadA','screwA','leadB','screwB'];
const instructions=['Desserrer la vis amont','Débrancher le conducteur amont','Desserrer la vis aval','Débrancher le conducteur aval','Déclipser la pièce','Déposer la pièce dans le bac','Choisir la rechange compatible','Monter la pièce','Rebrancher le conducteur amont','Resserrer la vis amont','Rebrancher le conducteur aval','Resserrer la vis aval'];
export function mountFactory(host,options={}){
  const routeName=new URLSearchParams(location.search).get('parcours');
  let mentor=null,mentorAt=0;
  const replay=['distribution','km3','voisine'].includes(routeName);
  const key=factoryKey(options.profile)+(options.lesson?':initiation':replay?':'+routeName:'');
  const saved=options.lesson||readJson(key,null);
  let factory=createFactory({saved}),session=saved?.player||{},hall=null,panel='',page=2,part=null,selected=1;
  let reader=null,raf=0,last=0,painted=0,hudAt=0,saveAt=0,notifyAt=0,eventSeq=0,mode='setup',dead=false;
  const archiveKey=key+':archives';
  let handMeter=false,engaged=null,push=null;
  let paper=null,cargoClose=null,binder=null,bookMode='native',focusId='',focusPin='',focusWire='',lastReport='';
  let tabletApp='',hardwareClose=null,audio=null,doorTimer=0,folioReturn=false,returningHistory=false;
  const zoomByFolio=new Map(),trail=[];
  let restoring=false,currentZone='';
  // Store navigation only. Going back never restores old machine state.
  function rememberView(){
    const m=machine();
    if(panel==='hardware'&&hardwareClose){
      const pose=hardwareClose.snapshot(),zone=currentZone;
      return ()=>hardware(m,zone,pose.id,pose.pin,pose);
    }
    if(panel==='pulpit')return ()=>pulpit(m);
    if(panel==='orders'){const app=tabletApp;return ()=>tickets(app);}
    if(panel==='book'){
      const at={page,bookMode,focusId,focusWire,focusPin,probe};
      return ()=>{({page,bookMode,focusId,focusWire,focusPin,probe}=at);book();};
    }
    if(panel==='repair'&&part){const id=part.id;return ()=>inspect(m,id);}

  }
  function returnToView(){
    const restore=trail.pop();
    if(!restore)return false;
    restoring=true;
    try{restore();}finally{restoring=false;}
    return true;
  }
  function rememberZoom(){
    const node=q('[data-schema-zoom]');
    if(node)zoomByFolio.set(selected+'/'+page,node.value);
    if(paper&&panel==='book')Object.assign(paper.reading??={},{page,bookMode,focusId,focusWire,focusPin,zoom:Object.fromEntries(zoomByFolio)});
  }
  function chime(hz){
    if(audio?.state==='suspended')audio.resume();
    if(!audio||audio.state!=='running')return;
    const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    tone.frequency.value=hz;gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+.14);
    tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+.15);
  }
  let reportQueue=Promise.resolve(),reportState='',result='',probe='',range='VDC',red='',black='';
  const q=s=>host.querySelector(s),machine=()=>factory.machines[selected-1],s=()=>factory.shift;
  const controller=new AbortController(),on=(el,k,fn)=>el.addEventListener(k,fn,{signal:controller.signal});
  host.innerHTML='<section class="v2 uf-app"><header class="uf-head"><button data-do="home">‹ Atelier TSMI</button><h1>Usine virtuelle</h1><button data-do="rank">Classement local</button></header><main class="v2-body"></main><output class="uf-toast" aria-live="polite" hidden></output></section>';
  const main=q('.v2-body'),toast=q('.uf-toast');
  let recentRefusal='';
  function say(msg,refused=false){
    recentRefusal=refused===true?msg:'';
    toast.textContent=msg;toast.hidden=false;notifyAt=performance.now()+5200;
  }
  function persist(journal=false){
    if(!factory.count)return;
    const multimeter=factory.inventory.kit.items.find(o=>o.kind==='meter');
    if(multimeter)multimeter.range=range;
    if(panel==='book')rememberZoom();
    const snap={...factory.snapshot(),savedAt:Date.now(),player:{pose:hall?{...hall.pose}:session.pose,selected,page,red,black,range,bookMode,focusId,focusPin,focusWire}};
    try{localStorage.setItem(key,JSON.stringify(snap));}catch{say('Sauvegarde impossible sur cet appareil. Vérifie l’espace disponible.');return;}
    const reports=s().reports||[],latest=reports.at(-1),stamp=s().id+'-'+reports.length;
    if(latest&&lastReport!==stamp){
      const archive=readJson(archiveKey,[]);
      for(const report of reports)if(!archive.some(r=>r.shift===s().id&&r.id===report.id))archive.push({...report,shift:s().id});
      localStorage.setItem(archiveKey,JSON.stringify(archive));lastReport=stamp;
    }
    if(journal){
      const summary=shiftSummary(snap);
      if(summary!==reportState){reportState=summary;reportQueue=reportQueue.then(()=>publishSummary(snap,options)).catch(()=>{reportState='';if(!dead)say('Progression enregistrée sur ce navigateur. Journal de l’atelier indisponible.');});}
    }
  }
  let cover=null;
  function stopWorld(){mentor=null;engaged?.destroy();engaged=null;releaseButton();cover?.();cover=null;clearTimeout(doorTimer);cargoClose?.();cargoClose=null;if(hardwareClose)red=black=result='';hardwareClose?.();hardwareClose=null;reader?.();reader=null;if(hall){session.pose={...hall.pose};hall.destroy();hall=null;}}
  function previewHall(){
    const scene=document.createElement('canvas');scene.className='shift-preview';scene.ariaHidden='true';
    main.prepend(scene);
    const preview=createSimulation();
    const camera=createFpsRenderer(scene,{
      buildWorld(g){buildFpsRoom(g);buildFpsJo(g);},
      animate(parts,frame,eye,state){updateFpsRoom(parts,state,frame);animateFpsJo(parts,{age:frame.t,playerYaw:.36,wave:.3});}
    });
    let paintedAt=-Infinity;
    cover=now=>{
      if(!now){camera.destroy();return;}
      if(now-paintedAt<65||document.hidden)return;
      paintedAt=now;
      const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:now/1000;
      const aspect=scene.clientWidth/Math.max(1,scene.clientHeight),narrow=aspect<1;
      camera.draw({x:-2.42,y:1.48,z:narrow?3.60:2.96,yaw:-.38-Math.atan((narrow?.16:.34)*aspect)+.028*Math.sin(t*.38),pitch:narrow?-.37:-.05},preview.state,{t,idle:true});
    };
  }
  function setup(){
    stopWorld();mode='setup';panel='';
    const active=factory.count&&!s().finished;
    main.innerHTML='<form class="v2-menu"><small>Multitec — empileur-dépileur de palettes vides</small><h2>Prise de poste</h2>'+
      (active?'<p>'+esc(shiftSummary(factory.snapshot()))+'</p><button class="v2-primary">Reprendre le quart</button>':
      '<label>Prénom ou pseudo<input name="name" maxlength="24" autocomplete="off"></label><label>Multitec · KE50<select name="count">'+numbers(10)+'</select></label>'+
      '<label>Intervention<select name="scenario">'+option('random','Pannes aléatoires')+option('voisine','C’est celle d’à côté · 2 postes')+option('q2','Distribution 400 V / 24 V · montage libre')+option('km3','Levage électrique · bloc inverseur')+'</select></label><label>Quart<select name="mode">'+option('mission','Mission à terminer')+option('endless','Endless · service continu')+'</select></label>'+
      '<label>Maximum de pannes simultanées<select name="limit">'+numbers(10)+'</select></label><label data-goal>Ordres à valider<select name="goal">'+numbers(20)+'</select></label>'+
      '<small>Élévateur électrique KE50 · taquets pneumatiques</small><p>La première panne arrive à la prise de poste. D’autres peuvent suivre pendant le dépannage.</p><button class="v2-primary">Démarrer la production</button>')+'</form>';
    const form=q('form');
    previewHall();
    if(replay){
      form.classList.add('story-card');
      const n=chapters.findIndex(c=>c.id===routeName);
      form.querySelector('small').textContent=(routeName==='distribution'?'TP':'0'+(n+1))+'   /   '+(routeName==='voisine'?'Équipe de quart':chapters[n].name);
      const lesson=document.createElement('a');
      lesson.href='?parcours=initiation';lesson.className='hs-lesson';lesson.textContent='Apprendre à jouer avec Jo';
      form.append(lesson);
      if(routeName==='distribution'){
        const label=document.createElement('label');
        label.className='hs-switch';label.innerHTML='<input name="mentor" type="checkbox"> Guidage pas à pas';
        label.firstChild.checked=active&&typeof s().mentor==='boolean'?s().mentor:new URLSearchParams(location.search).get('guide')==='1';
        form.querySelector('.v2-primary').before(label);
      }
      form.querySelector('h2').textContent=routeName==='voisine'?'C’est celle d’à côté':'Prise de poste';
      for(const field of form.querySelectorAll('label:has(select),label~small'))field.hidden=true;
      if(!active)form.querySelector('.v2-primary').textContent='Prendre mon quart   →';
    }
    if(!active){
      form.elements.name.value=options.pseudo||s().name||'';form.elements.count.value=factory.count||3;form.elements.limit.value=s().limit;form.elements.goal.value=s().goal;form.elements.mode.value=s().mode;
      if(replay){form.elements.scenario.value=routeName==='distribution'?'q2':routeName;form.elements.count.value=routeName==='voisine'?'2':'1';form.elements.goal.value='1';form.elements.limit.value='1';}
      const configureStory=()=>{
        const fixed=form.elements.scenario.value==='voisine';
        for(const [field,value] of [['count','2'],['mode','mission'],['limit','1'],['goal','1']]){
          form.elements[field].disabled=fixed;if(fixed)form.elements[field].value=value;
        }
        q('.v2-menu>h2').textContent=fixed?'C’est celle d’à côté':'Prise de poste';
        q('.v2-menu>p').textContent=fixed?'Deux postes en route. Surveille la tablette, Jo a encore un doute.':routeName==='distribution'?'Le pupitre reste noir. Retrouve la cause et relance la production.':routeName==='km3'?'La palette arrive, mais le levage ne suit plus.':'La première panne arrive à la prise de poste.';
      };
      form.elements.scenario.onchange=configureStory;configureStory();
      const goal=()=>q('[data-goal]').hidden=replay||form.elements.mode.value==='endless';form.elements.mode.onchange=goal;goal();
    }
    form.onsubmit=e=>{e.preventDefault();if(!active){
      const data=new FormData(form);factory.destroy();factory=createFactory();session={};selected=1;red=black='';page=2;
      factory.configure(+data.get('count'),{scenario:data.get('scenario'),mode:data.get('mode'),limit:+data.get('limit'),goal:+data.get('goal')});selected=factory.machines.find(m=>m.order)?.id||1;s().name=String(data.get('name')||'Technicien').trim().slice(0,24)||'Technicien';
    }else{
      selected=Math.min(factory.count,session.selected||1);page=session.page||2;red=black='';range=factory.inventory.at('main')?.range||session.range||'VDC';focusId=session.focusId||'';focusPin=session.focusPin||'';focusWire=session.focusWire||'';bookMode=session.bookMode||'native';
    }
    s().mentor=!!form.elements.mentor?.checked;
    enter();persist(true);};
  }
  function carry(act){
    const inv=factory.inventory,held=inv.at('main');
    if(engaged||panel)return;
    if(act==='drop'){
      const dropped=hall.drop();
      say(dropped?'Objet au sol. Vise-le pour le reprendre.':'Pas de place ici ou objet impossible à déposer.');
      if(dropped){handMeter=false;red=black=result='';}
    }else if(held&&!inv.fuses().includes(held)){
      inv.stow();handMeter=false;red=black=result='';
      say('Mains libres.');
    }
    else{
      const o=inv.fuses().includes(held)?held:inv.fuses().find(o=>!o.used)||inv.fuses()[0];
      if(!o)return say('Plus de cartouche en poche. V · Magasin de pièces');
      inv.pocket(o.id);handMeter=false;
      say(o.ref+(o.place==='main'?' en main.':' rangée.'));
    }
    persist();hud();
  }
  function quick(slot){
    if(panel||engaged)return;
    const inv=factory.inventory,kit=inv.kit,{kind,label}=inv.quick(slot);
    if(kind==='meter'&&handMeter&&isOhms(range)){engage(machine(),'meter');return;}
    if(kind==='vat'&&inv.at('main')?.kind==='vat'){engage(machine(),'prover');return;}
    if(!inv.equipSlot(slot)){
      say(kind==='lock'?'Prends un cadenas dans le tiroir du haut de la servante.':(label||'Case libre')+' · I pour retrouver ou déplacer un objet.',true);
      return;
    }
    kit.active=slot;red=black=result='';
    handMeter=kind==='meter';
    if(kind==='meter')say('Tourne le sélecteur. En Ω ou CONT, F pour mettre les pointes en contact.');
    if(kind==='vat')say('Clic gauche · Autotest du VAT. F · Réunir les pointes à la main. E · Viser les bornes.');
    if(kind==='tablet'||kind==='notes')tickets(kind==='notes'?'carnet':'');
    if(kind==='book')book();
    hud();persist();
  }
  function enter(){
    cover?.();cover=null;mode='hall';panel='';main.innerHTML='<div class="v2-world"><canvas tabindex="0" aria-label="Atelier 3D partagé"></canvas><div class="v2-picks"></div><div class="v2-cross">+</div><div class="v2-hud"><strong data-status></strong><span data-goal-line></span><span data-carried></span></div><div class="v2-focus"></div><div class="v2-stick"><i></i></div><button class="v2-use" data-do="use">E · agir</button><div class="v2-workspace" hidden></div><aside class="v2-panel" hidden></aside></div>'+
      '<nav class="v2-bar" aria-label="Équipement">'+equipmentBar+'</nav>';
    bindToolTaps(q('.v2-bar'));
    const held=document.createElement('div');held.className='ac-hand-meter';held.hidden=true;
    held.innerHTML='<small>AC60   /   TRMS</small><output>— — —</output><button type="button" data-do="dial" aria-label="Tourner le sélecteur">VDC</button><div><i>V Ω</i><i>COM</i></div>';
    q('.v2-world').append(held);
    const pocket=document.createElement('div');pocket.className='ac-carry';
    pocket.innerHTML=button('pocket','P · Poche')+button('drop','X · Poser au sol');
    q('.v2-world').append(pocket);
    const dial=held.querySelector('[data-do=dial]'),scales=ranges;
    dial.innerHTML='<i></i><span></span>';
    rotary(dial,{start:(scales.indexOf(range)-1)*46,min:-46,max:92,
      commit:v=>{range=scales[Math.round(v/46)+1];result='';chime(340);hud();persist();}});
    const belt=document.createElement('nav');belt.className='ac-quick';belt.ariaLabel='Outils rapides';
    for(let i=1;i<=factory.inventory.kit.slots.length;i++){const b=document.createElement('button');b.dataset.slot=i;b.onclick=()=>quick(i);belt.append(b);}
    bindToolTaps(belt);q('.v2-world').append(belt);
    hall=createHall(q('.v2-world'),factory,{saved:session.pose,onUse:use,onTool:quick,report:msg=>{handMeter=factory.inventory.at('main')?.kind==='meter';chime(295);say(msg);persist();hud();}});eventSeq=factory.events.at(-1)?.seq||0;
    if(window.AudioContext&&!audio&&s().muted!==true)audio=new AudioContext();
    handMeter=factory.inventory.at('main')?.kind==='meter';
    const pending=factory.inventory.kit.gesture;
    if(pending?.key==='vat'){factory.inventory.kit.gesture=null;if(machine().door)use({m:machine(),key:'vat'});}
    else if(pending&&pending.station===selected)engage(machine(),pending.key,pending);
    if(s().mentor){
      const world=q('.v2-world');
      world.classList.add('hs-guided');
      if(s().lesson)world.classList.add('hs-apprentice');
      mentor=createMentor(world,{waypoint:(id,key)=>hall.waypoint(id,key),get moving(){return hall.moving;}},{
        status:mentorStatus,
        drive(key,reachable){
          const m=machine();
          if(!reachable){q('.v2-bar [data-do=workpoint]').click();return;}
          if(key==='cart'||key==='cart-vat'||key==='rack'){hall.collect(key,m);return;}
          if(key==='equip-vat'){factory.inventory.equip('vat');handMeter=false;hud();persist();return;}
          if(key==='exit')return leaveShift();
          use({m,key});
          chime(410);hud();
        }
      });
      if(machine().order&&!machine().order.history?.some(e=>e.kind==='aide'))
        factory.record(machine(),'aide','Parcours guidé de distribution.');
    }
    hud();if(!engaged&&!mentor)say(matchMedia('(pointer:coarse)').matches?'Plan → Servante · Stick à gauche · Glisse à droite pour regarder':'V pour la servante · ZQSD / WASD · Clic droit pour revenir · Tab pour le curseur');
  }
  function mentorStatus(){
    const m=machine(),info={m,id:m.id,panel,busy:!!engaged,range,red,black};
    if(s().closed>=s().goal)return {...info,id:0,key:'exit',label:'Sortir de l’atelier'};
    const [key,label]=nextPoint(m);
    if(key==='prover'&&factory.inventory.at('main')?.kind!=='vat'&&factory.inventory.available('vat'))
      return {...info,key:'equip-vat',label:'Sors le VAT'};
    return {...info,key:m.order?.testing?'':key,label:fieldTask(m,key,label)};
  }
  function hud(){
    const n=factory.numberOfFaults(),m=machine(),info=s().mode==='endless'?'Endless':s().closed+' / '+s().goal+' OT';
    q('[data-status]').textContent=info+'  ·  '+n+' / '+s().limit+' pannes  ·  '+s().points+' pts';
    const target=m?bay(m.id):null,dist=target?Math.round(Math.hypot(hall.pose.x-(target.x-2.28),hall.pose.z-target.z-2.25)):0;
    q('[data-goal-line]').textContent=s().mode==='mission'&&s().closed>=s().goal?'Mission accomplie · rejoindre la porte SORTIE':m?machineName(m.id)+' · '+m.operator+' · '+dist+' m'+(m.order?.retry?' · Essai interrompu · Reprendre le diagnostic':''):'';

    if(mentor&&s().closed<s().goal)q('[data-goal-line]').textContent=mentorStatus().label;
    if(s().lesson)q('[data-status]').textContent='01   /   '+(s().closed?'Retour de production':m.order?.testing?'Essai en cours':
      m.safety.state.repaired?'Remise en service':m.safety.canRepair()?'Diagnostic':'Mise en sécurité');
    q('[data-badge]').textContent=factory.unread||'';
    const held=q('.ac-hand-meter');
    held.hidden=!handMeter||!!panel||!!factory.inventory.kit.gesture;
    q('.v2-bar [data-do=meter]').setAttribute('aria-pressed',String(handMeter));
    if(red&&black&&(panel==='hardware'||panel==='book'||!held.hidden)){
      const value=reachable()?displayReading(factory.sample(m,range,red,black),range):'— — —';
      const lcd=q('.hw-instrument .hw-reading')||q('[data-reading]');
      if(lcd&&lcd.textContent!==value)lcd.textContent=value;
      result=value;
    }
    if(!held.hidden){
      held.querySelector('output').textContent=result||displayReading(null,range);
      const dial=held.querySelector('button');
      if(!dial.hasAttribute('data-gripped'))dial.style.setProperty('--notch',(ranges.indexOf(range)-1)*46+'deg');
      dial.querySelector('span').textContent=range;
    }
    const inv=factory.inventory,kit=inv.kit,heldItem=inv.at('main');
    if(handMeter&&!inv.available('meter')){handMeter=false;held.hidden=true;}
    const carriedFuse=heldItem;
    q('.ac-carry').hidden=!!panel||!!engaged||!carriedFuse;
    const strip=q('.ac-quick');strip.hidden=!!panel;
    for(const slot of strip.children){
      const i=+slot.dataset.slot,{kind,label,detail,available,active}=inv.quick(i);
      if(slot.dataset.kind!==kind){
        slot.dataset.kind=kind;
        slot.innerHTML='<kbd>'+i+'</kbd>'+atelierIcon(({notes:'book',tablet:'panels',part:'link',gear:'check',restraint:'lock',dossier:'book'})[kind]||kind)+'<small></small>';
      }
      slot.title=slot.ariaLabel=label||'Case libre';
      const text=slot.querySelector('small');
      if(text.textContent!==(detail||''))text.textContent=detail||'';
      slot.classList.toggle('empty',!available);
      slot.setAttribute('aria-pressed',String(active));
    }
    q('[data-carried]').textContent=[heldItem?.ref,inv.locks().filter(o=>o!==heldItem).map(o=>o.id).join(' · ')].filter(Boolean).join('   ');
  }
  function closePanel(){
    releaseButton();trail.length=0;main.dataset.view='';
    if(panel&&history.state?.ac60Panel===s().id){returningHistory=true;history.back();}
    handMeter=factory.inventory.at('main')?.kind==='meter';
    clearTimeout(doorTimer);doorTimer=0;rememberZoom();folioReturn=false;cargoClose?.();cargoClose=null;if(hardwareClose)red=black=result='';hardwareClose?.();hardwareClose=null;reader?.();reader=null;panel='';part=null;q('.v2-panel').hidden=true;const work=q('.v2-workspace');work.hidden=true;work.replaceChildren();work.classList.remove('work-controls');hall.closeInspection();hall.setActive(true);}
  function prepareView(name,inspect=false){
    releaseButton();
    if(!restoring&&panel&&(panel!==name||name==='hardware')){
      const restore=rememberView();if(restore)trail.push(restore);
    }
    main.dataset.view=name;
    if(!panel&&history.state?.ac60Panel!==s().id)history.pushState({ac60Panel:s().id},'');
    rememberZoom();cargoClose?.();cargoClose=null;if(hardwareClose)red=black=result='';hardwareClose?.();hardwareClose=null;reader?.();reader=null;
    const work=q('.v2-workspace');work.hidden=true;work.replaceChildren();work.classList.remove('work-controls');
    const sheet=q('.v2-panel');sheet.hidden=true;sheet.replaceChildren();
    panel=name;hall.setActive(false);
    if(!inspect)hall.closeInspection();
    q('.ac-hand-meter').hidden=true;
    if(name==='hardware'||name==='orders'||name==='book')toast.hidden=true;
  }
  function drawer(name,title,body,{inspect=false}={}){
    prepareView(name,inspect);
    if(inspect){
      const work=q('.v2-workspace');work.hidden=false;work.classList.add('work-controls');
      work.innerHTML='<header class="work-head"><strong>'+esc(title)+'</strong><div class="work-exit">'+button('back','Retour')+'<button data-do="close" aria-label="Quitter le gros plan">×</button></div></header><div class="work-command-strip">'+body+'</div>';
      return;
    }
    const el=q('.v2-panel');el.hidden=false;el.classList.toggle('tablet-panel',name==='orders');el.classList.toggle('compact',inspect);el.classList.toggle('wide',name==='book');
    el.innerHTML='<header><h2>'+esc(title)+'</h2>'+button('back','Retour')+button('close','Fermer')+'</header><div class="v2-panelbody">'+body+'</div>';
  }
  function nextPoint(m){
    if(m?.order?.retry)return ['plate','Reprendre le diagnostic ou consigner à nouveau'];
    if(!m)return ['plate','Identifier le poste'];
    const state=m.safety.state,next=phases[state.next];
    if(state.next===2){const hint=restraintHint(factory.inventory,m);if(hint)return hint;}
    if(state.next===16&&factory.inventory.at('main')?.id===m.restraintId)return ['rack','Range '+m.restraintId+' au râtelier'];
    if(next?.[1]?.startsWith('lock-')){
      const inv=factory.inventory,count=inv.locks().length;
      if(count<(next[1]==='lock-electric'&&!state.airLocked?2:1)){
        const drawer=inv.kit.cart.drawer;
        const tray=inv.kit.items.some(o=>o.kind==='lock'&&o.place.startsWith('plateau/'));
        return ['cart',tray?'Reprends le cadenas sur le plateau':!drawer?'Ouvre le tiroir du haut':
          drawer!==1?'Referme le tiroir':count?'Prends le second cadenas':'Prends un cadenas'];
      }
    }
    if(['prover','vat'].includes(next?.[0])&&!factory.inventory.available('vat'))return ['cart-vat','Reprends le VAT'];
    if(next?.[0]==='vat'&&!m.door)return ['door','Ouvrir l’armoire pour la VAT'];
    if(state.stage==='isolated'&&!state.repaired)return m.door?['cabinet','Examiner les composants et les conducteurs']:['door','Ouvrir l’armoire'];
    if(next?.[0]==='prover')return ['prover','Autotest du VAT en main · clic gauche ou F'];
    if(next)return [next[0],serviceObjects[next[0]][3]];
    if(state.stage==='returned'&&!m.sim.state.armed)return ['reset','Réarmer avec S5'];
    return ['test','Essai au pupitre'];
  }
  function reportsHtml(){
    return readJson(archiveKey,[]).slice().reverse().map(r=>'<details class="v2-report"><summary>'+esc(r.id+' · '+r.machine+' · '+(r.partial?'quart interrompu':r.points+' pts')+' · '+(r.autonomous===true?'réussi en autonomie':r.assisted?'avec accompagnement':r.partial?'interrompu':r.autonomous===undefined?'autonomie non documentée':'contrôles incomplets'))+'</summary><p>'+esc(duration(r.seconds)+' d’arrêt · '+r.lost+' palettes estimées à 30 s/palette')+'</p><p>'+esc(Object.entries(r.marks).map(([k,v])=>k+' '+v).join(' · '))+'</p><p>'+esc(r.observations)+'</p>'+(r.findings||[]).map(v=>'<p>'+esc(v)+'</p>').join('')+r.history.map(e=>'<p>'+esc(duration(e.time)+' · '+e.kind+' · '+e.text)+'</p>').join('')+'</details>').join('');
  }
  function tickets(app=tabletApp){
    const apps=[...tabletApps,['plan','Plan de l’atelier','pin'],['post','Équipement','circuit']];

    const orders=factory.machines.filter(m=>m.order);
    const rows=orders.map(m=>'<button class="v2-ticket" data-guide="'+m.id+'"><b>'+m.order.id+' · '+machineName(m.id)+'</b><span>'+esc(m.order.symptom)+'</span><small>'+m.operator+' · '+operatorLocation(m)+' · Rejoindre →</small></button>').join('');
    drawer('orders','Tablette de maintenance','');tabletApp=app;
    const body=q('.v2-panelbody'),shell=tabletShell();body.classList.add('fps-panel-content');body.append(shell);
    const get=sel=>shell.querySelector(sel);
    get('.fps-tablet-status').textContent=orders.length+' OT en cours';
    get('.fps-tablet-banner span').textContent='QUART DE '+(s().name||'Technicien').toLocaleUpperCase('fr');
    get('.fps-tablet-banner strong').textContent='Atelier de palettisation';
    const home=get('.fps-tablet-home'),application=get('.fps-tablet-app');
    home.hidden=!!app;application.hidden=!app;
    for(const [id,title,icon] of apps){
      const tile=document.createElement('button');tile.type='button';tile.dataset.tabletApp=id;
      tile.innerHTML='<span class="fps-app-tile">'+atelierIcon(icon)+'</span><span>'+title+'</span>';
      tile.onclick=()=>tickets(id);get('.fps-tablet-apps').append(tile);
    }
    const first=orders.find(m=>m.id===selected)||orders[0];
    if(!app&&first)home.insertAdjacentHTML('beforeend','<button class="v2-ticket" data-guide="'+first.id+'"><b>'+first.order.id+' · '+machineName(first.id)+'</b><small>'+esc(first.order.symptom)+' · Rejoindre →</small></button>');
    const m=machine();
    if(app){
      get('.fps-tablet-app h3').textContent=apps.find(a=>a[0]===app)[1];
      const pageEl=get('.fps-tablet-page');
      if(app==='plan')pageEl.innerHTML='<div class="bay-map">'+factory.machines.map(post=>
        '<article><button data-guide="'+post.id+'">'+machineName(post.id)+'<small>'+(post.order?post.order.id:'Production')+'</small></button><button data-meet="'+post.id+'">'+post.operator+'<small>RDV au pupitre</small></button></article>'
      ).join('')+'</div>'+button('guide-cart','Rejoindre la servante')+button('guide-store','Magasin de pièces')+button('guide-coffee','Pause café')+button('guide-yard','Cour extérieure')+button('recover-cart','Ramener la servante au départ')+button('guide-exit','Rejoindre la porte de sortie')+button('workpoint','Approcher du point d’intervention');
      if(app==='post'){
        pageEl.innerHTML='<p>'+machineName(m.id)+'</p><div class="bay-map">'+Object.entries(sections).map(([id,title])=>
          '<button data-zone="'+id+'" '+(id==='cabinet'&&!m.door?'disabled':'')+'>'+title+'</button>').join('')+'</div>';
      }
      if(app==='ordre')pageEl.innerHTML=rows||'<p>Aucun ordre ouvert.</p>';
      if(app==='gmao')pageEl.innerHTML=reportsHtml()+factory.events.slice(-20).reverse().map(e=>'<p><b>'+machineName(e.machine)+'</b> · '+esc(e.text)+'</p>').join('');
      if(app==='carnet'){
        pageEl.innerHTML='<label>'+machineName(selected)+' · observations de l’intervention<textarea maxlength="1500" rows="3"></textarea></label>'+ (m.order?.measurements||[]).map(r=>'<p>'+esc(pinName(r.a)+' / '+pinName(r.b)+' · '+valueLabel(r.result))+'</p>').join('');
        const note=pageEl.querySelector('textarea');note.value=m.order?(m.order.observations||''):(s().notes?.[selected]||'');note.oninput=()=>{(s().notes??={})[selected]=note.value;if(m.order){m.order.observations=note.value;if(!m.order.history?.some(e=>e.kind==='montage'))m.order.diagnosticWritten=!!note.value.trim();}persist();};
        note.onchange=()=>{if(m.order&&note.value.trim()){factory.record(m,'observation',note.value.trim());persist();}};
      }
      if(app==='ressources')pageEl.innerHTML=button('book','Ouvrir le classeur constructeur')+button('meter','Multimètre du poste');
      if(app==='reglages')pageEl.textContent=(s().mode==='endless'?'Service continu':'Mission')+' · '+factory.count+' machines · '+s().limit+' pannes simultanées maximum · '+s().points+' points.';
    }
    if(app==='reglages'){
      const section=get('.fps-tablet-page');
      const label=document.createElement('label'),select=document.createElement('select');
      label.textContent='Qualité graphique ';select.ariaLabel='Qualité graphique';
      for(const [id,title] of [['auto','Automatique'],['low','Faible'],['medium','Moyen'],['high','Élevé']])select.add(new Option(title,id));
      select.value=s().quality||'auto';select.onchange=()=>{s().quality=select.value;persist();};
      label.append(select);section.append(document.createElement('br'),label);
      const look=document.createElement('label'),slider=document.createElement('input');
      look.textContent='Sensibilité du regard ';slider.type='range';slider.min='.45';slider.max='2';slider.step='.05';slider.value=s().sensitivity||1;
      const sort=document.createElement('button');sort.textContent='Organiser les raccourcis · I';
      sort.onclick=()=>openCargo();section.append(sort);
      slider.oninput=()=>{s().sensitivity=Number(slider.value);persist();};look.append(slider);section.append(look);
    }
    if(app==='reglages'&&window.AudioContext){
      const b=document.createElement('button');b.type='button';b.textContent=audio?'Couper le signal de la tablette':'Activer le signal de la tablette';
      b.onclick=async()=>{s().muted=!!audio;if(audio){await audio.close();audio=null;}else{audio=new AudioContext();await audio.resume();chime(540);}tickets(app);};
      get('.fps-tablet-page').append(document.createElement('br'),b);
    }
    get('.fps-tablet-back').onclick=get('.fps-tablet-home-key').onclick=()=>tickets('');
    factory.read();
  }
  function directions(){tickets('plan');}
  function leaveShift(){
    if(s().lesson){
      if(!s().closed){say('Le poste attend encore son essai. Reviens quand la palette est sortie.');return;}
      end();return;
    }
    drawer('exit','Porte de sortie','<p>'+s().closed+' ordre(s) validé(s) · '+s().points+' points · '+duration(s().seconds)+'</p><p>'+ (factory.numberOfFaults()?'Des interventions sont encore ouvertes. Le bilan conserve les ordres validés.':'Tu peux rendre ton quart.')+'</p>'+button('finish','Sortir et enregistrer mon score')+button('close','Rester dans l’atelier'));
  }
  function ranking(){
    const rows=scores();return rows.length?'<ol class="v2-ranking">'+rows.map(r=>'<li><b>'+esc(r.name)+'</b> · '+r.points+' pts <small>'+ (r.mode==='endless'?'Endless':'Mission')+' · '+r.count+' machines · plafond '+r.limit+' · '+r.closed+' OT · '+duration(r.seconds)+'</small></li>').join('')+'</ol>':'<p>Aucun quart terminé sur ce navigateur.</p>';
  }
  function end(){
    if(!factory.finish())return;persist(true);recordShift(s(),factory.count);stopWorld();mode='summary';panel='';
    if(s().lesson){
      const report=s().reports.at(-1),errors=(report.history||[]).filter(event=>event.kind==='refus'||event.kind==='rappel de sécurité').length;
      main.innerHTML='<section class="hs-diploma"><small>✓   MISSION 01   /   PREMIÈRE PALETTE</small>'+
        '<h2>Ça roule !</h2><p>« Deux palettes et une panne avant la pause. Tu vas nous donner une réputation. »</p>'+
        '<strong>JO   /   ÉQUIPE DU MATIN</strong><div class="hs-earned">S8  ✓   ·   Q2  ✓   ·   Essai  ✓</div>'+
        '<p>La cartouche de Q2 coupait la commande. Son remplacement a permis de réalimenter le pupitre. Le cycle complet confirme la reprise.</p>'+
        '<p>Intervention guidée   ·   '+s().points+' pts   ·   '+errors+' rappel(s)</p>'+
        '<a class="v2-primary" href="?parcours=voisine">02   /   C’est celle d’à côté   ›</a>'+
        '<div class="hs-record">'+reportsHtml()+'</div>'+button('home','Retour au dépôt')+'</section>';
      previewHall();return;
    }
    const verdict=s().mode==='endless'?'Fin du service continu':s().closed>=s().goal?'Mission accomplie':'Mission interrompue';
    main.innerHTML='<section class="v2-menu"><small>'+verdict+'</small><h2>'+s().points+' points</h2><p>'+esc(shiftSummary(factory.snapshot()))+' · '+duration(s().seconds)+'</p><h3>Classement sur ce navigateur</h3>'+ranking()+reportsHtml()+button('setup','Préparer un nouveau quart')+button('home','Retour à l’atelier')+'</section>';
    if(routeName==='voisine'&&s().closed>=s().goal){
      const next=chapters[chapters.findIndex(c=>c.id===routeName)+1];
      if(next){
        const link=document.createElement('a');link.className='v2-primary';link.href='?parcours='+next.id;
        link.textContent='Suite   ›   '+next.name;q('.v2-menu h2').after(link);
      }
    }
  }
  function meterBar(){
    const pins=option('','Choisir une borne')+circuit.points.map(p=>option(p.id,p.label)).join('');
    return '<div class="v2-meter"><label>Calibre<select data-range>'+ranges.map(id=>option(id,id)).join('')+'</select></label><label>Pointe rouge<select data-red>'+pins+'</select></label><label>Pointe noire<select data-black>'+pins+'</select></label>'+button('measure','Mesurer')+'<output data-reading>'+esc(result||'—')+'</output></div>';
  }
  function linkMeter(){q('[data-range]').value=range;q('[data-red]').value=red;q('[data-black]').value=black;}
  function openCargo(kit=false){
    if(engaged)return;
    drawer(kit?'kit':'cargo',kit?'Trousse à outils':'Inventaire','');
    const inv=factory.inventory;
    const mount=kit?mountFreeKit:mountCargo;
    cargoClose=mount(q('.v2-panelbody'),inv,{
      change(){handMeter=inv.at('main')?.kind==='meter';red=black=result='';persist();hud();},
      close:closePanel
    });
  }
  function book(){
    const {item,message}=bookFor(factory.inventory,machine());
    if(!item){say(message);return;}
    if(paper!==item){
      const initial=panel==='hardware';
      paper=item;
      if(!initial&&item.reading?.page){
        ({page,bookMode,focusId,focusWire,focusPin}=item.reading);
        zoomByFolio.clear();
        for(const [k,v] of Object.entries(item.reading.zoom||{}))zoomByFolio.set(k,v);
      }
    }
    const other=!!paper.station&&paper.station!==selected;
    if(other)probe='';
    drawer('book','Classeur · '+(paper.ref||machineName(selected))+(other?' · lecture seule':''),'<div class="v2-bookbar"><label>Document<select data-bookmode>'+option('pdf','PDF constructeur')+option('native','Installation · schéma interactif')+'</select></label><label>Folio<select data-page>'+Array.from({length:17},(_,i)=>option(i+1,sheetName(i+1))).join('')+'</select></label><label>Outil<select data-probe>'+option('','Lecture')+option('act','Manœuvrer les organes')+option('red','Pointe rouge')+option('black','Pointe noire')+option('potential','Aide · bornes sous tension')+'</select></label><a href="'+dossier+'" target="_blank" rel="noopener">PDF</a><a href="'+new URL('../registre-ac60.html',import.meta.url)+'" target="_blank" rel="noopener">Registre des appareils</a></div><div data-paper></div>'+meterBar());
    q('[data-page]').value=page;q('[data-probe]').value=probe;q('[data-bookmode]').value=bookMode;linkMeter();
    const body=q('.v2-panelbody');
    binder=mountBinder(body,{page,sheetName,item,persist,
      jump(entry){
        if(entry.page<1||entry.page>17)return;
        rememberZoom();page=entry.page;focusId=entry.id||'';focusPin=entry.pin||'';focusWire=entry.wire||'';
        if(entry.id||entry.wire)bookMode='native';
        book();
      },
      onMode(value){bookMode=value;probe='';book();},
      onProbe(value){const control=q('[data-probe]');control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));}
    });
    binder.sync();
    if(other){q('[data-probe]').disabled=true;q('[data-do=measure]')?.setAttribute('disabled','');}
    function placeLead(id){
      if(other)return;
      if(!reachable())return say('Rejoins le poste pour poser les pointes.');
      if(probe==='red')red=id;else black=id;
      result=red&&black?sampleMeter(machine()):'';
      probe=probe==='red'?'black':'red';q('[data-probe]').value=probe;
      q('[data-reading]').textContent=result||'—';linkMeter();binder.sync();persist();
    }
    if(bookMode==='native'&&page!==1&&page!==15){
      const area=q('[data-paper]'),m=factory.machines[(paper.station||selected)-1]||machine();
      const jump=document.createElement('button');jump.type='button';jump.dataset.locate='';
      function locate(id,pin=''){focusId=id;focusPin=pin;jump.hidden=!device(id)&&!/^([QI])0\./.test(id);jump.textContent='Voir '+id+' dans le poste';}
      jump.onclick=()=>{if(other)return say('Rejoins le poste de ce dossier.');let id=focusId,term=focusPin;if(/^[IQ]0\./.test(id)){term=id;id=id[0]==='I'?'MOD1':'MOD3';}
        if(!reachable()){say('Rejoins '+machineName(selected)+' pour examiner le matériel.');return;}
        if(device(id).section==='cabinet'&&!m.door){say('Ouvre la porte de l’armoire pour examiner '+id+'.');return;}hardware(m,device(id).section,id,term);folioReturn=true;};
      locate(focusId,focusPin);area.before(jump);
      reader=mountAc60NativeSheet(area,{id:'ac60:'+page,sourceId:page},{getAc60State:()=>m.sim.state,partId:focusId,ac60Focus:{pin:focusPin,wire:focusWire},getAc60:()=>m.sim,ac60CanAct:()=>!other&&probe==='act'&&reachable(),
        ac60PinStyle:term=>{const node=ac60ProbeForTerminal(page,term);return node?{red:node===red,black:node===black,live:probe==='potential'&&Math.abs(circuit.potential(m.sim.state,node))>1}:null;},
        onAc60Wire:(number,here)=>{focusWire=number;if(here)locate(here.part,here.pin);},
        onSelectPart:(id,pin)=>{focusWire='';locate(id,pin);},ac60Probing:()=>['red','black'].includes(probe),onAc60Pin:term=>{
          if(!reachable())return say('Rejoins le poste pour poser les pointes.');
          const node=ac60ProbeForTerminal(page,term);if(!node)return say('Point hors du modèle de mesure.');
          placeLead(node);
        }});
      const zoom=q('[data-schema-zoom]');
      if(zoom){
        zoom.value=zoomByFolio.get(selected+'/'+page)||(area.clientWidth<540?'2':'1');
        zoom.onchange({target:zoom});
        const found=[...area.querySelectorAll('[data-schema-part]')].find(el=>el.dataset.schemaPart===focusId);
        if(found)found.scrollIntoView({block:'nearest',inline:'center'});
      }
      return;
    }
    reader=showOriginal(q('[data-paper]'),page,{tool:()=>probe,selection:()=>({red,black}),readState:()=>machine().sim.state,command(action){
      if(other)return;
      if(!reachable())return say('Rejoins '+machineName(selected)+' pour manœuvrer ce poste.');
      const m=machine(),ok=m.sim.dispatch(action);
      if(ok&&m.order?.testing&&!m.sim.state.running&&!m.sim.state.cycleComplete)m.order.testing=false;
      say(ok?m.sim.state.phaseLabel:'Commande verrouillée.');persist();
    },onPin(p){if(!['red','black'].includes(probe))return;placeLead(p.id);}});
  }
  function reachable(){
    const b=bay(selected);return Math.abs(hall.pose.x-b.x)<=3.8&&Math.abs(hall.pose.z-b.z)<=2.9;
  }
  function sampleMeter(m){
    const sample=factory.measure(m,range,red,black);
    if(range==='CONT'&&continuity(sample))chime(2140);
    if(['unsafe','live'].includes(sample.status))say(valueLabel(sample));
    return displayReading(sample,range);
  }
  function meter(){
    if(!factory.inventory.available('meter')){say('Le multimètre est sur la servante.');return;}
    if(panel==='hardware'&&hardwareClose?.shortcut('KeyM'))return;
    if(panel==='book'){q('.v2-panelbody').classList.toggle('measure-open');return;}
    if(panel)closePanel();
    handMeter=!handMeter;
    if(handMeter){
      factory.inventory.equip('meter');
      say('Vise un appareil ou ouvre le classeur avec C. Les pointes se posent sur les bornes.');
    }else{toast.hidden=true;factory.inventory.stow();}
    hud();persist();
  }
  function hardware(m,zone,initial,initialPin,view){
    if(zone==='cabinet'&&!m.door){say('Ouvre la porte de l’armoire pour accéder aux rails.');return;}
    prepareView('hardware');
    const work=q('.v2-workspace');
    work.hidden=false;
    currentZone=zone;
    work.innerHTML='<header class="work-head"><strong>'+esc(zone==='kp'||zone==='kh'?'Dossier d’option':machineName(m.id))+' · '+esc(sections[zone])+'</strong><div class="work-exit">'+button('back','Retour')+'<button data-do="close" aria-label="Quitter le gros plan">×</button></div></header><div data-hardware></div>';
    bindToolTaps(q('.work-exit'));
    const aliases={S4:'Contact S4',S6:'Contact S6',S7:'Contact S7',S9:'Fin de course S9',S11:'Fin de course S11',YV0:'Électrovanne YV0',YV1:'Électrovanne YV1'};
    if(initial){focusId=initial;focusPin=initialPin||'';}
    const tester=zone==='cabinet'&&factory.inventory.at('main')?.kind==='vat'?
      voltageTester(m,(mode,a,b)=>factory.sample(m,mode,a,b),persist,()=>{
        if(panel!=='hardware'||m!==machine()||m.safety.state.next!==11||!m.door)return;
        closePanel();use({m,key:'vat',committed:true});hud();
      },chime):null;
    hardwareClose=showHardware(q('[data-hardware]'),zone,m,{initial,initialPin,view,
      tester,handMeter,inventory:factory.inventory,onChange:persist,worldCamera:hall.hardwareCamera,layout:hall.hardwareLayout(zone),equipment:s().equipment,
      follow(id,pin){const dest=device(id);hardware(m,dest.section,id,dest.pins.some(p=>p.name===pin)?pin:'');},
      remember(id,pin){focusId=id;focusPin=pin;},
      workQ2(op,arg,tool,spare,id){chime(tool==='driver'?380:215);const msg=factory.physical(m,op,arg,tool,spare,id);persist();return msg;},
      releaseQ2(){const msg=factory.finishWork(m);persist();return msg;},
      showFolio(n,id,pin){page=n;focusId=id;focusPin=pin;focusWire='';book();},repairs:id=>m.order&&id!=='Q2'?hall.devices(aliases[id]||id).filter(part=>
        !['up-coil','down-coil'].includes(part.id)||m.order.progress[part.id]>0):[],
      repair:id=>inspect(m,id),changeMode(mode){
        if(!m.sim.dispatch('s8-'+mode))say('Le sélecteur est verrouillé pendant cette intervention.');
        else {if(m.order?.testing&&mode!=='electric')m.order.testing=false;say(m.sim.state.phaseLabel);persist();}
      },
      meter:{clear(){red=black=result='';},range:()=>range,contacts:node=>[node===red?'red':'',node===black?'black':''].filter(Boolean).join(' '),setRange(v){range=v;result=red&&black?sampleMeter(m):'';persist();},
        live:()=>red&&black?displayReading(factory.sample(m,range,red,black),range):'',
        reading:()=>result||displayReading(null,range)},
      onProbe(color,node){
        if(color==='red')red=node;else black=node;
        result=red&&black?sampleMeter(m):'';
        if(mentor)toast.hidden=true;
        else say((color==='red'?'Rouge':'Noire')+' · '+pinName(node)+(result?' · '+result:' · pose l’autre pointe'));
        persist();
      },
      perform:new Map([...Object.entries({S2:'guard-left',S3:'guard-right',S4:'estop',S6:'estop-right',S7:'estop-left'}).map(([id,action])=>[id,['Manœuvrer '+id,()=>{say(m.sim.dispatch(action)?m.sim.state.phaseLabel:'Commande verrouillée.');persist();}]]),
        ['S5',['Appuyer sur S5',()=>say(m.sim.dispatch('reset')?'Réarmé':'Réarmement indisponible')]],
        ['0V11',['Manœuvrer la vanne',()=>{closePanel();use({m,key:'valve'});}]],
        ['Q1',['Manœuvrer Q1',()=>{closePanel();use({m,key:'q1'});}]]])
    });
  }
  function equipmentPanel(m,key){
    if(['KM3','KM4'].includes(key))return hardware(m,'cabinet',key);
    if(key==='Q2'&&m.sim.state.q2)return hardware(m,'cabinet','Q2');
    const choices=hall.devices(key);if(!choices.length)return;
    if(choices.length===1)return inspect(m,choices[0].id);
    if(device(key))hardware(m,device(key).section,key);
  }
  function inspect(m,id){
    part=equipment.find(p=>p.id===id);if(!part||!m.order)return;
    const fuse=part.type==='fuse',sequence=fuse?['piece','piece','bin','spare','piece','piece']:gestures,labels=fuse?['Ouvrir le porte-fusible','Extraire la cartouche','Déposer la cartouche au bac','Choisir la cartouche de rechange','Insérer la cartouche','Refermer le porte-fusible']:instructions;
    const status=()=>{const i=m.order.progress[id]||0;q('[data-work]').textContent=labels[i]||'Remontage terminé';};
    drawer('repair',part.name+' · '+machineName(m.id),'<p data-work></p>',{inspect:true});status();
    hall.inspect(m,id,key=>{
      const i=m.order.progress[id]||0;
      if(key==='other')return say('Référence incompatible avec ce poste.');
      if(key!==sequence[i])return say('Vise '+(labels[i]||'une autre pièce')+'.');
      say(factory.work(m,id));status();persist();
    });
  }
  function pulpit(m){
    drawer('pulpit','Pupitre · '+machineName(m.id),'<div class="ac-console"></div>',{inspect:true});
    hall.focus(m,q('.ac-console'));
  }
  function back(){
    if(cancelGrip(host))return;
    if(engaged){disengage();say('Geste relâché.');return;}
    if(!panel){
      if(doorTimer){clearTimeout(doorTimer);doorTimer=0;return;}
      toast.hidden=true;
      if(hall.back())return;
      if(handMeter){handMeter=false;factory.inventory.stow();hud();persist();return;}
      hall.toggleCursor();return;
    }
    if(panel==='book'&&binder?.back())return;
    if(panel==='hardware'&&folioReturn){folioReturn=false;if(!returnToView())book();return;}
    if(panel==='hardware'&&hardwareClose?.back?.())return;
    if(panel==='orders'&&tabletApp){tickets('');return;}
    if(!returnToView())closePanel();
  }
  function disengage(){
    engaged?.destroy();engaged=null;delete factory.inventory.kit.gesture;
    hall.setActive(true);persist();
  }
  function engage(m,key,pending){
    const inv=factory.inventory,st=m.safety.state,expected=phases[st.next];
    const action=expected?.[0]===key?expected[1]:'';
    const kind=gestureKind(m,key,action);
    const start=(key==='q1'?m.sim.state.power:!st.airIsolated)?90:0;
    const locked=key==='q1'?st.electricLocked:st.airLocked;
    if(kind==='rotate'&&locked){say('Poignée condamnée.');return;}
    if(kind==='tester'&&key!=='meter'&&!inv.available('vat')){say('Récupère le VAT sur la servante.');return;}
    if(kind==='lock'&&!inv.locks().length){say('Prends un cadenas dans le tiroir du haut de la servante.');return;}
    const lock=kind==='lock'?(inv.at('main')?.kind==='lock'?inv.at('main'):inv.locks()[0]):inv.mounted(m,key==='q1'?'Q1':'0V11');
    if(kind==='lock'){handMeter=false;inv.hold(lock);}
    if(kind==='tester'&&key!=='meter'){handMeter=false;inv.equip('vat');}
    const job=inv.kit.gesture=pending?.kind===kind&&pending.start===start?pending:
      {station:m.id,key,kind,start,angle:start,lock:lock?.id,pins:[]};
    if(key==='prover'||key==='meter')job.self=true;
    toast.hidden=true;hall.setActive(false);hud();
    engaged=mountGesture(q('.v2-world'),job,{machine:m,aim:()=>hall.contact(job),
      save:persist,feedback:say,click:k=>{if(k==='beep'&&key==='meter'){if(range==='CONT')chime(2140);}else if(k==='beep'){hall.signal();chime(2180);}else if(k!=='tester')chime(k==='rotate'?260:k==='contact'?820:490);},
      commit(){
        disengage();
        if(key==='meter'){red=black=result='';hud();persist();return;}
        use({m,key,committed:true});
        if(kind==='tester'&&key==='prover')hall.signal();
        if(action==='prove-after'){inv.stow();persist();}
        hud();
      }});
    persist();
  }
  function use(t){
    if(mode!=='hall'||panel)return;
    if(t.self&&t.key==='prover'){
      if(!engaged&&factory.inventory.at('main')?.kind==='vat'){
        engage(machine(),'prover');engaged?.next();
      }
      return;
    }
    if(t.key==='exit'){leaveShift();return;}
    const m=t.m,key=t.key;if(selected!==m.id){red=black=result='';}selected=m.id;
    if(t.contact){
      hardware(m,'cabinet',t.contact.id,t.contact.pin);
      hardwareClose?.applyContact(t.contact);return;
    }
    if(key==='pulpit-action'){
      if(t.action==='start'||t.action==='trial')say(factory.requestTrial(m));
      else if(t.action==='s8')hardware(m,'pulpit','S8');
      else if(t.action==='power')engage(m,'q1');
      else say(t.message||m.sim.state.phaseLabel);
      persist();return;
    }
    if(key==='vat'&&!t.committed){
      if(!m.door)return say('Ouvre la porte de l’armoire.');
      if(!factory.inventory.equip('vat'))return say('Le VAT est sur la servante.');
      handMeter=false;hardware(m,'cabinet');return;
    }
    if(['cabinet','air','field','s8'].includes(key)){hardware(m,key==='s8'?'pulpit':key,key==='s8'?'S8':null);return;}
    if(key==='operator'){
      const situation=operatorSituation(m);
      function talk(kind){hall.speak(m,operatorLine(m,kind),actions);persist();}
      const actions=[
        ['Qu’as-tu vu ?',()=>talk(m.coffee>.1?'coffee':'question')],
        [m.coffee>.1?'Reviens au pupitre':'Montre-moi',()=>{
          if(m.coffee>.01){factory.meetOperator(m);hall.speak(m,'Je reviens au poste.');persist();return;}
          if(!['service','returned'].includes(m.safety.state.stage)){talk('isolated');return;}
          factory.meetOperator(m);
          hall.demonstrate(m,()=>{const text=factory.requestTrial(m);persist();return text;});
        }]
      ];
      talk(situation);return;
    }
    const inv=factory.inventory,carried=inv.at('main');
    if(key==='plate'&&carried?.kind==='gear'){
      carried.station=m.id;inv.move(carried,carried.id==='EPI'?'porté':'poste/'+m.id+'/protection/'+carried.id);
      factory.record(m,'préparation',carried.ref+' · prise en compte de la zone.');
      say(carried.ref+' · '+machineName(m.id)+' · aucun contrôle de sécurité remplacé.');persist();return;
    }
    if(key==='plate'&&(m.order?.retry||!m.order))factory.retry(m);
    const state=m.safety.state,next=phases[state.next],lock=next?.[1]==='lock-electric'?'Q1':next?.[1]==='lock-air'?'0V11':'';
    if(!t.committed&&['valve','q1','prover','vat'].includes(key)){
      engage(m,key);return;
    }
    if(key==='door'){
      m.door=!m.door;
      if(!m.door&&next?.[1]==='clear'&&state.repaired)say(factory.stage(m,'clear').message);
      else say(machineName(m.id)+(m.door?' · Armoire ouverte · touche Platine 3D pour examiner les rails.':' · Armoire refermée'));persist();if(m.door&&state.stage==='service'){
        clearTimeout(doorTimer);
        doorTimer=setTimeout(()=>{doorTimer=0;if(mode==='hall'&&!panel&&m.door&&selected===m.id)hardware(m,'cabinet');},210);
      }return;
    }
    if(key.startsWith('part/')){equipmentPanel(m,key.slice(5));return;}
    if(key==='cycle'){say(factory.requestTrial(m));persist();return;}
    if(key==='test'){pulpit(m);return;}
    if(key==='reset'){say(m.sim.dispatch('reset')?'S5 · Réarmé.':'Réarmement refusé.');persist();return;}
    const bag=s().equipment;
    if(key==='protection'){
      const gear=inv.kit.items.find(o=>o.place==='porté'&&o.station===m.id||o.place==='poste/'+m.id+'/protection/'+o.id);
      if(gear){inv.hold(gear);say(gear.ref+' en main.');persist();}
      return;
    }
    const emergency={s4:'estop',s6:'estop-right',s7:'estop-left'}[key];
    if(emergency){m.sim.dispatch(emergency);say(m.sim.state.phaseLabel);persist();return;}
    if(next?.[0]===key){
      if(lock&&!bag.padlock){say('Prends un cadenas dans le tiroir du haut de la servante.');return;}
      const r=factory.stage(m,next[1]);

      say(r.message);persist();return;
    }
    if(key==='q1'||key==='stop'){
      const ok=m.sim.dispatch(key==='q1'?'power':'stop');
      say(ok?m.sim.state.phaseLabel:key==='q1'?'Q1 verrouillé par la consignation.':'Poste déjà arrêté.');persist();return;
    }
    if(key==='valve'&&['service','returned'].includes(state.stage)){
      state.airIsolated=!state.airIsolated;
      if(!state.airIsolated)state.residualAir=true;
      say(state.airIsolated?'Arrivée isolée · pression aval conservée.':'0V11 ouverte.');persist();return;
    }
    if(key==='gauge'){hardware(m,'air','0Z10');say('Pression aval · '+downstreamBar(state)+' bar');return;}
    if(key==='prover'){say('Autotest du VAT · témoins et signal sonore.');return;}
    if(key==='vat'){say('VAT hors procédure · aucun contrôle validé.');return;}
    say(serviceObjects[key]?.[3]||machineName(m.id));

  }
  function releaseButton(){
    if(!push)return;
    const held=push;push=null;held.sim.setControl(held.action,false,held.node);
    held.node.removeAttribute('data-held');
  }
  on(host,'pointerdown',e=>{
    if(e.button!==0||panel!=='pulpit')return;
    const node=e.target.closest('[data-cmd]'),action=node?.dataset.cmd;
    if(!['stop','reset','feed','eject','up','down','extend','retract'].includes(action))return;
    releaseButton();
    node.setPointerCapture(e.pointerId);node.dataset.held='';
    const sim=machine().sim;push={sim,node,action};
    say(sim.setControl(action,true,node)?sim.state.phaseLabel:'Commande refusée.');
    chime(275);persist();
  });
  for(const name of ['pointerup','pointercancel','blur'])on(window,name,releaseButton);
  on(host,'click',e=>{
    if(engaged&&!e.target.closest('[data-do=back],[data-do=home]'))return;
    const ref=e.target.closest('.acn-folio a[href^="#electric?"]');
    if(ref){e.preventDefault();const p=new URLSearchParams(ref.hash.split('?')[1]);page=Number(p.get('schema')?.split(':')[1])||page;focusId=p.get('repere')||'';focusPin=p.get('borne')||'';focusWire=p.get('fil')||'';book();return;}
    const meet=e.target.closest('[data-meet]');
    if(meet){
      if(selected!==+meet.dataset.meet)red=black=result='';
      selected=+meet.dataset.meet;
      const m=machine();
      factory.meetOperator(m);
      closePanel();hall.guide(selected,'operator');persist();
      if(m.coffee>0)say(m.operator+' revient au pupitre.');
      return;
    }
    const route=e.target.closest('[data-guide]');if(route){if(selected!==+route.dataset.guide)red=black=result='';selected=+route.dataset.guide;closePanel();hall.guide(selected);return;}
    const zone=e.target.closest('[data-zone]');if(zone){
      if(!reachable())return say('Rejoins le poste pour examiner le matériel.');
      if(panel==='orders'&&tabletApp==='post')trail.length=0;
      hardware(machine(),zone.dataset.zone);return;
    }
    const cmd=e.target.closest('[data-cmd]');if(cmd?.dataset.cmd==='start'){say(factory.requestTrial(machine()));persist();return;}
    if(cmd?.dataset.cmd==='s8'){hardware(machine(),'pulpit','S8');return;}
    if(cmd?.dataset.cmd==='power'){const m=machine();closePanel();engage(m,'q1');return;}
    if(cmd&&e.detail>0&&['stop','reset','feed','eject','up','down','extend','retract'].includes(cmd.dataset.cmd))return;
    if(cmd){const m=machine(),ok=m.sim.dispatch(cmd.dataset.cmd);
      if(ok&&m.order?.testing&&!m.sim.state.running&&!m.sim.state.cycleComplete)m.order.testing=false;
      say(ok?m.sim.state.phaseLabel:'Commande refusée.');persist();return;}
    const act=e.target.closest('[data-do]')?.dataset.do;if(!act)return;
    if(act==='home'){persist(true);options.leave();return;}
    if(act==='setup'){handMeter=false;setup();return;}
    if(act==='rank'){
      if(mode==='hall')drawer('rank','Classement sur ce navigateur',ranking());
      else{cover?.();cover=null;main.innerHTML='<section class="v2-menu"><h2>Classement sur ce navigateur</h2>'+ranking()+button('setup','Prise de poste')+'</section>';}return;
    }
    if(mode!=='hall')return;
    if(act==='back')back();
    if(act==='close')closePanel();
    if(act==='use')hall.interact();
    if(act==='orders')tickets('');
    if(act==='cargo')openCargo();
    if(act==='kit')openCargo(true);
    if(act==='directions')directions();
    if(act==='workpoint'&&s().mode==='mission'&&s().closed>=s().goal){closePanel();hall.guide(0);return;}
    if(act==='workpoint'){
      factory.record(machine(),'aide','Guidage vers le prochain geste.');
      const m=machine(),[key]=nextPoint(m);
      if(key==='cart'||key==='cart-vat'){
        closePanel();hall.guide(0,'cart');
        say(key==='cart'?'Les cadenas sont sur la servante.':'Reprends le VAT sur le plateau.');
        return;
      }
      if(key==='prover'){
        closePanel();
        if(factory.inventory.equip('vat')){handMeter=false;engage(m,key);}
        else say('Reprends le VAT pour son autotest.');
        return;
      }
      closePanel();hall.highlight(selected,key);hall.guide(selected,key);say(machineName(selected)+' · '+serviceObjects[key][3]);
    }
    if(['guide-store','guide-coffee','guide-yard'].includes(act)){closePanel();hall.visitStore(act.slice(6));return;}
    if(act==='pocket'||act==='drop'){carry(act);return;}
    if(act==='guide-cart'||act==='recover-cart'){
      closePanel();if(act==='recover-cart')hall.cart.rescue(hall.pose);
      hall.guide(0,'cart');persist();return;
    }
    if(act==='guide-exit'){closePanel();hall.guide(0);}
    if(act==='finish'&&panel==='exit')end();
    if(act==='meter')meter();
    if(act==='dial'){
      range=ranges[(ranges.indexOf(range)+1)%ranges.length];result='';hud();persist();
    }
    if(act==='book'){if(panel==='hardware'&&focusId)page=device(focusId)?.pages[0]||page;book();}
    if(act==='measure'){if(!reachable())return say('Rejoins '+machineName(selected)+' pour poser les pointes.');result=sampleMeter(machine());q('[data-reading]').textContent=result;persist();}
    if(act==='trial'){say(machine().order?factory.test(machine()):machine().sim.dispatch('cycle')?'Marche demandée.':machine().sim.state.phaseLabel);closePanel();persist();}
  });
  on(host,'change',e=>{
    const node=e.target;if(node.matches('[data-page]')){rememberZoom();page=+node.value;book();}
    if(node.matches('[data-bookmode]')){bookMode=node.value;if(bookMode==='native')probe='';book();}
    if(node.matches('[data-probe]')){probe=node.value;binder?.sync();if(probe==='potential')factory.record(machine(),'aide','Affichage des potentiels du circuit.');reader?.refreshProbes();}
    if(node.matches('[data-red],[data-black],[data-range]')){red=q('[data-red]').value;black=q('[data-black]').value;range=q('[data-range]').value;result='';q('[data-reading]').textContent='—';reader?.refreshProbes();}
  });
  bindBack(host,()=>mode==='hall',back,controller.signal);
  on(window,'keydown',e=>{
    if(mode!=='hall'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    if(engaged){
      e.stopImmediatePropagation();
      if(e.key==='Escape')back();else if(e.code==='KeyE'||e.code==='KeyF')engaged.next();
      e.preventDefault();return;
    }
    if(e.key==='Escape'){if(panel||doorTimer||handMeter){e.preventDefault();back();}return;}
    if(e.target.closest?.('input,select,textarea,[contenteditable=true]'))return;
    if(!panel&&['KeyP','KeyX'].includes(e.code)){
      e.preventDefault();carry(e.code==='KeyP'?'pocket':'drop');return;
    }
    if(e.code==='KeyF'&&!panel&&handMeter&&isOhms(range)){
      e.preventDefault();engage(machine(),'meter');return;
    }
    if(!panel&&vatPress(factory.inventory.at('main')?.kind,e)){
      e.preventDefault();engage(machine(),'prover');return;
    }
    if(e.key==='Tab'&&!panel&&!e.shiftKey){e.preventDefault();hall.toggleCursor();return;}
    if(mentor&&!panel&&e.code==='KeyE'&&!q('.operator-options:not([hidden])')){
      e.preventDefault();e.stopImmediatePropagation();mentor.activate();return;
    }
    if(panel==='hardware'&&hardwareClose?.shortcut(e.code)){e.preventDefault();return;}
    const action=belt.find(([,key])=>e.code==='Key'+key)?.[0];
    if(!action)return;
    e.preventDefault();
    if(panel===action||(panel==='orders'&&action==='directions'&&tabletApp==='plan')){
      if(!returnToView())closePanel();return;
    }
    q('.v2-bar [data-do="'+action+'"]').click();
  });
  on(window,'popstate',()=>{
    if(engaged){back();return;}
    if(returningHistory){returningHistory=false;return;}
    if(mode==='hall'&&panel){
      back();
      if(panel&&history.state?.ac60Panel!==s().id)history.pushState({ac60Panel:s().id},'');
    }
  });
  on(window,'pagehide',()=>persist(true));on(document,'visibilitychange',()=>{last=0;if(document.hidden)persist(true);});
  function tick(now){
    cover?.(now);
    const dt=last?Math.min(10,(now-last)/1000):0;last=now;
    if(mode==='hall'&&!document.hidden){
      for(let remaining=dt;remaining>0;remaining-=.1)factory.advance(Math.min(.1,remaining));
      const paint=panel!=='hardware'&&now-painted>=(!panel||panel==='repair'||panel==='pulpit'?15.5:170);hall.tick(dt,s().seconds,paint);if(paint)painted=now;
      const latest=factory.events.at(-1);
      if(latest&&latest.seq>eventSeq){
        const event=shiftNotice(factory.events,eventSeq,!!panel||!!engaged||(!toast.hidden&&now<notifyAt));
        eventSeq=latest.seq;
        if(['ot','incident','protection','clôture','essai'].includes(event?.kind))chime(event.kind==='clôture'?740:460);
        if(event?.kind==='clôture'){
          const operator=factory.machines[event.machine-1];
          hall.speak(operator,operatorLine(operator,'complete'));
        }
        if(event?.kind==='ot'){
          navigator.vibrate?.(80);
          if(!panel&&s().scenario==='voisine'&&event.machine===2&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
            q('.v2-bar [data-do=orders]').animate?.([{transform:'translateY(0)'},{transform:'translateY(-9px)'},{transform:'translateY(0)'}],{duration:420,iterations:2});
          }
        }
        if(event)say(shiftFeedback(event,machineName(event.machine)+' · '+event.text,
          !toast.hidden&&now<notifyAt?recentRefusal:''));
        if(panel==='orders'&&tabletApp!=='carnet')tickets(tabletApp);
        persist(true);
      }
      if(mentor&&now-mentorAt>=80){mentor.draw();mentorAt=now;}
      if(now-hudAt>280){hud();if(panel==='book'&&probe==='potential')reader?.refreshProbes();hudAt=now;}
      if(now-saveAt>3500){persist();saveAt=now;}
    }
    if(!toast.hidden&&now>notifyAt)toast.hidden=true;
    raf=requestAnimationFrame(tick);
  }
  if(s().finished)recordShift(s(),factory.count);
  if(options.lesson){
    page=session.page||2;red=black='';range=factory.inventory.at('main')?.range||session.range||'VDC';
    enter();persist(true);
  }else setup();
  raf=requestAnimationFrame(tick);
  return ()=>{dead=true;audio?.close();cancelAnimationFrame(raf);persist(true);controller.abort();stopWorld();factory.destroy();host.replaceChildren();};
}
