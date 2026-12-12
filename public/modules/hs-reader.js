import {mountAc60NativeSheet} from './ac60-native-sheet.js';
import {mountAc60DossierNav} from './ac60-pilot-navigation.js';
import {diagramSources} from './ac60-exercises.js';
import {showOriginal} from './ac60-original.js';
import {dockOccupied} from './hs-plant-line.js';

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

// The dock page belongs to this fictional site, never to the manufacturer's PDF.
function dockSheet(area,s,inv){
  const occupied=dockOccupied(s.line,inv);
  area.innerHTML=`<section class="hr-dock">
    <strong>Les Ateliers · Poste B · Complément pédagogique du jeu</strong>
    <h2>QUA-1 · Détection de charge au quai</h2>
    <p>Cette cellule fictive appartient au quai. Son repère ne figure pas dans le dossier du constructeur.</p>
    <svg viewBox="0 0 450 130" role="img" aria-label="Vue de dessus. Le faisceau traverse le passage du lot entre le poste B et le camion.">
      <g fill="#e1e9e9" stroke="#274559" stroke-width="2">
        <rect x="14" y="34" width="100" height="62" rx="4"/>
        <rect x="321" y="34" width="90" height="62" rx="3"/>
        <path d="M413 42h17l10 14v32h-27Z"/>
        <path d="M117 65h193m-14-10 14 10-14 10" fill="none"/>
      </g>
      <path d="M219 26v77" stroke="#b25618" stroke-width="4" stroke-dasharray="6 4"/>
      <g fill="#1e3d4d" text-anchor="middle" font-size="16" font-family="system-ui">
        <text x="64" y="71">Poste B</text><text x="366" y="71">Camion</text>
        <text x="219" y="19" font-weight="bold">QUA-1</text>
        <text x="219" y="122">Faisceau de la cellule</text>
      </g>
    </svg>
    <p>Le lot peut couper le faisceau en passant. Un autre objet placé dans son axe produit la même indication.</p>
    <aside><b>Observation du jeu · Présence QUA-1 = ${Number(occupied)}</b>
      <p>${occupied?'Faisceau occulté':'Faisceau libre'} à l’ouverture de cette page. Compare le voyant du quai et les entrées du pupitre B.</p></aside>
    <p>Une zone redevenue libre ne relance aucun mouvement. Le départ se demande au pupitre B.</p>
  </section>`;
}

// State is kept with this copy. No station, command handler or meter is passed
// into either renderer, so a marked-up sheet remains a passive reference.
export function openReader(host,{s,inv,book,save,done}){
  loadStyles();
  const isB=book.station===2;
  const reading=book.reading??={};
  const pages=reading.pages??={};
  const valid=p=>names.has(p)||(p===18&&isB);
  let page=valid(reading.page)?reading.page:2;
  let unmount,closed=false;
  const trail=[];
  const root=document.createElement('section');
  root.className='les-read';
  root.setAttribute('aria-label','Dossier de poste en lecture seule');
  root.innerHTML=`<style>
    .les-read{min-width:0;max-width:100%;user-select:text}
    .les-read header strong{flex:1;overflow-wrap:anywhere}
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
    .les-read .hr-dock{width:min(100%,680px);margin:auto;padding:1em}
    .les-read .hr-dock svg{width:100%;background:#fff;border:1px solid #678680}
    .les-read .hr-dock aside{padding:1em;background:#d7eee7;border-left:4px solid #166153}
    .les-read .hr-dock aside p{margin-bottom:0}
    .les-read textarea{display:block;width:100%;padding:8px;resize:vertical;font:inherit;user-select:text}
    @media(max-width:600px),(max-height:520px){.les-read{padding:6px;gap:4px;font-size:14px}}
  </style>
  <header><strong></strong><button type="button" data-notes aria-expanded="false">Notes</button>
    <button type="button" data-close>Ranger</button></header>
  <div class="hr-tools"><select data-page aria-label="Folio"></select>
    <select data-mode aria-label="Document"><option value="native">Schéma de référence</option>
    <option value="pdf">PDF constructeur</option></select></div>
  <label hidden>Mes notes sur cette page<textarea rows="2" maxlength="800"></textarea></label>
  <article><div data-paper></div></article>`;
  host.append(root);
  const q=selector=>root.querySelector(selector);
  const picker=q('[data-page]'),mode=q('[data-mode]'),area=q('[data-paper]'),article=q('article');
  const notes=q('textarea'),toggle=q('[data-notes]');
  q('header strong').textContent=book.ref+' · Lecture seule';
  for(let n=1;n<=17;n++)picker.add(new Option(n+' / 17 · '+names.get(n),n));
  if(isB)picker.add(new Option('B · Quai · QUA-1 · Hors dossier constructeur',18));
  function edit(value){
    notes.parentElement.hidden=!value;
    toggle.setAttribute('aria-expanded',String(value));
    if(value)notes.focus();
  }
  toggle.onclick=()=>edit(notes.parentElement.hidden);
  notes.oninput=()=>{pages[page].note=notes.value;save();};
  function render(){
    unmount?.();unmount=null;
    q('.ac-dossier')?.remove();
    area.replaceChildren();article.scrollTop=0;
    reading.page=page;
    const here=pages[page]??={};
    const cover=page===1||page===15;
    notes.value=here.note||'';
    picker.value=page;
    mode.hidden=page===18;mode.disabled=cover;
    mode.value=cover||reading.mode==='pdf'?'pdf':'native';
    if(page===18){dockSheet(area,s,inv);return;}
    mountAc60DossierNav(area,{page},entries,new URLSearchParams());
    if(mode.value==='pdf'){
      unmount=showOriginal(area,page,{pins:[]});
      const zoom=q('[data-zoom]');
      if(here.big)zoom.click();
      zoom.addEventListener('click',()=>{here.big=q('.original-page').classList.contains('zoom');save();});
      return;
    }
    function select(part,pin,wire){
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
  function close(){if(!closed){destroy();done();}}
  function back(){
    if(closed)return;
    if(!notes.parentElement.hidden){edit(false);return;}
    const expanded=q('details[open]');
    if(expanded){expanded.open=false;return;}
    const last=trail.pop();
    if(last){reading.mode=last.mode;change(last.page);return;}
    close();
  }
  q('[data-close]').onclick=close;
  render();save();
  return {back,destroy};
}
