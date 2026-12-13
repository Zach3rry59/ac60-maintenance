import {identifyLead} from './hs-wire-study.js';
import {probePair,displayReading,continuity} from './ac60-instruments.js';
import {attachLeads} from './ac60-probe-leads.js';
import {heldTool} from './hs-toolkit.js';
import {meterTerminals,readMeter} from './hs-meter-model.js';
import {meterRange} from './hs-meter-motion.js';
import {cabinetOpen,cabinetPin} from './hs-cabinet.js';
import {selector} from './hs-meter.js';

const colors=['red','black'],names=['rouge','noire'];
const clamp=(x,low,high)=>Math.max(low,Math.min(x,high));

// Les repères peuvent s'écarter, mais les mains visent toujours les vis.
export function spreadPins(points,width,height){
  const rows=new Map();
  for(const p of points)if(p.visible){
    if(!rows.has(p.row))rows.set(p.row,[]);
    rows.get(p.row).push(p);
  }
  const bands=[...rows.values()].sort((a,b)=>a[0].y-b[0].y);
  const mid=(bands.length-1)/2;
  for(const [i,row] of bands.entries()){
    row.sort((a,b)=>a.x-b.x);
    const y=row.reduce((n,p)=>n+p.y,0)/row.length;
    const step=row.reduce((w,p)=>Math.max(w,p.size+5),32);
    const gaps=Math.max(row.length-1,1);
    const dx=Math.min(Math.max(step,(row.at(-1).x-row[0].x)/gaps),(width-step)/gaps);
    const span=(row.length-1)*dx;
    const x0=clamp((row[0].x+row.at(-1).x-span)/2,step/2,width-span-step/2);
    const top=clamp(y+(i-mid)*40,18+34*i,height-18-34*(bands.length-i-1));
    for(const [j,p] of row.entries()){
      p.cx=x0+j*dx;
      p.cy=top;
    }
  }
}

function caption(reading){
  if(reading.disconnected)return 'Contact interrompu';
  if(reading.fuseOpen!==undefined)return reading.fuseOpen?'Cartouche coupée':'Cartouche passante';
  if(reading.tool==='tester'&&reading.zero&&!reading.expected&&reading.component==='Q2'&&reading.station==='A')
    return 'Raccord A · paire 1 et 3';
  return ({live:'Circuit alimenté',unsafe:'Mesure indisponible',floating:'Potentiel indéterminé',
    mixed:'Références incompatibles',open:'Circuit ouvert',value:reading.red+' / '+reading.black})[reading.status]||'Mesure indisponible';
}

export function createProbes({host,s,plant,station,component,project,save,notify,sound,result,done}){
  const item=heldTool(s.safety),tool=s.safety?.held,tester=tool==='tester';
  const pins=meterTerminals(component,true);
  const ready=()=>item&&item===heldTool(s.safety)&&(tester||tool==='meter')&&
    cabinetOpen(s,station)&&s.cabinets[station].open;
  let stopped=false;
  if(!ready()||pins.length<2){
    notify(pins.length<2?component+' · Aucune paire modélisée dans le jeu.':'Ouvre l’armoire avec un appareil en main.');
    queueMicrotask(()=>{if(!stopped)done();});
    return {draw(){},cancel:done,destroy(){stopped=true;}};
  }
  const pair=probePair(),section=document.createElement('section');
  section.className='hs-probes';
  Object.assign(section.dataset,{hardware:'',tool,component,station});
  section.innerHTML='<aside><div class="hs-dmm">'+
    (tester?'':'<canvas></canvas><button type="button" data-dial aria-label="Tourner le sélecteur"></button>')+
    '<output aria-live="polite"></output></div><small></small></aside>';
  host.append(section);
  const box=section.querySelector('.hs-dmm'),display=box.querySelector('output'),hint=section.querySelector('small');
  const leads=attachLeads(section);
  let report='',next=0,drag=null,oldWidth=0,oldHeight=0;
  function button(label,click){
    const b=document.createElement('button');
    b.type='button';b.title=label;b.ariaLabel=label;b.onclick=click;return b;
  }
  const grips=colors.map((color,i)=>{
    const b=button('Pointe '+names[i],()=>{pair.arm(color);update();});
    b.dataset.probeKey=color;box.append(b);return b;
  });
  const targets=pins.map(pin=>{
    const anchor=document.createElement('i'),b=button(pin.ref,()=>place(pin));
    b.textContent=pin.name;b.dataset.port=pin.name;b.dataset.ref=pin.ref;
    const size=Math.max(27,pin.name.length*7+11);
    b.style.width=size+'px';anchor.onclick=b.onclick;
    section.append(anchor,b);
    const point=cabinetPin(station,component,pin.name);
    return {anchor,b,pin,size,row:point[1],point};
  });
  const sync=tester?null:selector(box,s,range=>{
    s.safety.range=range;sync();sound('click');save();blank();update();
  });
  function pinFor(color){return pins.find(p=>pair.color(p.ref)===color);}
  function blank(){
    report='';next=0;section.probeSeated=[false,false];
    delete section.dataset.measured;delete section.dataset.live;
    display.textContent=tester?'VAT · '+component:'— — —';
  }
  function update(){
    section.dataset.heldTool=pair.active;
    for(const {pin,anchor,b} of targets){
      anchor.dataset.contact=b.dataset.placed=pair.color(pin.ref);
    }
    for(const [i,b] of grips.entries()){
      const pin=pinFor(colors[i]);
      b.setAttribute('aria-pressed',String(pair.active===colors[i]));
      b.textContent=pin?.name||'';
      b.title='Pointe '+names[i]+(pin?' · '+pin.ref:'');
    }
    if(!report)hint.textContent=pair.complete?'Contact…':component+' · Pose la pointe '+names[colors.indexOf(pair.active)];
  }
  function place(pin){
    if(!pair.place(pin.ref,pin.node||pin.ref))return;
    const observation=identifyLead(s,station,component,pin.name);
    if(observation){notify(observation);save();}
    sound('click');blank();update();
  }
  function measure(){
    const r=readMeter({s,plant,station,tool,component,mode:'probe',range:meterRange(s),
      red:pinFor('red').ref,black:pinFor('black').ref});
    const stamp=JSON.stringify(r);
    if(stamp===report)return;
    report=stamp;section.dataset.measured='true';
    const live=tester&&r.status==='value'&&!r.zero;
    if(live||r.range==='CONT'&&continuity(r))sound('beep');
    section.dataset.live=String(live||r.status==='live');
    display.textContent=tester?(live?'Tension détectée':r.zero?'Aucun signal':'Indéterminé'):displayReading(r,r.range);
    hint.textContent=r.status==='incomplete'?'Paire hors modèle · lecture indisponible':caption(r);
    if(result(r)&&!stopped)done();
  }

  function draw(){
    if(stopped)return;
    if(!ready()){done();return;}
    const {left,top,width,height}=section.getBoundingClientRect();
    let changed=width!==oldWidth||height!==oldHeight;
    oldWidth=width;oldHeight=height;
    for(const t of targets){
      const p=project(t.point);
      const x=Math.round(p.x-left),y=Math.round(p.y-top);
      const visible=p.visible&&x>=0&&x<=width&&y>=0&&y<=height;
      if(x!==t.x||y!==t.y||visible!==t.visible)changed=true;
      Object.assign(t,{x,y,visible});
    }
    if(changed){
      spreadPins(targets,width,height);
      const side=targets[0].x<width*.44?'right':'left';
      section.dataset.side=side;
      for(const {anchor,b,x,y,cx,cy,visible} of targets){
        anchor.hidden=b.hidden=!visible;
        if(!visible)continue;
        b.style.left=cx+'px';b.style.top=cy+'px';
        anchor.style.left=x+'px';anchor.style.top=y+'px';
        anchor.style.setProperty('--reach',Math.hypot(cx-x,cy-y)+'px');
        anchor.style.setProperty('--turn',Math.atan2(cy-y,cx-x)+'rad');
      }
    }
    if(!tester)leads.refresh();
    if(section.leadPoint&&report){blank();update();}
    if(!pair.complete||section.leadPoint||!section.probeSeated?.every(Boolean))return;
    if(targets.some(t=>!t.visible&&pair.color(t.pin.ref)))return;
    const now=performance.now();
    if(now>=next){next=now+180;measure();}
  }

  // Une pointe déjà en place se déplace depuis son repère. Sur deux
  // bornes libres, le même geste pose la paire en un seul mouvement.
  section.onpointerdown=e=>{
    const b=e.target.closest('[data-port]')||targets.find(t=>t.anchor===e.target)?.b;
    if(!b||e.button!==0||drag)return;
    const color=b.dataset.placed;
    drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,color};
    b.setPointerCapture(e.pointerId);
  };
  section.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    if(!drag.moved&&!drag.color)drag.b.click();
    drag.moved=true;
    section.leadPoint={index:colors.indexOf(drag.color||pair.active),xy:[e.clientX,e.clientY]};
  };
  section.onpointerup=section.onpointercancel=section.onlostpointercapture=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {b,moved,color}=drag;drag=null;
    if(!moved)return;
    section.leadPoint=null;
    const el=e.type==='pointerup'?document.elementFromPoint(e.clientX,e.clientY):null;
    const target=el?.closest('[data-port]')||targets.find(t=>t.anchor===el)?.b;
    const swallow=event=>{if(event.detail)event.stopImmediatePropagation();};
    b.addEventListener('click',swallow,true);
    setTimeout(()=>b.removeEventListener('click',swallow,true),240);
    if(target&&section.contains(target)&&!target.dataset.placed){
      if(color)pair.arm(color);
      target.click();
    }
  };
  blank();update();
  return {draw,cancel(){
    if(leads.cancel())return true;
    if(!stopped)done();
    return true;
  },destroy(){
    stopped=true;leads.destroy();section.remove();
  }};
}
