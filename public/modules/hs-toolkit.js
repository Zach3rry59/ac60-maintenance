import {illustration} from './hs-toolkit-art.js';

// Le contenu du coffret A-004 est distinct des poches et de leurs raccourcis.
// h.held désigne l'une des instances du prêt. Sa localisation reste l'autorité.
const additions=[
  ['meter','meter','Multimètre'],['driver','driver','Tournevis'],['pliers','pliers','Pince']
];
const names=['tester','meter','driver','pliers','power','air','keys','tag','left','right','chain','notice'];
const stored=o=>o?.place==='coffret'||o?.place==='trousse';
export const kitItem=(h,key)=>h?.kit?.find(o=>o.id==='A004/'+key)||null;
export function heldTool(h){
  const o=h?.loan&&h.held&&kitItem(h,h.held);
  return o?.place==='main'?o:null;
}
export function canTakeTool(h,key){
  const o=kitItem(h,key);
  return !!(h?.loan&&o&&names.includes(key)&&(stored(o)||o===heldTool(h)));
}
export function prepareKit(h){
  // La R9 ne mémorisait pas la sélection, mais enregistrait déjà le VAT en main.
  for(const [key,kind,ref] of additions)if(!kitItem(h,key))
    h.kit.push({id:'A004/'+key,kind,ref,owner:'company',place:h.loan?'coffret':'casier 004'});
  const main=heldTool(h)||h.kit.find(o=>o.place==='main'&&names.includes(o.id.slice(5)));
  for(const o of h.kit){
    if(o.place==='main'&&(!h.loan||main!==o))o.place=h.loan?'coffret':'casier 004';
  }
  h.held=h.loan&&main?main.id.slice(5):null;
  return h;
}
export function stowTool(h){
  const o=heldTool(h);
  if(!o)return false;
  o.place='coffret';h.held=null;return true;
}
export function placeTool(h,key,place){
  const o=kitItem(h,key);
  if(!o||!place)return false;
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
  if(!document.getElementById('hs-toolkit-style')){
    const link=document.createElement('link');
    link.id='hs-toolkit-style';link.rel='stylesheet';link.href=new URL('./hs-toolkit.css',import.meta.url).href;
    document.head.append(link);
  }
  const h=prepareKit(s.safety);
  const el=(parent,tag,cls='',text='')=>{
    const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.append(node);return node;
  };
  const panel=el(host,'section','tk-case');
  panel.setAttribute('aria-label','Trousse à outils A-004');
  panel.setAttribute('role','dialog');
  const top=el(panel,'header');
  el(top,'b','tk-stamp','A-004');el(top,'h2','','Trousse à outils');
  const exit=el(top,'button','','Fermer');
  exit.type='button';exit.dataset.kitClose='';
  const grid=el(panel,'div','tk-foam');
  const footer=el(panel,'footer');
  const status=el(footer,'output');status.setAttribute('aria-live','polite');
  const stow=el(footer,'button','','Ranger');stow.type='button';
  const cells=new Map();
  let active=true;
  const back=msg=>{
    if(!active)return;
    active=false;close(typeof msg==='string'?msg:undefined);
  };
  const blocked=()=>!h.loan?'La trousse est au casier 004.':s.line?.hands?.length?'Pose ta charge avant de prendre un outil.':'';
  function refresh(){
    stow.hidden=!heldTool(h);
    status.textContent=blocked()||(heldTool(h)?'En main · '+titles[h.held]:'Choisis un outil pour le prendre en main.');
    for(const [key,b] of cells){
      const o=kitItem(h,key),selected=heldTool(h)===o;
      const available=canTakeTool(h,key);
      const state=selected?'Ranger':available?'Prendre':locations[o.place]||o.place;
      b.dataset.place=o.place;
      b.setAttribute('aria-pressed',String(selected));
      b.setAttribute('aria-disabled',String(!available||!!blocked()));
      b.setAttribute('aria-label',titles[key]+' · '+state);
      b.lastElementChild.textContent=state;
    }
  }
  function choose(key){
    if(!active)return;
    const o=kitItem(h,key);
    if(blocked()||!canTakeTool(h,key)){
      status.textContent=blocked()||titles[key]+' · '+(locations[o.place]||o.place);
      return;
    }
    if(heldTool(h)===o){
      stowTool(h);save();sound?.('click');refresh();
      status.textContent=titles[key]+' · rangé dans la trousse.';
      return;
    }
    if(inv.at('main'))inv.stow();
    if(inv.at('main')||!placeTool(h,key,'main')){
      status.textContent='Range ce que tu portes avant de prendre un outil.';return;
    }
    save();sound?.('click');
    back(titles[key]+' en main.');
  }
  for(const key of names){
    const o=kitItem(h,key);
    if(!o)continue;
    const b=el(grid,'button','tk-slot');
    b.type='button';b.dataset.kitTool=key;b.dataset.kitId=o.id;
    b.append(illustration(key));
    el(b,'strong','',titles[key]);el(b,'span');
    b.onclick=()=>choose(key);
    cells.set(key,b);
  }
  exit.onclick=back;stow.onclick=()=>{if(h.held)choose(h.held);};
  refresh();sound?.('click');
  if(!h.loan)notify?.(blocked());
  const first=cells.get(h.held)||cells.values().next().value||exit;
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
