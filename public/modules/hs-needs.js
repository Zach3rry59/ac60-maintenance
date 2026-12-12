// 100 = confortable pour les cinq jauges. L'hygiène garde l'emplacement
// historique partagé avec le savon, la pluie et les voisins.
const clamp=value=>Math.min(100,Math.max(0,value));
const bounded=(n,fallback)=>Number.isFinite(n)?clamp(n):fallback;
export function normalizeNeeds(s){
  const n=s.needs??={};
  n.food=bounded(n.food,s.home.ate===s.day?95:72);
  n.water=bounded(n.water,s.home.drank===s.day?95:76);
  n.energy=bounded(n.energy,78);
  n.wc=bounded(n.wc,83);
  s.home.hygiene=bounded(s.home.hygiene,0);
  return n;
}
export function needLevels(s){
  const {food,water,energy,wc}=s.needs||normalizeNeeds(s);
  return {food,water,energy,hygiene:s.home.hygiene,wc};
}

// Le moteur appelle ce pas uniquement en exploration. Ne jamais rattraper
// le temps d'un menu, d'un onglet masqué ou d'une sauvegarde.
export function advanceNeeds(s,dt,{distance=0,load=0,rain=false}={}){
  if(s.scene!=='walk'||!Number.isFinite(dt)||dt<=0||dt>.5||globalThis.document?.hidden)return;
  const n=s.needs||normalizeNeeds(s);
  const minutes=dt/2;
  const walked=Number.isFinite(distance)?Math.max(0,Math.min(distance,dt*6)):0;
  const effort=walked*(1+.5*Math.min(2,Math.max(0,load)));
  n.food=clamp(n.food-minutes*.069-effort*.006);
  n.water=clamp(n.water-minutes*.081-effort*.009);
  n.energy=clamp(n.energy-minutes*.064-effort*.011);
  n.wc=clamp(n.wc-minutes*.085);
  if(rain&&s.home.hygiene<35)s.home.hygiene=Math.min(35,s.home.hygiene+dt*.09);
  else if(!rain)s.home.hygiene=clamp(s.home.hygiene-walked*.004);
}

export function satisfy(s,kind){
  const n=s.needs||normalizeNeeds(s);
  switch(kind){
    case 'wc':n.wc=100;break;
    case 'sink':s.home.hygiene=clamp(s.home.hygiene+38);s.home.sauce=false;break;
    case 'soap':s.home.hygiene=100;s.home.sauce=false;break;
    case 'sandwich':n.food=clamp(n.food+52);n.energy=clamp(n.energy+7);break;
    case 'coffee':n.energy=clamp(n.energy+21);n.water=clamp(n.water+7);n.wc=clamp(n.wc-13);break;
    case 'soda':n.energy=clamp(n.energy+5);n.water=clamp(n.water+48);n.wc=clamp(n.wc-14);break;
    case 'water':n.water=clamp(n.water+35);n.wc=clamp(n.wc-10);break;
    default:return false;
  }
  return true;
}
export function sleepNeeds(s,protectedBed=false){
  const n=s.needs||normalizeNeeds(s);
  n.energy=clamp(Math.max(42,n.energy)+(protectedBed?55:22));
  n.food=Math.max(22,n.food-9);
  n.water=Math.max(22,n.water-11);
  n.wc=Math.max(32,n.wc-8);
}
