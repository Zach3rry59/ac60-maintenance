import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {activeBelt,assignBelt,beltItem,prepareBelt,useBelt} from '../public/modules/hs-belt.js';
import {kitItem,placeTool} from '../public/modules/hs-toolkit.js';

test('Ceinture : le prêt conserve les touches personnelles et les outils après reprise',()=>{
  const s=newFreeGame(),inv=equipment(s);
  inv.move(inv.object('poster'),'ceinture');
  inv.assign(4,'poster');
  prepareBelt(s,inv);
  assert.equal(inv.quick(4).id,'poster');
  assert.equal(useBelt(s,inv,4),true);
  assert.equal(useBelt(s,inv,2),true);
  assert.equal(inv.object('poster').place,'ceinture');
  assert.equal(kitItem(s.safety,'tester').place,'main');
  assert.equal(inv.object('A004/tester'),undefined);
  assert.equal(assignBelt(s,inv,2,'A004/meter'),true);
  assert.equal(activeBelt(s,inv),3);
  assert.equal(assignBelt(s,inv,8,''),true);
  const resumed=JSON.parse(JSON.stringify(s)),bag=equipment(resumed);
  prepareBelt(resumed,bag);
  assert.equal(activeBelt(resumed,bag),3);
  assert.equal(beltItem(resumed,bag,8).id,'');
  assert.equal(useBelt(resumed,bag,2),true);
  assert.equal(kitItem(resumed.safety,'tester').place,'coffret');
  assert.equal(kitItem(resumed.safety,'meter').place,'main');
  assert.equal(useBelt(resumed,bag,4),true);
  assert.equal(kitItem(resumed.safety,'meter').place,'coffret');
  assert.equal(bag.at('main').id,'poster');
});

test('Ceinture : les raccourcis respectent les objets posés et le portage des palettes',()=>{
  const s=newFreeGame(),inv=equipment(s);
  prepareBelt(s,inv);
  const i=inv.kit.slots.indexOf('A004/power')+1;
  placeTool(s.safety,'power','poste A');
  assert.equal(useBelt(s,inv,i),false);
  assert.equal(kitItem(s.safety,'power').place,'poste A');
  s.line.hands=['in/1/1'];
  assert.equal(useBelt(s,inv,2),false);
  s.line.hands=[];
  s.safety.loan=false;
  assert.equal(useBelt(s,inv,2),false);
  assert.equal(kitItem(s.safety,'tester').place,'coffret');
});
