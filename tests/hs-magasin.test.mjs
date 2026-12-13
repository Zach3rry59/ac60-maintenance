import test from 'node:test';
import assert from 'node:assert/strict';
import {nextTarget} from '../public/modules/hs-encounters.js';
import {intervention, installSafety} from '../public/modules/hs-intervention.js';
import {newGame, newFreeGame, workGoal, equipment, signContract, clockIn, sleep, morning} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {porterStep} from '../public/modules/hs-porter.js';
import {stockErrands, tickErrands, supplyMission, errandStep, inspectCabinet, collectParcel,
  handParcel, returnMoney, reveal} from '../public/modules/hs-errands-state.js';
import {contents, putFuseAway} from '../public/modules/hs-parcel-state.js';

const callbacks = {say(){}, sound(){}, notify(){}, checkpoint(){}};
function resume(input) {
  const s = JSON.parse(JSON.stringify(input));
  const inv = equipment(s);
  stockErrands(s, inv);
  return [s,inv];
}
function start() {
  const [s,inv] = resume(newGame());
  s.zone = 'plant';
  s.scene = 'walk';
  signContract(s,inv);
  attachBadge(s,inv);
  clockIn(s,inv);
  s.facts.dressed = true;
  return [s,inv];
}
function unload(s,inv) {
  for (let n = 0; n < 800 && !supplyMission(s); n++) {
    porterStep(s,.1,callbacks);
    tickErrands(s,inv);
  }
  assert.equal(s.line.stock.length,4);
  assert.equal(supplyMission(s),true);
}

test('Camion du matin, aveu de Jo, vraie avance et un seul colis à retirer', () => {
  let [s,inv] = start();
  tickErrands(s,inv);
  assert.equal(s.jobs.jo,'off');
  unload(s,inv);
  assert.equal(s.pinned,'jo');
  assert.match(s.messages.at(-1).text,/fusibles/);
  assert.equal(errandStep(s,inv).target,'cupboard');
  assert.match(inspectCabinet(s),/mangé le dernier hier soir/);
  assert.equal(errandStep(s,inv).target,'exit');
  [s,inv] = resume(s);
  assert.equal(inspectCabinet(s),false);
  assert.equal(s.wallet.cash,2000);
  s.zone = 'street';
  assert.equal(errandStep(s,inv).target,'parcel');
  assert.equal(collectParcel(s,inv),true);
  assert.equal(collectParcel(s,inv),false);
  assert.equal(s.wallet.cash,800);
  assert.equal(errandStep(s,inv).target,'door');
  assert.deepEqual(contents(inv,inv.at('main')).map(o=>o.kind).sort(),['beer','beer','fuse','fuse','smokes']);
  assert.equal(putFuseAway(s,inv,inv.at('main'),inv.object('parcel/fuse1')),false);
});

test('Le rayon conserve la première cartouche à la reprise puis les deux exemplaires au prochain service', () => {
  let [s,inv] = start();
  inspectCabinet(s); // visite libre avant le déchargement
  unload(s,inv);
  assert.match(inspectCabinet(s),/mangé/);
  s.zone = 'street';
  collectParcel(s,inv);
  s.zone = 'plant';
  const carton = inv.object('parcel');
  assert.equal(errandStep(s,inv).target,'cupboard');
  assert.equal(handParcel(s,inv),false);
  assert.equal(putFuseAway(s,inv,carton,inv.object('parcel/can1')),false);
  assert.equal(putFuseAway(s,inv,carton,inv.object('parcel/fuse2')),true);
  assert.equal(putFuseAway(s,inv,carton,inv.object('parcel/fuse2')),false);
  assert.ok(!s.facts.fusesStored);
  inv.move(carton,'bin');
  assert.equal(putFuseAway(s,inv,carton,inv.object('parcel/fuse1')),false);
  assert.equal(errandStep(s,inv).target,'exit');
  [s,inv] = resume(s);
  assert.equal(inv.object('parcel/fuse2').place,'closet');
  inv.hold(inv.object('parcel'));
  assert.match(errandStep(s,inv).hint,/dernier fusible/);
  assert.equal(putFuseAway(s,inv,inv.at('main'),inv.object('parcel/fuse1')),true);
  assert.equal(s.facts.fusesStored,1);
  assert.equal(s.earned,true);
  assert.equal(errandStep(s,inv).target,'jo');
  assert.ok(handParcel(s,inv));
  assert.equal(supplyMission(s),false);
  assert.equal(s.pinned,'work');
  assert.ok(returnMoney(s,800));
  assert.ok(reveal(s,inv));
  s.zone = 'street';
  assert.ok(sleep(s));
  assert.ok(morning(s));
  [s,inv] = resume(s);
  clockIn(s,inv);
  tickErrands(s,inv);
  assert.equal(s.day,2);
  assert.equal(s.facts.fusesStored,1);
  assert.deepEqual(inv.kit.items.filter(o=>o.kind==='fuse'&&o.id.startsWith('parcel/')).map(o=>o.place),['closet','closet']);
  for (const id of ['can1','can2','pack']) assert.equal(inv.object('parcel/'+id).place,'jo');
});

test('Le guidage et le téléphone suivent le magasin puis la trousse, même si Jo part au café', () => {
  let [s,inv] = start();
  unload(s,inv);
  s.pinned = 'work';
  assert.equal(nextTarget(s,inv),'cupboard');
  assert.match(workGoal(s,inv)[0],/fusibles/);
  inspectCabinet(s);
  s.zone = 'street';
  assert.equal(nextTarget(s,inv),'parcel');
  assert.ok(collectParcel(s,inv));
  s.zone = 'plant';
  assert.equal(nextTarget(s,inv),'cupboard');
  for(const id of ['parcel/fuse1','parcel/fuse2'])
    assert.ok(putFuseAway(s,inv,inv.object('parcel'),inv.object(id)));
  assert.equal(nextTarget(s,inv),'jo');
  assert.ok(handParcel(s,inv));
  [s,inv]=resume(s);
  s.life={jo:{task:'coffee'}};
  const action=intervention({s,inv,sound(){},speak(){},notify(){},save(){}});
  const world={targets:[],solids:[]};
  const sync=installSafety(world,s);
  const borrow=world.targets.find(t=>t.id==='borrow004');
  assert.equal(nextTarget(s,inv),'borrow004');
  assert.match(workGoal(s,inv)[1],/casier 004/);
  assert.equal(borrow.hidden,false);
  assert.ok(action.use(borrow.id));
  sync();
  assert.equal(borrow.hidden,true);
  assert.equal(nextTarget(s,inv),'markerLeft');
});

test('La carrière ne prête pas sa mission magasin au mode libre', () => {
  const [s,inv] = resume(newFreeGame());
  for (let n = 0; n < 800; n++) porterStep(s,.1,callbacks);
  tickErrands(s,inv);
  assert.equal(supplyMission(s),false);
  assert.equal(s.wallet.cash,0);
  assert.ok(!inv.object('parcel/fuse1'));
});
