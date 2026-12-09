import {createFactory,equipment,machineName,operatorLocation,reply,pinName} from './ac60-factory.js';
import {createHall,bay,serviceObjects} from './ac60-hall.js';
import {factoryKey,readJson,scores,recordShift,shiftSummary,publishSummary} from './ac60-shift.js';
import {showOriginal,dossier} from './ac60-original.js';
import {diagramSources} from './ac60-exercises.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {valueLabel} from './ac60-mission-instruments.js';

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
  const key=factoryKey(options.profile),saved=readJson(key,null);
  let factory=createFactory({saved}),session=saved?.player||{},hall=null,panel='',page=2,part=null,selected=1;
  let reader=null,raf=0,last=0,painted=0,hudAt=0,saveAt=0,notifyAt=0,eventSeq=0,mode='setup',dead=false;
  let reportQueue=Promise.resolve(),reportState='',result='',probe='red',range='VDC',red='',black='';
  const q=s=>host.querySelector(s),machine=()=>factory.machines[selected-1],s=()=>factory.shift;
  const controller=new AbortController(),on=(el,k,fn)=>el.addEventListener(k,fn,{signal:controller.signal});
  host.innerHTML='<section class="v2 uf-app"><header class="uf-head"><button data-do="home">‹ Atelier TSMI</button><h1>Usine virtuelle</h1><button data-do="rank">Classement</button></header><main class="v2-body"></main><output class="uf-toast" aria-live="polite" hidden></output></section>';
  const main=q('.v2-body'),toast=q('.uf-toast');
  function say(msg){toast.textContent=msg;toast.hidden=false;notifyAt=performance.now()+5200;}
  function persist(journal=false){
    if(!factory.count)return;
    const snap={...factory.snapshot(),player:{pose:hall?{...hall.pose}:session.pose,selected,page,red,black,range}};
    localStorage.setItem(key,JSON.stringify(snap));
    if(journal){
      const summary=shiftSummary(snap);
      if(summary!==reportState){reportState=summary;reportQueue=reportQueue.then(()=>publishSummary(snap,options)).catch(()=>{reportState='';if(!dead)say('Progression enregistrée sur ce navigateur. Journal de l’atelier indisponible.');});}
    }
  }
  function stopWorld(){reader?.();reader=null;if(hall){session.pose={...hall.pose};hall.destroy();hall=null;}}
  function setup(){
    stopWorld();mode='setup';panel='';
    const active=factory.count&&!s().finished;
    main.innerHTML='<form class="v2-menu"><small>ATELIER DE PALETTISATION</small><h2>Prise de poste</h2>'+
      (active?'<p>'+esc(shiftSummary(factory.snapshot()))+'</p><button class="v2-primary">Reprendre le quart</button>':
      '<label>Prénom ou pseudo<input name="name" maxlength="24" autocomplete="off"></label><label>Palettiseurs AC60 · KE50<select name="count">'+numbers(10)+'</select></label>'+
      '<label>Quart<select name="mode">'+option('mission','Mission à terminer')+option('endless','Endless · service continu')+'</select></label>'+
      '<label>Maximum de pannes simultanées<select name="limit">'+numbers(10)+'</select></label><label data-goal>Ordres à valider<select name="goal">'+numbers(20)+'</select></label>'+
      '<small>Élévateur électrique KE50 · taquets pneumatiques</small><p>La première panne arrive à la prise de poste. D’autres peuvent suivre pendant le dépannage.</p><button class="v2-primary">Démarrer la production</button>')+'</form>';
    const form=q('form');if(!active){
      form.elements.name.value=options.pseudo||s().name||'';form.elements.count.value=factory.count||3;form.elements.limit.value=s().limit;form.elements.goal.value=s().goal;form.elements.mode.value=s().mode;
      const goal=()=>q('[data-goal]').hidden=form.elements.mode.value==='endless';form.elements.mode.onchange=goal;goal();
    }
    form.onsubmit=e=>{e.preventDefault();if(!active){
      const data=new FormData(form);factory.destroy();factory=createFactory();session={};selected=1;red=black='';page=2;
      factory.configure(+data.get('count'),{mode:data.get('mode'),limit:+data.get('limit'),goal:+data.get('goal')});s().name=String(data.get('name')||'Technicien').trim().slice(0,24)||'Technicien';
    }else{
      selected=Math.min(factory.count,session.selected||1);page=session.page||2;red=session.red||'';black=session.black||'';range=session.range||'VDC';
    }enter();persist(true);};
  }
  function enter(){
    mode='hall';panel='';main.innerHTML='<div class="v2-world"><canvas tabindex="0" aria-label="Atelier 3D partagé"></canvas><div class="v2-picks"></div><div class="v2-cross">+</div><div class="v2-hud"><strong data-status></strong><span data-goal-line></span></div><div class="v2-focus"></div><div class="v2-stick"><i></i></div><button class="v2-use" data-do="use">E · agir</button></div>'+
      '<nav class="v2-bar">'+button('orders','Tablette <b data-badge></b>')+button('book','Schémas')+button('meter','Multimètre')+button('directions','Se repérer')+'</nav><aside class="v2-panel" hidden></aside>';
    hall=createHall(q('.v2-world'),factory,{saved:session.pose,onUse:use});eventSeq=factory.events.at(-1)?.seq||0;
    hud();say('ZQSD / WASD pour marcher, souris pour regarder. Sur téléphone, utilise le stick et glisse à droite.');
  }
  function hud(){
    const n=factory.numberOfFaults(),m=machine(),info=s().mode==='endless'?'Endless':s().closed+' / '+s().goal+' OT';
    q('[data-status]').textContent=info+'  ·  '+n+' / '+s().limit+' pannes  ·  '+s().points+' pts';
    const target=m?bay(m.id):null,dist=target?Math.round(Math.hypot(hall.pose.x-(target.x-2.28),hall.pose.z-target.z-2.25)):0;
    q('[data-goal-line]').textContent=s().mode==='mission'&&s().closed>=s().goal?'Mission accomplie · rejoindre la porte SORTIE':m?machineName(m.id)+' · '+m.operator+' · '+dist+' m':'';
    q('[data-badge]').textContent=factory.unread||'';
  }
  function closePanel(){reader?.();reader=null;panel='';part=null;q('.v2-panel').hidden=true;hall.closeInspection();hall.setActive(true);}
  function drawer(name,title,body,{inspect=false}={}){
    reader?.();reader=null;panel=name;hall.setActive(false);
    if(!inspect)hall.closeInspection();
    const el=q('.v2-panel');el.hidden=false;el.classList.toggle('compact',inspect);el.classList.toggle('wide',name==='book');
    el.innerHTML='<header><h2>'+esc(title)+'</h2>'+button('close','Fermer')+'</header><div class="v2-panelbody">'+body+'</div>';
  }
  function tickets(){
    const orders=factory.machines.filter(m=>m.order);
    drawer('orders','Tablette de maintenance',(orders.length?orders.map(m=>'<button class="v2-ticket" data-guide="'+m.id+'"><b>'+m.order.id+' · '+machineName(m.id)+'</b><span>'+esc(m.order.symptom)+'</span><small>'+m.operator+' · '+operatorLocation(m)+' · Suivre l’allée →</small></button>').join(''):'<p>Aucun ordre ouvert.</p>')+'<h3>Journal</h3>'+factory.events.slice(-20).reverse().map(e=>'<p><b>'+machineName(e.machine)+'</b> · '+esc(e.text)+'</p>').join(''));factory.read();
  }
  function directions(){
    drawer('directions','Allées de l’atelier',button('guide-exit','Rejoindre la porte de sortie')+button('workpoint','Approcher du point d’intervention')+factory.machines.map(m=>'<button class="v2-ticket" data-guide="'+m.id+'">'+machineName(m.id)+' · '+m.operator+' · '+(m.order?m.order.id:'Production')+'</button>').join(''));
  }
  function leaveShift(){
    drawer('exit','Porte de sortie','<p>'+s().closed+' ordre(s) validé(s) · '+s().points+' points · '+duration(s().seconds)+'</p><p>'+ (factory.numberOfFaults()?'Des interventions sont encore ouvertes. Le bilan conserve les ordres validés.':'Tu peux rendre ton quart.')+'</p>'+button('finish','Sortir et enregistrer mon score')+button('close','Rester dans l’atelier'));
  }
  function ranking(){
    const rows=scores();return rows.length?'<ol class="v2-ranking">'+rows.map(r=>'<li><b>'+esc(r.name)+'</b> · '+r.points+' pts <small>'+ (r.mode==='endless'?'Endless':'Mission')+' · '+r.count+' machines · plafond '+r.limit+' · '+r.closed+' OT · '+duration(r.seconds)+'</small></li>').join('')+'</ol>':'<p>Aucun quart terminé sur ce navigateur.</p>';
  }
  function end(){
    if(!factory.finish())return;persist(true);recordShift(s(),factory.count);stopWorld();mode='summary';panel='';
    const verdict=s().mode==='endless'?'Fin du service continu':s().closed>=s().goal?'Mission accomplie':'Mission interrompue';
    main.innerHTML='<section class="v2-menu"><small>'+verdict+'</small><h2>'+s().points+' points</h2><p>'+esc(shiftSummary(factory.snapshot()))+' · '+duration(s().seconds)+'</p><h3>Classement sur ce navigateur</h3>'+ranking()+button('setup','Préparer un nouveau quart')+button('home','Retour à l’atelier')+'</section>';
  }
  function meterBar(){
    const pins=option('','Choisir une borne')+circuit.points.map(p=>option(p.id,p.label)).join('');
    return '<div class="v2-meter"><label>Calibre<select data-range>'+['VDC','VAC','Ω'].map(id=>option(id,id)).join('')+'</select></label><label>Pointe rouge<select data-red>'+pins+'</select></label><label>Pointe noire<select data-black>'+pins+'</select></label>'+button('measure','Mesurer')+'<output data-reading>'+esc(result||'—')+'</output></div>';
  }
  function linkMeter(){q('[data-range]').value=range;q('[data-red]').value=red;q('[data-black]').value=black;}
  function book(){
    drawer('book','Classeur constructeur · '+machineName(selected),'<div class="v2-bookbar"><label>Folio<select data-page>'+Array.from({length:17},(_,i)=>option(i+1,sheetName(i+1))).join('')+'</select></label><label>Outil<select data-probe>'+option('','Lecture')+option('red','Pointe rouge')+option('black','Pointe noire')+option('potential','Aide · bornes sous tension')+'</select></label><a href="'+dossier+'" target="_blank" rel="noopener">PDF</a></div><div data-paper></div>'+meterBar());
    q('[data-page]').value=page;q('[data-probe]').value=probe;linkMeter();
    reader=showOriginal(q('[data-paper]'),page,{tool:()=>probe,selection:()=>({red,black}),readState:()=>machine().sim.state,onPin(p){if(!['red','black'].includes(probe))return;if(probe==='red')red=p.id;else black=p.id;result='';linkMeter();q('[data-reading]').textContent='—';}});
  }
  function reachable(){
    const b=bay(selected);return Math.abs(hall.pose.x-b.x)<=3.8&&Math.abs(hall.pose.z-b.z)<=2.9;
  }
  function meter(){
    const m=machine();
    drawer('meter','Multimètre · '+machineName(m.id),meterBar()+button('book','Poser les pointes sur les folios')+'<h3>Relevés du poste</h3>'+(m.order?.measurements||[]).map(r=>'<p>'+esc(pinName(r.a)+' / '+pinName(r.b)+' · '+valueLabel(r.result))+'</p>').join(''));linkMeter();
  }
  function equipmentPanel(m,key){
    const choices=hall.devices(key);if(!choices.length)return;
    if(choices.length===1)return inspect(m,choices[0].id);
    drawer('device',key+' · '+machineName(m.id),choices.map(p=>'<button data-inspect="'+p.id+'">'+p.name+'</button>').join(''),{inspect:true});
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
    drawer('pulpit','Pupitre · '+machineName(m.id),'<p>'+esc(m.sim.state.phaseLabel)+'</p><div class="v2-commands">'+[['feed','Amener'],['eject','Évacuer'],['up','Monter'],['down','Descendre'],['extend','Sortir taquets'],['retract','Rentrer taquets'],['stop','Arrêt']].map(([k,v])=>'<button data-cmd="'+k+'">'+v+'</button>').join('')+button('trial','Cycle de validation')+'</div>');
  }
  function use(t){
    if(mode!=='hall'||panel)return;
    if(t.key==='exit'){leaveShift();return;}
    const m=t.m,key=t.key;if(selected!==m.id){result='';}selected=m.id;
    if(key==='operator'){say(m.operator+' — '+(m.order&&!m.order.remarks&&!m.order.testing?m.order.symptom+' '+reply(m,'symptom'):reply(m,!m.order?'normal':m.order.testing?'test':m.coffee?'coffee':'wait')));return;}
    const state=m.safety.state,next=phases[state.next],lock=next?.[1]==='lock-electric'?'Q1':next?.[1]==='lock-air'?'0V11':'';
    if(key==='door'){
      m.door=!m.door;
      if(!m.door&&next?.[1]==='clear'&&state.repaired)say(m.safety.act('clear').message);
      else say(machineName(m.id)+(m.door?' · Armoire ouverte':' · Armoire refermée'));persist();return;
    }
    if(key.startsWith('part/')){equipmentPanel(m,key.slice(5));return;}
    if(key==='test'){pulpit(m);return;}
    if(key==='reset'){say(m.sim.dispatch('reset')?'S5 · Réarmé.':'Réarmement refusé.');persist();return;}
    if(!m.order){say(machineName(m.id)+' · Production en cours.');return;}
    if(key==='rack'){
      if(!lock){say('Râtelier à cadenas personnels.');return;}
      state.inHand=lock;say('Cadenas '+lock+' en main.');persist();return;
    }
    if(next?.[0]===key){
      if(lock&&state.inHand!==lock){say('Prends le cadenas sur le râtelier.');return;}
      const r=m.safety.act(next[1]);if(r.ok&&lock)state.inHand='';say(r.message);persist();return;
    }
    const label=next&&serviceObjects[next[0]]?.[3];
    say(state.stage==='isolated'&&!state.repaired?'Poste consigné. Inspecte les composants de l’ordre.':label?'Prochain point de travail · '+label:'Poste disponible pour l’essai.');
  }
  on(host,'click',e=>{
    const route=e.target.closest('[data-guide]');if(route){selected=+route.dataset.guide;result='';closePanel();hall.guide(selected);return;}
    const chosen=e.target.closest('[data-inspect]');if(chosen){inspect(machine(),chosen.dataset.inspect);return;}
    const cmd=e.target.closest('[data-cmd]');if(cmd){say(machine().sim.dispatch(cmd.dataset.cmd)?machine().sim.state.phaseLabel:'Commande refusée.');return;}
    const act=e.target.closest('[data-do]')?.dataset.do;if(!act)return;
    if(act==='home'){persist(true);options.leave();return;}
    if(act==='setup'){setup();return;}
    if(act==='rank'){
      if(mode==='hall')drawer('rank','Classement sur ce navigateur',ranking());
      else{main.innerHTML='<section class="v2-menu"><h2>Classement sur ce navigateur</h2>'+ranking()+button('setup','Prise de poste')+'</section>';}return;
    }
    if(mode!=='hall')return;
    if(act==='close')closePanel();
    if(act==='use')hall.interact();
    if(act==='orders')tickets();
    if(act==='directions')directions();
    if(act==='workpoint'){
      const m=machine(),next=phases[m.safety.state.next];let key=next?.[0]||'test';
      if(next?.[1]?.startsWith('lock-')&&!m.safety.state.inHand)key='rack';
      if(m.safety.state.stage==='isolated'&&!m.safety.state.repaired)key='door';
      closePanel();hall.guide(selected,key);say(machineName(selected)+' · '+serviceObjects[key][3]);
    }
    if(act==='guide-exit'){closePanel();hall.guide(0);}
    if(act==='finish'&&panel==='exit')end();
    if(act==='meter')meter();
    if(act==='book')book();
    if(act==='measure'){if(!reachable())return say('Rejoins '+machineName(selected)+' pour poser les pointes.');result=valueLabel(factory.measure(machine(),range,red,black));panel==='book'?q('[data-reading]').textContent=result:meter();persist();}
    if(act==='trial'){say(factory.test(machine()));closePanel();persist();}
  });
  on(host,'change',e=>{
    const node=e.target;if(node.matches('[data-page]')){page=+node.value;book();}
    if(node.matches('[data-probe]')){probe=node.value;reader?.refreshProbes();}
    if(node.matches('[data-red],[data-black],[data-range]')){red=q('[data-red]').value;black=q('[data-black]').value;range=q('[data-range]').value;result='';q('[data-reading]').textContent='—';reader?.refreshProbes();}
  });
  on(window,'keydown',e=>{if(mode!=='hall'||e.target.matches('input,select,textarea'))return;
    if(e.key==='Escape'&&panel){e.preventDefault();closePanel();}
    if(e.key.toLowerCase()==='c'&&!e.repeat){e.preventDefault();if(panel==='book')closePanel();else book();}
  });
  on(window,'pagehide',()=>persist(true));on(document,'visibilitychange',()=>{last=0;if(document.hidden)persist(true);});
  function tick(now){
    const dt=last?Math.min(10,(now-last)/1000):0;last=now;
    if(mode==='hall'&&!document.hidden){
      for(let remaining=dt;remaining>0;remaining-=.1)factory.advance(Math.min(.1,remaining));
      const paint=now-painted>=60;hall.tick(dt,s().seconds,paint);if(paint)painted=now;
      const event=factory.events.at(-1);
      if(event&&event.seq!==eventSeq){eventSeq=event.seq;say(machineName(event.machine)+' · '+event.text);if(panel==='orders')tickets();persist(true);}
      if(now-hudAt>280){hud();if(panel==='book'&&probe==='potential')reader?.refreshProbes();hudAt=now;}
      if(now-saveAt>3500){persist();saveAt=now;}
    }
    if(!toast.hidden&&now>notifyAt)toast.hidden=true;
    raf=requestAnimationFrame(tick);
  }
  if(s().finished)recordShift(s(),factory.count);
  setup();raf=requestAnimationFrame(tick);
  return ()=>{dead=true;cancelAnimationFrame(raf);persist(true);controller.abort();stopWorld();factory.destroy();host.replaceChildren();};
}
