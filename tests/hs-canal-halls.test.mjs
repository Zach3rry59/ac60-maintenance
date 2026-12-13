import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {installSafety} from '../public/modules/hs-intervention.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {animateActors} from '../public/modules/hs-actors.js';

function setup(site){
  const s=newFreeGame();
  if(site)s.canal={site};
  const noop=()=>{},inv=equipment(s);
  const plant=createPlant({s,inv,notify:noop,work:noop,speak:noop,sound:noop,save:noop});
  installSafety(plant.world,s);
  const parts=Object.fromEntries(makeModel(plant.assembly).parts.map(p=>[p.name,p]));
  return {plant,parts,world:plant.world};
}

for(const [site,name] of [['brasserie','Brasserie du Pont'],['verrerie','Verrerie du Canal'],['froid','Froid des Docks']]){
  test(name+' · vitrine, enseigne intérieure, procédé local et ligne AC60 accessible',()=>{
    const {plant,parts,world}=setup(site);
    assert.equal(plant.signs.filter(l=>l.text===name.toUpperCase()).length,2);
    assert.equal(plant.signs.some(l=>/Bernard|Sylvie|\bJo\b/i.test(l.text)),false);
    assert.deepEqual(plant.actors().map(a=>a.id),['residentCanalPorter']);
    const pose={...world.spawn},frame={t:1,dt:.05};
    plant.animate(parts,frame,pose);
    animateActors(parts,frame,plant.actors());
    assert.ok(parts.canalDisplay&&parts.canalProcess);
    assert.equal(!!parts.canalGlass?.glow,site==='verrerie');
    assert.equal(!!parts.canalFan0_1?.matrix,site==='froid');
    const target=id=>world.targets.find(t=>t.id===id);
    for(const id of ['sylvie','bernard','jo','bell','badge','clock','locker'])assert.ok(target(id).hidden,id);
    for(const id of ['cutA','doorA','cutB','doorB','site004','exit']){
      const route=approach(world,pose,target(id));
      assert.ok(route,id);
      for(let n=0;n<750&&route(.05);n++);
      assert.equal(fpsAim(pose,world)?.id,id);
    }
  });
}

test('Ateliers du tutoriel · la réception et les trois personnages sont conservés',()=>{
  const {plant,parts,world}=setup();
  assert.deepEqual(plant.actors().map(a=>a.id),['sylvie','bernard','jo']);
  assert.ok(!parts.canalDisplay&&!parts.canalProcess);
  assert.ok(!world.targets.find(t=>t.id==='locker').hidden);
});
