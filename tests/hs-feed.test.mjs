import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {lineGoal} from '../public/modules/hs-delivery.js';
import {placeTool} from '../public/modules/hs-toolkit.js';

function setup(s=newFreeGame()){
  const inv=equipment(s),noop=()=>{};
  const plant=createPlant({s,inv,notify:noop,speak:noop,work:noop,save:noop});
  const run=n=>{for(let i=0;i<n*10;i++)plant.tick(.1);};
  function check(id,connected,closed,power=connected&&closed){
    for(const m of [plant.machines[id],s.machines[id].state]){
      assert.deepEqual([m.supplyConnected,m.q1Closed,m.power],[connected,closed,power],id);
      if(!power)assert.ok(!m.controlPowered&&!m.armed&&!m.running&&!m.drivePowered);
    }
  }
  return {s,plant,check,run,goal:()=>lineGoal(s,inv)?.id,resume:()=>setup(structuredClone(s))};
}
for(const id of ['A','B']){
  test(id+' · fiche et poignée indépendantes même après reprise, manœuvrer une seule machine en marche',()=>{
    let t=setup();
    const other=id==='A'?'B':'A';
    const plug=()=>{
      t.plant.use('plug'+id);
      if(id==='A'&&!t.s.line.connected&&t.s.line.plug){t.plant.use('socketA');t.run(1);}
    };
    const isolate=on=>assert.ok(t.plant['isolate'+id](on));
    t.plant.use('startA');
    assert.ok(t.s.line.runA&&t.s.line.runB);
    plug();t.check(id,false,true);
    assert.ok(!t.s.line['run'+id]&&t.s.line['run'+other]);
    isolate(true);t.check(id,false,false);
    t=t.resume();t.check(id,false,false);t.check(other,true,true);
    isolate(false);t.check(id,false,true);
    isolate(true);plug();t.check(id,true,false);
    t=t.resume();t.check(id,true,false);
    isolate(false);t.check(id,true,true);
    assert.ok(!t.plant.machines[id].armed&&!t.s.line['run'+id]);
    t.plant.use('reset'+id);
    assert.ok(t.plant.machines[id].armed&&!t.s.line['run'+id]);
    assert.ok(t.s.line['run'+other]);
    t.check(other,true,true);
  });
  test(id+' · la fiche retirée ne laisse aucune phase fictive sur l’entrée de Q2',()=>{
    const t=setup();
    t.plant.use('plug'+id);
    t.s.cabinets[id].open=true;t.s.cabinets[id].progress=1;
    assert.ok(placeTool(t.s.safety,'pliers','main'));
    const result=t.plant.service(id,'Q2','3','cut');
    assert.ok(result.ok&&!result.live);
    const r=t.resume();
    r.check(id,false,true);
    assert.ok(r.plant.machines[id].service['Q2:3'].cut);
  });
}
test('R14 · retrait de B conservé, y compris si le dernier snapshot électrique date d’avant le retrait',()=>{
  let t=setup();
  t.plant.use('startA');
  delete t.s.line.connectedB;t.s.line.isolatedB=true;
  t=t.resume();t.check('B',false,true);
  assert.ok(t.s.line.runA&&!t.s.line.runB&&!t.s.line.isolatedB);
  assert.equal(t.goal(),'plugB');
  t.plant.isolateB(true);
  t=t.resume();t.check('B',false,false);
  t.plant.use('plugB');t.check('B',true,false);
  assert.equal(t.goal(),'cutB');
});
for(const open of ['plugB','cutB']){
  test('Intervention déléguée · '+open+' reste en position et la remise à disposition ne redémarre rien',()=>{
    let t=setup();
    t.s.line.issues=[];t.s.line.plan={day:t.s.day,kind:'q2',hash:9};
    t.run(.1);t.plant.use('startB');t.plant.use('plugB');t.plant.use('serviceB');
    assert.equal(t.s.line.issues.at(-1).phase,'service');
    t.check('B',true,true,false);
    t.plant.isolateB(true);t.plant.isolateB(false);
    t.plant.use('plugB');t.plant.use('plugB');
    t.check('B',true,true,false);
    if(open==='cutB')t.plant.isolateB(true);
    else t.plant.use('plugB');
    t=t.resume();t.run(13);
    assert.equal(t.s.line.issues.at(-1).phase,'return');
    assert.equal(t.goal(),'serviceB');
    t.plant.use('serviceB');
    assert.equal(t.s.line.issues.at(-1).phase,'done');
    assert.equal(t.goal(),open);
    t.check('B',open==='cutB',open==='plugB');t.check('A',true,true);
    if(open==='cutB')t.plant.isolateB(false);
    else t.plant.use('plugB');
    t.check('B',true,true);
    assert.ok(!t.plant.machines.B.armed&&!t.s.line.runB);
  });
}
