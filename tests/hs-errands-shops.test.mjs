import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, equipment, signContract, clockIn, sleep, morning} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {post, summary} from '../public/modules/hs-wallet.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {streetWorld, buildStreet} from '../public/modules/hs-street.js';
import {animateShops} from '../public/modules/hs-street-shops.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {storeLoad} from '../public/modules/hs-delivery.js';
import * as e from '../public/modules/hs-errands-state.js';
import {unpack} from '../public/modules/hs-parcel-state.js';

function resume(state) {
  const s = structuredClone(state), inv = equipment(s);
  e.stockErrands(s, inv);
  return [s, inv];
}
function player() {
  const [s, inv] = resume(newGame());
  s.scene = 'walk';
  signContract(s, inv);
  attachBadge(s, inv);
  assert.ok(clockIn(s, inv));
  return [s, inv];
}
function tomorrow(s, inv) {
  assert.ok(sleep(s));
  assert.ok(morning(s));
  assert.ok(clockIn(s, inv));
}

test('Chez Momo · 4 achats, quota, 2 retraits, reliquat payé et nouvelle livraison à la journée', () => {
  let [s, inv] = player();
  assert.equal(e.reserveMomo(s), false);
  assert.ok(post(s, {id:'paye',kind:'wage',amount:1300}));
  const ids = [];
  for (let n=0;n<4;n++) {
    const ticket = e.reserveMomo(s);
    assert.equal(ticket.amount,50);
    ids.push(...ticket.pallets);
  }
  assert.equal(new Set(ids).size,4);
  [s, inv] = resume(s);
  assert.equal(e.leftAtMomo(s),0);
  assert.equal(e.reserveMomo(s),false);
  assert.equal(e.reserveMomo(s,-1),false);
  assert.equal(s.wallet.cash,1100);
  assert.equal(summary(s).purchases,200);
  assert.deepEqual(s.line.momo,ids);
  inv.hold(inv.object('document/1'));
  assert.match(e.pickupMomo(s, inv),/Range/);
  assert.equal(s.line.hands.length,0);
  inv.stow();
  e.pickupMomo(s, inv);
  assert.deepEqual(s.line.hands,ids.slice(0,2));
  e.pickupMomo(s, inv);
  storeLoad(s,()=>true);
  tomorrow(s, inv);
  [s, inv] = resume(s);
  assert.equal(e.leftAtMomo(s),4);
  assert.equal(e.reserveMomo(s,5),false);
  const extra = e.reserveMomo(s,4).pallets;
  assert.equal(e.leftAtMomo(s),0);
  assert.equal(new Set([...extra,...ids]).size,8);
  e.pickupMomo(s, inv);
  assert.deepEqual(s.line.hands,ids.slice(2));
  assert.deepEqual(s.line.momo,extra);
  assert.equal(s.wallet.cash,900);
  assert.ok(inv.kit.items.every(o=>!ids.includes(o.id) && !extra.includes(o.id)));
});

test('Les cibles du quartier sont atteignables depuis la rue et les piles bougent avec leur ticket', () => {
  const [s, inv] = player();
  const world = structuredClone(streetWorld);
  const parts = Object.fromEntries(makeModel(buildStreet).parts.map(p=>[p.name,p]));
  const targets = Object.fromEntries(world.targets.map(t=>[t.id,t]));
  e.syncShops(s, inv, targets);
  const pose = {x:.7,y:1.62,z:-4.4,yaw:Math.PI,pitch:0};
  for (const id of ['parcel','door','momoCounter','momoYard','door']) {
    const route = approach(world,pose,targets[id]);
    assert.ok(route,id);
    for (let i=0;i<500 && route(.08);i++);
    assert.equal(fpsAim(pose,world)?.id,id);
  }
  const visible = prefix => Object.keys(parts).filter(k=>k.startsWith(prefix)&&parts[k].visible).length;
  animateShops(parts,e.shopFrame(s, inv));
  assert.equal(visible('hsMomoSale'),4);
  assert.equal(visible('hsMomoPaid'),0);
  post(s, {id:'paye',kind:'wage',amount:500});
  e.reserveMomo(s,3);
  animateShops(parts,e.shopFrame(s, inv));
  assert.equal(visible('hsMomoSale'),1);
  assert.equal(visible('hsMomoPaid'),3);
  e.pickupMomo(s, inv);
  animateShops(parts,e.shopFrame(s, inv));
  assert.equal(visible('hsMomoPaid'),1);
});

test('Bernard · vin, pain, clopes, refus puis report du même sac sans double pourboire', () => {
  let [s, inv] = player();
  assert.equal(e.hasWine(s, inv),false);
  for (const [kind,minute,tip] of [['bottle',431,200],['bread',445,100],['smokes',459,100]]) {
    s.minute = minute-1;
    e.tickErrands(s, inv);
    const prev = s.messages.length;
    s.minute++;
    e.tickErrands(s, inv);
    e.tickErrands(s, inv);
    assert.equal(s.messages.length,prev+1);
    assert.equal(s.bernardOrder.kind,kind);
    assert.ok(e.acceptBernard(s));
    assert.equal(e.errandStep(s, inv).target,'momoCounter');
    assert.ok(e.takeBottle(s, inv));
    assert.equal(inv.at('main').kind,kind);
    [s, inv] = resume(s);
    assert.ok(e.handBottle(s, inv));
    assert.equal(e.hasWine(s, inv),true);
    assert.equal(e.handBottle(s, inv),false);
    assert.equal(e.offerBernard(s, inv),false);
    assert.equal(summary(s).bonus,tip);
    assert.equal(summary(s).wage,0);
    tomorrow(s, inv);
  }
  assert.ok(e.offerBernard(s, inv));
  s.jobs.bernard = 'declined';
  assert.equal(e.takeBottle(s, inv),false);
  assert.equal(e.offerBernard(s, inv),false);
  tomorrow(s, inv);
  assert.ok(e.offerBernard(s, inv));
  assert.ok(e.acceptBernard(s));
  const order = s.bernardOrder;
  assert.ok(e.takeBottle(s, inv));
  tomorrow(s, inv);
  assert.equal(e.offerBernard(s, inv),false);
  [s, inv] = resume(s);
  assert.equal(s.bernardOrder.id,order.id);
  assert.ok(e.handBottle(s, inv));
  assert.equal(e.offerBernard(s, inv),false);
  assert.equal(s.wallet.cash,500);
});

test('Relire deux fois la promesse historique de 3 € conserve son montant et son sac', () => {
  let [s, inv] = player();
  s.jobs.bernard = 'accepted';
  [s, inv] = resume(s);
  assert.equal(s.bernardOrder.tip,300);
  const snapshot = structuredClone(s);
  [s, inv] = resume(s);
  assert.deepEqual(s,snapshot);
  assert.ok(e.takeBottle(s, inv));
  assert.ok(e.handBottle(s, inv));
  assert.equal(s.wallet.cash,300);
  assert.equal(e.handBottle(s, inv),false);
});

test('Une seule bière par jour, même exemplaire laissé à Jo, aucune nouvelle consommation à la reprise', () => {
  let [s, inv] = player();
  post(s,{id:'paye',kind:'wage',amount:500});
  const first = e.selectItem(inv,'momo','beer');
  const second = e.selectItem(inv,'momo','beer');
  assert.ok(e.checkout(s,inv,'momo'));
  assert.ok(unpack(s,inv,inv.at('main'),first,'ceinture'));
  assert.ok(unpack(s,inv,inv.at('main'),second));
  assert.equal(e.consume(s,inv,second,true),false);
  s.line.joLoad = ['in/1/1'];
  assert.match(e.giveBeer(s,inv),/finit de poser/);
  assert.equal(second.place,'jo');
  assert.equal(s.facts.beerId,second.id);
  assert.equal(e.refund(s,inv,'momo',second),false);
  inv.hold(first);
  [s, inv] = resume(s);
  assert.match(e.giveBeer(s,inv),/déjà/);
  assert.equal(inv.at('main').id,first.id);
  assert.equal(s.wallet.cash,250);
  assert.equal(inv.object(second.id).place,'jo');
});

test('Une propriété de l’entreprise ne passe ni chez Momo ni à la consigne', () => {
  const [s, inv] = player();
  post(s,{id:'paye',kind:'wage',amount:500});
  const box = e.selectItem(inv,'momo','board');
  e.checkout(s,inv,'momo');
  assert.ok(unpack(s,inv,inv.at('main'),box));
  box.owner = 'company';
  const empty = inv.add('companyCan','can','ceinture','Matériel en prêt');
  empty.owner = 'company';
  for (const o of [box, empty, inv.object('document/2'), inv.object('bucket'), inv.object('broom')]) {
    inv.hold(o);
    assert.equal(e.refund(s,inv,'momo',o),false);
    assert.equal(e.insert(s,inv,o),false);
    assert.equal(inv.at('main'),o);
  }
  assert.equal(s.recycler.pending,0);
  assert.equal(s.wallet.cash,400);
});
