import {checkFuse} from './hs-gestures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {createIntervention} from '../public/modules/hs-intervention.js';
import {placeTool,heldTool} from '../public/modules/hs-toolkit.js';
import {discrepancies} from '../public/modules/ac60-q2.js';

function setup(s=newGame()){
  const inv=equipment(s),plant=createPlant({s,inv,notify(){},work(){},speak(){},save(){}});
  const h=createIntervention(s);
  function fit(pin){return plant.terminal('terminal',pin,heldTool(h)?.kind)?.ok;}
  return {s,plant,h,fit,inv};
}

test('Q2 · un fil garé ou une vis libre survit à la reprise sans réparer A ni changer B',()=>{
  let t=setup();
  t.plant.isolateA(true);
  Object.assign(t.h,{locked:true,authorized:true,proof:2,loan:true,blown:true});
  for(const item of t.h.kit)if(item.place==='casier 004')item.place='coffret';
  assert.ok(t.plant.damageA(true));
  assert.ok(placeTool(t.h,'driver','main'));
  assert.ok(!t.fit('3'),'porte fermée');
  assert.ok(t.plant.cabinets.set('A',true));
  t.s.cabinets.A.progress=1;
  assert.ok(t.fit('3'));
  assert.ok(placeTool(t.h,'pliers','main'));
  assert.ok(!t.fit('1'),'vis encore serrée');
  assert.ok(t.fit('3'));
  assert.equal(t.plant.machines.A.q2.positions['106'],'');
  t=setup(structuredClone(t.s));
  const q=t.plant.machines.A.q2;
  assert.equal(q.positions['106'],'');
  assert.equal(q.tight['3'],false);
  assert.equal(q.blown[1],true);
  assert.equal(heldTool(t.h).id,'A004/pliers');
  assert.ok(!t.plant.cartridge('pull'),'pince en main');
  assert.ok(!t.plant.cartridge('shut'));
  assert.ok(t.plant.terminal('lead','106','pliers')?.ok);
  assert.ok(t.fit('3'));
  assert.ok(!t.plant.cartridge('shut'));
  assert.ok(placeTool(t.h,'driver','main'));
  assert.ok(t.fit('3'));
  checkFuse(t.s,t.plant);
  for(const step of ['pull','remove'])assert.ok(t.plant.cartridge(step));
  assert.ok(t.inv.pickup('magasin/secours'));
  for(const step of ['insert','shut'])assert.ok(t.plant.cartridge(step));
  assert.deepEqual(discrepancies(q),[]);
  assert.deepEqual(discrepancies(t.plant.machines.B.q2),[]);
});
