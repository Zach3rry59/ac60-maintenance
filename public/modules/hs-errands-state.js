import {post, dueJo, euro} from './hs-wallet.js';
import {equipment, message} from './hs-state.js';
import {buyPallet, takeMomo, inboundTruck, packet} from './hs-delivery.js';
import {satisfy} from './hs-needs.js';
import {contents, packOrder, stockJoParcel} from './hs-parcel-state.js';

export const products = {
  sandwich: ['momo', 'Sandwich', 150, 'M01 · Poulet, frites, sauce maison'],
  soap:     ['momo', 'Savon', 100, 'M02 · À faire mousser sous la pluie'],
  soda:     ['momo', 'Limonade', 50, 'M03 · 33 cl · Consigne à vide 0,20 €'],
  board:    ['momo', 'Carton double cannelure', 100, 'M04 · Pour le sol, le mur ou le lit du 0 bis'],
  beer:     ['momo', 'Bière pour Jo', 125, 'M05 · À offrir à Jo, une par jour'],
  measure:  ['dede', 'Mètre de poche', 200, 'D12 · Deux mètres, dix branches'],
  staple6:  ['dede', 'Agrafes 6 mm', 100, 'D16 · 50 pièces · Panneau de rue'],
  staple8:  ['dede', 'Agrafes 8 mm', 100, 'D18 · 50 pièces · Carton double'],
  tarp:     ['dede', 'Bâche et attaches', 1400, 'D20 · 2 m × 3 m · Deux sangles'],
};

// Les anciens achats intacts gardent le montant payé sur leur ticket.
const oldPrices = {sandwich:500, soap:200, soda:150, board:300, measure:300, tarp:2400};
export const refundPrice = item => item.paid ?? oldPrices[item.kind] ?? products[item.kind][2];
export const joText = 'Au Brico de Dédé, à gauche de Momo. À la caisse, vise le carton « JO ». Reste 12 € à payer. Ramène la monnaie.';
export const tips = 'Sandwich maintenant ou ce soir. Savon sous la pluie. Du carton pour réparer le 0 bis au sec.';
export const working = s => s.shift === 'active' && s.minute < 1020;

const orders = {
  bottle:{kind:'bottle', name:'Bouteille de vin', tip:200, minute:431,
    text:'Chez Momo, j’ai laissé une bouteille de vin. Livraison discrète. Évite de passer par le standard.',
    reply:'Du jus de raisin. Regardez, ça fait déjà plusieurs années que je le fais vieillir.'},
  bread:{kind:'bread', name:'Pain', tip:100, minute:445,
    text:'J’ai commandé le pain chez Momo. Si vous croisez Jo, tenez-le bien haut.',
    reply:'Une baguette pour la réunion. Les autres ont dit qu’ils avaient déjà mangé.'},
  smokes:{kind:'smokes', name:'Paquet de clopes', tip:100, minute:459,
    text:'Un paquet de clopes chez Momo, pour moi. La dernière fois il a mis les timbres dans le même sac.',
    reply:'Merci. La prochaine commission, ce sera les allumettes.'}
};
const rotation = Object.keys(orders);
const orderToday = s => orders[rotation[(s.day - 1) % rotation.length]];
export function bernardOrder(s) {
  const b = s.bernardOrder;
  return b ? {...orders[b.kind], ...b} : {...orders.bottle,id:'bottle'};
}
export function bernardText(s) {
  const {text,tip} = bernardOrder(s);
  return text + ' Déjà payé. ' + euro(tip) + ' pour vous.';
}
export function hasWine(s, inv) {
  return inv.kit.items.some(o => o.kind === 'bottle' && o.place === 'bernard');
}

export function stockErrands(s, inv) {
  for (const id of ['document/1','document/2','sign','bucket','broom']) {
    const o = inv.object(id);
    if (o) o.owner = 'company';
  }
  if (s.facts.shops) {
    stockJoParcel(inv);
    // Une bouteille déjà promise dans une ancienne partie garde ses 3 €.
    if (!s.bernardOrder && s.jobs.bernard !== 'off') {
      s.bernardOrder = {kind:'bottle',id:'bottle',day:s.day,tip:300};
    }
    return;
  }
  for (const [id, kind, place, ref] of [
    ['can', 'can', 'street', 'Canette vide'],
    ['can2', 'can', 'coffee', 'Canette cabossée'],
    ['can3', 'can', 'coffee', 'Canette vide'],
    ['plastic', 'plastic', 'coffee', 'Bouteille PET vide'],
    ['broom', 'broom', 'closet', 'Vieux balai'],
    ['bucket', 'bucket', 'closet', 'Seau en zinc'],
    ['bottle', 'bottle', 'momo', 'Bouteille de vin · Bernard'],
    ['parcel', 'parcel', 'dede', 'Colis de Jo'],
  ]) {
    const o = inv.add(id, kind, place, ref);
    if (place === 'closet') o.owner = 'company';
  }
  s.facts.shops = true;
  stockJoParcel(inv);
}

export function offerBernard(s, inv) {
  if (!working(s) || s.bernardOrder?.day === s.day || s.bernardOrder?.delivered === s.day ||
      ['accepted','carried','later'].includes(s.jobs.bernard)) return false;
  const {kind,name,tip} = orderToday(s), id = s.day === 1 ? 'bottle' : 'bernard/' + s.day;
  const bag = inv || equipment(s);
  bag.add(id,kind,'momo',name + ' · Bernard');
  s.bernardOrder = {kind,id,tip,day:s.day};
  s.jobs.bernard = 'offered';
  message(s, 'Bernard', bernardText(s));
  return true;
}
export function acceptBernard(s) {
  if (!['offered','later'].includes(s.jobs.bernard)) return false;
  s.jobs.bernard = 'accepted';
  s.pinned = 'bernard';
  if (!s.contacts.includes('momo')) s.contacts.push('momo');
  return true;
}

export function giveBeer(s, inv) {
  const o = inv.at('main');
  if (o?.kind !== 'beer' || !o.ticket || o.used) return false;
  if (!working(s)) return 'Jo revient à la prise de poste.';
  if (s.facts.beerId || s.facts.beerDay === s.day) return 'Jo en a déjà une. Garde celle-ci pour demain.';
  inv.move(o,'jo');
  o.used = true;
  s.facts.beerId = o.id;
  s.facts.beerDay = s.day;
  return s.line.joLoad?.length ? 'Jo finit de poser sa pile avant la pause.' : 'Jo file sous l’abri. Tu peux le suivre.';
}

export const palletPrice = 50;
export function leftAtMomo(s) {
  const bought = s.wallet.entries.reduce((n, e) => n + (e.day === s.day ? e.pallets?.length || 0 : 0), 0);
  return Math.max(0, 4 - bought);
}
export function reserveMomo(s, count = 1) {
  if (!Number.isInteger(count) || count < 1 || count > leftAtMomo(s)) return false;
  const id = 'momo/receipt/' + s.day + '/' + leftAtMomo(s);
  const label = 'Momo · ' + count + (count > 1 ? ' petites palettes' : ' petite palette') + ' · Retrait dans la cour';
  if (!post(s, {id,kind:'purchase',amount:palletPrice * count,label})) return false;
  // Les références du ticket dématérialisé suivent les exemplaires jusqu’au stock.
  const ticket = s.wallet.entries.at(-1);
  ticket.pallets = Array.from({length:count}, () => buyPallet(s));
  return ticket;
}
export function pickupMomo(s, inv) {
  if (inv.at('main')) return 'Range ton objet avant de retirer tes palettes.';
  if (!s.line.momo?.length) return leftAtMomo(s) ? 'Achète tes palettes en caisse chez Momo.' :
    'Les quatre du jour sont parties. Momo en reçoit demain.';
  const ids = s.line.momo.slice(0,2 - s.line.hands.length);
  if (!ids.every(id => s.wallet.entries.some(e => e.pallets?.includes(id)))) return 'Momo ne retrouve pas la réservation.';
  return takeMomo(s);
}

export function supplyMission(s) {
  return !!s.facts.joFuses && working(s) && ['offered','accepted','paid'].includes(s.jobs.jo);
}
const checkStock = 'Tu peux vérifier s’il reste des fusibles ? Ouvre l’armoire du magasin central, au fond à droite.';
const confession = 'Ah, ça me revient ! J’ai mangé le dernier hier soir. Tiens, 20 €. Va chercher mon colis chez Dédé.';
export function inspectCabinet(s) {
  if (s.facts.joFuses && s.jobs.jo === 'offered' && working(s)) {
    s.facts.closet = true;
    if (acceptJo(s)) return confession;
  }
  if (s.facts.closet) return false;
  s.facts.closet = true;
  return 'Un balai, un seau… et une toile d’araignée. Aucune pièce ici.' +
    (s.jobs.jo === 'offered' ? ' Retourne voir Jo.' : '');
}

export function tickErrands(s, inv, speak) {
  if (!working(s)) return;
  if (s.minute >= orderToday(s).minute) offerBernard(s, inv);
  if (s.jobs.jo !== 'off' || s.mode === 'free') return;
  const l = s.line;
  if (s.zone === 'plant' && s.facts.dressed && l.arrived === s.day && !inboundTruck(l) &&
      !packet(l) && !l.joLoad.length && !l.hands.length && !s.safety?.loan) {
    // Le même carton va du relais au magasin et à Jo, même après une nuit.
    s.jobs.jo = 'offered';
    s.facts.joFuses = true;
    s.facts.joLookUntil = s.minute + 3;
    s.pinned = 'jo';
    stockJoParcel(inv, true);
    message(s, 'Jo', checkStock);
    speak?.('jo', checkStock, {mentor:true});
    return;
  }
  if ((l.passed || s.today?.units) && (!s.facts.dressed || !l.arrived)) {
    s.jobs.jo = 'offered';
    const text = s.facts.closet ? 'J’ai une course pour toi. Viens voir.' :
      'Une course pour moi ? Regarde d’abord dans le magasin central, au fond à droite.';
    if (!s.facts.closet) s.facts.joLookUntil = s.minute + 3;
    message(s, 'Jo', text);
    speak?.('jo', text);
  }
}

// L’étape est calculée sans effet de bord, même pour un appel avant le premier service.
// Le passage entre les deux zones est toujours une porte à franchir à la main.
function mission(s, inv, key) {
  const status = s.jobs[key], jo = key === 'jo';
  const order = jo ? null : bernardOrder(s);
  const o = inv.object(jo ? 'parcel' : order.id);
  const supply = jo && supplyMission(s);
  const title = supply && !s.facts.fusesStored ? 'Les fusibles du magasin' :
    jo ? 'Le colis de Jo' : order.name + ' · +' + euro(order.tip);
  const subject = jo ? 'le colis de Jo' : 'le sac de Bernard';
  const shop = jo ? 'Dédé' : 'Momo', counter = jo ? 'dedeCounter' : 'momoCounter';
  const result = {title, status, target:null, hint:'', available:false,
    phone:jo ? 'Demande d’abord son accord à Jo, dans l’atelier.' : 'Demande d’abord son accord à Bernard.',
    label:jo ? 'Colis de Jo · Demander à Dédé' : 'Parler à Momo'};
  function step(zone, target, hint) {
    result.target = zone === s.zone ? target : zone === 'plant' ? 'door' : 'exit';
    result.hint = zone === s.zone ? hint : (zone === 'plant' ? 'Entre à l’usine. ' : 'Sors dans la rue. ') + hint;
    return result;
  }
  if (['off','declined'].includes(status)) return result;
  if (supply && s.line.hands.length) return step('plant','palletStock','Pose tes palettes au stock avant la course.');
  if (supply && status === 'offered') return step('plant','cupboard','Ouvre l’armoire du magasin central, au fond à droite.');
  if (status === 'accepted') {
    if (jo) {
      const enough = s.wallet.cash >= 1200, loaded = !!s.line.hands?.length;
      result.available = enough && !loaded && o?.place === 'dede';
      result.label = loaded ? 'Pose tes palettes avant le retrait' : enough ?
        'Retirer le colis de Jo · 12 €' : 'Colis de Jo · Il manque ' + euro(1200 - s.wallet.cash);
      result.phone = loaded ? 'Pose tes palettes. Le colis de Jo reste ici.' : enough ?
        'C’est bon pour Jo. Viens au relais, étiquette JO, avec 12 €.' :
        'Je garde le colis de Jo. Reviens avec 12 € en espèces, même demain.';
      return step('street', 'parcel', enough && !loaded ?
        'Chez Dédé, vise le carton « JO » · 12 €.' : 'Dédé · ' + result.label + '.');
    }
    result.available = o?.place === 'momo' && !s.line.hands?.length;
    result.phone = result.available ? 'Bernard a déjà payé. Son sac t’attend à la caisse.' : 'Pose tes palettes avant de prendre le sac.';
    return step('street', counter, 'Demande le sac prépayé à Momo.');
  }
  if (['paid','carried','delivered','done'].includes(status)) {
    result.phone = jo ? 'Tu as déjà retiré le colis de Jo. Garde ton ticket.' : 'Le sac de Bernard ? Tu l’as déjà pris.';
    if (status === 'done') return result;
    if (status !== 'delivered' && !inv.carried(o)) {
      result.recover = true;
      if (o?.place === 'bin') return step('street','bin','Repêche ' + subject + ' dans la poubelle du parking.');
      if (o?.place.startsWith('sol/') && ['street','plant'].includes(o.ground?.zone)) {
        const where = o.ground.zone === 'plant' ? 'dans l’usine' : 'dans la rue';
        result.phone += ' Au sol, ' + where + '. Si tu es coincé, signale-le au comptoir.';
        return step(o.ground.zone, 'lost/' + o.id, 'Reprends ' + subject + ' au sol ' + where + ' · G.');
      }
      return step('street', counter, 'Signale ' + subject + ' égaré chez ' + shop + '.');
    }
  }
  if (!jo && ['offered','later'].includes(status))
    return step('plant', 'bernard', 'Réponds au SMS ou parle à Bernard.');
  if (!working(s)) {
    if (s.shift === 'closed' || s.minute >= 1020) return step('street', 'bed', 'Reprends la course demain à 7 h.');
    return step('plant', 'clock', 'Pointe pour reprendre la course.');
  }
  if (!jo) return step('plant', 'bernard', 'Rapporte le sac à Bernard.');
  if (status === 'delivered') return step('plant','jo','Revois Jo · ' + euro(dueJo(s)) + ' à rendre.');
  if (supply && status === 'paid') {
    if (!s.facts.fusesStored) {
      const remaining = contents(inv,o).filter(article => article.kind === 'fuse').length;
      return step('plant','cupboard',remaining === 1 ? 'Range le dernier fusible au magasin central.' :
        'Au magasin central, ouvre le carton et range les deux fusibles.');
    }
    return step('plant','jo','Rapporte ses bières, ses clopes et la monnaie à Jo.');
  }
  if (status === 'paid') return step('plant','jo','Remets le colis à Jo.');
  return s.facts.closet ? step('plant','jo','Parle du magasin à Jo.') :
    step('plant','cupboard','Ouvre le magasin central, au fond à droite.');
}

export function errandStep(s, inv, key = s.pinned) {
  if (key !== 'jo' && key !== 'bernard') return null;
  const step = mission(s, inv, key);
  return step.target ? step : null;
}
export function errandGoal(s, inv, key) {
  const step = errandStep(s, inv, key);
  return step && [step.title, step.hint];
}
export function errandReply(s, inv, id) {
  if (id === 'dede' || id === 'momo') return mission(s, inv, id === 'dede' ? 'jo' : 'bernard').phone;
  return errandStep(s, inv, id)?.hint || '';
}
export function recoverErrand(s, inv, key) {
  const o = inv.object(key === 'jo' ? 'parcel' : bernardOrder(s).id);
  if (!o || !errandStep(s, inv, key)?.recover || s.line.hands?.length) return false;
  return !!inv.hold(o);
}
export function syncShops(s, inv, targets) {
  const parcel = targets.parcel;
  const reserved = s.line.momo?.length || 0;
  targets.momoYard.label = reserved ? 'Retirer les palettes · ' + reserved + ' réservée(s)' : 'Palettes de Momo · 0,50 € en caisse';
  parcel.hidden = inv.object('parcel')?.place !== 'dede';
  if (!parcel.hidden) parcel.label = mission(s, inv, 'jo').label;
}
export function shopFrame(s, inv) {
  return {joParcel:inv.object('parcel')?.place === 'dede', momoStock:leftAtMomo(s), momoReserved:s.line.momo?.length || 0};
}
export function takeWrap(s, inv) {
  if (!(s.line.wraps > 0) || inv.at('main') || s.line.hands?.length || inv.hasSpace()===false) return false;
  const item = inv.add('wrap/' + ++inv.kit.serial, 'board', 'main', 'Emballage du quai · Carton aplati');
  s.line.wraps--;
  return item;
}

// Chaque article du panier est au comptoir, jamais à la fois sur soi et en rayon.
export const cart = (inv, store) => inv.kit.items.filter(o => o.place === 'counter/' + store);
export const total = items => items.reduce((sum, o) => sum + products[o.kind][2], 0);
export function selectItem(inv, store, kind) {
  const product = products[kind];
  if (!product || product[0] !== store) return false;
  let o = inv.kit.items.find(p => p.kind === kind && p.place === 'shelf/' + store);
  if (!o) {
    o = inv.add('item/' + ++inv.kit.serial, kind, 'shelf/' + store, product[1]);
    if (kind.startsWith('staple')) o.count = 50;
  }
  return inv.move(o, 'counter/' + store);
}
export function checkoutIssue(s, inv, store) {
  const items = cart(inv, store);
  if (!items.length) return 'Le panier est vide.';
  if (s.line.hands?.length) return 'Pose les palettes avant de retirer le carton.';
  if (inv.at('main')) return 'Range ton objet pour prendre le carton.';
  if (!inv.hasSpace()) return 'Barre pleine · I pour ranger';
  const missing = total(items) - s.wallet.cash;
  if (missing > 0) return 'Il manque ' + euro(missing) + ' en espèces.';
  return '';
}
export function checkout(s, inv, store) {
  if (checkoutIssue(s, inv, store)) return false;
  const items = cart(inv, store), amount = total(items);
  const id = 'ticket/' + s.wallet.entries.length;
  const groups = new Map();
  for (const o of items) groups.set(o.ref, (groups.get(o.ref) || 0) + 1);
  const lines = [...groups].map(([ref,n]) => n === 1 ? ref : n + ' × ' + ref);
  const label = (store === 'momo' ? 'Momo' : 'Dédé') + ' · ' + lines.join(', ');
  if (!post(s, {id, kind:'purchase', amount, label})) return false;
  const ticket = inv.add(id, 'paper', 'ceinture', 'Ticket ' + label + ' · ' + euro(amount));
  ticket.lines = items.map(o => o.id);
  for (const o of items) {
    o.ticket = ticket.id;
    o.paid = products[o.kind][2];
  }
  packOrder(inv, store, ticket, items);
  s.facts[store + 'Last'] = items.at(-1).ref;
  return true;
}

function protectedItem(o) {
  return ['company','jo'].includes(o?.owner) || o?.loan ||
    ['book','sign','badge','phone','broom','bucket','measure','meter','vat','driver','pliers','lock'].includes(o?.kind);
}
// Seul le dernier retour reprend l’emballage. Un ancien ticket sans carton
// garde les conditions de vente qui étaient les siennes lors de l'achat.
function packagingDue(inv, o) {
  const ticket = inv.object(o.ticket);
  if (!ticket.box || ticket.lines.some(id => id !== o.id && inv.object(id)?.ticket === o.ticket)) return;
  return ticket.box;
}
export function returnable(inv, store) {
  return inv.kit.items.filter(o => {
    if (protectedItem(o) || !inv.carried(o) || products[o.kind]?.[0] !== store || o.used || !o.ticket) return false;
    const ticket = inv.object(o.ticket);
    if (!inv.carried(ticket) || !ticket.lines?.includes(o.id)) return false;
    const id = packagingDue(inv, o), box = id && inv.object(id);
    return !id || (inv.carried(box) && box.kind === 'board' && !box.used);
  });
}
export function refund(s, inv, store, item) {
  if (!returnable(inv, store).includes(item)) return false;
  const id = item.ticket + '/return/' + item.id;
  if (!post(s, {id, kind:'refund', amount:refundPrice(item), label:'Retour · ' + item.ref})) return false;
  const packaging = packagingDue(inv, item);
  if (packaging) inv.move(inv.object(packaging), 'emballages');
  delete item.ticket;
  delete item.paid;
  inv.move(item, 'shelf/' + store);
  s.facts[store + 'Last'] = 'retour de ' + item.ref;
  return true;
}

export function acceptJo(s) {
  if (!working(s) || !s.facts.closet || !['offered','later','declined'].includes(s.jobs.jo) ||
      !post(s, {id:'jo/bill', kind:'advance', amount:2000, label:'Avance de Jo'})) return false;
  s.jobs.jo = 'accepted';
  s.pinned = 'jo';
  if (!s.contacts.includes('dede')) s.contacts.push('dede');
  message(s, 'Jo', s.facts.joFuses ? confession + ' ' + joText : joText);
  return true;
}
export function collectParcel(s, inv) {
  const o = inv.object('parcel');
  if (!errandStep(s, inv, 'jo')?.available || !inv.canPickup(o.id) ||
      !post(s, {id:'jo/store', kind:'parcel', amount:1200, label:'Retrait colis'})) return false;
  inv.add('receipt', 'paper', 'ceinture', 'Retrait colis · 12,00 €');
  inv.hold(o);
  s.jobs.jo = 'paid';
  return true;
}
export function handParcel(s, inv) {
  const o = inv.object('parcel');
  if (!working(s) || s.jobs.jo !== 'paid' || !inv.carried(o) ||
      s.facts.joFuses && !s.facts.fusesStored) return false;
  inv.move(o, 'jo');
  s.jobs.jo = 'delivered';
  if (s.facts.joFuses) {
    s.pinned = 'work';
    if (!s.safety?.complete) message(s, 'Jo', 'Le pupitre A est éteint. Ma trousse est au vestiaire, casier 004. Va voir du côté de la prise.');
  }
  return true;
}
export function showReceipt(s, inv) {
  if (!working(s) || !inv.carried(inv.object('receipt')) || s.jobs.jo !== 'delivered') return false;
  s.facts.joProof = s.day;
  return true;
}
export function returnMoney(s, amount) {
  if (!working(s) || s.jobs.jo !== 'delivered' ||
      !post(s, {id:'jo/change/' + s.wallet.entries.length, kind:'return', amount, label:'Rendu à Jo'})) return false;
  if (!dueJo(s)) s.jobs.jo = 'done';
  return true;
}
// La version de Jo n’intervient jamais dans le calcul des comptes.
export function tellJo(s, story) {
  if (!working(s) || s.jobs.jo !== 'delivered' || !['fees','admit','insist'].includes(story)) return false;
  const f = s.facts;
  if (story === 'insist' && (!f.joProof || f.joStory !== 'fees')) return false;
  f.joStory = story;
  f.joDay = s.day;
  if (story === 'fees') f.joPrice = 1200 + dueJo(s);
  if (story === 'admit') return 'T’aurais pu me demander. J’aurais dit non, mais t’aurais pu.';
  if (story === 'insist') return 'Bon. Je vais garder le ticket, moi.';
  return f.joProof ? contradiction(s) : 'Ah… À ' + euro(f.joPrice) + ', la prochaine fois je me dépanne tout seul.';
}
export const contradiction = s => 'Là, c’est 12. Les ' + euro(s.facts.joPrice - 1200) + ', ils sont au dos ?';
export function reveal(s, inv) {
  const o = inv.object('parcel');
  if (!working(s) || o?.place !== 'jo' || !(s.facts.joStory || s.jobs.jo === 'done')) return false;
  for (const article of contents(inv, o)) inv.move(article, 'jo');
  o.kind = 'board';
  o.ref = 'Carton vide de Jo';
  inv.move(o, 'joBox');
  s.facts.joOpened = s.day;
  return true;
}
export function takeBottle(s, inv) {
  const o = inv.object(bernardOrder(s).id);
  if (!errandStep(s, inv, 'bernard')?.available || !inv.hold(o)) return false;
  s.jobs.bernard = 'carried';
  return true;
}
export function handBottle(s, inv) {
  const {id,tip,name} = bernardOrder(s), o = inv.object(id);
  if (!working(s) || !s.bernardOrder || s.jobs.bernard !== 'carried' || !inv.carried(o) ||
      !post(s, {id:'bernard/tip/' + id, kind:'bonus', amount:tip, label:'Pourboire de Bernard · ' + name})) return false;
  inv.move(o, 'bernard');
  s.jobs.bernard = 'done';
  s.bernardOrder.delivered = s.day;
  return true;
}

export function canReach(inv, o) {
  return inv.carried(o) || (o?.place === 'bucket' && inv.carried(inv.object('bucket')));
}
export function insert(s, inv, o) {
  const amount = o?.kind === 'can' ? 20 : o?.kind === 'plastic' ? 10 : 0;
  if (!amount || protectedItem(o) || !canReach(inv, o)) return false;
  inv.move(o, 'crushed');
  s.recycler.pending += amount;
  s.recycler.count = (s.recycler.count || 0) + 1;
  return true;
}
export function eject(s) {
  const r = s.recycler;
  if (!r.pending) return false;
  r.coins += r.pending;
  r.pending = 0;
  return true;
}
export function pocket(s) {
  const r = s.recycler;
  if (!post(s, {id:'recycle/' + r.count, kind:'recycle', amount:r.coins, label:'Recyc’Thune'})) return false;
  r.coins = 0;
  return true;
}

export function consume(s, inv, o, rain) {
  if (!inv.carried(o) || !o.ticket || o.used || !inv.canPickup(o.id)) return false;
  if (o.kind === 'soap') {
    if (!rain || s.home.hygiene >= 100) return false;
    o.ref = 'Emballage du savon';
  } else if (o.kind === 'sandwich') {
    s.home.ate = s.day;
    s.home.sauce = true;
    o.ref = 'Papier du sandwich';
  } else if (o.kind === 'soda') {
    s.home.drank = s.day;
    o.ref = 'Canette vide';
  } else return false;
  satisfy(s, o.kind);
  o.kind = o.kind === 'soda' ? 'can' : 'packaging';
  o.used = true;
  inv.hold(o);
  return true;
}
export function fasten(s, inv, staples) {
  const poster=inv.object('poster');
  if (!inv.carried(staples) || !staples.count || staples.kind !== 'staple6' || !inv.carried(poster)) return false;
  inv.move(poster, 'board');
  s.facts.posterFixed = true;
  staples.used = true;
  staples.count--;
  return true;
}

// Le tirage appartient à l'exemplaire. Le dossier d'origine reste sur place.
export const copyPrice = 200;
export function printBook(s, inv, n, loan = false) {
  if (![1, 2].includes(n) || !inv.hasSpace()) return false;
  const source = inv.object('document/' + n);
  if (!source) return false;
  const no = inv.kit.serial + 1;
  const id = 'copy/' + n + '/' + no;
  if (inv.object(id)) return false;
  const title = source.ref + (loan ? ' · prêt ' : ' · duplicata ') + no;
  if (!loan && !post(s, {id, kind:'purchase', amount:copyPrice, label:'Dédé · ' + title})) return false;
  inv.kit.serial = no;
  const item = inv.add(id, 'book', 'main', title);
  Object.assign(item, {station:n, reading:{}, revision:'G', loan});
  if (loan && s.facts.loanRequest === n) delete s.facts.loanRequest;
  return item;
}
