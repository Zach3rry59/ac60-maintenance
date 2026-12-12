import test from 'node:test';
import assert from 'node:assert/strict';
import {makeModel} from '../public/modules/ac60-machine.js';
import {barrierInventory, barrierSigns, buildBarriers, animateBarriers} from '../public/modules/hs-barriers.js';

function setup() {
  const {parts} = makeModel(buildBarriers);
  const p = Object.fromEntries(parts.map(part => [part.name, part]));
  assert.equal(parts.length, Object.keys(p).length);
  for (const part of parts) {
    assert.ok(part.name.startsWith('hsSafe') && part.vertices.length && part.vertices.every(Number.isFinite));
  }
  for (const sign of barrierSigns()) {
    assert.ok(sign.p.every(Number.isFinite));
    if (sign.visibleGroup) assert.ok(p[sign.visibleGroup]);
  }
  return p;
}

test('Poste A · un seul coffret, un repère par plot et une pancarte unique', () => {
  const p = setup(), s = {safety:{loan:false,posts:[false,false]}};
  const visible = names => names.split(' ').map(key => p['hsSafe'+key].visible);
  animateBarriers(p,s);
  assert.deepEqual(visible('CaseRack CaseA Target0 Target1 Chain'), [true,false,false,false,false]);
  Object.assign(s.safety, {loan:true,posts:[true,false]});
  animateBarriers(p,s);
  assert.deepEqual(visible('CaseRack CaseA Post0 Target0 Post1 Target1 Chain'),[false,true,true,false,false,true,false]);
  s.safety.posts[1] = true;
  s.safety.notice = 'chain';
  animateBarriers(p,s);
  assert.deepEqual(visible('Chain ChainSign MachineSign'),[true,true,false]);
  s.safety.notice = 'machine';
  animateBarriers(p,structuredClone(s));
  assert.deepEqual(visible('Chain ChainSign MachineSign'),[true,false,true]);
  Object.assign(s.safety, {posts:[false,false],notice:null,loan:false});
  animateBarriers(p,s);
  assert.deepEqual(visible('CaseRack CaseA Post0 Post1 Chain ChainSign MachineSign'),[true,false,false,false,false,false,false]);
});

test('Poste A · commandes, verrou, étiquette, contrôle et pointes lisent la partie sans la modifier', () => {
  const p = setup(), s = {safety:{}};
  animateBarriers(p,s);
  assert.equal(p.hsSafeVAT.visible,false);
  assert.equal(p.hsSafeProof.visible,false);
  assert.equal(p.hsSafeLock.visible,false);
  assert.equal(p.hsSafeTag.visible,false);
  const initial = p.hsSafePower.matrix;
  const air = p.hsSafeAir.matrix;
  s.safety.separated = true;
  animateBarriers(p,s,null,{dt:.02});
  assert.notDeepEqual(p.hsSafePower.matrix,initial);
  assert.deepEqual(p.hsSafeAir.matrix,air);
  const partial = p.hsSafePower.matrix;
  Object.assign(s.safety,{air:true,locked:true,tagged:true,proof:1,tested:true});
  const snapshot = structuredClone(s);
  animateBarriers(p,s,null,{dt:.02,reduced:true});
  assert.notDeepEqual(p.hsSafePower.matrix,partial);
  assert.notDeepEqual(p.hsSafeAir.matrix,air);
  for (const part of [p.hsSafeVAT,p.hsSafeProof,p.hsSafeLock,p.hsSafeTag]) assert.ok(part.visible);
  assert.deepEqual(s,snapshot);
  const restored = setup();
  animateBarriers(restored,snapshot);
  for (const [name,part] of Object.entries(restored)) {
    assert.equal(part.visible,p[name].visible);
    assert.deepEqual(part.matrix,p[name].matrix);
  }
});

test('Le VAT du prêt reste une instance unique, à la main puis aux plots puis rangé', () => {
  const personal = {id:'item/3',kind:'board'};
  const tester = {id:'A004/tester',kind:'vat',place:'main'};
  const s = {safety:{loan:true,proof:1,tested:false,kit:[tester]}};
  const inv = {at:()=>personal,kit:{items:[personal]}};
  const view = barrierInventory(s,inv);
  const p = setup();
  animateBarriers(p,s);
  assert.equal(view.at('main'),tester);
  assert.equal(p.hsSafeVAT.visible,false);
  s.safety.tested = true;
  animateBarriers(p,s);
  assert.equal(view.at('main'),undefined);
  assert.equal(p.hsSafeVAT.visible,true);
  s.safety.proof = 2;
  tester.place = 'coffret';
  animateBarriers(p,s);
  assert.equal(view.at('main'),personal);
  assert.equal(p.hsSafeVAT.visible,false);
  assert.deepEqual(inv.kit.items,[personal]);
});

test('Poste A · l’état de Q2, la fiche et la coupure de l’équipe survivent à la reprise', () => {
  const p = setup(), s = {safety:{}};
  const visible = () => ['Q2','Blown','Bent','BentPin','Shock'].map(k => p['hsSafe'+k].visible);
  animateBarriers(p,s);
  assert.deepEqual(visible(),[true,false,false,false,false]);
  p.plugA = {shift:[.03,.099,.01]};
  s.safety.bent=true;
  animateBarriers(p,s);
  assert.deepEqual(visible(),[true,false,true,true,false]);
  assert.deepEqual(p.hsSafeBentPin.shift,p.plugA.shift);
  s.safety.blown=true;
  s.safety.alert={kind:'shock'};
  for (const dt of [.01,.23,.49]) {
    animateBarriers(p,structuredClone(s),null,{dt});
    assert.deepEqual(visible(),[false,true,true,true,true]);
  }
  animateBarriers(p,{safety:{alert:{kind:'other'}}});
  assert.deepEqual(visible(),[true,false,false,false,false]);
});
