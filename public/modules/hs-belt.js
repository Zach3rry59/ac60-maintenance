import {itemIcon} from './ac60-icons.js';
import {illustration} from './hs-toolkit-art.js';
import {canTakeTool,heldTool,kitItem,placeTool,stowTool} from './hs-toolkit.js';

export const toolKey=id=>id?.startsWith('A004/')?id.slice(5):'';
const defaults=['tester','meter','driver','pliers','power','air','tag'];
const shortNames={hand:'Main',tester:'VAT',meter:'Multimètre',power:'Cadenas élec.',air:'Cadenas air',
  keys:'Clés',left:'Plot 1',right:'Plot 2',notice:'Pancarte',tag:'Étiquette',poster:'Affiche',copy:'Contrat'};
export function beltName(item){
  return shortNames[toolKey(item.id)||item.id]||({book:'Classeur',order:'Commande',parcel:'Colis',board:'Carton'})[item.kind]||
    (item.id?(item.label||item.ref).split(' · ')[0]:'');
}

// On enregistre des références aux exemplaires du prêt, jamais d'outils de plus
// dans les poches. Un emplacement libéré par le joueur doit rester libre.
export function prepareBelt(s,inv){
  const h=s.safety;
  if(!h?.loan||inv.kit.loanShortcuts)return;
  for(const key of defaults){
    const tool=kitItem(h,key),i=inv.kit.slots.indexOf('');
    if(i<0)break;
    if(tool&&!inv.kit.slots.includes(tool.id))inv.kit.slots[i]=tool.id;
  }
  inv.kit.loanShortcuts=true;
}
export function assignBelt(s,inv,index,id){
  const key=toolKey(id);
  if(!key)return inv.assign(index,id);
  const slots=inv.kit.slots,old=slots.indexOf(id);
  if(!kitItem(s.safety,key)||!Number.isInteger(index)||index<1||index>slots.length)return false;
  if(old>=0)slots[old]=slots[index-1];
  slots[index-1]=id;
  inv.sync();
  return true;
}
export function activeBelt(s,inv){
  if(s.line.hands?.length)return 0;
  const tool=heldTool(s.safety);
  return tool?inv.kit.slots.indexOf(tool.id)+1:inv.kit.active;
}
export function beltItem(s,inv,index){
  const h=s.safety,key=toolKey(inv.kit.slots[index-1]);
  const o=key&&kitItem(h,key);
  if(!o){
    const q=inv.quick(index);
    q.active=q.active&&activeBelt(s,inv)===index;
    const count=inv.object(q.id)?.count;
    if(Number.isInteger(count))q.detail='×'+count;
    return q;
  }
  const available=canTakeTool(h,key);
  return {id:o.id,kind:o.kind,available,active:heldTool(h)===o,label:o.ref+(available?'':' · '+o.place),
    detail:available?'':'↗'};
}
export function takeTool(s,inv,key){
  if(s.line.hands?.length||!canTakeTool(s.safety,key))return false;
  if(inv.at('main'))inv.stow();
  return !inv.at('main')&&placeTool(s.safety,key,'main');
}
export function useBelt(s,inv,index){
  const slot=beltItem(s,inv,index);
  if(s.line.hands?.length||!slot.available)return false;
  const key=toolKey(slot.id);
  if(key)return takeTool(s,inv,key);
  stowTool(s.safety);
  return inv.equipSlot(index);
}

export function miniature(kind,id){
  const key=toolKey(id);
  if(key&&key!=='case')return illustration(key);
  const el=document.createElement('span');
  el.innerHTML=itemIcon(['poster','application','copy'].includes(id)?id:kind);
  return el.firstElementChild;
}
