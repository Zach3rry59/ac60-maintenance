import {handJacks,renderFpsHand} from './ac60-fps-hand.js';

const colors=['black','red'];
const names={black:'noire',red:'rouge'};
const ranges={VDC:'V ⎓',VAC:'V ~','Ω':'Ω'};
const svgNS='http://www.w3.org/2000/svg';

function displayReading(result){
  if(result?.status==='value')return Number(result.value).toLocaleString('fr-FR')+' '+result.unit;
  if(result?.status==='open')return 'OL';
  if(['unsafe','live'].includes(result?.status))return 'STOP';
  return '—';
}

function probeCable(color){
  const g=document.createElementNS(svgNS,'g');
  g.classList.add('acp-wire','acp-wire-'+color);g.dataset.probeCable=color;
  g.innerHTML='<path class="acp-wire-edge"/><path class="acp-wire-skin"/>'+
    '<g class="acp-probe-tip"><path class="acp-needle" d="M0 0 L0 13"/>'+
    '<path class="acp-probe-grip" d="M-1.6 9 H1.6 L3.6 15 H5.4 V18 H3.8 V31 Q3.8 35 0 35 Q-3.8 35 -3.8 31 V18 H-5.4 V15 H-3.6 Z"/>'+
    '<path class="acp-probe-rib" d="M-2 21H2 M-2 25H2 M-2 29H2"/></g>';
  return g;
}

function markButton(pin){
  const b=document.createElement('button');b.type='button';b.className='acp-pin';
  b.dataset.fpsPin=pin.id;b.setAttribute('aria-label','Viser '+pin.label);
  b.innerHTML='<i aria-hidden="true"></i>';return b;
}

/** Project point coordinates relative to the canvas. The overlay shares the canvas bounds. */
export function createProbeFocus(host,{onMeasure,readMeter,onRange,onExit}){
  host.classList.add('acp-focus');host.hidden=true;host.tabIndex=-1;
  host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.setAttribute('aria-label','Intervention au multimètre');
  host.innerHTML=`
    <div class="acp-field" data-probe-field>
      <svg class="acp-wires" aria-hidden="true"></svg>
      <div class="acp-pins"></div>
    </div>
    <header class="acp-top">
      <div><span class="acp-dot" aria-hidden="true"></span><span data-probe-title></span></div>
      <button type="button" class="acp-exit" data-fps-stow><b aria-hidden="true">←</b> Reculer</button>
    </header>
    <section class="acp-inspect" aria-label="Borne visée">
      <div class="acp-selection">
        <div><small>Borne visée</small><strong data-probe-label>Viser une borne</strong></div>
        <div class="acp-adjust"><button type="button" aria-label="Borne précédente" data-probe-prev>‹</button><button type="button" aria-label="Borne suivante" data-probe-next>›</button></div>
      </div>
      <span class="acp-detail" data-probe-detail></span><span class="acp-source" data-probe-source></span>
      <button class="acp-confirm" type="button" data-probe-confirm disabled><kbd>E</kbd><span>Poser la pointe</span></button>
    </section>
    <div class="acp-instrument" data-probe-hand>${renderFpsHand(2)}</div>
    <svg class="acp-jack-tails" aria-hidden="true"></svg>
    <section class="acp-dock" aria-label="Pointes et calibre du multimètre">
      <div class="acp-leads">${colors.map(c=>`<button type="button" data-fps-lead="${c}"><i aria-hidden="true"></i><span><b>Pointe ${names[c]}</b><span data-probe-at-label>Libre</span></span></button>`).join('')}</div>
      <label class="acp-range"><small>Calibre</small><select data-fps-range aria-label="Calibre du multimètre"><option value="VDC">V ⎓</option><option value="VAC">V ~</option><option value="Ω">Ω</option></select></label>
    </section>
    <output class="acp-announcement" aria-live="polite"></output>`;

  const find=s=>host.querySelector(s),field=find('[data-probe-field]'),pins=find('.acp-pins');
  const confirm=find('[data-probe-confirm]'),label=find('[data-probe-label]'),detail=find('[data-probe-detail]');
  const source=find('[data-probe-source]'),announcer=find('output'),hand=find('[data-probe-hand]');
  const range=find('[data-fps-range]'),lcd=hand.querySelector('[data-hand-display]'),lcdRange=hand.querySelector('[data-hand-range]');
  lcd.dataset.fpsReading='';
  const controls=new Map(colors.map(c=>[c,find('[data-fps-lead="'+c+'"]')]));
  const wires=new Map(colors.map(c=>{const g=probeCable(c);find('.acp-wires').append(g);return [c,g];}));
  const tails=new Map(colors.map(color=>{
    const g=document.createElementNS(svgNS,'g');
    g.classList.add('acp-wire','acp-wire-'+color);g.dataset.probeJack=color;
    g.innerHTML='<path class="acp-wire-edge"/><path class="acp-wire-skin"/>';
    find('.acp-jack-tails').append(g);return [color,g];
  }));
  const positions=new Map(),buttons=new Map(),life=new AbortController();
  const listen=(el,event,handler)=>el.addEventListener(event,handler,{signal:life.signal});
  let stations=[],selected=null,lead='black',active=false,locked=false,destroyed=false,lastMeter='';
  let width=0,height=0,projectPoint=null;
  const getPin=id=>stations.find(s=>s.id===id);

  function preview(id){
    const pin=getPin(id);
    if(selected?.id===id&&pin)return;
    selected=pin||null;host.dataset.probeCandidate=pin?.id||'';
    label.textContent=pin?.shortLabel||pin?.label||'Viser une borne';
    detail.textContent=pin?.detail||'';detail.hidden=!detail.textContent;
    source.textContent=pin?.source||'';source.hidden=!source.textContent;
    confirm.disabled=!pin;
    for(const [key,b] of buttons)b.setAttribute('aria-current',key===pin?.id?'true':'false');
  }
  function chooseLead(color){
    if(!colors.includes(color))return;
    lead=color;host.dataset.probeLead=color;
    for(const [key,b] of controls)b.setAttribute('aria-pressed',String(key===color));
    confirm.querySelector('span').textContent='Poser la pointe '+names[color];
  }
  function refreshMeter(m){
    const reading=displayReading(m.value),signature=[m.red,m.black,m.mode,reading].join('|');
    if(signature===lastMeter)return;
    lastMeter=signature;lcd.textContent=reading;range.value=m.mode;
    if(lcdRange)lcdRange.textContent=ranges[m.mode]||'';
    for(const [color,b] of controls){
      const id=m[color]||'',pin=getPin(id);
      b.dataset.probeAt=id;
      b.querySelector('[data-probe-at-label]').textContent=pin?.label||id||'Libre';
      wires.get(color).dataset.probeAt=id;
    }
    for(const [id,b] of buttons){
      b.classList.toggle('has-black',m.black===id);b.classList.toggle('has-red',m.red===id);
    }
  }
  function commit(){
    if(!active||!selected)return;
    const color=lead,pin=selected,other=color==='red'?'black':'red';
    const result=onMeasure(pin.id,color),m=readMeter();
    refreshMeter(m);
    if(m[color]!==pin.id){
      announcer.textContent=result?.message||'Pose indisponible.';return;
    }
    announcer.textContent='Pointe '+names[color]+' sur '+pin.label+'. '+(m.red&&m.black?displayReading(m.value):'');
    if(!m[other])chooseLead(other);
    locked=false;
    if(projectPoint)draw(projectPoint,width,height);
  }
  function step(direction){
    if(!stations.length)return;
    const idx=stations.findIndex(s=>s===selected),next=(idx+direction+stations.length)%stations.length;
    locked=true;preview(stations[next].id);
  }
  function locate(e){
    const hit=e.target.closest('[data-fps-pin]');
    if(hit)return hit.dataset.fpsPin;
    const bounds=field.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
    let best=null,dist=e.pointerType==='touch'?37:22;
    for(const [id,p] of positions){
      const d=Math.hypot(x-p.x,y-p.y);if(d<=dist){dist=d;best=id;}
    }
    return best;
  }
  listen(field,'pointermove',e=>{
    if(!active||locked&&e.pointerType!=='touch'||e.pointerType==='touch'&&!e.buttons)return;
    const id=locate(e);if(id)preview(id);
  });
  listen(field,'pointerdown',e=>{
    if(!active||e.button!==0)return;
    const id=locate(e);
    if(id){locked=true;preview(id);}
  });
  listen(pins,'click',e=>{
    const b=e.target.closest('[data-fps-pin]');if(!active||!b)return;
    locked=true;preview(b.dataset.fpsPin);
  });
  listen(pins,'focusin',e=>{if(active&&e.target.dataset.fpsPin)preview(e.target.dataset.fpsPin);});
  listen(confirm,'click',commit);
  listen(find('[data-probe-prev]'),'click',()=>step(-1));
  listen(find('[data-probe-next]'),'click',()=>step(1));
  listen(find('[data-fps-stow]'),'click',()=>onExit());
  for(const [color,b] of controls)listen(b,'click',()=>chooseLead(color));
  listen(range,'change',()=>{onRange(range.value);refreshMeter(readMeter());});
  listen(host,'keydown',e=>{
    if(!active||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(k==='tab'){
      const targets=[...host.querySelectorAll('button:not(:disabled),select')].filter(el=>!el.hidden);
      const first=targets[0],last=targets.at(-1),focus=document.activeElement;
      if(e.shiftKey&&(focus===first||focus===host)){e.preventDefault();last?.focus();}
      else if(!e.shiftKey&&focus===last){e.preventDefault();first?.focus();}
      return;
    }
    if(k==='escape'){e.preventDefault();e.stopPropagation();onExit();return;}
    if(e.target===range)return;
    if(['arrowleft','arrowup','arrowright','arrowdown'].includes(k)){
      e.preventDefault();step(k==='arrowleft'||k==='arrowup'?-1:1);return;
    }
    if(k==='r'||k==='n'){e.preventDefault();chooseLead(k==='r'?'red':'black');return;}
    if(k==='e'){e.preventDefault();e.stopPropagation();if(!e.repeat)commit();}
  });
  function open({stations:next,focusId,title='Armoire AC60'}){
    if(destroyed)return;
    active=true;host.hidden=false;stations=next||[];selected=null;positions.clear();buttons.clear();
    pins.replaceChildren();locked=false;projectPoint=null;lastMeter='';
    find('[data-probe-title]').textContent=title;
    for(const pin of stations){const b=markButton(pin);pins.append(b);buttons.set(pin.id,b);}
    const m=readMeter();chooseLead(m.black?'red':'black');refreshMeter(m);
    preview(focusId||'');announcer.textContent='';host.focus({preventScroll:true});
  }
  function draw(project,w,h){
    if(!active)return;
    width=w;height=h;projectPoint=project;
    const m=readMeter();refreshMeter(m);
    const rect=host.getBoundingClientRect(),sockets=handJacks(hand);
    const projected=stations.map(pin=>[pin.id,project(pin.p)]);
    for(const [id,p] of projected){
      const b=buttons.get(id);b.hidden=!p?.visible;
      if(b.hidden){positions.delete(id);continue;}
      const prev=positions.get(id);
      if(prev&&prev.x===p.x&&prev.y===p.y)continue;
      positions.set(id,p);b.style.left=p.x+'px';b.style.top=p.y+'px';
      // Large touch targets can still represent adjacent terminals individually.
      const distances=projected.filter(([other,v])=>other!==id&&v?.visible).map(([,v])=>Math.hypot(p.x-v.x,p.y-v.y));
      b.style.setProperty('--acp-hit',Math.min(46,Math.max(14,Math.min(...distances)*.9))+'px');
    }
    for(const [color,g] of wires){
      const p=positions.get(m[color]),end=sockets[color],tail=tails.get(color);
      if(!p||!end){g.style.display='none';tail.style.display='none';continue;}
      g.style.display='';tail.style.display='';
      const x=end.x-rect.left,y=end.y-rect.top;
      const angle=color==='red'?-28:23,rad=angle*Math.PI/180;
      const scale=w<650?.77:1,tailX=p.x-35*scale*Math.sin(rad),tailY=p.y+35*scale*Math.cos(rad);
      const sag=Math.min(h*.18,Math.max(38,Math.abs(tailX-x)*.35));
      const side=color==='red'?1:-1;
      const loopX=Math.max(2,Math.min(w-2,x+side*49*scale)),loopY=Math.min(h-1,y+11*scale);
      const d='M'+tailX+' '+tailY+' C'+tailX+' '+(tailY+sag)+' '+loopX+' '+(loopY-sag*.5)+' '+loopX+' '+loopY;
      if(g.firstElementChild.getAttribute('d')!==d){
        g.firstElementChild.setAttribute('d',d);g.children[1].setAttribute('d',d);
        g.lastElementChild.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+angle+') scale('+scale+')');
      }
      const curl='M'+loopX+' '+loopY+' C'+loopX+' '+(loopY+19*scale)+' '+(x+side*12*scale)+' '+(y+11*scale)+' '+x+' '+y;
      if(tail.firstElementChild.getAttribute('d')!==curl)for(const path of tail.children)path.setAttribute('d',curl);
    }
  }
  function close(){active=false;host.hidden=true;projectPoint=null;positions.clear();}
  return {open,draw,close,destroy(){close();destroyed=true;life.abort();host.replaceChildren();}};
}
