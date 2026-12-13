import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {moveBench} from '../public/modules/hs-bench-view.js';
import {benchProbe,operateBench,selectExercise,socketAction,benchState,drawers,drawerTravel,drawerSlot} from '../public/modules/hs-bench.js';
import {readBench} from '../public/modules/hs-passive.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';

test('La vraie servante, les vis et le poussoir sont accessibles depuis le hall',()=>{
  const s=newFreeGame(),inv=equipment(s),noop=()=>{};
  const {world}=createPlant({s,inv,notify:noop,save:noop,work:noop,speak:noop,sound:noop});
  const pose={...world.spawn};
  for(const name of ['plateau/1','K','F2','TRAY','F1','X','next','mystery','show']){
    const t=world.targets.find(t=>t.id==='banc/'+name);
    const path=approach(world,pose,t);
    assert.ok(path,name);
    for(let i=0;i<600&&path(.05);i++);
    assert.equal(fpsAim(pose,world)?.id,t.id);
  }
  operateBench(s,inv,{part:'K'});
  assert.equal(readBench(s.bench004,'K:13','K:14').value,.2);
  assert.equal(readBench(s.bench004,'K:41','K:42').status,'open');
});
test('Une même F2 voyage de son logement au plateau puis sur les pinces, y compris après la nuit',()=>{
  let s=newFreeGame(),inv=equipment(s),b=benchState(s,inv);
  const id=b.holders.F2.ids[0];
  const count=inv.kit.items.length;
  assert.equal(readBench(b,'F2:1','F2:2').status,'open');
  assert.match(socketAction(b,inv,'F2'),/tiroir/);
  operateBench(s,inv,{part:'F2'});
  socketAction(b,inv,'F2',0);
  assert.equal(inv.at('main').id,id);
  assert.equal(inv.at('main').lastCheck,undefined);
  assert.ok(inv.put('plateau/0'));
  s=JSON.parse(JSON.stringify(s));s.day++;inv=equipment(s);b=benchState(s,inv);
  assert.equal(b.holders.F2.cartridges[0],null);
  assert.equal(inv.grid('plateau')[0][0].id,id);
  inv.openStorage('plateau');assert.ok(inv.pickup(id));socketAction(b,inv,'TRAY');
  assert.equal(b.tray,inv.object(id));
  assert.ok(inv.pickup('A004/meter'));
  const probe=benchProbe(s,inv,()=>{},()=>{});
  const reading=probe.read('TRAY:1','TRAY:2','Ω');assert.equal(reading.status,'open');
  probe.record(reading);
  assert.equal(inv.object(id).lastCheck,'Coupée');
  inv.stow();socketAction(b,inv,'TRAY');operateBench(s,inv,{part:'F1'});
  socketAction(b,inv,'F2',0);
  assert.equal(b.holders.F2.cartridges[0].id,id);
  assert.equal(inv.kit.items.length,count);
  assert.equal(inv.object(id).lastCheck,'Coupée');
});
test('Le sélecteur d’exercice agit sur le câblage et la bobine sans remettre les pièces en place',()=>{
  const s=newFreeGame(),inv=equipment(s),b=benchState(s,inv);
  operateBench(s,inv,{part:'F2'});socketAction(b,inv,'F2');
  const held=inv.at('main');
  for(const [i,result] of [[0,240.2],[1,240.2],[2,null],[3,.2],[4,80.2]]){
    assert.ok(selectExercise(b,i));
    assert.equal(readBench(b,'K:A1','K:A2').value,result);
    if(i===1)assert.equal(readBench(b,'X:1','K:A1').status,'open');
    assert.equal(b.holders.F2.ids[0],null);assert.equal(inv.at('main'),held);
  }
  for(const i of [5,6]){
    selectExercise(b,i);assert.equal(readBench(b,'K:13','K:14').value,.2);
  }
});
test('Servante · les trois poignées restent accessibles au viseur et une seule coulisse sort à la fois',()=>{
  const s=newFreeGame(),inv=equipment(s),noop=()=>{};
  const {world,assembly}=createPlant({s,inv,notify:noop,save:noop,work:noop,speak:noop,sound:noop});
  const pose={...world.spawn};
  const model=makeModel(assembly);
  const parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
  assert.equal(model.parts.length,Object.keys(parts).length);
  const grips=world.targets.filter(t=>t.drawer);
  assert.deepEqual(grips.map(t=>t.drawer),drawers);
  moveBench(parts,s.bench004);
  for(const t of grips){
    assert.equal(t.support,undefined);
    assert.equal(t.storage,null);
    assert.equal(inv.grid(t.drawer).length,6);
    const path=approach(world,pose,t);
    assert.ok(path,t.id);
    for(let i=0;i<600&&path(.05);i++);
    assert.equal(fpsAim(pose,world),t);
    const closed=t.p[2];
    assert.match(operateBench(s,inv,t),/I pour ranger/);
    assert.equal(fpsAim(pose,world)?.storage,t.drawer);
    assert.deepEqual(grips.filter(t=>t.storage),[t]);
    for(let i=0;i<14;i++){
      moveBench(parts,s.bench004);
      assert.ok(drawers.filter(name=>parts[name].pull>0).length<=1);
    }
    assert.equal(t.p[2],closed-drawerTravel);
    assert.equal(parts[t.drawer].shift[2],-drawerTravel);
    const slots=inv.grid(t.drawer).map((_,i)=>drawerSlot(t.drawer,i));
    assert.equal(new Set(slots.map(p=>p.join(','))).size,6);
    assert.ok(slots.every(([x,y,z])=>x>-1&&x<-.28&&y>0&&z>t.p[2]&&z<closed));
  }
  operateBench(s,inv,grips[2]);
  assert.ok(!world.targets.some(t=>t.storage));
});
test('Servante · le multimètre reste dans sa case après fermeture et reprise, sans retrait à distance',()=>{
  const start=s=>{
    const inv=equipment(s),noop=()=>{};
    const {world}=createPlant({s,inv,notify:noop,save:noop,work:noop,speak:noop,sound:noop});
    return {inv,grips:world.targets.filter(t=>t.drawer)};
  };
  let s=newFreeGame(),{inv,grips}=start(s);
  const id='A004/meter',slot={zone:'tiroir/2',index:5},belt={zone:'belt',index:0};
  assert.ok(inv.pickup(id));
  belt.index=inv.grid('belt').findIndex(list=>list.some(o=>o.id===id));
  assert.equal(inv.transferCell(belt,slot),false);
  operateBench(s,inv,grips[1]);
  assert.ok(inv.transferCell(belt,slot));
  assert.equal(inv.object(id).place,'tiroir/2/5');
  operateBench(s,inv,grips[1]);
  assert.equal(inv.transferCell(slot,belt),false);
  s=JSON.parse(JSON.stringify(s));
  ({inv,grips}=start(s));
  assert.equal(s.bench004.openDrawer,null);
  assert.equal(inv.grid(slot.zone)[slot.index][0].id,id);
  operateBench(s,inv,grips[0]);
  assert.equal(inv.transferCell(slot,belt),false);
  operateBench(s,inv,grips[1]);
  s=JSON.parse(JSON.stringify(s));
  ({inv,grips}=start(s));
  assert.equal(grips[1].storage,slot.zone);
  assert.equal(inv.transferCell(slot,belt),false);
  s.line.hands.push('palette');
  assert.equal(grips[1].storage,null);
  assert.match(operateBench(s,inv,grips[2]),/charge/);
  assert.equal(s.bench004.openDrawer,slot.zone);
  s.line.hands.length=0;
  inv.openStorage(grips[1].storage);
  assert.ok(inv.transferCell(slot,belt));
  assert.equal(inv.grid('belt')[belt.index][0].id,id);
  assert.equal(inv.kit.items.filter(o=>o.id===id).length,1);
});
