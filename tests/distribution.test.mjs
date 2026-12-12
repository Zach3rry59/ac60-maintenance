import {stepWithTools} from './site-tools.mjs';
import {prepareLocks} from '../scripts/test-equipment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {newQ2,protectQ2,manipulateQ2,discrepancies,suppliesU1} from '../public/modules/ac60-q2.js';
import {AC60DiagnosticModel as circuit} from '../public/modules/ac60-electrical.js';

const isolate=['begin','stop','secure-load','separate','lock-electric','separate-air','lock-air','vent','check-air','identify','prove-before','vat','prove-after'];
const restore=['clear','air-return','release-load','unlock','return'];
test('Q2 · montage, quatre fils, clip, magasin et caractéristiques',()=>{
  const q=newQ2(),doIt=(op,arg,tool,ref)=>manipulateQ2(q,op,arg,tool,ref).ok;
  assert.equal(doIt('holder','','hand'),false);assert.equal(doIt('terminal','3','hand'),false);
  for(const p of ['1','2','3','4']){assert.ok(doIt('terminal',p,'driver'));assert.ok(doIt('terminal',p,'pliers'));}
  assert.equal(doIt('holder','','hand'),false);assert.ok(doIt('latch','','driver'));
  assert.ok(doIt('holder','','hand'));assert.equal(q.mounted,false);assert.ok(doIt('holder','','hand','holder'));
  assert.ok(doIt('latch','','driver'));assert.ok(doIt('fuse','0','hand','2 A aM'));assert.ok(doIt('fuse','1','hand','1 A aM'));assert.ok(doIt('handle','','hand'));
  for(const [id,p] of [['106','3'],['107','1'],['119','2'],['120','4']]){
    assert.ok(doIt('lead',id,'pliers'));assert.ok(doIt('terminal',p,'pliers'));assert.ok(doIt('terminal',p,'driver'));
  }
  assert.ok(suppliesU1(q));protectQ2(q);assert.ok(!q.blown.some(Boolean));assert.match(discrepancies(q).join(' '),/Calibre/);
});
test('Q2 · essai en défaut, fusion conditionnée par le montage et conservation après reprise',()=>{
  let f=createFactory();f.configure(1,{scenario:'q2',goal:1,limit:1});
  let m=f.machines[0],q=m.sim.state.q2;
  prepareLocks(f);
  for(const id of isolate){
    const step=stepWithTools(f,m,id);
    assert.ok(step.ok,id);
    assert.doesNotMatch(step.message,/zone KM3/);
  }
  assert.equal(f.measure(m,'Ω','Q2_IN','Q2_OUT').status,'open');
  const op=(op,arg,tool,part)=>f.physical(m,op,arg,tool,part);
  op('handle','','hand');op('fuse','1','hand');
  f.inventory.pocket(f.inventory.fuses().find(o=>!o.used&&o.ref==='1 A aM').id);
  op('fuse','1','hand','1 A aM');op('handle','','hand');
  for(const p of ['4','1']){op('terminal',p,'driver');op('terminal',p,'pliers');}
  op('terminal','4','pliers');op('terminal','4','driver');
  assert.equal(q.positions['107'],'4');assert.equal(q.positions['120'],'');
  f.finishWork(m);for(const id of restore)assert.ok(stepWithTools(f,m,id).ok,id);
  assert.equal(q.blown[1],true);assert.equal(circuit.measure(m.sim.state,'VAC','Q2_IN','Q2_OUT').value,400);
  assert.match(f.test(m),/sans mouvement/);f.advance(.1);
  const saved=JSON.parse(JSON.stringify(f.snapshot()));f.destroy();f=createFactory({saved});m=f.machines[0];q=m.sim.state.q2;
  assert.equal(q.blown[1],true);assert.equal(q.positions['107'],'4');f.retry(m);
  prepareLocks(f);
  for(const id of isolate){
    const step=stepWithTools(f,m,id);
    assert.ok(step.ok,id);
    assert.doesNotMatch(step.message,/zone KM3/);
  }
  op('terminal','4','driver');op('terminal','4','pliers');op('terminal','1','pliers');op('terminal','1','driver');
  op('lead','120','pliers');op('terminal','4','pliers');op('terminal','4','driver');
  assert.equal(f.measure(m,'Ω','Q2_IN','Q2_OUT').status,'open');
  op('handle','','hand');op('fuse','1','hand');
  f.inventory.pocket(f.inventory.fuses().find(o=>!o.used&&o.ref==='1 A aM').id);
  op('fuse','1','hand','1 A aM');op('handle','','hand');
  f.finishWork(m);for(const id of restore)assert.ok(stepWithTools(f,m,id).ok,id);
  assert.equal(m.sim.dispatch('reset'),true);assert.match(f.test(m),/Essai en cours/);
  for(let i=0;i<400;i++)f.advance(.1);
  assert.equal(f.shift.closed,1);assert.equal(f.shift.reports[0].history.filter(e=>e.kind==='protection').length,1);f.destroy();
});