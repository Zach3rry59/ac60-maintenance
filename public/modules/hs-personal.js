// Ces deux exemplaires restent visibles dans le monde jusqu'au geste d'acquisition.
// Les faits font foi pour l'interface et la reprise, jamais une case de ceinture.
export const hasPhone=s=>s.facts.phone===true;
export const hasBadge=s=>s.facts.badge===true;

export function acquirePhone(s,inv){
  const phone=inv.object('phone');
  if(hasPhone(s)||phone?.place!=='home')return false;
  inv.move(phone,'tenue');
  s.facts.phone=true;
  return true;
}
export function attachBadge(s,inv){
  const badge=inv.object('badge');
  if(!s.contract||hasBadge(s)||badge?.place!=='desk')return false;
  inv.move(badge,'tenue');
  s.facts.badge=true;
  return true;
}

export function normalizePersonal(s,inv){
  // Avant la v2 le téléphone était facultatif et le badge pouvait être remplacé.
  const legacy=s.version===1;
  s.facts.phone=legacy||hasPhone(s);
  s.facts.badge=!!s.contract&&(legacy||hasBadge(s));
  const {items,slots}=inv.kit;
  const personal=new Set(['phone','badge']);
  for(const [id,ref,initial] of [['phone','Téléphone fêlé','home'],['badge','004 · Visiteur',s.contract?'desk':'office']]){
    const canonical=inv.object(id)||inv.add(id,id,initial,ref);
    for(let i=items.length-1;i>=0;i--){
      const other=items[i];
      if(other!==canonical&&(other.kind===id||other.id===id)){
        personal.add(other.id);
        items.splice(i,1);
      }
    }
    canonical.ref=ref;
    const dest=s.facts[id]?'tenue':initial;
    if(canonical.place!==dest)inv.move(canonical,dest);
    delete canonical.ground;
    delete canonical.pouch;
  }
  slots.forEach((id,i)=>{if(personal.has(id)||id.startsWith('cancelled/'))slots[i]='';});
  if(!inv.at('main'))s.equipment.tool='hand';
  inv.sync();
}
