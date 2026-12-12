import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {panels} from '../public/modules/hs-plant-line.js';
import {cabinetOpen,cabinetPin,cabinetPoint,installCabinets} from '../public/modules/hs-cabinet.js';
import {face,approach} from '../public/modules/hs-walk.js';
import {fpsAim,walkFps} from '../public/modules/ac60-fps-controls.js';
import {cabinetLocations,device} from '../public/modules/ac60-hardware.js';
import {makeModel} from '../public/modules/ac60-machine.js';

function visit(s=newGame()){
  s.zone='plant';s.scene='walk';
  const inv=equipment(s);
  const plant=createPlant({s,inv,notify(){},speak(){},save(){},work(){}});
  const {world}=plant,doors=plant.cabinets??installCabinets(world,s);
  const hits=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  const aim=(pose,id)=>fpsAim({...pose,...face(pose,hits[id].p)},world)?.id;
  return {s,plant,world,doors,hits,aim};
}
const front=id=>({x:panels[id],y:1.62,z:-.65,yaw:0,pitch:-.27});

test('La vraie visée atteint les deux poignées, les raccords et tous les appareils de la platine ouverte',()=>{
  const {s,doors,hits,world,aim}=visit();
  const count=world.solids.length;
  for(const id of ['A','B']){
    const pose=front(id),gate='door'+id,panel='cabinet'+id;
    const controls=['start','reset','estop','rack'].map(k=>k+id);
    if(id==='B')controls.push('inputsB','ticket');
    const supply=['air'+id,'plug'+id];
    if(id==='A')supply.push('socketA');
    const keys=[...cabinetLocations.keys()].map(k=>'cab/'+id+'/'+k);
    assert.equal(keys.length,26);
    assert.ok([panel,...keys].every(k=>hits[k].hidden));
    for(const k of [...controls,...supply,gate])assert.equal(aim(pose,k),k);
    assert.ok(doors.set(id,true,pose));doors.update(.26);
    assert.ok(controls.every(k=>hits[k].hidden));
    assert.ok(keys.every(k=>hits[k].hidden));
    assert.equal(cabinetOpen(s,id),false);
    doors.update(.3);
    assert.ok(cabinetOpen(s,id));
    for(const k of [...supply,panel,gate,...keys])assert.equal(aim(pose,k),k);
    for(const key of cabinetLocations.keys()){
      const t=hits['cab/'+id+'/'+key];
      assert.equal(t.station,id);assert.equal(t.component,key);
      for(const pin of device(key).pins){
        const point=cabinetPin(id,key,pin.name);
        assert.ok(point.every(Number.isFinite));
        assert.ok(Math.abs(point[0]-t.p[0])<(key==='X2'?.4:.06));
        assert.ok(Math.abs(point[1]-t.p[1])<.08);
      }
    }
    const other=id==='A'?'B':'A';
    assert.equal(cabinetOpen(s,other),false);
    assert.ok(hits['cab/'+other+'/Q2'].hidden);
    assert.ok(doors.set(id,false,pose));doors.update(.6);
    assert.equal(world.solids.length,count);
    for(const k of [...controls,...supply,gate])assert.equal(aim(pose,k),k);
  }
  assert.equal(cabinetPin('A','Q2','absent'),null);
  assert.deepEqual(cabinetPoint('A','Q2').map(x=>+x.toFixed(3)),[-4.92,1.67,-2.116]);
});

test('Approche au clavier ou au tactile, arrêt du glissement et reprise de la porte en mouvement',()=>{
  const {s,doors,world,hits}=visit();
  const pose={...world.spawn};
  function walk(id){
    const go=approach(world,pose,hits[id]);
    assert.ok(go);
    while(go(.05)){}
    assert.equal(fpsAim(pose,world)?.id,id);
  }
  walk('doorA');
  assert.ok(doors.drag('A',.28,pose));doors.update(.5);
  assert.equal(s.cabinets.A.progress,.28);
  assert.ok(doors.set('A',true,pose));doors.update(.08);
  const saved=JSON.parse(JSON.stringify(s)),next=visit(saved);
  assert.ok(next.hits['cab/A/Q2'].hidden);
  next.doors.update(.6);
  assert.equal(next.aim(pose,'cab/A/Q2'),'cab/A/Q2');
  doors.update(.6);
  walk('cab/A/Q2');walk('doorA');
  assert.ok(doors.drag('A',.66,pose));
  assert.ok(doors.set('A',false,pose));doors.update(.6);
  assert.equal(s.cabinets.A.progress,0);
  assert.equal(fpsAim({...pose,...face(pose,hits.doorA.p)},world)?.id,'doorA');
});

test('Le battant rencontre le corps, reste infranchissable et bloque une visée au travers',()=>{
  const {s,doors,world,aim}=visit();
  const near={...front('B'),z:-1.59};
  assert.equal(doors.set('B',true,near),false);
  assert.equal(doors.drag('B',1,near),false);
  assert.equal(s.cabinets.B.progress,0);
  assert.ok(doors.set('B',true,front('B')));doors.update(.6);
  assert.equal(doors.set('B',false,near),false);
  walkFps(near,1.2,0,world);
  assert.ok(near.x<panels.B+.47);
  const behind={...near,x:panels.B+.93};
  assert.notEqual(aim(behind,'cab/B/KM3'),'cab/B/KM3');
  assert.ok(doors.set('B',false,front('B')));doors.update(.6);
  walkFps(near,.45,0,world);
  assert.ok(near.x>panels.B+.47);
});

test('Pupitre, tiroir Q2, fusibles et contacteurs suivent chacun leur machine après rechargement',()=>{
  const {s}=visit(),pose=front('A');
  const a=s.machines.A.state;
  a.q2.closed=false;a.q2.fuses[0]=null;
  a.reverser.KM3.mounted=false;
  const {plant,doors}=visit(JSON.parse(JSON.stringify(s)));
  const model=makeModel(plant.assembly),parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
  const tick=()=>{doors.update(.6);plant.animate(parts,{},pose);};
  tick();
  assert.ok(parts.closedA.visible&&!parts['cab:A:back'].visible);
  assert.ok(parts.onB.visible);
  assert.equal(parts['cab:A:devices'].faces,parts['cab:B:devices'].faces);
  for(const id of ['A','B'])assert.ok(doors.set(id,true,front(id)));
  tick();
  assert.ok(!parts.closedA.visible&&parts['cab:A:back'].visible);
  assert.equal(parts.leafA.matrix,parts.bookA.matrix);
  assert.ok(parts.leafA.matrix&&!parts.supplyA.matrix);
  assert.ok(!parts['cab:A:fuse0'].visible&&parts['cab:A:fuse1'].visible);
  assert.ok(!parts['cab:B:fuse0'].visible&&!parts['cab:B:fuse1'].visible);
  assert.ok(!parts['cab:A:KM3'].visible&&parts['cab:B:KM3'].visible);
  assert.ok(parts['cab:A:carrier'].shift[1]<parts['cab:B:carrier'].shift[1]);
  assert.ok(!parts.onB.visible);
  for(const id of ['A','B'])assert.ok(doors.set(id,false,front(id)));
  tick();
  assert.ok(parts.closedA.visible&&parts.onB.visible);
  assert.ok(model.parts.filter(p=>p.name.startsWith('cab:')).every(p=>!p.visible));
});
