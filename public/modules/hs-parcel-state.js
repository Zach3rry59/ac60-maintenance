// Le lieu d'un exemplaire est la seule source du contenu. Le ticket reste un
// historique, y compris après un retour et la revente du même article en rayon.
const inside = box => 'carton/' + box.id;
export const isParcel = o => o?.kind === 'order' || o?.kind === 'parcel';
export function contents(inv, box) {
  if (!isParcel(box) || inv.object(box.id) !== box) return [];
  return inv.kit.items.filter(o => o.place === inside(box));
}

export function packOrder(inv, store, ticket, items) {
  const number = ++inv.kit.serial;
  const label = 'Commande n° ' + number + ' · ' + (store === 'momo' ? 'Momo' : 'Dédé');
  const box = inv.add('order/' + number, 'order', 'main', label);
  Object.assign(box, {number, store, ticket:ticket.id});
  ticket.box = box.id;
  for (const o of items) inv.move(o, inside(box));
  return box;
}

export function unpack(s, inv, box, item, place = 'main') {
  if (box?.kind !== 'order' || !inv.carried(box) || s.line.hands?.length ||
      !['main','ceinture'].includes(place) || !contents(inv, box).includes(item)) return false;
  if (place === 'main') inv.hold(item);
  else inv.move(item, place);
  if (!contents(inv, box).length) {
    // Le même carton vide devient disponible au 0 bis.
    box.kind = 'board';
    box.ref = 'Carton vide · Commande n° ' + box.number;
    delete box.ticket;
  }
  return true;
}

// Le colis de Jo est inspectable, son contenu reste réservé à la remise.
// Les anciennes parties n'avaient que le contenant. Ne jamais le recréer après
// que Jo l'a déplié, ni déplacer à nouveau un exemplaire déjà distribué.
export function stockJoParcel(inv) {
  const box = inv.object('parcel');
  if (box?.kind !== 'parcel') return;
  for (const [id,kind,ref] of [
    ['can1','beer','Bière fermée'], ['can2','beer','Bière fermée'],
    ['pack','smokes','Paquet de cigarettes']
  ]) {
    const o = inv.add('parcel/' + id, kind, inside(box), ref);
    o.owner = 'jo';
  }
}
