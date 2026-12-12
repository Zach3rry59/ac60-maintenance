import {padlocks,release} from './hs-gestures.mjs';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newGame, equipment, key, settingsKey, loadGame, saveGame, signContract, clockIn,
  advanceTime, inService, work, workGoal, finish, collect, sleep, morning, numberOf
} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {requestTruck} from '../public/modules/hs-delivery.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {nextTarget} from '../public/modules/hs-encounters.js';
import {summary} from '../public/modules/hs-wallet.js';

// Seule la persistance du navigateur est remplacée. Chaque reprise passe par le
// sérialiseur de la carrière et reconstitue la ceinture à partir des objets lus.
function storage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map();
  const local = {
    getItem: k => data.get(k) ?? null,
    setItem: (k, value) => data.set(k, String(value))
  };
  Object.defineProperty(globalThis, 'localStorage', {value: local, configurable: true});
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return local;
}
function resume(s) {
  assert.ok(saveGame(s));
  const copy = loadGame();
  assert.ok(copy);
  return [copy, equipment(copy)];
}
function start() {
  const s = newGame(), inv = equipment(s);
  s.scene = 'walk';
  s.seed = 41;
  assert.ok(signContract(s, inv, 'Alex'));
  assert.equal(clockIn(s, inv), false);
  assert.ok(attachBadge(s, inv));
  assert.ok(clockIn(s, inv));
  return [s, inv];
}

test('Embauche · différer, signer après 17 h, garder le contrat et le badge attaché', t => {
  storage(t);
  let s = newGame(), inv = equipment(s);
  assert.equal(s.minute, 400);
  assert.equal(sleep(s), false);
  s.scene = 'walk';
  assert.equal(clockIn(s, inv), false);
  assert.equal(work(s, 'first'), false);
  assert.ok(sleep(s));
  assert.ok(morning(s));
  assert.equal(s.contract, null);
  s.minute = 1021;
  assert.ok(signContract(s, inv, 'Camille'));
  assert.ok(attachBadge(s, inv));
  assert.equal(clockIn(s, inv), false);
  assert.equal(inv.move(inv.object('badge'), 'sol/0'), false);
  assert.ok(sleep(s));
  [s, inv] = resume(s);
  assert.ok(morning(s));
  assert.equal(signContract(s, inv, 'Autre'), false);
  assert.deepEqual([s.contract.day, s.contract.rate, s.contract.name], [2, 500, 'Camille']);
  assert.equal(s.messages.length, 1);
  assert.equal(inv.kit.items.filter(o => o.kind === 'badge').length, 1);
  assert.equal(inv.object('badge').place, 'tenue');
  assert.equal(attachBadge(s, inv), false);
  assert.equal(inv.hold(inv.object('badge')), false);
  assert.ok(clockIn(s, inv));
  assert.equal(s.minute, 420);
  assert.equal(clockIn(s, inv), false);
  assert.ok(finish(s));
  assert.deepEqual(s.envelopes, []);
  assert.equal(collect(s, 3), false);
  assert.equal(s.wallet.cash, 0);
});

test('Horloge · une minute en deux secondes, aucune avance durant les interruptions', () => {
  const [s] = start();
  for (const dt of [0, -1, 0.6, 60, NaN, Infinity, undefined]) {
    assert.equal(advanceTime(s, dt), '');
    assert.equal(s.minute, 420);
  }
  for (let i = 0; i < 4; i++) advanceTime(s, 0.5);
  assert.equal(s.minute, 421);
  s.minute = 1019.75;
  for (const scene of ['pause', 'inspection', 'conversation', 'recap']) {
    s.scene = scene;
    assert.equal(advanceTime(s, 0.5), '');
    assert.equal(s.minute, 1019.75);
    assert.equal(s.shift, 'active');
  }
  s.scene = 'walk';
  assert.equal(advanceTime(s, 0.5), 'closed');
  assert.equal(s.minute, 1020);
  assert.deepEqual(s.envelopes, []);
  s.minute = 1379.75;
  advanceTime(s, 0.5);
  advanceTime(s, 0.5);
  assert.equal(s.minute, 1380);
  assert.equal(s.day, 1);
  assert.equal(morning(s), false);
});

test('Fin de service · annonce unique à 16 h 30 et arrêt sans déplacement à 17 h', t => {
  storage(t);
  let [s, inv] = start();
  s.minute = 989.75;
  s.zone = 'plant';
  s.pose = {x: 2, z: 3, yaw: 1.5};
  assert.equal(sleep(s), false);
  assert.equal(advanceTime(s, 0.5), 'soon');
  [s, inv] = resume(s);
  assert.equal(advanceTime(s, 0.5), '');
  s.minute = 1019.75;
  s.line.running = true;
  assert.ok(work(s, 'first'));
  assert.equal(advanceTime(s, 0.5), 'closed');
  assert.equal(s.line.running, false);
  assert.equal(s.zone, 'plant');
  assert.deepEqual(s.pose, {x: 2, z: 3, yaw: 1.5});
  assert.equal(inService(s), false);
  assert.equal(work(s, 'second'), false);
  assert.equal(finish(s), false);
  assert.equal(clockIn(s, inv), false);
  assert.equal(advanceTime(s, 0.5), '');
  assert.equal(s.envelopes.length, 1);
  assert.equal(s.wallet.cash, 0);
  assert.match(workGoal(s, inv)[1], /enveloppe/i);
  s.zone = 'street';
  assert.ok(sleep(s));
  assert.ok(morning(s));
  s.minute = 989.75;
  assert.ok(clockIn(s, inv));
  assert.equal(s.minute, 989.75);
  assert.equal(advanceTime(s, 0.5), 'soon');
});

test('Nuit · même palette, même bon, même arrêt et un seul réveil après reprise du bilan', t => {
  storage(t);
  let [s, inv] = start();
  const first = s.line.deliveries[0].ids[0];
  assert.ok(work(s, 'store/'+first));
  s.facts.dressed = true;
  s.today.units = 1;
  const line = s.line;
  line.connected = line.incident = true;
  line.stage = 'production';
  line.load.push(line.deliveries[0].ids.shift());
  line.units = 1;
  s.machines = {A: {state: {estop: true}}};
  assert.ok(sleep(s));
  assert.equal(sleep(s), false);
  [s, inv] = resume(s);
  assert.equal(s.scene, 'recap');
  assert.equal(s.day, 1);
  assert.equal(s.today.units, 1);
  assert.match(workGoal(s, inv)[1], /bilan/i);
  assert.equal(advanceTime(s, 0.5), '');
  assert.ok(morning(s));
  assert.equal(morning(s), false);
  [s, inv] = resume(s);
  assert.deepEqual([s.day, s.minute, s.zone, s.shift, s.earned], [2, 400, 'street', 'off', false]);
  assert.deepEqual(s.today, {units: 0, shipped: 0});
  assert.ok(clockIn(s, inv));
  assert.equal(numberOf(s), '000001');
  const {arrived, deliveries, plan, ...preserved} = line;
  const {arrived:now, deliveries:today, plan:next, ...reloaded} = s.line;
  assert.deepEqual(reloaded, preserved);
  assert.equal(now, arrived+1);
  assert.equal(next.day, plan.day+1);
  assert.deepEqual(today[0], deliveries[0]);
  assert.equal(today[1].ids.length, 4);
  assert.equal(s.line.load[0], first);
  assert.equal(s.machines.A.state.estop, true);
  assert.equal(s.line.running, false);
  assert.equal(work(s, 'store/'+first), false);
  assert.equal(s.earned, false);
});

test('Paie · tarif signé, plusieurs gestes, enveloppe oubliée puis double retrait refusé', t => {
  storage(t);
  let [s, inv] = start();
  // Une ancienne carrière peut avoir conservé un autre tarif.
  s.contract.rate = 3150;
  assert.ok(work(s, 'first'));
  assert.equal(work(s, 'first'), false);
  assert.ok(work(s, 'second'));
  assert.equal(collect(s, 1), false);
  assert.ok(finish(s));
  assert.equal(s.envelopes.length, 1);
  assert.equal(s.envelopes[0].amount, 3150);
  assert.ok(sleep(s));
  assert.ok(morning(s));
  [s, inv] = resume(s);
  assert.ok(clockIn(s, inv));
  assert.ok(work(s, 'third'));
  assert.ok(finish(s));
  assert.equal(s.envelopes.length, 2);
  assert.equal(s.wallet.cash, 0);
  assert.ok(collect(s, 1));
  [s, inv] = resume(s);
  assert.equal(collect(s, 1), false);
  assert.ok(collect(s, 2));
  assert.equal(collect(s, 2), false);
  assert.equal(collect(s, 3), false);
  [s] = resume(s);
  assert.deepEqual(s.envelopes.map(e => e.paidOn), [2, 2]);
  assert.equal(summary(s, 1).wage, 0);
  assert.equal(summary(s, 2).wage, 6300);
  assert.equal(s.wallet.cash, 6300);
  assert.equal(s.wallet.entries.length, 2);
});

test('Nouvelle commande · le départ libère la suite sans recréer de stock au pointage', t => {
  storage(t);
  const first = readyLot();
  let {s, inv} = first;
  requestTruck(s);
  first.tick(6);
  first.use('ticket', 'sign', 'hanger', 'startB');
  first.tick(15);
  assert.equal(s.line.stage, 'gone');
  assert.equal(numberOf(s), '000002');
  assert.equal(s.today.shipped, 1);
  const stored = s.line.stock.slice();
  assert.equal(stored.length, 2);
  s.zone = 'street';
  assert.ok(sleep(s));
  [s, inv] = resume(s);
  assert.ok(morning(s));
  assert.equal(numberOf(s), '000002');
  assert.ok(clockIn(s, inv));
  assert.deepEqual(s.line.stock, stored);
  assert.equal(s.line.deliveries.length, 1);
  assert.equal(s.line.deliveries[0].ids.length, 4);
  assert.equal(s.line.shipped, 1);
  assert.equal(s.line.units, 0);
  assert.equal(s.line.running, false);
  assert.equal(s.line.incident, true);
  assert.equal(clockIn(s, inv), false);
  assert.equal(numberOf(s), '000002');
  assert.ok(work(s, 'order/2/place/1'));
  assert.ok(finish(s));
  assert.ok(collect(s, 1));
  assert.ok(collect(s, 2));
  assert.equal(s.wallet.cash, 1200);
});

test('Sauvegarde · isoler la carrière et signaler un refus de stockage', t => {
  const local = storage(t);
  const [s] = start();
  local.setItem(settingsKey, '{"large":true}');
  local.setItem(key, 'invalide');
  assert.equal(loadGame(), null);
  local.setItem(key, JSON.stringify({...s, version: 999}));
  assert.equal(loadGame(), null);
  assert.ok(saveGame(s));
  assert.equal(local.getItem(settingsKey), '{"large":true}');
  local.setItem = () => { throw new Error('Quota dépassé'); };
  assert.ok(finish(s));
  assert.equal(saveGame(s), false);
  assert.equal(loadGame().shift, 'active');
});

function production(s, inv) {
  const options = {s, inv, work: id => work(s, id), save() {}, notify() {}, speak() {}, sound() {}};
  const safety = intervention({...options, plant: () => plant});
  const plant = createPlant({...options, canUse:safety.canUse});
  const use = (...ids) => ids.forEach(id => { if (!safety.use(id)) plant.use(id); });
  const pose = {x: -4.61, y: 1.62, z: -.46, yaw: .13, pitch: -.23};
  function tick(seconds) {
    for (let frame = 0; frame < seconds * 20; frame++) plant.tick(.05, pose);
  }
  return {use, tick,safety};
}

function readyLot() {
  const [s, inv] = start();
  s.zone = 'plant';
  s.facts.dressed = true;
  const {use, tick, safety} = production(s, inv);
  tick(55);
  assert.equal(s.line.stock.length, 4);
  assert.equal(s.earned, false);
  use('jo', 'markerLeft', 'markerRight', 'chainA', 'restraintA', 'cutA', 'airCutA', 'purgeA');
  padlocks(s,safety);use('plateA');
  assert.ok(placeTool(s.safety,'tester','main'));
  const check={tool:'tester',mode:'self',station:'A',ok:true};
  assert.ok(safety.measurement(check));
  Object.assign(s.cabinets.A,{open:true,progress:1});
  assert.ok(safety.measurement({...check,mode:'probe',component:'Q2',expected:true,zero:true}));
  assert.ok(safety.measurement(check));stowTool(s.safety);
  Object.assign(s.cabinets.A,{open:false,progress:0});
  use('plugA','socketA');
  tick(1);
  assert.ok(s.line.connected && !s.machines.A.state.power);
  use('plateA');release(s,safety);use('chainA','case004');
  assert.ok(s.safety.complete && !s.safety.loan);
  use('resetA');
  tick(6.5);
  use('estopA', 'resetA', 'startA', 'lastB');
  tick(110);
  assert.equal(s.line.stage, 'ready');
  return {s, inv, use, tick};
}

test('Après un arrêt du quai, le guidage suit le bon puis la pancarte avant la reprise B', () => {
  const {s, inv, use, tick} = readyLot();
  assert.equal(nextTarget(s, inv), 'sylvie');
  requestTruck(s);
  tick(6);
  use('estopB', 'estopB', 'resetB');
  assert.equal(s.line.pausedB, true);
  for (const id of ['ticket', 'sign', 'hanger', 'startB']) {
    assert.equal(nextTarget(s, inv), id);
    assert.equal(s.line.running, false);
    use(id);
  }
  assert.equal(s.line.stage, 'loading');
  assert.equal(s.line.running, true);
});

test('Le pointage de la commande suivante conserve les deux S4 et la demande de reprise B', t => {
  storage(t);
  const first = readyLot();
  requestTruck(first.s);
  first.tick(6);
  first.use('ticket', 'sign', 'hanger', 'startB');
  first.tick(15);
  assert.equal(first.s.line.stage, 'gone');
  first.use('estopA', 'estopB');
  assert.ok(finish(first.s));
  first.s.zone = 'street';
  assert.ok(sleep(first.s));
  const [s, inv] = resume(first.s);
  assert.ok(morning(s));
  s.zone = 'plant';
  assert.ok(clockIn(s, inv));
  assert.equal(s.line.order, 2);
  const {use, tick} = production(s, inv);
  for (const id of ['A', 'B']) {
    assert.equal(s.machines[id].state.estop, true);
    assert.equal(s.machines[id].state.armed, false);
  }
  use('resetA', 'resetB', 'startA', 'startB');
  assert.equal(s.line.running, false);
  use('estopA', 'resetA', 'estopB', 'resetB');
  tick(55);
  assert.equal(s.line.running, false);
  assert.equal(s.line.stock.length, 6);
  assert.ok(s.line.skew);
  assert.equal(nextTarget(s, inv), 'skew');
  use('skew');
  assert.equal(s.line.pausedB, true);
  assert.equal(nextTarget(s, inv), 'startB');
  use('startB', 'startA', 'lastB');
  tick(110);
  assert.deepEqual(s.line.output, [['in/1/3', 'in/1/4']]);
  assert.deepEqual(s.line.stock, ['in/2/1', 'in/2/2', 'in/2/3', 'in/2/4']);
  assert.equal(s.line.stage, 'ready');
  assert.equal(s.line.shipped, 1);
});
