import test from 'node:test';
import assert from 'node:assert/strict';
import {equipment, newGame, signContract, clockIn} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {post, dueJo} from '../public/modules/hs-wallet.js';
import {isParcel, contents, unpack} from '../public/modules/hs-parcel-state.js';
import {lay, adjust} from '../public/modules/hs-shelter-state.js';
import * as shop from '../public/modules/hs-errands-state.js';

function resume(state) {
  const s = JSON.parse(JSON.stringify(state)), inv = equipment(s);
  shop.stockErrands(s, inv);
  return [s, inv];
}
function start() {
  const [s, inv] = resume(newGame());
  assert.ok(post(s, {id:'pay',kind:'wage',amount:500}));
  return [s, inv];
}

test('À la caisse, les trois refus conservent le panier, les exemplaires et le solde', () => {
  const [s, inv] = start();
  const a = shop.selectItem(inv, 'momo', 'sandwich');
  const tarp = shop.selectItem(inv, 'dede', 'tarp');
  assert.match(shop.checkoutIssue(s, inv, 'dede'), /9,00/);
  assert.equal(shop.checkout(s, inv, 'dede'), false);
  inv.hold(inv.object('poster'));
  assert.match(shop.checkoutIssue(s, inv, 'momo'), /Range/);
  assert.equal(shop.checkout(s, inv, 'momo'), false);
  inv.stow();
  s.line.hands = ['in/1/1'];
  assert.match(shop.checkoutIssue(s, inv, 'momo'), /palettes/);
  assert.equal(shop.checkout(s, inv, 'momo'), false);
  assert.deepEqual(shop.cart(inv, 'momo'), [a]);
  assert.deepEqual(shop.cart(inv, 'dede'), [tarp]);
  assert.equal(s.wallet.cash, 500);
  assert.equal(s.wallet.entries.length, 1);
  assert.equal(inv.at('main'), undefined);
});

test('Commande partielle · pose au sol, reprise, refus à distance, même carton et mêmes articles', () => {
  let [s, inv] = start();
  const [a,b,c] = ['soda','soda','sandwich'].map(kind => shop.selectItem(inv,'momo',kind));
  assert.ok(shop.checkout(s, inv, 'momo'));
  assert.equal(shop.checkout(s, inv, 'momo'), false);
  let box = inv.at('main');
  assert.ok(isParcel(box));
  assert.match(s.wallet.entries.at(-1).label, /2 × Limonade/);
  assert.equal(s.wallet.cash, 250);
  assert.deepEqual(inv.object(box.ticket).lines, [a.id,b.id,c.id]);
  assert.deepEqual(contents(inv, box), [a,b,c]);
  assert.equal(shop.refund(s, inv, 'momo', a), false);
  assert.equal(shop.consume(s, inv, b, true), false);
  assert.equal(unpack(s, inv, box, a, 'jo'), false);
  assert.ok(unpack(s, inv, box, b, 'ceinture'));
  assert.equal(unpack(s, inv, box, b), false);
  assert.ok(inv.drop(1,2));
  assert.equal(unpack(s, inv, box, a), false);
  [s, inv] = resume(s);
  assert.equal(unpack(s, inv, box, a), false);
  box = inv.object(box.id);
  assert.match(box.place, /^sol\//);
  assert.deepEqual(contents(inv, box).map(o=>o.id), [a.id,c.id]);
  inv.hold(box);
  assert.ok(unpack(s, inv, box, inv.object(c.id)));
  assert.equal(inv.at('main').id,c.id);
  assert.equal(box.place,'ceinture');
  assert.ok(unpack(s, inv, box, inv.object(a.id), 'ceinture'));
  assert.equal(isParcel(box),false);
  assert.equal(box.kind,'board');
  assert.equal(box.ticket,undefined);
  assert.equal(shop.refund(s, inv, 'momo',box),false);
  [s, inv] = resume(s);
  assert.ok(inv.carried(inv.object(box.id)));
  for (const id of [a.id,b.id,c.id,box.id]) assert.equal(inv.kit.items.filter(o => o.id === id).length, 1);
  assert.equal(s.wallet.entries.length,2);
});

test('Un retour partiel laisse le carton. Le dernier reprend celui de la bonne commande seulement', () => {
  const [s, inv] = start();
  const a = shop.selectItem(inv,'momo','soap'), b = shop.selectItem(inv,'momo','soda');
  assert.ok(shop.checkout(s,inv,'momo'));
  const box = inv.at('main');
  assert.ok(unpack(s,inv,box,a,'ceinture'));
  assert.ok(shop.refund(s,inv,'momo',a));
  assert.ok(unpack(s,inv,box,b,'ceinture'));
  assert.ok(inv.drop(1,2));
  assert.equal(shop.selectItem(inv,'momo','soap'), a);
  assert.ok(shop.checkout(s,inv,'momo'));
  const next = inv.at('main');
  assert.ok(unpack(s,inv,next,a,'ceinture'));
  assert.equal(shop.refund(s,inv,'momo',b), false);
  assert.deepEqual(shop.returnable(inv,'momo'),[a]);
  inv.hold(box);
  assert.ok(shop.refund(s,inv,'momo',b));
  assert.equal(box.place,'emballages');
  assert.ok(inv.carried(next));
  assert.ok(lay(s,inv,next.id,'cover'));
  assert.ok(adjust(s,inv,next.id,'release'));
  assert.equal(shop.refund(s,inv,'momo',a),false);
  assert.equal(s.wallet.cash,400);
});

test('Un ancien ticket complet reste remboursable sans créer de carton. Les outils restent hors vente', () => {
  const [s, inv] = start();
  const item = inv.add('item/old','soap','main','Savon');
  const ticket = inv.add('ticket/old','paper','ceinture','Momo');
  item.ticket = ticket.id;
  ticket.lines = [item.id];
  assert.ok(post(s,{id:ticket.id,kind:'purchase',amount:200}));
  assert.ok(shop.refund(s,inv,'momo',item));
  assert.equal(s.wallet.cash,500);
  const measure = shop.selectItem(inv,'dede','measure');
  assert.ok(shop.checkout(s,inv,'dede'));
  assert.ok(unpack(s,inv,inv.at('main'),measure));
  assert.equal(shop.refund(s,inv,'dede',measure),false);
  assert.equal(inv.at('main'),measure);
  assert.equal(s.wallet.cash,300);
});

test('Colis de Jo · inspection avant remise, sans don ni consommation, transfert unique à l’ouverture', () => {
  let [s, inv] = start();
  s.scene = 'walk';
  signContract(s,inv);
  attachBadge(s,inv);
  assert.ok(clockIn(s,inv));
  s.facts.closet = true;
  s.jobs.jo = 'offered';
  assert.ok(shop.acceptJo(s));
  assert.ok(shop.collectParcel(s,inv));
  const box = inv.at('main'), goods = contents(inv,box);
  assert.deepEqual(goods.map(o => o.kind),['beer','beer','smokes']);
  assert.ok(goods.every(o => o.owner === 'jo'));
  assert.equal(unpack(s,inv,box,goods[0]),false);
  assert.equal(shop.giveBeer(s,inv),false);
  assert.equal(shop.refund(s,inv,'momo',goods[0]),false);
  [s, inv] = resume(s);
  assert.deepEqual(contents(inv,inv.at('main')),goods);
  assert.ok(shop.handParcel(s,inv));
  assert.equal(dueJo(s),800);
  assert.ok(shop.returnMoney(s,800));
  assert.ok(shop.reveal(s,inv));
  assert.equal(shop.reveal(s,inv),false);
  [s,inv] = resume(s);
  assert.equal(inv.object('parcel').kind,'board');
  assert.equal(inv.object('parcel').place,'joBox');
  assert.equal(inv.kit.items.filter(o => o.owner === 'jo').length,3);
  assert.ok(goods.every(o => inv.object(o.id).place === 'jo'));
  assert.equal(s.facts.beerId, undefined);
  assert.equal(s.wallet.cash,500);
});
