import {devices,links} from './ac60-hardware.js';

// Searches index the manufacturer's identifiers. The destination itself
// always comes from the current installation, including disconnected wires.
const normalize=s=>s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
export function searchDrawings(query){
  const needle=normalize(query);
  if(!needle)return [];
  const hits=[];
  for(const item of devices){
    const id=normalize(item.id);
    if(id.startsWith(needle)||normalize(item.label).includes(needle)){
      for(const page of item.pages)hits.push({id:item.id,page,title:item.id+' · '+item.label,rank:id===needle?0:2});
    }else for(const pin of item.pins){
      const name=item.id+':'+pin.name;
      if(normalize(name)===needle||normalize(pin.name)===needle)
        hits.push({id:item.id,pin:pin.name,page:pin.page,title:name,rank:1});
    }
  }
  for(const link of links){
    if(!link.wire||normalize(String(link.wire))!==needle)continue;
    if(hits.some(h=>h.wire===link.wire&&h.page===link.page))continue;
    hits.push({wire:link.wire,page:link.page,title:'Fil '+link.wire+' · '+link.a+' ↔ '+link.b,rank:0});
  }
  return hits.sort((a,b)=>a.rank-b.rank||a.page-b.page);
}
export function mountBinder(body,{page,sheetName,jump,onMode,onProbe,item,persist}){
  const aside=document.createElement('aside');aside.className='sheet-index';
  aside.innerHTML='<input type="search" aria-label="Rechercher dans les schémas" placeholder="Repère, fil, borne…"><nav aria-label="Sommaire"></nav>';
  const list=aside.querySelector('nav'),field=aside.querySelector('input');
  const label=i=>i===1?'ÉLEC':i===15?'PNEU':(i>15?'P':'E')+String(i-(i>15?15:1)).padStart(2,'0');
  function index(){
    const search=field.value.trim();
    const rows=search?searchDrawings(search):Array.from({length:17},(_,i)=>({page:i+1,title:sheetName(i+1).split(' · ').slice(-1)[0]}));
    list.replaceChildren();
    for(const entry of rows){
      const item=document.createElement('button');item.type='button';item.dataset.folio=entry.page;
      item.innerHTML='<b></b><span></span>';item.firstChild.textContent=label(entry.page);
      item.lastChild.textContent=entry.title;
      if(entry.page===page&&!search)item.ariaCurrent='page';
      item.onclick=()=>jump(entry);list.append(item);
    }
    if(!rows.length)list.textContent='Aucun repère correspondant';
  }
  if(item)field.value=item.reading?.search||'';
  field.oninput=()=>{
    index();
    if(item){(item.reading??={}).search=field.value;persist?.();}
  };
  field.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click();}
  };
  index();body.prepend(aside);
  list.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  const tools=body.querySelector('.v2-bookbar');
  function key(text,title,handling){
    const btn=document.createElement('button');btn.type='button';btn.textContent=text;btn.title=btn.ariaLabel=title;
    btn.onclick=handling;tools.append(btn);return btn;
  }
  key('‹','Folio précédent',()=>jump({page:page-1})).disabled=page===1;
  key('›','Folio suivant',()=>jump({page:page+1})).disabled=page===17;
  const mode=body.querySelector('[data-bookmode]'),probe=body.querySelector('[data-probe]');
  const mobileIndex=key('☰','Rechercher un repère',()=>{
    aside.classList.toggle('open');if(aside.classList.contains('open'))field.focus();
  });
  mobileIndex.className='mobile-index';
  for(const [color,text] of [['red','V Ω'],['black','COM']]){
    const b=key(text,color==='red'?'Poser la pointe rouge':'Poser la pointe noire',()=>onProbe(probe.value===color?'':color));
    b.dataset.tip=color;
  }
  key('±','Afficher ou ranger le multimètre',()=>body.classList.toggle('measure-open')).className='meter-toggle';
  const pageInput=body.querySelector('[data-page]');
  pageInput.onchange=event=>{event.stopPropagation();jump({page:Number(pageInput.value)});};
  mode.onchange=e=>{e.stopPropagation();onMode(mode.value);};
  const paper=body.querySelector('[data-paper]');
  if(item){
    // showOriginal creates its controls synchronously after this mount.
    queueMicrotask(()=>{
      if(!paper.isConnected)return;
      const button=paper.querySelector('[data-zoom]');
      if(!button)return;
      if(item.reading?.pdfZoom?.[page])button.click();
      button.addEventListener('click',()=>{
        const reading=item.reading??={};
        (reading.pdfZoom??={})[page]=paper.querySelector('.original-page').classList.contains('zoom');
        persist?.();
      });
    });
  }
  const zoom=delta=>{
    const z=paper.querySelector('[data-schema-zoom]');
    if(z){
      z.selectedIndex=Math.max(0,Math.min(z.options.length-1,z.selectedIndex+delta));
      z.dispatchEvent(new Event('change'));
    }else{
      const page=paper.querySelector('.original-page');
      if(page&&page.classList.contains('zoom')!==(delta>0))paper.querySelector('[data-zoom]').click();
    }
  };
  let grip=null;
  paper.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,input,select,a,summary,[role=button],[data-ac60-pin],[data-schema-part],.acn-wire'))return;
    const area=e.target.closest('.acn-drawing-scroll,.original-scroll')||paper;
    grip={x:e.clientX,y:e.clientY,left:area.scrollLeft,top:paper.scrollTop,area};
    paper.setPointerCapture(e.pointerId);paper.classList.add('panning');
  });
  paper.addEventListener('pointermove',e=>{
    if(!grip)return;
    grip.area.scrollLeft=grip.left+grip.x-e.clientX;paper.scrollTop=grip.top+grip.y-e.clientY;
  });
  paper.addEventListener('lostpointercapture',()=>{grip=null;paper.classList.remove('panning');});
  paper.addEventListener('wheel',e=>{
    if(!e.ctrlKey||!e.deltaY)return;
    e.preventDefault();zoom(-Math.sign(e.deltaY));
  },{passive:false});
  body.onkeydown=e=>{
    if(e.target.matches('input,select,textarea'))return;
    if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();jump({page:page+(e.key==='PageUp'?-1:1)});}
    if(['+','-','='].includes(e.key)){e.preventDefault();zoom(e.key==='-'?-1:1);}
  };
  return {
    sync(){body.dataset.tip=probe.value;},
    back(){
      if(aside.classList.contains('open')){aside.classList.remove('open');return true;}
      if(body.classList.contains('measure-open')){body.classList.remove('measure-open');return true;}
      return false;
    }
  };
}
