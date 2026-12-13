import {illustration} from './hs-toolkit-art.js';
import {location} from './ac60-cargo.js';

// Les exercices spécialisés emploient aussi ce tiroir de sélection. Dans le
// quartier, les gestes utilisent le même inventaire que le reste du monde.
const equipment=new WeakMap();
export const bindKit=(h,inv)=>equipment.set(h,inv);
const additions=[
  ['meter','meter','Multimètre'],['driver','driver','Tournevis'],['pliers','pliers','Pince']
];
const names=['tester','meter','driver','pliers','power','air','keys','tag','left','right','chain','notice'];
export const toolOrder=Object.freeze(names);
const stored=o=>o?.place==='coffret'||o?.place==='trousse';
export const kitItem=(h,key)=>h?.kit?.find(o=>o.id==='A004/'+key)||null;
export function heldTool(h){
  const o=h?.loan&&h.held&&kitItem(h,h.held);
  return o?.place==='main'?o:null;
}
export function canTakeTool(h,key){
  const o=kitItem(h,key);
  const inv=equipment.get(h);
  return !!(h?.loan&&o&&names.includes(key)&&(o===heldTool(h)||
    stored(o)&&(!inv||inv.caseReachable())||inv&&o.place==='ceinture'&&o.cell<8&&key!=='keys'));
}
export function prepareKit(h){
  // La R9 ne mémorisait pas la sélection, mais enregistrait déjà le VAT en main.
  for(const [key,kind,ref] of additions)if(!kitItem(h,key))
    h.kit.push({id:'A004/'+key,kind,ref,owner:'company',place:h.loan?'coffret':'casier 004'});
  const main=heldTool(h)||h.kit.find(o=>o.place==='main'&&(names.includes(o.id.slice(5))||o.kind==='case'));
  for(const o of h.kit){
    if(o.place==='main'&&(!h.loan||main!==o))o.place=h.loan?'coffret':'casier 004';
  }
  h.held=h.loan&&main&&main.kind!=='case'?main.id.slice(5):null;
  return h;
}
export function stowTool(h){
  const o=heldTool(h);
  if(!o)return false;
  const inv=equipment.get(h);
  if(inv)return inv.stow();
  o.place='coffret';h.held=null;return true;
}
export function placeTool(h,key,place){
  const o=kitItem(h,key);
  if(!o||!place)return false;
  const inv=equipment.get(h);
  if(inv){
    // Les premiers prêts enregistraient parfois la mallette dans sa propre mousse.
    const box=kitItem(h,'case');
    if(h.loan&&stored(box))box.place='dos';
    if(place==='main')return canTakeTool(h,key)&&inv.pickup(o.id);
    if(o.ground||o.area)return false;
    if(stored(o)&&!inv.caseReachable()&&place!=='casier 004')return false;
    return !!inv.move(o,place);
  }
  if(place==='main'){
    if(!canTakeTool(h,key))return false;
    if(h.held!==key)stowTool(h);
    h.held=key;
  }else if(h.held===key)h.held=null;
  o.place=place;return true;
}

const titles={tester:'VAT bipolaire',meter:'Multimètre',driver:'Tournevis',pliers:'Pince',power:'Cadenas électrique',
  air:'Cadenas air',keys:'Trousseau',tag:'Étiquette',left:'Plot gauche',right:'Plot droit',chain:'Chaîne',notice:'Pancarte'};
const locations={chain:'Sur la chaîne',noticeA:'Sur le poste',alone:'Sur le poste',ceinture:'À la ceinture',balisage:'En place'};

export function openKit(host,{s,inv,save,close,sound,notify}){
  const h=prepareKit(s.safety);
  const blocked=()=>!h.loan?'La trousse est au casier 004.':s.line?.hands?.length?'Pose ta charge avant de prendre un outil.':
    inv.caseReachable&&!inv.caseReachable()?'Rapproche-toi de la trousse 004.':'';
  if(!h.loan)notify?.(blocked());
  return mountKit(host,{
    entries:names.map(key=>({key,o:kitItem(h,key),title:titles[key]})).filter(e=>e.o),
    current:()=>heldTool(h),available:({key})=>canTakeTool(h,key),
    location:o=>o.place==='ceinture'&&o.cell>=8?'En poche':locations[o.place]||location(o),
    stow:()=>placeTool(h,h.held,'coffret'),
    take({key}){
      return placeTool(h,key,'main');
    },
    failure:()=>inv.reason,
    blocked,close,sound,change:save,
    stamp:inv?.kit?.items?.some(o=>o.place==='coffret 004'&&o.kind==='fuse')?'A-004 · 1 fusible':'A-004'
  });
}

// La vue conserve des références aux objets du mode actif, jamais un second inventaire.
export function mountKit(host,{entries,current,available,location,stow,take,blocked=()=>'',failure,close,sound,change,stamp}){
  if(!document.getElementById('hs-toolkit-style')){
    const link=document.createElement('link');
    link.id='hs-toolkit-style';link.rel='stylesheet';link.href=new URL('./hs-toolkit.css',import.meta.url).href;
    document.head.append(link);
  }
  const el=(parent,tag,cls='',text='')=>{
    const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node;
  };
  const panel=el(host,'section','tk-case');
  panel.setAttribute('aria-label','Trousse à outils '+stamp);
  panel.setAttribute('role','dialog');
  const top=el(panel,'header');
  el(top,'b','tk-stamp',stamp);el(top,'h2','','Trousse à outils');
  const exit=el(top,'button','','Fermer');
  exit.type='button';exit.dataset.kitClose='';
  const grid=el(panel,'div','tk-foam');
  const footer=el(panel,'footer');
  const status=el(footer,'output');status.setAttribute('aria-live','polite');
  const put=el(footer,'button','','Ranger');put.type='button';
  const held=()=>entries.find(e=>e.o===current());
  const cells=new Map();
  let active=true;
  const back=msg=>{
    if(!active)return;
    active=false;close(typeof msg==='string'?msg:undefined);
  };
  function refresh(){
    const activeTool=held();
    put.hidden=!activeTool;
    status.textContent=blocked()||(activeTool?'En main · '+activeTool.title:'Choisis un outil pour le prendre en main.');
    for(const [entry,b] of cells){
      const {o,title}=entry,selected=activeTool===entry,ready=available(entry);
      const state=selected?'Ranger':ready&&o.place!=='ceinture'?'Prendre':location(o);
      b.dataset.place=o.place;
      b.setAttribute('aria-pressed',String(selected));
      b.setAttribute('aria-disabled',String(!ready||!!blocked()));
      b.setAttribute('aria-label',title+' · '+state);
      b.lastElementChild.textContent=state;
    }
  }
  function choose(entry){
    if(!active||!entry)return;
    const {o,title}=entry;
    if(blocked()||!available(entry)){
      status.textContent=blocked()||title+' · '+location(o);
      return;
    }
    if(current()===o){
      stow();change();sound?.('click');refresh();
      status.textContent=title+' · rangé.';
      return;
    }
    if(!take(entry)){
      status.textContent=failure?.()||'Range ce que tu portes avant de prendre un outil.';return;
    }
    change();sound?.('click');
    back(title+' en main.');
  }
  for(const entry of entries){
    const {key,o,title,art=key}=entry;
    const b=el(grid,'button','tk-slot');
    b.type='button';b.dataset.kitTool=key;b.dataset.kitId=o.id;
    b.append(illustration(art));
    el(b,'strong','',title);el(b,'span');
    b.onclick=()=>choose(entry);
    cells.set(entry,b);
  }
  exit.onclick=back;put.onclick=()=>choose(held());
  refresh();sound?.('click');
  const first=cells.get(held())||cells.values().next().value||exit;
  first.focus({preventScroll:true});
  function key(e){
    if(!active||!e.code.startsWith('Arrow'))return false;
    const list=[...cells.values()],i=list.indexOf(document.activeElement);
    const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:cols,ArrowUp:-cols}[e.code];
    e.preventDefault();e.stopPropagation();
    if(i<0)first.focus();else list[(i+delta+list.length)%list.length]?.focus();
    return true;
  }
  return {key,back,destroy(){active=false;panel.remove();}};
}
