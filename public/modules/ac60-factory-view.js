import {createFactory,equipment,machineName,operatorLocation,pinName} from './ac60-factory.js';
import {hall,machineView} from './ac60-factory-scene.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';
import {valueLabel} from './ac60-mission-instruments.js';

const btn=(key,text)=>'<button type="button" data-action="'+key+'">'+text+'</button>';
const escapeText=value=>String(value).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const opt=(key,text)=>'<option value="'+key+'">'+text+'</option>';
const steps={fuse:['Ouvrir le porte-fusible','Retirer la cartouche et insérer la neuve','Refermer le porte-fusible'],
  other:['Desserrer la première borne','Retirer le premier fil','Desserrer la seconde borne','Retirer le second fil','Déposer la pièce et monter la rechange','Rebrancher et serrer le premier fil','Rebrancher et serrer le second fil']};
function fixture(part,i){
  const fuse=part.type==='fuse',labels=fuse?steps.fuse:steps.other;
  const shape=fuse?'Cartouche':part.type==='wire'?'Conducteur':part.type==='coil'?'Bobine':'Contact';
  const pin=(side,free,letter)=>'<div class="uf-pin '+(free?'free':'')+'"><button data-touch="screw'+letter+'" aria-label="Vis '+pinName(side)+'"><i></i></button><button data-touch="lead'+letter+'" aria-label="Fil '+pinName(side)+'">'+pinName(side)+'</button></div>';
  return '<div class="uf-fixture" data-type="'+part.type+'">'+pin(part.a,i>=2&&i<6,'A')+'<button data-touch="piece" class="uf-part"><small>'+shape+'</small><strong>'+part.name+'</strong><span>'+(i===labels.length?'Remontée':i>=(fuse?2:5)?'Pièce neuve':'En place')+'</span></button>'+pin(part.b,i>=4&&i<7,'B')+'</div>'+ (i<labels.length?btn('gesture',labels[i]):'<p>Raccordement terminé.</p>');
}
export function mountFactory(host,{profile='formation',leave}={}){
  const key='ac60:usine:v1:'+profile;
  let saved;try{saved=JSON.parse(localStorage.getItem(key));}catch{}
  let dirty=false,refreshNeeded=true,tab='setup',selected=1,scene,paintHall,raf=0,last=0,painted=0,hudAt=0,saveAt=0,elapsed=0;
  let selPart=equipment[0].id,range='VDC',red='DC_PLUS',black='DC_ZERO',result='',lastStatus='';
  const factory=createFactory({saved,changed(){dirty=true;refreshNeeded=true;}});
  const q=s=>host.querySelector(s),m=()=>factory.machines[selected-1];
  host.innerHTML='<section class="uf-app" aria-label="Usine virtuelle"><header class="uf-head"><button type="button" data-action="exit">‹ Accueil</button><h1>Usine virtuelle</h1><button type="button" data-action="tablet">Tablette <b data-badge>0</b></button></header><nav class="uf-nav"><button data-action="floor">Atelier</button><button data-action="setup">Effectif</button></nav><main class="uf-content"></main><aside role="status" aria-live="polite" class="uf-toast" hidden></aside></section>';
  const content=q('.uf-content'),toast=q('.uf-toast');
  function persist(){if(!factory.count)return;localStorage.setItem(key,JSON.stringify(factory.snapshot()));dirty=false;saveAt=elapsed;}
  function tell(text){toast.textContent=text;toast.hidden=!text;toast.dataset.until=String(elapsed+6);}
  function goto(next){content.scrollTop=0;tab=next;result='';if(next==='tablet')factory.read();draw();}
  function openStation(id){if(!factory.machines[id-1])return;selected=id;selPart=equipment[0].id;goto('station');}
  function line(text){return '<p class="uf-line">'+text+'</p>';}
  function snapshotOrders(){
    const orders=factory.machines.filter(x=>x.order);
    return '<h2>Ordres de travail</h2>'+(!orders.length?line('Aucun ordre ouvert.'):'')+orders.map(x=>'<button class="uf-ticket" data-machine="'+x.id+'"><b>'+x.order.id+' · '+machineName(x.id)+'</b><span>'+x.order.symptom+'</span><small>'+x.operator+' · '+operatorLocation(x)+'</small></button>').join('')+'<h3>Notifications</h3>'+factory.events.slice().reverse().map(e=>'<p class="uf-event"><b>'+e.order+' · '+machineName(e.machine)+'</b> '+escapeText(e.text)+'</p>').join('');
  }
  function draw(){
    scene?.destroy();scene=null;paintHall=null;lastStatus='';
    q('.uf-nav').hidden=!factory.count;q('[data-action=tablet]').disabled=!factory.count;
    if(tab==='setup'){
      content.innerHTML='<form class="uf-setup"><h2>Composer ton usine</h2><label>Nombre de palettiseurs<select name="count">'+Array.from({length:10},(_,i)=>opt(i+1,i+1)).join('')+'</select></label><p>Chaque AC60 a son opérateur. Les arrêts arrivent sur ta tablette pendant la production.</p><button type="submit">'+(factory.count?'Reprendre la production':'Démarrer la production')+'</button></form>';
      content.querySelector('select').value=factory.count||3;
      content.querySelector('form').onsubmit=e=>{e.preventDefault();factory.configure(+content.querySelector('select').value);goto('floor');persist();};return;
    }
    if(tab==='floor'){
      content.innerHTML='<div class="uf-summary"><h2>Atelier de palettisation</h2><span data-summary></span></div><div class="uf-map"></div><div class="uf-list">'+factory.machines.map(x=>'<button class="uf-station" data-machine="'+x.id+'"><strong>'+machineName(x.id)+'</strong><span>'+x.operator+'</span><small data-state="'+x.id+'"></small></button>').join('')+'</div>';
      paintHall=hall(q('.uf-map'),factory);update();return;
    }
    if(tab==='tablet'){content.innerHTML=snapshotOrders();update();return;}
    const x=m();if(!x)return goto('floor');
    content.innerHTML='<div class="uf-summary"><h2>'+machineName(x.id)+' · '+x.operator+'</h2>'+btn('floor','Vue de l’usine')+'</div><div class="uf-tabs">'+[['station','Poste 3D'],['meter','Multimètre'],['repair','Pièces'],['safe','Consignation']].map(([k,v])=>'<button data-action="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</div><div class="uf-detail"></div>';
    const area=q('.uf-detail');
    if(tab==='station'){
      area.innerHTML='<div class="uf-viewport"><canvas aria-label="Vue en trois dimensions du palettiseur"></canvas></div><p data-live></p><p data-speech></p><div class="uf-controls">'+btn('reset','S5 · Réarmer')+[['feed','Amener'],['eject','Évacuer'],['up','Monter'],['down','Descendre'],['extend','Sortir les taquets'],['retract','Rentrer les taquets'],['stop','Arrêter']].map(([id,label])=>btn('cmd-'+id,label)).join('')+btn('test','Essai sur palette témoin')+'</div>';
      scene=machineView(q('.uf-viewport canvas'),x);
    }
    if(tab==='safe'){
      if(x.order)x.safety.render(area);else area.textContent='Ce poste est en production.';
    }
    if(tab==='repair'){
      if(!x.order){area.textContent='Aucun ordre de travail ouvert sur ce poste.';return;}
      const part=equipment.find(p=>p.id===selPart);
      area.innerHTML='<label>Composant à inspecter<select data-part-choice>'+equipment.map(p=>opt(p.id,p.name)).join('')+'</select></label>'+fixture(part,x.order.progress[selPart]||0);
      q('[data-part-choice]').value=selPart;
    }
    if(tab==='meter'){
      const pins=circuit.points.map(p=>opt(p.id,p.label)).join('');
      area.innerHTML='<h3>Multimètre du poste</h3><div class="uf-meter"><label>Calibre<select data-range>'+['VDC','VAC','Ω'].map(v=>opt(v,v)).join('')+'</select></label><label>Pointe rouge<select data-red>'+pins+'</select></label><label>Pointe noire<select data-black>'+pins+'</select></label>'+btn('measure','Mesurer')+'<output data-reading>'+result+'</output></div><p>Les repères des bornes correspondent au dossier AC60.</p><a target="_blank" rel="noopener" href="https://jeu-ac60.atelier-tsmi.pages.dev/assets/multitec/SCAC6000001G.pdf">Ouvrir les folios constructeur</a><h3>Derniers relevés</h3>'+(x.order?.measurements||[]).map(v=>line(pinName(v.a)+' / '+pinName(v.b)+' · '+valueLabel(v.result))).join('');
      q('[data-range]').value=range;q('[data-red]').value=red;q('[data-black]').value=black;
    }
    update();
  }
  function update(){
    q('[data-badge]').textContent=factory.unread;
    if(tab==='floor'){
      paintHall?.();const fleet=factory.machines,stopped=fleet.filter(s=>s.order).length;
      q('[data-summary]').textContent=(fleet.length-stopped)+' en production · '+stopped+' en intervention';
      for(const x of fleet){const el=q('[data-state="'+x.id+'"]');el.textContent=x.order?x.order.id+' · '+operatorLocation(x):'En production';el.parentNode.dataset.stopped=String(!!x.order);}
    }
    if(tab==='station'){
      const x=m(),o=x.order;for(const control of q('.uf-controls').children)control.disabled=!o||o.testing;
      q('[data-live]').textContent=x.sim.state.phaseLabel+' · '+operatorLocation(x);
      q('[data-speech]').textContent=x.operator+' — '+(!o?'« La ligne tourne. »':o.testing?'« On regarde si le cycle va au bout. »':o.remarks===2?'« Je prends un café. Appelle-moi quand ça repart ! »':o.remarks===1?'« Les palettes attendent toujours… »':o.symptom);
    }
    if(tab==='tablet'&&lastStatus!==factory.events.at(-1)?.seq){content.innerHTML=snapshotOrders();lastStatus=factory.events.at(-1)?.seq;factory.read();}
  }
  function click(e){
    const machine=e.target.closest('[data-machine]');if(machine){openStation(+machine.dataset.machine);return;}
    const hotspot=e.target.closest('[data-touch]');
    if(hotspot&&tab==='repair'){
      const x=m(),p=equipment.find(y=>y.id===selPart),i=x.order.progress[selPart]||0;
      const sequence=p.type==='fuse'?['piece','piece','piece']:['screwA','leadA','screwB','leadB','piece','leadA','leadB'];
      if(hotspot.dataset.touch===sequence[i]){tell(factory.work(x,selPart));draw();}
      else tell('Utilise le point correspondant au geste indiqué.');
      return;
    }
    const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
    if(action==='exit'){leave();return;}
    if(['setup','floor','tablet','station','meter','safe','repair'].includes(action)){goto(action);return;}
    const x=m();if(!x)return;
    if(action==='gesture'){tell(factory.work(x,selPart));draw();}
    if(action==='measure'){result=valueLabel(factory.measure(x,range,red,black));draw();}
    if(action.startsWith('cmd-')){const ok=x.order&&!x.order.testing&&x.sim.dispatch(action.slice(4));tell(ok?x.sim.state.phaseLabel:'Commande indisponible dans cet état.');dirty=true;update();}
    if(action==='reset'){tell(x.sim.dispatch('reset')?'S5 · Poste réarmé.':'Réarmement indisponible. Vérifie le pupitre.');dirty=true;update();}
    if(action==='test'){tell(factory.test(x));update();}
  }
  function change(e){
    if(e.target.matches('[data-part-choice]')){selPart=e.target.value;draw();}
    if(e.target.matches('[data-range],[data-red],[data-black]')){range=q('[data-range]').value;red=q('[data-red]').value;black=q('[data-black]').value;result='';q('[data-reading]').textContent='';}
  }
  function keydown(e){if(e.target.matches('g[data-machine]')&&[' ','Enter'].includes(e.key)){e.preventDefault();openStation(+e.target.dataset.machine);}}
  const api=new AbortController();const on=(el,event,handler)=>el.addEventListener(event,handler,{signal:api.signal});
  on(host,'click',click);on(host,'change',change);on(host,'keydown',keydown);on(window,'pagehide',persist);
  on(document,'visibilitychange',()=>{last=0;if(document.hidden)persist();});
  let seen=factory.events.at(-1)?.seq||0;
  function tick(now){
    const dt=last?Math.min(.4,(now-last)/1000):0;last=now;
    if(!document.hidden&&tab!=='setup'){
      elapsed+=dt;factory.advance(dt);
      const event=factory.events.at(-1);if(event&&event.seq!==seen){seen=event.seq;tell((event.kind==='ot'?'Nouvel ordre de travail · ':'')+machineName(event.machine)+' · '+event.text);}
      if(now-hudAt>280||refreshNeeded){update();hudAt=now;refreshNeeded=false;}
      if(scene&&now-painted>70){scene.draw(elapsed);painted=now;}
      if(!toast.hidden&&elapsed>Number(toast.dataset.until))toast.hidden=true;
      if((dirty&&elapsed-saveAt>1)||elapsed-saveAt>5)persist();
    }raf=requestAnimationFrame(tick);
  }
  draw();raf=requestAnimationFrame(tick);
  return ()=>{cancelAnimationFrame(raf);persist();api.abort();scene?.destroy();factory.destroy();host.replaceChildren();};
}
