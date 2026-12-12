import {lay, adjust} from '../public/modules/hs-shelter-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, equipment, sleep, morning, signContract, clockIn, work, collect} from '../public/modules/hs-state.js';
import {post, dueJo, summary} from '../public/modules/hs-wallet.js';
import * as e from '../public/modules/hs-errands-state.js';

function resume(state) {
  const s = JSON.parse(JSON.stringify(state)), inv = equipment(s);
  e.stockErrands(s, inv);
  return [s, inv];
}
function start() {
  const [s, inv] = resume(newGame());
  s.scene = 'walk';
  signContract(s, inv);
  assert.ok(attachBadge(s, inv));
  assert.ok(clockIn(s, inv));
  work(s, 'depart');
  s.jobs.jo = 'offered';
  assert.equal(e.acceptJo(s), false);
  s.facts.closet = true;
  assert.ok(e.acceptJo(s));
  assert.equal(e.acceptJo(s), false);
  return [s, inv];
}

test('Jo · 20 − 1,50 − 12 − 6,50 · récit, preuve vue, puis remboursement le lendemain', () => {
  let [s, inv] = start();
  const snack = e.selectItem(inv, 'momo', 'sandwich');
  assert.ok(e.checkout(s, inv, 'momo'));
  assert.equal(e.checkout(s, inv, 'momo'), false);
  assert.ok(e.consume(s, inv, snack));
  assert.equal(snack.kind, 'packaging');
  assert.equal(e.refund(s, inv, 'momo', snack), false);
  assert.ok(e.collectParcel(s, inv));
  assert.equal(e.collectParcel(s, inv), false);
  inv.move(inv.object('parcel'), 'établi/0');
  [s, inv] = resume(s);
  assert.equal(e.handParcel(s, inv), false);
  inv.hold(inv.object('parcel'));
  assert.ok(e.handParcel(s, inv));
  assert.ok(e.returnMoney(s, 650));
  assert.equal(s.wallet.cash, 0);
  assert.equal(dueJo(s), 150);
  assert.match(e.tellJo(s, 'fees'), /13,50/);
  assert.equal(s.facts.joProof, undefined);
  assert.equal(e.tellJo(s, 'insist'), false);
  inv.move(inv.object('receipt'), 'bin');
  assert.equal(e.showReceipt(s, inv), false);
  inv.hold(inv.object('receipt'));
  assert.ok(e.showReceipt(s, inv));
  assert.match(e.contradiction(s), /1,50/);
  assert.ok(e.tellJo(s, 'insist'));
  assert.ok(e.reveal(s, inv));
  assert.equal(inv.object('parcel').kind, 'board');
  assert.ok(sleep(s));
  [s, inv] = resume(s);
  assert.ok(morning(s));
  assert.equal(s.facts.joStory, 'insist');
  assert.equal(s.facts.joProof, 1);
  assert.equal(e.reveal(s, inv), false);
  assert.ok(collect(s, 1));
  assert.equal(e.returnMoney(s, 150), false);
  clockIn(s, inv);
  assert.ok(e.returnMoney(s, 150));
  assert.equal(s.wallet.cash, 350);
  assert.equal(dueJo(s), 0);
});

test('Banque · retrait différé, compte à 8 €, une seule remise de colis', () => {
  let [s, inv] = start();
  assert.ok(post(s, {id:'deposit', kind:'deposit', amount:2000}));
  assert.equal(e.collectParcel(s, inv), false);
  assert.equal(inv.object('parcel').place, 'dede');
  assert.ok(sleep(s));
  [s, inv] = resume(s);
  morning(s);
  assert.equal(e.acceptJo(s), false);
  assert.ok(post(s, {id:'withdraw', kind:'withdraw', amount:1200}));
  assert.ok(e.collectParcel(s, inv));
  [s, inv] = resume(s);
  assert.equal(e.collectParcel(s, inv), false);
  assert.equal(inv.kit.items.filter(o => o.id === 'receipt').length, 1);
  assert.deepEqual([s.wallet.cash, s.wallet.bank, dueJo(s)], [0,800,800]);
  clockIn(s, inv);
  assert.ok(e.handParcel(s, inv));
  assert.ok(e.showReceipt(s, inv));
  assert.match(e.tellJo(s, 'fees'), /12.*8,00/);
  assert.ok(e.tellJo(s, 'admit'));
  assert.equal(dueJo(s), 800);
});

test('Bernard · sac oublié, bonus indépendant du reliquat réel sans achat', () => {
  let [s, inv] = start();
  assert.ok(e.offerBernard(s));
  assert.equal(e.offerBernard(s), false);
  s.jobs.bernard = 'declined';
  assert.equal(e.takeBottle(s, inv), false);
  s.jobs.bernard = 'accepted';
  assert.ok(e.takeBottle(s, inv));
  assert.equal(s.wallet.cash, 2000);
  inv.move(inv.object('bottle'), 'bin');
  assert.ok(e.collectParcel(s, inv));
  [s, inv] = resume(s);
  assert.equal(e.handBottle(s, inv), false);
  assert.equal(e.takeBottle(s, inv), false);
  assert.ok(e.handParcel(s, inv));
  assert.ok(e.returnMoney(s, 300));
  assert.ok(e.tellJo(s, 'fees'));
  assert.equal(s.wallet.cash, 500);
  assert.equal(dueJo(s), 500);
  inv.hold(inv.object('bottle'));
  assert.ok(e.handBottle(s, inv));
  assert.equal(e.handBottle(s, inv), false);
  assert.equal(s.wallet.cash, 700);
  assert.equal(dueJo(s), 500);
});

test('Recyc’Thune · seau, deux reprises, trappe ouverte, refus et gain unique', () => {
  let [s, inv] = start();
  inv.hold(inv.object('bucket'));
  const ids = ['can2','can3','plastic'];
  for (const id of ids) inv.move(inv.object(id), 'bucket');
  inv.move(inv.object('bucket'), 'coffee');
  assert.equal(e.insert(s, inv, inv.object('plastic')), false);
  inv.hold(inv.object('bucket'));
  for (const id of ids) {
    assert.ok(e.insert(s, inv, inv.object(id)));
    [s, inv] = resume(s);
    assert.equal(e.insert(s, inv, inv.object(id)), false);
  }
  inv.hold(inv.object('broom'));
  assert.equal(e.insert(s, inv, inv.object('broom')), false);
  assert.equal(inv.object('broom').place, 'main');
  assert.equal(s.recycler.pending, 50);
  assert.ok(e.eject(s));
  [s, inv] = resume(s);
  assert.equal(s.wallet.cash, 2000);
  assert.equal(e.eject(s), false);
  assert.ok(e.pocket(s));
  [s, inv] = resume(s);
  assert.equal(e.pocket(s), false);
  assert.equal(s.wallet.cash, 2050);
  assert.equal(summary(s).recycle, 50);
});

test('Comptoir · aucun débit en reposant, remboursement unique sur ticket et nouvel achat', () => {
  let [s, inv] = start();
  assert.ok(post(s, {id:'mise-de-côté', kind:'deposit', amount:700}));
  const a = e.selectItem(inv, 'dede', 'tarp');
  assert.equal(e.checkout(s, inv, 'dede'), false);
  inv.move(a, 'shelf/dede');
  const box = e.selectItem(inv, 'dede', 'staple8');
  assert.ok(e.checkout(s, inv, 'dede'));
  inv.move(inv.object(box.ticket), 'bin');
  assert.equal(e.refund(s, inv, 'dede', box), false);
  inv.hold(inv.object(box.ticket));
  assert.equal(e.refund(s, inv, 'momo', box), false);
  assert.ok(e.refund(s, inv, 'dede', box));
  assert.equal(e.refund(s, inv, 'dede', box), false);
  assert.equal(e.selectItem(inv, 'dede', 'staple8'), box);
  assert.ok(e.checkout(s, inv, 'dede'));
  [s, inv] = resume(s);
  assert.equal(s.wallet.cash, 1200);
  assert.equal(e.fasten(s, inv, inv.object(box.id)), false);
  assert.ok(e.refund(s, inv, 'dede', inv.object(box.id)));
  assert.equal(s.wallet.cash, 1300);
});

test('Bilan · épargner trois jours, se laver et fixer une bâche', () => {
  let [s, inv] = start();
  e.collectParcel(s, inv);
  e.handParcel(s, inv);
  assert.ok(e.returnMoney(s, 800));
  assert.ok(e.offerBernard(s, inv));
  assert.ok(e.acceptBernard(s));
  e.takeBottle(s, inv);
  e.handBottle(s, inv);
  for (const id of ['can2','can3','plastic']) {
    inv.hold(inv.object(id));
    e.insert(s, inv, inv.object(id));
  }
  e.eject(s);
  e.pocket(s);
  sleep(s);
  morning(s);
  collect(s, 1);
  const soap = e.selectItem(inv, 'momo', 'soap');
  e.checkout(s, inv, 'momo');
  assert.equal(e.consume(s, inv, soap, false), false);
  assert.ok(e.consume(s, inv, soap, true));
  assert.equal(s.home.hygiene, 100);
  const tarp = e.selectItem(inv, 'dede', 'tarp');
  assert.equal(e.checkout(s, inv, 'dede'),false);
  for (let d=2;d<=3;d++) {
    assert.ok(clockIn(s, inv));
    assert.ok(work(s,'unload/' + d));
    assert.ok(sleep(s));
    assert.ok(morning(s));
    assert.ok(collect(s, d));
  }
  assert.ok(e.checkout(s, inv, 'dede'));
  assert.ok(lay(s, inv, tarp.id, 'roof'));
  assert.ok(adjust(s, inv, tarp.id, 'first'));
  [s, inv] = resume(s);
  assert.equal(s.home.tarp, false);
  assert.ok(adjust(s, inv, tarp.id, 'second'));
  assert.equal(s.home.tarp, true);
  assert.equal(lay(s, inv, tarp.id, 'roof'), false);
  assert.deepEqual([summary(s).cash, dueJo(s)], [250,0]);
});

test('Consigne · la boisson intacte est refusée, le contenant reste le même', () => {
  let [s, inv] = start();
  const can = e.selectItem(inv, 'momo', 'soda');
  assert.ok(e.checkout(s, inv, 'momo'));
  assert.equal(e.insert(s, inv, can), false);
  assert.ok(e.consume(s, inv, can, false));
  assert.equal(e.consume(s, inv, can, false), false);
  assert.equal(inv.at('main'), can);
  assert.equal(can.kind, 'can');
  inv.move(can, 'bin');
  [s, inv] = resume(s);
  assert.equal(e.insert(s, inv, inv.object(can.id)), false);
  inv.hold(inv.object(can.id));
  assert.ok(e.insert(s, inv, inv.object(can.id)));
  assert.equal(e.refund(s, inv, 'momo', inv.object(can.id)), false);
  assert.ok(e.eject(s));
  assert.ok(e.pocket(s));
  assert.equal(s.wallet.cash, 1970);
});

test('Carton et panneau · chaque boîte conserve son format et le compte exact', () => {
  let [s, inv] = start();
  const short = e.selectItem(inv, 'dede', 'staple6');
  const long = e.selectItem(inv, 'dede', 'staple8');
  assert.ok(e.checkout(s, inv, 'dede'));
  const box = e.selectItem(inv, 'momo', 'board');
  assert.ok(e.checkout(s, inv, 'momo'));
  assert.equal(e.fasten(s, inv, short), false);
  inv.hold(inv.object('poster'));
  assert.equal(e.fasten(s, inv, long), false);
  assert.ok(e.fasten(s, inv, short));
  assert.equal(e.fasten(s, inv, short), false);
  assert.ok(lay(s, inv, box.id, 'wall'));
  assert.equal(adjust(s, inv, box.id, 'staple'), false);
  assert.ok(adjust(s, inv, box.id, 'first'));
  assert.ok(adjust(s, inv, box.id, 'second'));
  assert.ok(adjust(s, inv, box.id, 'staple'));
  assert.equal(lay(s, inv, box.id, 'floor'), false);
  [s, inv] = resume(s);
  assert.equal(inv.object('poster').place, 'board');
  assert.equal(inv.object(box.id).place, 'wall');
  assert.equal(s.home.seam, true);
  assert.equal(inv.object(short.id).count, 49);
  assert.equal(inv.object(long.id).count, 49);
  assert.equal(e.refund(s, inv, 'dede', inv.object(short.id)), false);
});

test('À 16 h 59 · le panier et le bonus attendent le joueur sans achat ou remise automatique', () => {
  let [s, inv] = start();
  s.minute = 1019;
  assert.ok(e.offerBernard(s, inv));
  assert.ok(e.acceptBernard(s));
  assert.ok(e.takeBottle(s, inv));
  const pending = e.selectItem(inv, 'momo', 'sandwich');
  s.minute = 1020;
  assert.equal(e.handBottle(s, inv), false);
  assert.ok(sleep(s));
  [s, inv] = resume(s);
  assert.ok(morning(s));
  assert.equal(e.cart(inv, 'momo')[0].id, pending.id);
  assert.equal(s.wallet.cash, 2000);
  assert.ok(e.checkout(s, inv, 'momo'));
  assert.equal(inv.at('main').id, pending.id);
  assert.ok(clockIn(s, inv));
  assert.ok(e.handBottle(s, inv));
  assert.equal(s.wallet.cash, 2050);
});

test('Dossiers · réservation gratuite et duplicata payé sans déplacer ni copier les notes de l’original', () => {
  const [s, inv] = resume(newGame());
  const original = inv.object('document/1');
  original.reading = {page:6};
  assert.equal(e.printBook(s, inv, 1), false);
  assert.equal(s.wallet.cash, 0);
  assert.equal(inv.at('main'), undefined);
  s.facts.loanRequest = 2;
  const loan = e.printBook(s, inv, 2, true);
  assert.equal(loan.station, 2);
  assert.equal(s.facts.loanRequest, undefined);
  assert.equal(s.wallet.entries.length, 0);
  assert.ok(post(s, {id:'pay/1', kind:'wage', amount:3000, label:'Service 1'}));
  const copy = e.printBook(s, inv, 1);
  assert.notEqual(copy.id, original.id);
  assert.deepEqual(copy.reading, {});
  copy.reading.page = 3;
  const [next, bag] = resume(s);
  assert.equal(next.wallet.cash, 2800);
  assert.equal(bag.object(original.id).place, 'rackA');
  assert.equal(bag.object(original.id).reading.page, 6);
  assert.equal(bag.object(copy.id).reading.page, 3);
  assert.equal(bag.object(loan.id).loan, true);
  assert.equal(bag.at('main').id, copy.id);
});
