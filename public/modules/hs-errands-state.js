import {post, dueJo, euro} from './hs-wallet.js';
import {message} from './hs-state.js';

export const products = {
  sandwich: ['momo', 'Sandwich', 500, 'M01 · Poulet, frites, sauce maison'],
  soap:     ['momo', 'Savon', 200, 'M02 · À faire mousser sous la pluie'],
  soda:     ['momo', 'Limonade', 150, 'M03 · 33 cl · Consigne à vide 0,20 €'],
  board:    ['momo', 'Carton double cannelure', 300, 'M04 · Pour le sol ou le mur du 0 bis'],
  measure:  ['dede', 'Mètre de poche', 300, 'D12 · Deux mètres, dix branches'],
  staple6:  ['dede', 'Agrafes 6 mm', 100, 'D16 · 50 pièces · Panneau de rue'],
  staple8:  ['dede', 'Agrafes 8 mm', 100, 'D18 · 50 pièces · Carton double'],
  tarp:     ['dede', 'Bâche et attaches', 2400, 'D20 · 2 m × 3 m · Deux sangles'],
};

export const joText = 'Dédé, au fond à droite. Tu dis que tu viens de ma part. 12 € de reste à payer. Ramène la monnaie.';
export const bernardText = 'Tu passes chez Momo ? Ma bouteille de vin est déjà payée. Trois euros si tu la rapportes. Et tu restes discret.';
export const tips = 'Sandwich maintenant ou ce soir. Savon sous la pluie. Carton double pour le sol ou la paroi du 0 bis.';
export const working = s => s.shift === 'active' && s.minute < 1020;
export const stockErrands = (s, inv) => {
  if (s.facts.shops) return;
  for (const [id, kind, place, ref] of [
    ['can', 'can', 'street', 'Canette vide'],
    ['can2', 'can', 'coffee', 'Canette cabossée'],
    ['can3', 'can', 'coffee', 'Canette vide'],
    ['plastic', 'plastic', 'coffee', 'Bouteille PET vide'],
    ['broom', 'broom', 'closet', 'Vieux balai'],
    ['bucket', 'bucket', 'closet', 'Seau en zinc'],
    ['bottle', 'bottle', 'momo', 'Sac en papier · Bernard'],
    ['parcel', 'parcel', 'dede', 'Colis de Jo'],
  ]) inv.add(id, kind, place, ref);
  s.facts.shops = true;
};

export function offerBernard(s) {
  if (s.jobs.bernard !== 'off') return false;
  s.jobs.bernard = 'offered';
  message(s, 'Bernard', bernardText);
  return true;
}

export function errandGoal(s, inv, key) {
  const status = s.jobs[key];
  if (!status || ['off','declined','done'].includes(status)) return null;
  const jo = key === 'jo', title = jo ? 'Fournitures diverses' : 'La bouteille de Bernard · +3 €';
  const carried = inv.carried(inv.object(jo ? 'parcel' : 'bottle'));
  let hint;
  if (status === 'accepted') hint = jo ? 'Récupère le colis de Jo chez Dédé · 12 €.' : 'Demande le sac prépayé à Momo.';
  else if (['carried','paid'].includes(status) && !carried) hint = jo ? 'Reprends le colis là où tu l’as posé.' : 'Retrouve le sac en papier de Bernard.';
  else if (!jo && ['offered','later'].includes(status)) hint = 'Réponds au message de Bernard.';
  else if (!working(s)) hint = 'Reprends au prochain service, dès 7 h.';
  else if (status === 'delivered') hint = 'Retourne voir Jo · ' + euro(dueJo(s)) + ' à rendre.';
  else if (status === 'paid') hint = 'Remets le colis à Jo.';
  else if (status === 'carried') hint = 'Rapporte le sac au bureau de Bernard.';
  else hint = s.facts.closet ? 'Parle du magasin à Jo.' : 'Ouvre le magasin central.';
  return [title, hint];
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
export function checkout(s, inv, store) {
  const items = cart(inv, store), amount = total(items);
  const id = 'ticket/' + s.wallet.entries.length;
  const label = (store === 'momo' ? 'Momo' : 'Dédé') + ' · ' + items.map(o => o.ref).join(', ');
  if (!post(s, {id, kind:'purchase', amount, label})) return false;
  const ticket = inv.add(id, 'paper', 'ceinture', 'Ticket ' + label + ' · ' + euro(amount));
  ticket.lines = items.map(o => o.id);
  for (const o of items) {
    o.ticket = ticket.id;
    inv.move(o, 'ceinture');
  }
  inv.hold(items.at(-1));
  s.facts[store + 'Last'] = items.at(-1).ref;
  return true;
}

export function returnable(inv, store) {
  return inv.kit.items.filter(o => inv.carried(o) && products[o.kind]?.[0] === store &&
    !o.used && o.ticket && inv.carried(inv.object(o.ticket)) && inv.object(o.ticket).lines?.includes(o.id));
}
export function refund(s, inv, store, item) {
  if (!returnable(inv, store).includes(item)) return false;
  const id = item.ticket + '/return/' + item.id;
  if (!post(s, {id, kind:'refund', amount:products[item.kind][2], label:'Retour · ' + item.ref})) return false;
  delete item.ticket;
  inv.move(item, 'shelf/' + store);
  s.facts[store + 'Last'] = 'retour de ' + item.ref;
  return true;
}

export function acceptJo(s) {
  if (!working(s) || !s.facts.closet || !['offered','later','declined'].includes(s.jobs.jo) ||
      !post(s, {id:'jo/bill', kind:'advance', amount:2000, label:'Avance de Jo'})) return false;
  s.jobs.jo = 'accepted';
  message(s, 'Jo', joText);
  return true;
}
export function collectParcel(s, inv) {
  const o = inv.object('parcel');
  if (s.jobs.jo !== 'accepted' || o?.place !== 'dede' ||
      !post(s, {id:'jo/store', kind:'parcel', amount:1200, label:'Retrait colis'})) return false;
  inv.add('receipt', 'paper', 'ceinture', 'Retrait colis · 12,00 €');
  inv.hold(o);
  s.jobs.jo = 'paid';
  return true;
}
export function handParcel(s, inv) {
  const o = inv.object('parcel');
  if (!working(s) || s.jobs.jo !== 'paid' || !inv.carried(o)) return false;
  inv.move(o, 'jo');
  s.jobs.jo = 'delivered';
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
  o.kind = 'board';
  o.ref = 'Carton vide de Jo';
  inv.move(o, 'joBox');
  s.facts.joOpened = s.day;
  return true;
}
export function takeBottle(s, inv) {
  const o = inv.object('bottle');
  if (s.jobs.bernard !== 'accepted' || o?.place !== 'momo') return false;
  inv.hold(o);
  s.jobs.bernard = 'carried';
  return true;
}
export function handBottle(s, inv) {
  const o = inv.object('bottle');
  if (!working(s) || s.jobs.bernard !== 'carried' || !inv.carried(o) ||
      !post(s, {id:'bernard/tip', kind:'bonus', amount:300, label:'Prime de Bernard'})) return false;
  inv.move(o, 'bernard');
  s.jobs.bernard = 'done';
  return true;
}

export function canReach(inv, o) {
  return inv.carried(o) || (o?.place === 'bucket' && inv.carried(inv.object('bucket')));
}
export function insert(s, inv, o) {
  const amount = o?.kind === 'can' ? 20 : o?.kind === 'plastic' ? 10 : 0;
  if (!amount || !canReach(inv, o)) return false;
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
  if (!inv.carried(o) || !o.ticket || o.used) return false;
  if (o.kind === 'soap') {
    if (!rain || s.home.hygiene >= 100) return false;
    s.home.hygiene = 100;
    s.home.sauce = false;
    o.ref = 'Emballage du savon';
  } else if (o.kind === 'sandwich') {
    s.home.ate = s.day;
    s.home.sauce = true;
    o.ref = 'Papier du sandwich';
  } else if (o.kind === 'soda') {
    s.home.drank = s.day;
    o.ref = 'Canette vide';
  } else return false;
  o.kind = o.kind === 'soda' ? 'can' : 'packaging';
  o.used = true;
  inv.hold(o);
  return true;
}
export function improve(s, inv, spot) {
  const h = s.home;
  if (!['floor','wall','tarp'].includes(spot) || h[spot]) return false;
  if (spot === 'tarp' && inv.at('roof')) {
    if (++h.corners === 2) h.tarp = true;
    return true;
  }
  const kind = spot === 'tarp' ? 'tarp' : 'board';
  const o = inv.kit.items.find(o => inv.carried(o) && o.kind === kind);
  if (!o) return false;
  o.used = true;
  inv.move(o, spot === 'tarp' ? 'roof' : spot);
  if (spot === 'tarp') h.corners = 0;
  else h[spot] = true;
  return true;
}
export function fasten(s, inv, staples) {
  if (!inv.carried(staples) || !staples.count) return false;
  if (staples.kind === 'staple6' && inv.carried(inv.object('poster'))) {
    inv.move(inv.object('poster'), 'board');
    s.facts.posterFixed = true;
  } else if (staples.kind === 'staple8' && (s.home.wall || s.home.floor) && !s.home.seam) {
    s.home.seam = true;
  } else return false;
  staples.used = true;
  staples.count--;
  return true;
}

// Le tirage appartient à l'exemplaire. Le dossier d'origine reste sur place.
export const copyPrice = 200;
export function printBook(s, inv, n, loan = false) {
  if (![1, 2].includes(n)) return false;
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
