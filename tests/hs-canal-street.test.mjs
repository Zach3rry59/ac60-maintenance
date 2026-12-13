import test from 'node:test';
import assert from 'node:assert/strict';
import {canalWorld,buildCanal,canalActors,animateCanal,syncCanal} from '../public/modules/hs-canal-street.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim,walkFps} from '../public/modules/ac60-fps-controls.js';
import {animateActors} from '../public/modules/hs-actors.js';

test('Le Canal · la même marche relie le lit, les commerces et les trois usines des deux rives',()=>{
  const world=structuredClone(canalWorld),pose={...world.spawn};
  syncCanal(world,{canal:{home:{radio:true,sofa:true}}});
  for(const id of ['ines','bus','verrerie','epicerie','brasserie','logis','table004','bed','radio','froid','quincaillerie','ines','bed']){
    const t=world.targets.find(o=>o.id===id);
    assert.ok(t&&!t.hidden,id);
    const route=approach(world,pose,t);
    assert.ok(route,id);
    for(let i=0;i<620&&route(.05);i++);
    assert.equal(fpsAim(pose,world)?.id,id);
  }
  for(const x of [-6,0,6,10.7]){
    const p={x,y:1.62,z:3};
    walkFps(p,0,-6.5,world);
    if([0,10.7].includes(x))assert.ok(p.z< -3,x);
    else assert.ok(p.z>1.91,x);
  }
});

test('Le Canal · personnages, péniche, courant et achats visibles dans la maison du 17',()=>{
  const world=structuredClone(canalWorld),pose={...world.spawn};
  const model=makeModel(buildCanal),parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
  assert.equal(model.parts.length,Object.keys(parts).length);
  for(const p of model.parts)assert.ok(p.vertices.every(Number.isFinite),p.name);
  for(const purchased of [false,true]){
    const f={t:purchased?1.32:0,canal:{home:{lamp:purchased,radio:purchased,sofa:purchased}}};
    syncCanal(world,f);animateCanal(parts,f,pose);
    animateActors(parts,f,canalActors(f,pose));
    for(const n of ['lamp','radio','sofa'])assert.equal(parts['home17'+n].visible,purchased);
    assert.equal(world.targets.find(t=>t.id==='radio').hidden,!purchased);
    assert.equal(world.solids.find(t=>t.id==='canape17').walkThrough,!purchased);
  }
  assert.notEqual(parts.canalBarge.shift[1],0);
  assert.notEqual(parts.canalRipples0.shift[0],0);
});
