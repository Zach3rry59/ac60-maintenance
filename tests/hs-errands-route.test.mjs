import {attachBadge} from '../public/modules/hs-personal.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, equipment, signContract, clockIn} from '../public/modules/hs-state.js';
import {errandStep, errandReply, errandGoal, acceptJo, stockErrands, tickErrands, inspectCabinet,
  collectParcel, handParcel, recoverErrand, shopFrame, syncShops, takeWrap} from '../public/modules/hs-errands-state.js';
import {post} from '../public/modules/hs-wallet.js';
import {looseObjects, approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {streetWorld} from '../public/modules/hs-street.js';

function setup() {
  const s = newGame(), inv = equipment(s);
  stockErrands(s, inv);
  s.scene = 'walk';
  s.zone = 'plant';
  signContract(s, inv);
  assert.ok(attachBadge(s, inv));
  assert.ok(clockIn(s, inv));
  inv.stow();
  s.line.passed = 1;
  tickErrands(s, inv);
  return [s, inv];
}
function resume(state) {
  const s = structuredClone(state), inv = equipment(s);
  stockErrands(s, inv);
  tickErrands(s, inv);
  return [s, inv];
}

test('Jo · annonce unique, placard, report, accord puis retrait, chute, reprise et remise', () => {
  let [s, inv] = setup();
  const targets = {parcel:{},momoYard:{}};
  s.pinned = 'jo';
  assert.equal(errandStep(s, inv).target,'cupboard');
  assert.match(errandReply(s, inv, 'dede'),/accord à Jo/);
  syncShops(s, inv, targets);
  assert.match(targets.parcel.label,/Demander/);
  assert.ok(inspectCabinet(s));
  assert.equal(inspectCabinet(s),false);
  assert.equal(errandStep(s, inv).target,'jo');
  assert.equal(collectParcel(s, inv),false);
  s.jobs.jo = 'later';
  [s, inv] = resume(s);
  assert.equal(s.messages.filter(m=>m.from==='Jo').length,1);
  assert.equal(errandStep(s, inv).target,'jo');
  assert.ok(acceptJo(s));
  assert.equal(errandStep(s, inv).target,'exit');
  s.zone = 'street';
  assert.match(errandGoal(s, inv, 'jo')[1],/Dédé/);
  assert.match(errandReply(s, inv, 'dede'),/relais/);
  syncShops(s, inv, targets);
  assert.match(targets.parcel.label,/12 €/);
  assert.equal(errandStep(s, inv).target,'parcel');
  assert.equal(shopFrame(s, inv).joParcel,true);
  assert.ok(collectParcel(s, inv));
  assert.equal(errandStep(s, inv).target,'door');
  assert.equal(shopFrame(s, inv).joParcel,false);
  const world = structuredClone(streetWorld);
  const pose = {x:-13,y:1.62,z:-8,yaw:Math.PI,pitch:0};
  assert.ok(looseObjects(inv, s.zone, world).drop(pose,false));
  const position = inv.object('parcel').ground;
  [s, inv] = resume(s);
  assert.deepEqual(inv.object('parcel').ground, position);
  const again = structuredClone(streetWorld);
  looseObjects(inv, s.zone, again);
  const target = again.targets.find(t=>t.id===errandStep(s, inv).target);
  assert.equal(target.item.id,'parcel');
  const route = approach(again, pose, target);
  assert.ok(route);
  for (let n=0;n<200 && route(.08);n++);
  assert.equal(fpsAim(pose, again), target);
  inv.hold(target.item);
  assert.equal(collectParcel(s, inv),false);
  assert.equal(recoverErrand(s, inv, 'jo'),false);
  s.zone = 'plant';
  assert.equal(errandStep(s, inv).target,'jo');
  assert.ok(handParcel(s, inv));
  assert.equal(s.wallet.entries.filter(e=>e.kind==='parcel').length,1);
  assert.equal(s.wallet.cash,800);
});

test('Jo · pas de débit sans argent ou en charge et secours du seul carton déjà payé', () => {
  const [s, inv] = setup();
  inspectCabinet(s);
  acceptJo(s);
  s.zone = 'street';
  post(s, {id:'deposit',kind:'deposit',amount:1500});
  assert.equal(errandStep(s, inv).available,false);
  assert.match(errandReply(s, inv, 'dede'),/même demain/);
  assert.equal(collectParcel(s, inv),false);
  post(s, {id:'withdraw',kind:'withdraw',amount:700});
  s.line.hands = ['one'];
  assert.equal(collectParcel(s, inv),false);
  s.line.hands = [];
  assert.ok(collectParcel(s, inv));
  const parcel = inv.object('parcel');
  inv.move(parcel, 'établi/0');
  assert.equal(errandStep(s, inv).target,'dedeCounter');
  assert.ok(recoverErrand(s, inv, 'jo'));
  assert.equal(inv.at('main'),parcel);
  assert.equal(inv.kit.items.filter(o=>o.id==='parcel').length,1);
  assert.equal(s.wallet.cash,0);
});

test('La fourniture du quai reste gratuite, indépendante du relais et du placard', () => {
  const [s, inv] = setup();
  s.line.wraps = 1;
  inv.hold(inv.object('document/1'));
  assert.equal(takeWrap(s, inv),false);
  assert.equal(s.line.wraps,1);
  inv.stow();
  const item = takeWrap(s, inv);
  assert.equal(item.kind,'board');
  assert.equal(inv.at('main'),item);
  assert.notEqual(item.id,'parcel');
  assert.equal(inv.object('parcel').place,'dede');
  assert.equal(s.wallet.cash,0);
  assert.equal(s.line.wraps,0);
  assert.equal(takeWrap(s, inv),false);
});
