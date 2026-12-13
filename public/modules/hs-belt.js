import {itemIcon} from './ac60-icons.js';
import {illustration} from './hs-toolkit-art.js';
import {placeTool} from './hs-toolkit.js';

export const toolKey=id=>id?.startsWith('A004/')?id.slice(5):'';
const shortNames={hand:'Main',tester:'VAT',meter:'Multimètre',power:'Cadenas élec.',air:'Cadenas air',
  keys:'Clés',left:'Plot 1',right:'Plot 2',notice:'Pancarte',tag:'Étiquette',poster:'Affiche',copy:'Contrat'};
export function beltName(item){
  return shortNames[toolKey(item.id)||item.id]||({book:'Classeur',order:'Commande',parcel:'Colis',board:'Carton'})[item.kind]||
    (item.id?(item.label||item.ref).split(' · ')[0]:'');
}

// Les rangements et les transferts reconstruisent la barre à chaque geste.
// Un rendu du HUD ne déplace jamais d’objet.
export function prepareBelt(s,inv){
  return inv.kit.slots;
}
export function assignBelt(s,inv,index,id){
  return !s.line.hands?.length&&inv.assign(index,id);
}
export function activeBelt(s,inv){
  return s.line.hands?.length?0:inv.kit.active;
}
export function beltItem(s,inv,index){
  return inv.quick(index);
}
export function takeTool(s,inv,key){
  return !s.line.hands?.length&&placeTool(s.safety,key,'main');
}
export function useBelt(s,inv,index){
  return !s.line.hands?.length&&inv.equipSlot(index);
}

export function miniature(kind,id){
  const key=toolKey(id);
  if(key&&key!=='case')return illustration(key);
  const el=document.createElement('span');
  el.innerHTML=itemIcon(['poster','application','copy'].includes(id)?id:kind);
  return el.firstElementChild;
}
