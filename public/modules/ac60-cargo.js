import {ratings} from './ac60-q2.js';

// A pouch is a grouping of carried serial numbers, never a second copy of an object.
// Only information available to the player is used to classify its contents.
export const onPerson=o=>o?.place==='main'||o?.place==='ceinture';
const fuse=o=>o?.kind==='part'&&ratings.includes(o.ref);
export const condition=o=>o.checked|| (o.used?'inconnu':'neuf');
export const compatible=(a,b)=>fuse(a)&&fuse(b)&&a.ref===b.ref&&
  (a.format||'10 × 38')===(b.format||'10 × 38')&&a.rating===b.rating&&a.type===b.type&&
  !!a.used===!!b.used&&condition(a)===condition(b);
export function location(o){
  const [place,n]=o.place.split('/');
  return ({plateau:'sur la servante',tiroir:'Tiroir '+n,sol:'Au sol',établi:'Établi',étagère:'Étagère',poste:'Poste '+n,
    bac:'À tester',hs:'Bac HS',retour:'Retours',déchets:'Corbeille',électrique:'Benne électrique',emballages:'Emballages'})[place]||o.place;
}
export function organize(kit,{object,at,locks,equip,stow}){
  const {items,slots}=kit;
  const carried=()=>items.filter(onPerson);
  function stack(id){
    const o=object(id);
    return onPerson(o)?carried().filter(p=>p.pouch===o.pouch):[];
  }
  function freeCell(){
    const occupied=new Set(carried().map(o=>o.pouch));
    let i=0;
    while(occupied.has(i))i++;
    return i;
  }
  function tidy(o){
    if(!onPerson(o)){delete o.pouch;return;}
    if(Number.isInteger(o.pouch)&&o.pouch>=0){
      const peers=stack(o.id).filter(p=>p!==o);
      if(peers.every(p=>compatible(o,p)))return;
    }
    const sibling=carried().find(p=>p!==o&&Number.isInteger(p.pouch)&&compatible(o,p));
    o.pouch=sibling?.pouch??freeCell();
  }
  for(const o of items)tidy(o);
  function inspect(id,checked,detail=''){
    const o=object(id);
    if(!o||o.kind!=='part'||!['ok','hs','inconnu'].includes(checked))return false;
    o.checked=checked;o.lastCheck=detail;
    tidy(o);return true;
  }
  function arrange(id,dest,count=Infinity){
    const o=object(id);
    if(!onPerson(o)||!Number.isInteger(dest)||dest<0||!(count===Infinity||Number.isInteger(count)&&count>0))return false;
    const source=stack(id),target=carried().filter(p=>p.pouch===dest);
    if(dest===o.pouch)return true;
    if(target.length&&!compatible(o,target[0])){
      if(count<source.length)return false;
      for(const p of target)p.pouch=o.pouch;
    }
    const bundle=[o,...source.filter(p=>p!==o)].slice(0,count);
    for(const p of bundle)p.pouch=dest;
    return true;
  }
  function sync(){
    const o=at('main');
    let index=slots.indexOf(o?.id||'hand');
    if(index<0&&o?.kind==='lock')index=slots.indexOf('lock');
    kit.active=index+1;
  }
  function assign(i,id){
    if(!Number.isInteger(i)||i<1||i>slots.length||!['','hand','lock'].includes(id)&&!object(id))return false;
    const old=id?slots.indexOf(id):-1;
    if(old>=0)slots[old]=slots[i-1];
    slots[i-1]=id;sync();return true;
  }
  function quick(i){
    const id=slots[i-1]||'',o=object(id),held=at('main');
    const active=kit.active===i;
    if(id==='hand')return {id,kind:id,label:'Main libre',detail:'',available:true,active:!held&&active};
    if(id==='lock'){
      const count=locks().length;
      return {id,kind:id,label:'Cadenas portés',detail:count?'× '+count:'0',available:count>0,active:active&&held?.kind==='lock'};
    }
    if(!o)return {id,kind:'empty',label:'Case libre',detail:'',available:false,active:false};
    const available=onPerson(o),n=fuse(o)?stack(id).length:1;
    const detail=!available?'↗':n>1?'× '+n:o.kind==='vat'?'VAT':o.kind==='lock'?o.id:fuse(o)?o.ref.split(' ')[0]+' A':'';
    return {id,kind:o.kind,label:o.ref+(available?'':' · '+location(o)),detail,available,active:active&&held===o};
  }
  function equipSlot(i){
    const slot=quick(i);
    if(!slot.available)return false;
    if(slot.id==='hand')stow();
    else if(!equip(slot.id))return false;
    kit.active=i;return true;
  }
  sync();
  return {stack,arrange,assign,quick,equipSlot,tidy,sync,freeCell,inspect};
}
