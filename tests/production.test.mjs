import {stepWithTools} from './site-tools.mjs';
import {prepareLocks} from '../scripts/test-equipment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {kmIssues} from '../public/modules/ac60-contactors.js';
import {discrepancies} from '../public/modules/ac60-q2.js';

const advance=(f,n)=>{for(let i=0;i<n*10;i++)f.advance(.1);};
for(const command of ['stop','estop','estop-right','estop-left','power']){
  test('Arrêt volontaire indépendant et persistant · '+command,()=>{
    let f=createFactory({rng:()=>.99});
    f.configure(3,{limit:1,goal:1});
    let [station,other]=f.machines;
    assert.deepEqual(kmIssues(station.sim.state.reverser),[]);
    assert.deepEqual(discrepancies(station.sim.state.q2),[]);
    advance(f,1);
    assert.ok(station.sim.state.running);
    assert.ok(station.sim.dispatch(command));
    const observe=()=>[station.sim.state.height,station.sim.state.position,station.sim.state.dogExtension];
    const pose=observe();
    if(command!=='stop'){
      assert.ok(station.sim.dispatch(command));
      assert.ok(station.sim.dispatch('reset'));
    }
    const before=other.sim.state.height;
    advance(f,1);
    assert.notEqual(other.sim.state.height,before);
    const save=JSON.parse(JSON.stringify(f.snapshot()));f.destroy();
    f=createFactory({saved:save});station=f.machines[0];
    advance(f,4);assert.deepEqual(observe(),pose);assert.ok(!station.sim.state.running);
    assert.ok(station.sim.dispatch('cycle'));advance(f,.5);
    assert.notDeepEqual(observe(),pose);f.destroy();
  });
}
test('Un dépannage Q2 conserve la borne desserrée sur le contacteur voisin du même rail',()=>{
  const f=createFactory({rng:()=>0});f.configure(2,{scenario:'q2',limit:1});
  const [m,neighbor]=f.machines;
  prepareLocks(f);
  for(const key of 'begin stop secure-load separate lock-electric separate-air lock-air vent check-air identify prove-before vat prove-after'.split(' '))assert.ok(stepWithTools(f,m,key).ok);
  f.physical(m,'terminal','21','driver','','KM3');
  f.physical(m,'handle','','hand','','Q2');
  const again=createFactory({saved:structuredClone(f.snapshot())});
  assert.equal(again.machines[0].sim.state.reverser.KM3.tight['21'],false);
  assert.equal(again.machines[0].sim.state.q2.blown[1],true);
  assert.deepEqual(neighbor.sim.state.q2.blown,[false,false]);
  f.destroy();again.destroy();
});
