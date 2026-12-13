import {probePair,ranges,displayReading,continuity} from './ac60-instruments.js';
import {valueLabel} from './ac60-mission-instruments.js';
import {attachLeads} from './ac60-probe-leads.js';
import {heldTool} from './hs-toolkit.js';
import {meterTerminals,readMeter} from './hs-meter-model.js';
import {selfTest,meterRange} from './hs-meter-motion.js';
import {inspectMeter,paintMeter} from './hs-meter-view.js';

const colors=['red','black'],names=['Rouge','Noire'];
const labels={'VDC':'V ⎓','VAC':'V ~','Ω':'Ω','CONT':'Bip'};
const dialAngles=[-102,-35,35,102];
function button(text,label,click){
  const b=document.createElement('button');
  b.type='button';b.textContent=text;b.title=label;b.ariaLabel=label;b.onclick=click;
  return b;
}

export function selector(box,s,change){
  paintMeter(box.querySelector('canvas'));
  const dial=box.querySelector('[data-dial]');
  const choices=ranges.map((mode,i)=>{
    const b=button(labels[mode],['V continu','V alternatif','Résistance','Continuité'][i],()=>change(mode));
    b.dataset.range=mode;box.append(b);return b;
  });
  const next=step=>change(ranges[(ranges.indexOf(meterRange(s))+step+4)%4]);
  let grip=null;
  dial.onpointerdown=e=>{
    if(e.button!==0)return;
    dial.setPointerCapture(e.pointerId);grip={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  dial.onpointermove=e=>{
    if(!grip||e.pointerId!==grip.id||Math.hypot(grip.x-e.clientX,grip.y-e.clientY)<6)return;
    const r=dial.getBoundingClientRect();
    const angle=Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI;
    grip.angle=angle;dial.style.setProperty('--dial',angle+'deg');
  };
  dial.onpointerup=e=>{
    if(grip?.id!==e.pointerId)return;
    const angle=grip.angle;grip=null;
    if(angle===undefined)next(1);
    else change(ranges[dialAngles.reduce((k,v,i)=>Math.abs(v-angle)<Math.abs(dialAngles[k]-angle)?i:k,0)]);
  };
  dial.onpointercancel=()=>{grip=null;sync();};
  dial.onclick=e=>{if(!e.detail)next(1);};
  dial.onkeydown=e=>{
    if(!['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.key))return;
    e.preventDefault();next(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1);
  };
  function sync(){
    const mode=meterRange(s);
    dial.style.setProperty('--dial',dialAngles[ranges.indexOf(mode)]+'deg');
    for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.range===mode));
  }
  sync();return sync;
}

export function openMeter(host,options){
  const {s,station,tool,mode,save,close,notify,sound,onResult}=options;
  const tester=tool==='tester',item=heldTool(s.safety);
  if(!item||s.safety.held!==tool||!tester&&tool!=='meter'){
    const message='Prends ton appareil dans le coffret 004.';
    if(host)close(message);else notify(message);
    return false;
  }
  if(mode==='self')return selfTest(options);

  const component=options.component||'Q2';
  const pins=meterTerminals(component);
  if(pins.length<2){
    close('Pas de paire mesurable sur ce repère du jeu.');return false;
  }
  const pair=probePair(),targets=new Map();
  let stopped=false,frame=0,timer=0,until=0,report='',emitted=false;
  const section=document.createElement('section');
  section.className='hs-meter';section.dataset.hardware='';section.dataset.tool=tool;
  section.dataset.component=component;section.dataset.station=station;
  section.innerHTML='<header><b></b><span></span><button type="button" data-close>Retour</button></header>'+
    '<div class="hs-mstage"><canvas></canvas></div><aside><div class="hs-dmm">'+
    (tester?'':'<canvas></canvas><button type="button" data-dial aria-label="Tourner le sélecteur"></button>')+
    '<output aria-live="polite"></output></div><div class="hs-mgrips"></div></aside>'+
    '<footer><span></span><button type="button" data-clear>Retirer les pointes</button></footer>';
  host.replaceChildren(section);
  const q=selector=>section.querySelector(selector);
  q('header b').textContent='Poste '+station+' · '+component;
  const supply=station==='A'&&component==='Q2';
  q('header span').textContent=supply?'Jeu uniquement · 1 et 3 représentent l’alimentation du raccord':tester?'VAT bipolaire':'Multimètre';
  q('[data-close]').onclick=()=>close();
  const result=q('output'),hint=q('footer span'),stage=q('.hs-mstage');
  const buttons=colors.map((color,i)=>{
    const b=button(names[i],'Pointe '+names[i].toLowerCase(),()=>{pair.arm(color);update();});
    b.dataset.probeKey=color;b.replaceChildren(document.createElement('span'));
    if(tester)q('.hs-mgrips').append(b);
    else{
      // The hit area is the meter socket. Its label lives below the case,
      // but is part of the same draggable button, including on touch.
      q('.hs-dmm').append(b);q('.hs-mgrips').append(document.createElement('i'));
    }
    return b;
  });
  function pinFor(color){return pins.find(p=>pair.color(p.ref)===color);}
  function blank(){
    emitted=false;report='';pair.suspend();
    result.textContent=tester?'En attente':'— — —';
    delete section.dataset.measured;delete section.dataset.live;
  }
  function update(){
    section.dataset.heldTool=pair.active;
    for(const [ref,b] of targets)b.dataset.contact=pair.color(ref);
    for(const [i,color] of colors.entries()){
      const b=buttons[i],pin=pinFor(color);
      b.firstChild.textContent=names[i]+(pin?' · '+pin.name:'');
      b.setAttribute('aria-pressed',String(pair.active===color));
    }
    if(!report)hint.textContent=pair.complete?'Contact en cours…':'Pointe '+(pair.active==='red'?'rouge':'noire')+' · Clique sur une borne ou glisse la pointe.';
    q('[data-clear]').disabled=!pair.any;
    animate();
  }
  const clear=()=>{pair.clear();blank();update();};
  q('[data-clear]').onclick=clear;
  for(const pin of pins){
    const b=button('',pin.ref,()=>{
      if(!pair.place(pin.ref,pin.node))return;
      sound('click');blank();update();
    });
    const text=document.createElement('span');text.textContent=pin.name;
    b.dataset.port=pin.name;b.dataset.ref=pin.ref;b.append(text);
    targets.set(pin.ref,b);stage.append(b);
  }
  const syncDial=tester?null:selector(q('.hs-dmm'),s,mode=>{
    s.safety.range=mode;syncDial();sound('click');blank();update();save();
  });
  const view=inspectMeter(host,{s,component,pins,targets});
  const leads=attachLeads(section);
  if(component==='X2')for(const dir of [-1,1]){
    const b=button(dir<0?'←':'→','Décaler le bornier',()=>{clear();view.scroll(dir);});
    b.className=dir<0?'prev':'next';stage.append(b);
  }
  // In portrait the meter sits below the work. Route the flexible leads
  // around its sides, keeping the display and the selector unobscured.
  function cords(){
    leads.refresh();
    if(tester||!section.probeSockets?.length||!matchMedia('(max-width:620px) and (orientation:portrait)').matches)return;
    const origin=section.getBoundingClientRect(),box=q('.hs-dmm').getBoundingClientRect();
    const groups=section.querySelectorAll('.probe-leads g');
    for(let i=0;i<2;i++){
      const point=section.probeSockets[i];
      if(!point)continue;
      const socket=buttons[i].getBoundingClientRect();
      const x=socket.left+.5*socket.width-origin.left,y=socket.top+.5*socket.height-origin.top;
      const tx=point[0]-origin.left,ty=point[1]-origin.top;
      const side=(i?box.right+7:box.left-7)-origin.left,base=box.bottom-origin.top+4;
      const top=box.top-origin.top-10;
      const d='M'+x+' '+y+' C'+x+' '+base+' '+side+' '+base+' '+side+' '+y+
        ' S'+side+' '+top+' '+side+' '+top+' Q'+side+' '+(ty+55)+' '+tx+' '+ty;
      for(const path of groups[i].querySelectorAll('path'))path.setAttribute('d',d);
    }
  }
  function measure(now){
    const reading=readMeter({...options,component,range:meterRange(s),
      red:pinFor('red').ref,black:pinFor('black').ref,leads:item.leadOhms??.2,seated:section.probeSeated});
    const stamp=JSON.stringify(reading);
    if(stamp===report)return;
    report=stamp;section.dataset.measured='true';
    const active=tester&&reading.status==='value'&&!reading.zero;
    if(active||reading.range==='CONT'&&continuity(reading)){
      sound('beep');
      if(active){view.signal();until=now+940;}
    }
    section.dataset.live=String(active||reading.status==='live');
    result.textContent=tester?(active?'Tension détectée':reading.zero?'Aucun signal':'Indéterminé'):displayReading(reading,reading.range);
    hint.textContent=tester&&supply&&reading.zero&&!reading.expected?'Cette paire ne représente pas le raccord. Vise 1 et 3.':
      tester&&supply&&reading.zero&&!s.safety.proof?'Retire les pointes et fais l’autotest en main.':
      tester&&reading.zero?'Aucun voyant de tension sur cette paire.':
      active?'Présence de tension sur cette paire.':reading.status==='value'||reading.status==='open'?
      reading.red+' / '+reading.black+' · '+labels[reading.range]:valueLabel(reading);
    emitted=now+360;
  }
  function draw(now){
    frame=0;if(stopped)return;
    if(heldTool(s.safety)!==item){close('Appareil rangé.');return;}
    view.draw();cords();
    if(pair.complete&&section.probeSeated?.every(Boolean)&&!section.leadPoint){
      measure(now);
      if(emitted&&now>=emitted){
        emitted=false;onResult(JSON.parse(report));
        if(stopped)return;
      }
    }
    if(section.leadPoint||now<until||emitted)frame=requestAnimationFrame(draw);
    else if(pair.complete)timer=setTimeout(()=>{if(!stopped&&!frame)frame=requestAnimationFrame(draw);},300);
  }
  function animate(){
    if(stopped)return;
    clearTimeout(timer);
    until=performance.now()+360;
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function arrange(){
    if(!tester)for(const [i,b] of buttons.entries()){
      const socket=b.getBoundingClientRect(),tile=q('.hs-mgrips').children[i].getBoundingClientRect();
      Object.assign(b.firstChild.style,{width:tile.width+'px',height:tile.height+'px',
        left:tile.left-socket.left+'px',top:tile.top-socket.top+'px'});
    }
    animate();
  }
  const resize=new ResizeObserver(arrange);resize.observe(stage);resize.observe(q('.hs-dmm'));
  // A seated tip can also be dragged from the screw itself, using the
  // same 3D wrist animation and pair selection as a drag from the sockets.
  let moving=null;
  stage.onpointerdown=e=>{
    const b=e.target.closest('[data-port]');
    if(e.button!==0||!b?.dataset.contact||moving)return;
    moving={b,id:e.pointerId,x:e.clientX,y:e.clientY,color:b.dataset.contact};
    b.setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    if(!moving||e.pointerId!==moving.id||Math.hypot(e.clientX-moving.x,e.clientY-moving.y)<7)return;
    moving.dragged=true;section.leadPoint={index:colors.indexOf(moving.color),xy:[e.clientX,e.clientY]};
    if(report)blank();
    animate();
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(!moving||moving.id!==e.pointerId)return;
    const {b,dragged,color}=moving;moving=null;
    if(!dragged)return;
    section.leadPoint=null;
    const target=e.type==='pointerup'&&document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-port]');
    const swallow=event=>{if(event.detail)event.stopImmediatePropagation();};
    b.addEventListener('click',swallow,true);
    setTimeout(()=>b.removeEventListener('click',swallow,true),300);
    if(target&&stage.contains(target)&&!target.dataset.contact){
      pair.arm(color);target.click();
    }else update();
  };
  section.onpointerdown=section.onpointerup=section.onpointercancel=animate;
  blank();update();arrange();
  return {back(){if(!leads.cancel())close();},destroy(){
    stopped=true;clearTimeout(timer);cancelAnimationFrame(frame);resize.disconnect();leads.destroy();
  }};
}
