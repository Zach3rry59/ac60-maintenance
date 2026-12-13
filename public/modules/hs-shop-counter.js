import * as ateliers from './hs-errands-state.js';
import {illustration as defaultArt} from './hs-errands-art.js';
import {euro} from './hs-wallet.js';
import {hasPhone} from './hs-personal.js';

export function loadCounterStyle() {
  if (document.getElementById('hs-shop-style')) return;
  const link = document.createElement('link');
  link.id = 'hs-shop-style';
  link.rel = 'stylesheet';
  link.href = new URL('./hs-shop-counter.css', import.meta.url).href;
  document.head.append(link);
}

function node(parent, tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function control(parent, cls, label, action, text = label) {
  const el = node(parent, 'button', cls, text);
  el.type = 'button';
  el.setAttribute('aria-label', label);
  el.onclick = () => {
    // Une ligne ou un bouton d'encaissement remplacé n'est plus actif.
    if (el.isConnected && !el.disabled) action();
  };
  return el;
}

const grouped = goods => {
  const lines = new Map();
  for (const item of goods) {
    if (!lines.has(item.kind)) lines.set(item.kind, []);
    lines.get(item.kind).push(item);
  }
  return lines;
};

export function shopCounter({panel,s,inv,store,back,finish,go,changed,bank,sound,game=ateliers}) {
  const momo = store === 'momo';
  const products = Object.entries(game.products).filter(([,p]) => p[0] === store);
  const title = game.title || (momo ? 'Chez Momo' : 'Brico Dédé');
  const illustration = game.illustration || defaultArt;
  // Seule la fiche peut montrer une quantité provisoire. Dès qu'un article est
  // déposé, son identifiant au comptoir est la seule source du panier.
  let selected, quantity, flipped, shelfY = 0, slipY = 0;

  function draw(view) {
    const sale = view === 'sale', product = view === 'product';
    if (!sale && !product && view !== 'shelf') return false;
    panel.classList.add('hs-shop');
    const page = node(panel, 'div', 'sc-page sc-' + (view === 'shelf' ? 'catalog' : view));
    const goods = game.cart(inv, store), lines = grouped(goods);
    const total = game.total(goods), cash = s.wallet.cash, short = total > cash;
    const head = node(page, 'div', 'sc-head');
    const brand = node(head, 'div', 'sc-brand');
    illustration(brand,store);
    node(brand, 'strong', '', title);
    const money = node(head, 'div', 'sc-money');
    node(money, 'small', '', 'En poche');
    node(money, 'b', '', euro(cash));
    control(head, 'sc-back', 'Retour', back);
    const stage = node(page, 'div', 'sc-stage');
    const shelf = node(stage, 'div', 'sc-shelf');
    const grid = node(shelf, 'div', 'sc-grid');
    const ticket = node(stage, 'div', 'sc-ticket');
    const body = node(ticket, 'div', 'sc-lines');
    const foot = node(ticket, 'div', 'sc-foot');
    const notice = node(foot,'p','sc-note');
    notice.setAttribute('role','status');

    function navigate(fn) {
      if (!sale && !product) shelfY = shelf.scrollTop;
      if (!product) slipY = body.scrollTop;
      fn();
    }
    function edit(kind, count) {
      const row = lines.get(kind);
      if (count < 0 && !row?.length) return;
      if (count < 0) inv.move(row.at(-1), 'shelf/' + store);
      else for (let i=0; i<count; i++) game.selectItem(inv, store, kind, s);
      navigate(() => changed('', sale && game.cart(inv,store).length ? 'sale' : 'shelf', 'paper'));
    }
    function stepper(parent, kind, n, update) {
      const box = node(parent, 'div', 'sc-qty');
      const name = game.products[kind][1];
      control(box, '', 'Retirer 1 · ' + name, () => update(-1), '−').disabled = product && n === 1;
      node(box, 'output', '', n);
      control(box, '', 'Ajouter 1 · ' + name, () => update(1), '+').disabled = !!game.unique;
    }
    if (!sale) {
      for (const [kind,[,name,price,details]] of products) {
        const card = node(grid, 'div', 'sc-card');
        card.dataset.product = kind;
        const code = details.split(' · ')[0];
        const count = lines.get(kind)?.length;
        const open = control(card, 'sc-pick', name + ' · ' + euro(price), () => {
          selected = kind;
          quantity = 1;
          flipped = false;
          navigate(() => go('product'));
        }, '');
        const installed = game.installed?.(s,kind);
        node(open, 'span', 'sc-code', installed ? 'CHEZ TOI' : code);
        illustration(open,kind);
        node(open,'strong','',name);
        if (count) node(open, 'span', 'sc-count', '×' + count);
        node(card,'b','sc-tag',euro(price));
        const unavailable = installed || (game.unique && count);
        open.disabled = !!unavailable;
        control(card, 'sc-plus', 'Ajouter au panier · ' + name, () => edit(kind,1), unavailable ? '✓' : '+').disabled = product || !!unavailable;
        if (product && selected === kind) card.classList.add('sc-selected');
      }
      if (momo) {
        const label = 'Petites palettes · ' + euro(game.palletPrice);
        const card = control(grid,'sc-card sc-yard',label,() => go('pallets'),'');
        card.disabled = product;
        node(card,'span','sc-code','COUR');
        illustration(card,'pallet');
        node(card,'strong','','Petites palettes');
        node(card,'b','sc-tag',euro(game.palletPrice));
        node(card,'span','sc-left',game.leftAtMomo(s) + ' / 4');
      }
    }
    if (product) {
      const [,name,price,details] = game.products[selected];
      const face = node(body, 'div', 'sc-face' + (flipped ? ' sc-flip' : ''));
      if (flipped) {
        node(face,'strong','',details);
        node(face,'i','sc-bars');
      } else illustration(face,selected);
      node(body, 'strong', 'sc-name', name);
      node(body, 'p', 'sc-unit', euro(price) + ' pièce');
      control(body, 'sc-link', flipped ? 'Voir le recto' : 'Retourner l’article', () => {flipped=!flipped;go('product');});
      const pick = node(foot,'div','sc-total');
      stepper(pick, selected, quantity, n => {quantity+=n;go('product');});
      node(pick,'b','',euro(price*quantity));
      control(foot, 'sc-cta', 'Déposer au comptoir', () => edit(selected,quantity));
      control(foot, 'sc-link', 'Reposer', back);
      return true;
    }

    const heading = node(body, 'div', 'sc-heading');
    illustration(heading, 'basket');
    node(heading,'strong','', sale ? 'Passage en caisse' : 'Mon panier');
    if (!goods.length) {
      const empty = node(body, 'div', 'sc-empty');
      illustration(empty,'basket');
      node(empty,'strong','','Panier vide');
      node(empty,'p','','Touche + pour ajouter un article ou regarde sa fiche.');
    }
    for (const [kind,row] of lines) {
      const line = node(body,'div','sc-line');
      const name = node(line,'strong','',game.products[kind][1]);
      illustration(name,kind);
      stepper(line,kind,row.length,n => edit(kind,n));
      node(line,'b','',euro(game.total(row)));
    }
    if (goods.length) control(body,'sc-link','Tout reposer',() => {
      for (const o of goods) inv.move(o, 'shelf/' + store);
      navigate(() => changed('Aucun débit.', 'shelf', 'paper'));
    });
    if (sale && goods.length) {
      const issue = game.checkoutIssue(s,inv,store);
      notice.textContent = issue || game.delivery || 'Ton carton sera remis en main.';
      if (issue) notice.classList.add('sc-warn');
      const bill = node(body,'div','sc-total');
      node(bill,'span','','Total');
      node(bill,'b','',euro(total));
      if (!short) node(body,'p','sc-balance','Il te restera ' + euro(cash-total) + ' en poche.');
      if (short && cash+s.wallet.bank < total) {
        node(body,'p','sc-help','Retire un article ou reviens après la paie. Le panier reste ici.');
      } else if (short && !hasPhone(s)) node(body,'p','sc-help','Récupère ton téléphone pour retirer des espèces.');
      if (issue && !game.delivery && (inv.at('main') || s.line.hands?.length || s.safety?.held)) {
        control(foot, 'sc-cta', 'Sortir pour libérer mes mains', finish);
      } else if (short && cash+s.wallet.bank >= total && hasPhone(s)) {
        control(foot, 'sc-cta', 'Faire l’appoint sur le téléphone', () => bank(total-cash));
      } else {
        const pay = control(foot,'sc-cta','Payer ' + euro(total),() => {
          const now = game.cart(inv,store);
          if (now.length !== goods.length || now.some((o,i) => o !== goods[i]) || game.total(now) !== total) return go('sale');
          if (game.checkoutIssue(s,inv,store) || !game.checkout(s,inv,store)) {
            notice.textContent = game.checkoutIssue(s,inv,store) || 'Caisse indisponible. Aucun débit.';
            return;
          }
          changed('Payé · ' + euro(total) + ' · Ticket rangé.', 'paid', 'coins');
        });
        pay.disabled = !!issue;
      }
      control(foot, 'sc-link', 'Continuer mes achats', back);
    } else {
      const sum = node(foot,'div','sc-total');
      node(sum,'span','', goods.length ? goods.length + (goods.length>1 ? ' articles' : ' article') : 'Panier vide');
      node(sum,'b','',euro(total));
      if (short) {
        notice.classList.add('sc-warn');
        notice.textContent = 'Il manque ' + euro(total-cash) + ' en espèces.';
      }
      const cta = control(foot, 'sc-cta', 'Caisse · ' + euro(total), () => {
        sound?.('click');
        navigate(() => go('sale'));
      });
      cta.disabled = !goods.length;
    }
    shelf.scrollTop = shelfY;
    body.scrollTop = slipY;
    return true;
  }
  return draw;
}
