import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment,work} from '../public/modules/hs-state.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {createCoupler,cableEnd} from '../public/modules/hs-coupler.js';
import {fpsProjection} from '../public/modules/ac60-fps-renderer.js';

function setup(s=newFreeGame()){
  const l=s.line;
  const opts={s,inv:equipment(s),notify(){},save(){},sound(){},speak(){},work:id=>work(s,id)};
  const safety=intervention({...opts,plant:()=>plant});
  const plant=createPlant({...opts,canUse:safety.canUse,warn:safety.warn});
  const use=(...ids)=>ids.forEach(id=>{if(!safety.use(id))plant.use(id);});
  const run=(n=11)=>{while(n--)plant.tick(.1,null);};
  return {s,l,plant,use,run,again:()=>setup(structuredClone(s))};
}
test('Débrancher A, recharger, remettre la fiche et réarmer ne redémarre jamais A',()=>{
  let t=setup();
  t.use('startA','plugA');
  assert.equal(t.l.runA,false);assert.equal(t.l.runB,true);
  assert.equal(t.plant.machines.A.power,false);
  assert.equal(t.plant.machines.B.power,true);
  assert.ok(!t.l.isolatedA&&!t.s.safety.separated);
  assert.equal(t.plant.unplugA(),false);
  t=t.again();t.run();
  assert.ok(!t.l.connected&&!t.l.plug&&!t.plant.machines.A.power);
  t.use('plugA');t.run();t=t.again();
  assert.equal(t.l.plug,.48);
  t.use('socketA');t.run();
  assert.ok(t.l.connected&&t.plant.machines.A.power&&!t.plant.machines.A.armed);
  t.use('resetA');assert.ok(t.plant.machines.A.armed&&!t.l.runA);
  t.use('startA');assert.ok(t.l.runA);
  assert.equal(t.plant.unplugA(),true);
  assert.ok(!t.l.connected&&!t.plant.machines.A.power&&!t.l.runA);
});
test('La fiche ne manœuvre jamais le sectionneur, même si Jo la retire',()=>{
  const t=setup();
  t.use('cutA');assert.ok(t.l.isolatedA);
  assert.ok(t.plant.unplugA());
  t.use('plugA','socketA');t.run();
  assert.ok(t.l.connected&&t.l.isolatedA&&!t.plant.machines.A.power);
});
test('Chute lors du retrait de la prise, même pile et même pénalité après reprise',()=>{
  let t=setup();
  t.l.stock.push('a','b');t.use('soloA');
  for(let n=0;n<800&&t.l.stackA.length<2;n++)t.run(1);
  assert.equal(t.l.stackA.length,2);
  t.use('plugA');t=t.again();t.run(16);
  assert.deepEqual(t.l.fallen.slice().sort(),['a','b']);
  assert.equal(t.l.drops,1);assert.match(t.s.today.diagnosis.note,/chute/);
});
test('Souris · annulation, retrait, raté puis glissé précis sur la vraie embase',()=>{
  const t=setup(),world=t.plant.world;
  const {project}=fpsProjection({x:-5.2,y:1.62,z:-.65,yaw:-.03,pitch:-.42},1280,720);
  const elements={},host={ownerDocument:{createElement:()=>({dataset:{},style:{},setPointerCapture(){}})},append(b){elements[b.dataset.cab]=b;}};
  const gesture=createCoupler({host,s:t.s,world,project,reach:t=>!t.hidden,notify(){},use:b=>t.use(b.id)});
  const b=elements.plugA;
  function pointer(p){
    const {x,y}=project(p);return {clientX:x,clientY:y,pointerId:1,button:0};
  }
  gesture.draw();
  const top=pointer(cableEnd(t.l)),bottom={...top,clientY:top.clientY+120};
  b.onpointerdown(top);b.onpointermove(bottom);
  assert.ok(cableEnd(t.l)[1]<1.1);assert.ok(t.l.connected);
  assert.ok(gesture.cancel());assert.equal(cableEnd(t.l)[1],1.24);
  b.onpointerdown(top);b.onpointerup(bottom);
  assert.ok(!t.l.connected&&!t.plant.machines.A.power);
  const start=pointer(cableEnd(t.l)),goal=pointer(world.targets.find(target=>target.id==='socketA').p);
  b.onpointerdown(start);b.onpointerup({...goal,clientX:goal.clientX+180});t.run();
  assert.ok(!t.l.plug&&!t.l.connected);
  b.onpointerdown(start);b.onpointerup(goal);t.run();
  assert.ok(t.l.connected&&t.plant.machines.A.power&&!t.l.runA);
});
