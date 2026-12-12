import {prepareLocks} from '../scripts/test-equipment.mjs';
import {stepWithTools} from './site-tools.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {kmLeads} from '../public/modules/ac60-contactors.js';
import {createFactory,equipment,operatorLocation} from '../public/modules/ac60-factory.js';

const isolate=['begin','stop','secure-load','separate','lock-electric','separate-air','lock-air','vent','check-air','identify','prove-before','vat','prove-after'];
const restore=['clear','air-return','release-load','unlock','return'];
const advance=(f,secs)=>{for(let i=0;i<secs*10;i++)f.advance(.1);};
function seeded(...values){let idx=0;return ()=>values[idx++]??.1;}
test('Dix postes indépendants, ordres simultanés, café et reprise après fermeture',()=>{
  let f=createFactory({rng:seeded(.65,.94,.01,.28,.98)});
  assert.throws(()=>f.configure(0));assert.throws(()=>f.configure(11));f.configure(10);
  let m=f.machines[6];assert.equal(m.sim.hiddenFaults().length,1);assert.equal(new Set(f.machines.map(x=>x.operator)).size,10);
  assert.equal(f.machines[0].order,null);
  advance(f,115);assert.equal(operatorLocation(m),'Au café');assert.ok(f.machines.filter(x=>x.order).length>=3);
  assert.equal(f.events.filter(e=>e.machine===7&&e.kind==='café').length,1);
  const old=m.order.id, snapshot=f.snapshot();f.destroy();f=createFactory({saved:snapshot});
  assert.equal(f.machines[6].order.id,old);assert.equal(operatorLocation(f.machines[6]),'Au café');
  f.configure(1);const age=f.snapshot().machines[6].order.age;advance(f,2);f.configure(10);assert.equal(f.machines[6].order.age,age);
  f.read();assert.equal(f.unread,0);f.destroy();
});
for(const [i,p] of equipment.entries())test('Diagnostic et remise en service · '+p.name,()=>{
  const f=createFactory({rng:seeded(0,(i+.1)/equipment.length)});
  f.configure(1);const m=f.machines[0];assert.deepEqual(m.sim.hiddenFaults(),[p.id]);
  assert.match(f.work(m,p.id),/verrouillée/);
  assert.equal(f.measure(m,'Ω',p.a,p.b).status,'unsafe');
  prepareLocks(f);
  for(const id of isolate)assert.equal(stepWithTools(f,m,id).ok,true,id);
  assert.equal(f.measure(m,'Ω',p.a,p.b).status,'open');
  if(p.id==='q2-fuse'){
    for(const [op,arg] of [['handle',''],['fuse','1'],['fuse','1'],['handle','']]){
      if(op==='fuse'&&!m.sim.state.q2.fuses[arg])f.inventory.pocket(f.inventory.fuses().find(o=>!o.used&&o.ref==='1 A aM').id);
      f.physical(m,op,arg,'hand','1 A aM');
    }
    f.finishWork(m);
  }else if(['up-coil','down-coil'].includes(p.id)){
    const id=p.id==='up-coil'?'KM3':'KM4';
    const act=(op,arg,tool,spare)=>f.physical(m,op,arg,tool,spare,id);
    for(const lead of kmLeads[id]){
      act('terminal',lead.pin,'driver');act('terminal',lead.pin,'pliers');
    }
    act('latch','','driver');act('holder','','hand');act('bin','','hand');
    act('holder','','hand','24 DC');act('latch','','driver');
    for(const lead of kmLeads[id]){
      act('lead',lead.id,'pliers');act('terminal',lead.pin,'pliers');act('terminal',lead.pin,'driver');
    }
    f.finishWork(m);
  }else for(let n=0;n<(p.type==='fuse'?6:12);n++)f.work(m,p.id);
  assert.equal(m.safety.state.repaired,true);assert.deepEqual(m.sim.hiddenFaults(),[]);
  for(const id of restore)assert.equal(stepWithTools(f,m,id).ok,true,id);
  m.sim.dispatch('reset');assert.match(f.test(m),/Essai en cours/);
  advance(f,22);assert.equal(m.total,1);assert.equal(m.order,null);f.destroy();
});
test('Plusieurs pièces doivent être remontées avant de libérer le même poste',()=>{
  const f=createFactory({rng:seeded(0,.99,0,0,0)});f.configure(2,{goal:1,limit:3});advance(f,84);const m=f.machines[0];
  const other=f.machines[1].sim;prepareLocks(f);
  for(const id of isolate)stepWithTools(f,m,id);
  const ids=m.sim.hiddenFaults();assert.equal(ids.length,3);
  for(const [idx,id] of ids.entries()){
    for(let n=0;n<12;n++)f.work(m,id);
    assert.equal(m.safety.state.repaired,idx===2);assert.equal(other.state.power,true);
  }
  f.destroy();
});
