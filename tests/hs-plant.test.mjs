import test from 'node:test';
import assert from 'node:assert/strict';
import {requestTruck} from '../public/modules/hs-delivery.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {cargoPose,dockOccupied} from '../public/modules/hs-plant-line.js';
import {createInventory} from '../public/modules/ac60-inventory.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {makeModel} from '../public/modules/ac60-machine.js';

function fresh(order=1){
  return {order,shipped:order-1,units:0,stage:'idle',progress:0,plug:+(order>1),jo:0,incident:order>1,
    connected:order>1,running:false,stock:[order+'-1',order+'-2'],carrier:null,load:[],received:false};
}
function game(){
  const items=[['sign','sign','beam'],['document/1','book','rackA'],['document/2','book','rackB'],['badge','badge','desk']].map(([id,kind,place])=>({id,kind,place,ref:id}));
  return {zone:'plant',scene:'walk',shift:'active',contract:{},minute:480,facts:{dressed:true},today:{units:0,shipped:0},
    line:fresh(),messages:[],equipment:{kit:{items,issued:true,slots:['hand']}}};
}
const pose={x:-4.61,y:1.62,z:-.46,yaw:.13,pitch:-.23};
function start(s=game()){
  const inv=createInventory(s.equipment),words=[];
  const plant=createPlant({s,inv,notify:t=>words.push(t),speak:(id,t)=>words.push(t),save(){},work:id=>s.facts[id]=true});
  const use=(...keys)=>keys.forEach(k=>plant.use(k));
  function run(seconds,view=pose){
    for(let i=0;i<Math.round(seconds*20);i++){
      plant.tick(.05,view);
      const l=s.line;
      const holders=[...l.stock,...l.joLoad,...l.stackA,...l.fallen,l.inlet,l.inA,l.buffer,l.inB,...l.load,...l.output.flat(),...l.manifest.flat()].filter(Boolean);
      assert.deepEqual(holders.sort(),l.stage==='gone'?[]:[l.order+'-1',l.order+'-2']);
      const {positions}=cargoPose(l,{A:s.machines.A.state,B:s.machines.B.state});
      assert.deepEqual([...positions.keys()].sort(),holders);
      for(const p of positions.values())assert.ok([p.x,p.y,p.z,p.yaw].every(Number.isFinite));
    }
  }
  function produce(){
    use('plugA','socketA');run(1);use('resetA');run(6.5);use('estopA','resetA','startA');
  }
  return {plant,s,run,use,produce,inv,words,reload:()=>start(JSON.parse(JSON.stringify(s)))};
}

test('La cible du badge réagit à la signature avant le premier pointage',()=>{
  const s=game();s.shift='off';s.contract=null;
  const badge=s.equipment.kit.items.find(o=>o.id==='badge');badge.place='office';
  const {plant,inv}=start(s),target=plant.world.targets.find(t=>t.id==='badge');
  assert.equal(target.hidden,true);
  s.contract={};inv.move(badge,'desk');assert.equal(target.hidden,false);
  inv.hold(badge);assert.equal(target.hidden,true);
});

test('Prise de service, deux installations, commande de Jo et état de S4 restauré',()=>{
  let t=start();
  assert.equal(fpsAim(t.plant.world.spawn,t.plant.world).id,'bell');
  assert.equal(t.s.machines.A.state.controlPowered,false);
  assert.equal(t.s.machines.B.state.controlPowered,true);
  t.s.shift='off';t.use('plugA','socketA','startA');t.run(2);
  assert.equal(t.s.line.plug,0);t.s.shift='active';
  t.use('plugA');t.run(1);assert.equal(t.s.line.connected,false);
  t.use('socketA');t.run(1);
  assert.ok(t.s.machines.A.state.controlPowered);
  assert.ok(!t.s.line.running&&!t.s.machines.A.state.armed);
  t.use('resetA');t.run(5,null);assert.equal(t.s.line.jo,0);
  t.run(3.35);assert.equal(t.plant.actors().find(a=>a.id==='jo').gesture,'press');
  t=t.reload();t.run(.25);
  assert.ok(t.s.line.incident&&t.s.machines.A.state.estop);
  assert.deepEqual(t.plant.actors().find(a=>a.id==='jo').handTarget,t.plant.world.targets.find(x=>x.id==='estopA').p);
  t.use('estopA','resetA','startA');assert.ok(t.s.machines.A.state.estop);
  t.run(2);t.use('estopA','startA');assert.equal(t.s.line.running,false);
  t.use('resetA');t.run(10);assert.ok(t.s.machines.A.state.armed&&!t.s.line.running);
  t.use('startA');assert.equal(t.s.line.running,true);
});

test('Le joueur devance Jo, les dossiers se déplacent même entre les mauvais supports',()=>{
  const t=start();t.use('estopA','plugA','socketA');t.run(6);
  assert.ok(t.s.line.incident&&t.s.machines.A.state.estop);
  assert.ok(t.words.some(w=>w.includes('déjà enclenché')));
  t.use('rackB','rackA','rackB');
  assert.equal(t.inv.at('rackB').id,'document/1');
  const r=t.reload();assert.equal(r.inv.at('rackB').id,'document/1');assert.equal(r.inv.at('rackA'),undefined);
});

test('B indisponible laisse A constituer la réserve. La reprise franchit deux quarts et un seul départ',()=>{
  let t=start();t.produce();t.use('estopB');t.run(60);
  assert.ok(t.s.line.running&&t.s.machines.A.state.controlPowered);
  assert.deepEqual(t.s.line.stackA,['1-1','1-2']);assert.equal(t.s.line.stock.length,0);
  t.use('estopB','resetB');t.run(2);assert.equal(t.s.line.stackA.length,2);
  t.use('startB');
  for(let n=0;n<450&&!t.s.line.fork;n++)t.run(.1);
  assert.ok(t.s.line.fork);
  t=t.reload();t.run(9);assert.equal(t.s.line.units,1);
  t.s.line.runA=t.s.line.runB=t.s.line.running=false;t.s.shift='closed';
  const stopped=JSON.stringify(t.s.line);
  t=t.reload();t.run(4);t.s.shift='active';t.run(4);assert.equal(JSON.stringify(t.s.line),stopped);
  t.use('startA');t.run(50);
  assert.deepEqual(t.s.line.output,[['1-2','1-1']]);
  assert.equal(t.s.line.dock,0);
  requestTruck(t.s);t.run(6);
  assert.ok(t.s.line.blocked&&dockOccupied(t.s.line,t.inv));
  t.use('ticket','startB');assert.equal(t.s.line.stage,'ready');
  t.use('sign','hanger');t.run(4);assert.equal(t.s.line.stage,'ready');
  assert.equal(dockOccupied(t.s.line,t.inv),false);
  t.use('startB');t.run(2.65);assert.equal(dockOccupied(t.s.line,t.inv),true);
  t=t.reload();t.run(5);assert.equal(t.s.line.stage,'truck');
  t.use('holdB');t.run(9);assert.equal(t.s.line.shipped,0);
  t.use('startB');t.run(11);t.use('startB');t.run(11);
  assert.equal(t.s.line.shipped,1);
  assert.equal(t.s.today.shipped,1);
  assert.equal(t.inv.at('hanger')?.id,'sign');
  t.s.line=fresh(2);t.s.machines=null;t.run(1);t.use('startA');t.run(105);
  requestTruck(t.s);t.run(6);
  assert.equal(t.s.line.blocked,false);
  assert.equal(t.inv.at('hanger').id,'sign');
  assert.deepEqual(t.s.line.output,[['2-1','2-2']]);
});

test('La géométrie des commandes et des deux palettes reste pilotée par les machines',()=>{
  const {plant,s,produce,run}=start();
  const model=makeModel(plant.assembly),parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
  for(const sign of plant.signs)if(sign.visibleGroup)assert.ok(parts[sign.visibleGroup]);
  plant.animate(parts,{},pose);assert.ok(parts.onB.visible&&!parts.onA.visible&&parts.carton.visible);
  produce();
  for(let n=0;n<260&&!s.line.joLoad.length;n++)run(.1);
  assert.ok(s.line.baseB);run(.2);plant.animate(parts,{},pose);
  assert.ok(parts.onA.visible);
  const jo=plant.actors().find(a=>a.id==='jo');
  assert.deepEqual(parts.unit2.matrix.slice(12,15),jo.handTarget);
  run(91);requestTruck(s);run(6);plant.animate(parts,{},pose);
  assert.equal(s.line.stage,'ready');assert.equal(parts.Bblocked.visible,true);
  assert.ok(Math.abs(parts.unit1.matrix[12]-parts.unit2.matrix[12])>=.59);
  assert.equal(parts.unit1.matrix[14],parts.unit2.matrix[14]);
});

test('Le dernier retour de fourche, interrompu au changement de service, attend le départ de A',()=>{
  let t=start();t.produce();
  for(let i=0;i<1600&&(t.s.line.load.length<2||t.s.line.fork<.75);i++)t.run(.05);
  assert.equal(t.s.line.units,1);
  assert.equal(t.s.line.stage,'production');
  assert.equal(t.s.line.load.length,2);
  t.s.line.running=false;t=t.reload();
  const fork=t.s.line.fork;
  t.run(2);assert.equal(t.s.line.fork,fork);
  t.use('startA');t.run(10);assert.equal(t.s.line.stage,'ready');
  assert.deepEqual(t.s.line.output,[['1-1','1-2']]);
});

test('Le seau et les emballages ne restent pas visibles dans deux lieux',()=>{
  const s=game();
  s.equipment.kit.items.push({id:'bucket',kind:'bucket',place:'closet'},{id:'plastic',kind:'plastic',place:'coffee'});
  const t=start(s);
  const parts=Object.fromEntries(makeModel(t.plant.assembly).parts.map(p=>[p.name,p]));
  t.plant.animate(parts,{},pose);assert.ok(parts.storeWeb.visible&&parts.coffeeplastic.visible);
  s.facts.closet=true;t.inv.hold(t.inv.object('bucket'));t.inv.move(t.inv.object('plastic'),'bucket');
  const r=t.reload();r.plant.animate(parts,{},pose);
  assert.equal(parts.storeWeb.visible,false);assert.equal(parts.storeSpider.visible,true);
  assert.equal(parts.coffeeplastic.visible,false);assert.equal(parts.storeBucket.visible,false);
});
