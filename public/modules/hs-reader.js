import {mountAc60NativeSheet} from './ac60-native-sheet.js';
import {mountAc60DossierNav} from './ac60-pilot-navigation.js';
import {diagramSources} from './ac60-exercises.js';
import {showOriginal} from './ac60-original.js';
import {dock} from './hs-quai.js';
import {markWire} from './hs-wire-study.js';
import {mountDistribution} from './hs-distribution.js';
import {localFolio} from './hs-local-folios.js';

const entries=diagramSources.map(({page,title})=>({page,folioTitle:title,kind:'ac60'}));
const names=new Map(entries.map(({page,folioTitle})=>[page,folioTitle]));
names.set(1,'Couverture électrique');
names.set(15,'Couverture pneumatique');

function loadStyles(){
  for(const name of ['schema-full','multitec-wiring','schema-ac60-strips']){
    const href=new URL('./'+name+'.css',import.meta.url).href;
    if([...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>link.href===href))continue;
    const link=document.createElement('link');
    link.rel='stylesheet';link.href=href;document.head.append(link);
  }
}

// State is kept with this copy. No station, command handler or meter is passed
// into either renderer, so a marked-up sheet remains a passive reference.
export function openReader(host,{s,inv,book,save,done}){
  loadStyles();
  const isB=(book.station??Number(book.id?.split('/')[1]))===2;
  const local=isB?dock().folios:[];
  const reading=book.reading??={};
  const pages=reading.pages??={};
  const valid=p=>names.has(p)||local.some(f=>f.page===p);
  let page=valid(reading.page)?reading.page:2;
  let unmount,closed=false,distribution=false;
  const trail=[];
  const root=document.createElement('section');
  root.className='les-read';
  root.setAttribute('aria-label','Dossier de poste en lecture seule');
  root.innerHTML=`<style>
    .les-read{min-width:0;max-width:100%;user-select:text}
    .les-read header strong{flex:1;overflow-wrap:anywhere;color:#fff4d6}
    .les-read header button{padding:.45em .7em}
    .les-read .hr-tools{display:flex;gap:6px;flex-wrap:wrap}
    .les-read .hr-tools select{flex:1;min-width:0;max-width:100%;min-height:40px;border-radius:4px}
    .les-read .hr-tools [data-page]{flex:2}
    .les-read article{padding:.5em;overscroll-behavior:contain}
    .les-read .acn-folio{margin:0;padding:0;--b-soft:#e5efee}
    .les-read .acn-workbar label{min-width:0}
    .les-read .acn-workbar select{max-width:100%}
    .les-read .acn-caption,.les-read .ac-dossier-bar [data-ac60-location]{display:none}
    .les-read .ac-dossier{display:flex;align-items:start;gap:10px;flex-wrap:wrap;font-size:.92em}
    .les-read .ac-dossier-bar{display:flex;gap:1em}
    .les-read summary{cursor:pointer;font-weight:bold}
    .les-read a{color:#075c73}
    .les-read .ac-dossier input{display:block;width:100%;padding:.4em}
    .les-read [data-ac60-index-results] a{display:block;margin:.5em 0}
    .les-read .original-tools{display:flex;align-items:center;gap:1em;margin:.4em 0}
    .les-read .original-scroll{overflow:auto}
    .les-read .original-page.zoom{width:200%}
    .les-read .original-page canvas{display:block;width:100%}
    .les-read .hr-dock{font-family:system-ui,sans-serif;max-width:980px;margin:auto;padding:.65em;line-height:1.35}
    .les-read .hr-dock h2{margin:.3em 0;font-size:1.45em}
    .les-read .hr-dock p{margin:.65em 0}
    .les-read .hr-path{display:flex;align-items:stretch;gap:4px;margin:12px 0}
    .les-read .hr-path button{display:flex;flex-direction:column;gap:4px;justify-content:center;align-items:center;text-align:center;padding:8px 4px;flex:1;min-width:0;overflow-wrap:anywhere;box-shadow:none}
    .les-read .hr-path [data-component] span{font-weight:500;font-size:.94em}
    .les-read .hr-path [data-wire]{flex:0 1 88px;font-size:.83em;background:transparent;color:#27586a;border:0}
    .les-read .hr-path [data-wire] b{font-size:1.5em}
    .les-read .hr-path [aria-pressed=true]{background:#166153;color:white;outline:2px solid #166153;outline-offset:1px}
    .les-read .hr-path [data-wire]:hover{background:#d7eee7;color:#163f46}
    .les-read .hr-dock [data-locate]{margin-top:5px}
    @media(max-width:850px){
      .les-read .hr-path{display:grid;grid-template-columns:1fr}
      .les-read .hr-path button{flex-direction:row;justify-content:space-between;padding:4px 12px}
      .les-read .hr-path [data-wire]{justify-content:center;min-height:36px}
      .les-read .hr-path [data-wire] b{transform:rotate(90deg)}
    }
    .les-read .hr-dock svg{display:block;width:min(100%,580px);margin:1em auto;background:#fff;border:1px solid #678680}
    .les-read .hr-dock aside{padding:1em;background:#d7eee7;border-left:4px solid #166153}
    .les-read .hr-dock aside p{margin-bottom:0}
    .les-read .hr-tools [aria-pressed=true]{background:#e8c575;color:#172734}
    .les-read .hr-dist{margin:auto;max-width:980px;font:1rem/1.35 system-ui,sans-serif}
    .les-read .hr-dist p{margin:4px 0 10px}
    .les-read .hr-dist>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:12px}
    .les-read .hr-dist section{background:white;border:1px solid #91acae;border-radius:6px;padding:4px}
    .les-read .hr-dist section>div:first-child{display:flex;align-items:center;justify-content:space-between;padding-left:.6em;color:white;background:#18384b}
    .les-read .hr-dist svg{display:block;width:100%;margin:auto;max-width:470px}
    .les-read .hr-dist output{display:block;color:#154845;background:#e1f3eb;padding:8px 12px;border-left:4px solid #166153;margin-bottom:8px;font-weight:bold}
    .les-read .hr-dist [data-wire]{cursor:pointer}
    .les-read .hr-dist [data-wire]:is(:focus-visible,:hover) rect{stroke:#076957;stroke-width:3}
    .les-read .hr-dist p:last-child{font-size:.92em;margin-top:8px}
    .les-read textarea{display:block;width:100%;padding:8px;resize:vertical;font:inherit;user-select:text}
    @media(max-width:600px){
      .les-read .hr-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
      .les-read .hr-tools button{padding-inline:6px;min-width:0}
      .les-read .hr-tools a{text-align:center}
    }
    @media(max-width:600px),(max-height:520px){.les-read{padding:6px;gap:4px;font-size:14px}}
  </style>
  <header><strong></strong><button type="button" data-notes aria-expanded="false">Notes</button>
    <button type="button" data-close>Ranger</button></header>
  <div class="hr-tools"><select data-page aria-label="Folio"></select>
    <select data-mode aria-label="Document"><option value="native">Schéma de référence</option>
    <option value="pdf">PDF constructeur</option></select>
    <button type="button" data-distribution aria-pressed="false">Distribution A / B</button></div>
  <label hidden>Mes notes sur cette page<textarea rows="2" maxlength="800"></textarea></label>
  <article><div data-paper></div></article>`;
  host.append(root);
  const q=selector=>root.querySelector(selector);
  const picker=q('[data-page]'),mode=q('[data-mode]'),area=q('[data-paper]'),article=q('article');
  const notes=q('textarea'),toggle=q('[data-notes]');
  q('header strong').textContent='Dossier '+book.ref+' · Lecture seule';
  function section(title){
    const group=document.createElement('optgroup');group.label=title;picker.append(group);return group;
  }
  const catalog=document.createElement('a');
  catalog.textContent='Registre des postes';catalog.target='_blank';catalog.rel='noopener';
  catalog.href=new URL('../registre-postes.html?poste='+(isB?'B':'A'),import.meta.url);
  catalog.style.cssText='color:#fff3c9;align-self:center;padding:8px';
  q('.hr-tools').append(catalog);
  const reference=section('AC60 · Dossier constructeur');
  for(let n=1;n<=17;n++)reference.append(new Option(n+' / 17 · '+names.get(n),n));
  if(isB){
    const extension=section('Installation réelle du jeu · B · Adaptation Les Ateliers');
    for(const f of local)extension.append(new Option('B'+(f.page-17)+' · '+f.title,f.page));
    const jump=document.createElement('button');jump.textContent='Adaptation B';jump.type='button';
    jump.onclick=()=>change(18);
    q('.hr-tools').append(jump);
  }
  function edit(value){
    notes.parentElement.hidden=!value;
    toggle.setAttribute('aria-expanded',String(value));
    if(value)notes.focus();
  }
  toggle.onclick=()=>edit(notes.parentElement.hidden);
  notes.oninput=()=>{pages[page].note=notes.value;save();};
  const switchView=q('[data-distribution]');
  switchView.onclick=()=>{distribution=!distribution;edit(false);render();};
  function render(){
    unmount?.();unmount=null;
    q('.ac-dossier')?.remove();
    area.replaceChildren();article.scrollTop=0;
    reading.page=page;
    const here=pages[page]??={};
    const cover=page===1||page===15;
    notes.value=here.note||'';
    picker.value=page;
    const folio=local.find(f=>f.page===page);
    mode.hidden=!!folio||distribution;mode.disabled=cover;
    picker.hidden=toggle.hidden=distribution;
    switchView.setAttribute('aria-pressed',String(distribution));
    switchView.textContent=distribution?'Retour au folio '+page:'Distribution A / B';
    if(distribution){
      unmount=mountDistribution(area,s,close,save);
      return;
    }
    mode.value=cover||reading.mode==='pdf'?'pdf':'native';
    if(folio){
      here.seenDay=s.day;
      unmount=localFolio(area,{s,inv,folio,here,save,locate:close});
      return;
    }
    mountAc60DossierNav(area,{page},entries,new URLSearchParams());
    if(mode.value==='pdf'){
      unmount=showOriginal(area,page,{pins:[]});
      const zoom=q('[data-zoom]');
      if(here.big)zoom.click();
      zoom.addEventListener('click',()=>{here.big=q('.original-page').classList.contains('zoom');save();});
      return;
    }
    function select(part,pin,wire){
      if(wire&&page===2)markWire(s,isB?'B':'A',wire,'sheet');
      Object.assign(here,{part,pin,wire});save();
    }
    unmount=mountAc60NativeSheet(area,{id:'ac60:'+page,sourceId:page},{
      print:true,ac60CanAct:()=>false,partId:here.part,ac60Focus:here,
      onSelectPart:(part,pin)=>select(part,pin,''),
      onAc60Wire:(number,point)=>select(point?.part,point?.pin,number)
    });
    const zoom=q('[data-schema-zoom]');
    if(here.zoom){
      zoom.value=here.zoom;
      if(!zoom.value)zoom.value='1';
      zoom.onchange({target:zoom});
    }
    zoom.addEventListener('change',()=>{here.zoom=zoom.value;save();});
    area.querySelector('.acn-highlight,.ts-active-part')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function change(n,focus){
    if(!valid(n))return;
    if(focus){
      trail.push({page,mode:reading.mode});
      Object.assign(pages[n]??={},focus);
      reading.mode='native';
    }
    distribution=false;
    page=n;render();save();
  }
  article.onclick=e=>{
    const a=e.target.closest('a[href^="#electric?"]');
    if(!a)return;
    e.preventDefault();
    const params=new URLSearchParams(a.getAttribute('href').split('?')[1]);
    const n=Number(params.get('schema')?.split(':')[1]);
    const part=params.get('repere'),pin=params.get('borne'),wire=params.get('fil');
    change(n,part||pin||wire?{part,pin,wire}:null);
  };
  picker.onchange=()=>change(Number(picker.value));
  mode.onchange=()=>{reading.mode=mode.value;render();save();};
  function destroy(){
    if(closed)return;
    closed=true;unmount?.();root.remove();
  }
  function close(target){if(!closed){destroy();done(target);}}
  function back(){
    if(closed)return;
    if(distribution){switchView.click();return;}
    if(!notes.parentElement.hidden){edit(false);return;}
    const expanded=q('details[open]');
    if(expanded){expanded.open=false;return;}
    const last=trail.pop();
    if(last){reading.mode=last.mode;change(last.page);return;}
    close();
  }
  q('[data-close]').onclick=()=>close();
  render();save();
  return {back,destroy};
}
