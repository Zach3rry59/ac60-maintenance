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
mountAc60Mission(document.querySelector('#mission'),{
  profile:'formation',startTitle:!direct,returnToTitle:true,getWorkOrder:readOrder,saveWorkOrder:storeOrder,onWorkOrder:storeOrder
});
// Resource links on the standalone tablet lead to the wider training workshop.
document.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(link&&/^#(?:documents|courses|gmao)(?:\?|$)/.test(link.getAttribute('href')||'')){
    event.preventDefault();
    window.open('https://jeu-ac60.atelier-tsmi.pages.dev/'+link.hash,'_blank','noopener');
  }
});

if(direct)document.querySelector('[data-fps-factory]')?.click();
