import {cart} from './hs-errands-state.js';
import {illustration} from './hs-errands-art.js';
import {packOrder} from './hs-parcel-state.js';
import {shopCounter,loadCounterStyle} from './hs-shop-counter.js';
import {mountBank} from './hs-bank.js';
import {post,euro} from './hs-wallet.js';

// Le comptoir conserve le modèle de l’article. Dans le carton, les deux
// recettes reprennent le geste de consommation du sandwich des Ateliers.
const products = {
  sandwich:['epicerie','Poulet rôti',120,'N01 · Sandwich du marché. Poulet du matin, pickles et sauce maison.'],
  maroilles:['epicerie','Maroilles chaud',170,'N02 · Sandwich au maroilles. Nina conseille de le manger avant de prendre le bus.'],
  soda:['epicerie','Limonade du Nord',60,'N03 · Citron et sureau. Une canette fraîche pour le retour du quai.'],
  lamp:['quincaillerie','Lampe d’atelier',300,'P01 · Une lampe pour la maison du 17. Livraison et pose comprises.'],
  radio:['quincaillerie','Radio de chantier',500,'P02 · Pour écouter les nouvelles chez toi. Vise la radio sur la table.'],
  sofa:['quincaillerie','Canapé deux places',800,'P03 · Luc le livre au 17. La deuxième place est pour celui qui t’aidera à en sortir.']
};
const shops = {
  epicerie:{title:'Chez Nina',name:'Nina',theme:'momo'},
  quincaillerie:{title:'Quincaillerie du Pont',name:'Luc',theme:'dede',unique:true,
    delivery:'Livraison et installation au 17, comprises dans le prix.'}
};
const accessible=(s,store)=>!!s.canal&&!s.canal.site&&s.zone==='street'&&Object.hasOwn(shops,store);
const installed=(s,kind)=>products[kind][0]==='quincaillerie'&&!!s.canal.home[kind];
const total=items=>items.reduce((sum,o)=>sum+products[o.kind][2],0);

export function selectItem(inv,store,kind,s){
  if(!accessible(s,store)||!Object.hasOwn(products,kind)||products[kind][0]!==store)return false;
  if(shops[store].unique&&(installed(s,kind)||cart(inv,store).some(o=>o.kind===kind)))return false;
  const o=inv.kit.items.find(p=>p.kind===kind&&p.place==='shelf/'+store)||
    inv.add('item/'+ ++inv.kit.serial,kind,'shelf/'+store,products[kind][1]);
  return inv.move(o,'counter/'+store);
}

export function checkoutIssue(s,inv,store){
  if(!accessible(s,store))return 'Rejoins le comptoir.';
  const items=cart(inv,store);
  if(!items.length)return 'Le panier est vide.';
  if(items.some(o=>products[o.kind]?.[0]!==store||o.owner||o.ticket||o.used))return 'Article inconnu.';
  if(shops[store].unique){
    if(items.some(o=>installed(s,o.kind))||new Set(items.map(o=>o.kind)).size!==items.length)
      return 'Cet équipement est déjà installé ou réservé.';
  }else if(inv.at('main')||s.safety?.held||s.line.hands?.length)return 'Libère tes mains avant de prendre le carton.';
  else if(!inv.hasSpace())return 'Barre pleine · I pour ranger';
  const missing=total(items)-s.wallet.cash;
  return missing>0?'Il manque '+euro(missing)+' en espèces.':'';
}

export function checkout(s,inv,store){
  if(checkoutIssue(s,inv,store))return false;
  const items=cart(inv,store),amount=total(items),shop=shops[store];
  const groups=new Map();
  for(const item of items)groups.set(item.ref,(groups.get(item.ref)||0)+1);
  const label=shop.title+' · '+[...groups].map(([ref,n])=>n===1?ref:n+' × '+ref).join(', ');
  const id='ticket/'+s.wallet.entries.length;
  if(inv.object(id)||!post(s,{id,kind:'purchase',amount,label}))return false;
  const ticket=inv.add(id,'paper','ceinture','Ticket '+label+' · '+euro(amount));
  ticket.lines=items.map(o=>o.id);
  for(const o of items){
    o.paid=products[o.kind][2];o.ticket=id;
    if(shop.unique){
      s.canal.home[o.kind]=true;
      inv.move(o,'logis/'+o.kind);
    }else if(o.kind==='maroilles')o.kind='sandwich';
  }
  if(!shop.unique)packOrder(inv,store,ticket,items,shop.name);
  return true;
}

const art={
  lamp:'<path d="M7 39h28l3 5H4Z" fill="#50777b"/><path d="M17 39 8 21 25 7M22 39 13 22 28 11"/><circle cx="10" cy="21" r="4" fill="#f2bc4c"/><circle cx="34" cy="23" r="6" fill="#fff5c3"/><path d="M17 22 34 5q9 1 11 13L29 32Z" fill="#247d79"/><path d="m23 29-5 5m18-1v6" stroke="#dc753d"/>',
  radio:'<path d="M10 15V6h26v9M34 14 43 2"/><rect x="3" y="13" width="42" height="29" rx="4" fill="#db7243"/><rect x="9" y="17" width="30" height="7" rx="1" fill="#ffe5ab"/><path d="M15 18v4m4-4v2m6-2v4M9 29h15M9 33h15M9 37h15"/><circle cx="35" cy="33" r="5" fill="#40717a"/>',
  sofa:'<rect x="6" y="11" width="36" height="23" rx="4" fill="#498682"/><path d="M24 13v13M9 37v5m30-5v5"/><path d="M9 27h30v10H9Z" fill="#82b499"/><rect x="2" y="22" width="8" height="16" rx="3" fill="#498682"/><rect x="38" y="22" width="8" height="16" rx="3" fill="#498682"/><path d="m13 25 2-9 9 2-2 9Z" fill="#f3bb55"/>'
};
function drawItem(parent,kind){
  if(!art[kind])return illustration(parent,({maroilles:'sandwich',epicerie:'momo',quincaillerie:'dede'})[kind]||kind);
  parent.insertAdjacentHTML('afterbegin','<svg class="ui-icon ui-item he-art" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#1b2c2d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+art[kind]+'</g></svg>');
}

export function openCanalShop(host,{s,inv,id,close,save,sound}){
  if(!accessible(s,id)){close('Rejoins le comptoir.');return;}
  loadCounterStyle();
  const shop=shops[id],panel=document.createElement('section');
  panel.className='hs-errand he-'+shop.theme;
  panel.dataset.store=id;
  panel.setAttribute('aria-label',shop.title);
  host.append(panel);
  let view,leaveBank,finished=false;
  function finish(note){
    if(finished)return;
    finished=true;
    close(note||(cart(inv,id).length?shop.name+' garde ton panier.':''));
  }
  function go(next){
    view=next;panel.replaceChildren();draw(next);
  }
  function back(){
    if(leaveBank){
      leaveBank();leaveBank=null;go('sale');
    }else if(view==='shelf')finish();
    else go('shelf');
  }
  function bank(appoint){
    panel.classList.remove('hs-shop');
    leaveBank=mountBank(panel,s,{appoint,save,close:back,sound});
  }
  function changed(note,next,fx){
    sound?.(fx);
    const saved=save()!==false;
    if(next==='paid'){
      const tip=shop.unique?'Livraison au 17 terminée.':'O pour ouvrir ton carton de chez Nina.';
      return finish(saved?note+' '+tip:'Sauvegarde impossible. Garde cette partie ouverte.');
    }
    go(next);
  }
  const game={...shop,products,cart,total,selectItem,checkoutIssue,checkout,installed,illustration:drawItem};
  const draw=shopCounter({panel,s,inv,store:id,back,finish,go,changed,bank,sound,game});
  go('shelf');
  return {back,destroy(){leaveBank?.();panel.remove();}};
}
