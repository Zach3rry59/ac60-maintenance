import {mountAc60Mission} from './modules/ac60-fps-game.js';
if(new URLSearchParams(location.search).has('mesure'))import('./modules/ac60-field-bench.js');
const direct=['distribution','km3','voisine'].includes(new URLSearchParams(location.search).get('parcours'));
const orderKey='ac60:ordre-de-travail';
const readOrder=()=>JSON.parse(localStorage.getItem(orderKey)||'{}');
const storeOrder=fields=>{
  const order={...readOrder(),...fields};
  localStorage.setItem(orderKey,JSON.stringify(order));
  return order;
};
const host=document.querySelector('#mission');
function enterWorkshop(id){
  const classic=id==='factory'||id==='play';
  if(id)history.replaceState(null,'','?parcours=entrainements');
  mountAc60Mission(host,{
  profile:'formation',startTitle:!direct&&!classic,returnToTitle:true,getWorkOrder:readOrder,saveWorkOrder:storeOrder,onWorkOrder:storeOrder
});
  if(direct||classic)host.querySelector('[data-fps-'+(id||'factory')+']')?.click();
}
const route=new URLSearchParams(location.search);
if(direct||['initiation','entrainements'].includes(route.get('parcours'))||route.has('mesure'))enterWorkshop();
else import('./modules/hs-title.js').then(({title})=>title(host,enterWorkshop,route.get('parcours')==='libre'));
// Resource links on the standalone tablet lead to the wider training workshop.
document.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(link&&/^#(?:documents|courses|gmao)(?:\?|$)/.test(link.getAttribute('href')||'')){
    event.preventDefault();
    window.open('https://jeu-ac60.atelier-tsmi.pages.dev/'+link.hash,'_blank','noopener');
  }
});
