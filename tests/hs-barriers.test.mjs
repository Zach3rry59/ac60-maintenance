import test from 'node:test';
import assert from 'node:assert/strict';
import {makeModel} from '../public/modules/ac60-machine.js';
import {energyGrip} from '../public/modules/hs-energy.js';
import {barrierSigns, buildBarriers, animateBarriers} from '../public/modules/hs-barriers.js';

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

test('Poste A · commandes, verrou, étiquette et manomètre lisent la partie sans la modifier', () => {
  const p = setup(), s = {safety:{}};
  animateBarriers(p,s);
  assert.ok(!p.hsSafeVAT&&!p.hsSafeProof&&!p.hsSafeSockets);
  const restraint=p.hsSafeRestraint.shift;
  s.safety.restraint=true;animateBarriers(p,s);
  assert.notDeepEqual(p.hsSafeRestraint.shift,restraint);
  assert.ok(!barrierSigns().some(s=>s.text.includes('VAT')));
  const initialPressure=p.hsSafeNeedle.matrix;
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
  assert.notDeepEqual(p.hsSafeNeedle.matrix,initialPressure);
  for (const part of [p.hsSafeLock,p.hsSafeAirLock,p.hsSafeTag]) assert.ok(part.visible);
  assert.deepEqual(s,snapshot);
  const restored = setup();
  animateBarriers(restored,snapshot);
  for (const [name,part] of Object.entries(restored)) {
    assert.equal(part.visible,p[name].visible);
    assert.deepEqual(part.matrix,p[name].matrix);
  }
});

test('Chaque cadenas garde son propre œillet quand la pose est interrompue',()=>{
  const p=setup(), h={loan:true,kit:[{id:'A004/power',place:'coupure A'},{id:'A004/air',place:'main'}]};
  animateBarriers(p,{safety:h});
  assert.ok(p.hsSafeLock.visible&&!p.hsSafeAirLock.visible);
  h.kit[1].place='air A';
  animateBarriers(p,{safety:structuredClone(h)});
  assert.ok(p.hsSafeLock.visible&&p.hsSafeAirLock.visible);
});

test('Poste A · la platine indique une coupure ou une fiche déformée sans révéler le fusible', () => {
  const p = setup(), s = {safety:{}};
  assert.ok(!p.hsSafeQ2&&!p.hsSafeBlown&&!barrierSigns().some(s=>s.text.includes('Q2')));
  const visible = () => ['Bent','BentPin','Shock'].map(k => p['hsSafe'+k].visible);
  animateBarriers(p,s);
  assert.deepEqual(visible(),[false,false,false]);
  p.plugA = {shift:[.03,.099,.01]};
  s.safety.bent=true;
  animateBarriers(p,s);
  assert.deepEqual(visible(),[true,true,false]);
  assert.deepEqual(p.hsSafeBentPin.shift,p.plugA.shift);
  s.safety.blown=true;
  s.safety.alert={kind:'shock'};
  for (const dt of [.01,.23,.49]) {
    animateBarriers(p,structuredClone(s),null,{dt});
    assert.deepEqual(visible(),[true,true,true]);
  }
  animateBarriers(p,{safety:{alert:{kind:'other'}}});
  assert.deepEqual(visible(),[false,false,false]);
});

test('Q1 de B · geste, anse et trousse 004 restent sur le bon poste à la reprise',()=>{
  const p=setup(), h={separated:true,bows:{powerB:true},kit:[]};
  const s={line:{isolatedA:false,isolatedB:true},safety:h};
  animateBarriers(p,s);
  assert.equal(p.hsSafePower.turn,0);
  assert.equal(p.hsSafePowerB.turn,1);
  assert.ok(p.hsSafeEyepowerB.shift[1]<p.hsSafeEyepower.shift[1]);
  energyGrip.set(h,{powerB:.45});
  animateBarriers(p,s);
  assert.equal(p.hsSafePowerB.turn,.45);
  assert.equal(p.hsSafePower.turn,0);
  energyGrip.delete(h);
  for(const id of ['power','tag','keys'])h.kit.push({id:'A004/'+id,place:id==='keys'?'serrure B':'coupure B'});
  animateBarriers(p,structuredClone(s));
  for(const part of ['Lock','Tag','Keys']){
    assert.ok(p['hsSafe'+part+'B'].visible);
    assert.ok(!p['hsSafe'+part].visible);
  }
  assert.ok(p.hsSafeHook.visible&&!p.hsSafeHookB.visible&&!p.hsSafeAirLock.visible);
  assert.equal(p.hsSafePowerB.turn,1);
});
