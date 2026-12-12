import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareKit,kitItem,heldTool,canTakeTool,placeTool,stowTool} from '../public/modules/hs-toolkit.js';

function oldKit(loan=true){
  return {loan,kit:['tester','keys','power','air','tag','left','right','chain','notice','case'].map(key=>({
    id:'A004/'+key,place:loan?'coffret':'casier 004',owner:'company'
  }))};
}
test('Une seule instance par outil dans le prêt, le VAT R9 garde sa main',()=>{
  const h=oldKit(),vat=kitItem(h,'tester');
  vat.place='main';prepareKit(h);
  assert.equal(heldTool(h),vat);
  assert.equal(h.held,'tester');
  const snapshot=structuredClone(h);
  assert.deepEqual(prepareKit(h),snapshot);
  assert.equal(new Set(h.kit.map(o=>o.id)).size,h.kit.length);
  for(const key of ['meter','driver','pliers']){
    const o=kitItem(h,key);
    assert.equal(o.owner,'company');
    assert.ok(placeTool(h,key,'main'));
    assert.equal(heldTool(h),o);
    assert.equal(h.kit.filter(p=>p.place==='main').length,1);
    assert.equal(heldTool(prepareKit(structuredClone(h))).id,o.id);
  }
  assert.equal(vat.place,'coffret');
  assert.ok(stowTool(h));
  assert.equal(h.held,null);
  assert.equal(heldTool(h),null);
});
test('Le coffret ne retire rien de la platine, du balisage ou de la ceinture',()=>{
  const h=prepareKit(oldKit());
  for(const [key,place] of [['power','coupure A'],['air','air A'],['keys','ceinture'],['left','balisage']]){
    assert.ok(placeTool(h,key,'main'));
    assert.ok(placeTool(h,key,place));
    assert.equal(h.held,null);
    assert.ok(!canTakeTool(prepareKit(h),key));
    assert.ok(!placeTool(h,key,'main'));
    assert.equal(kitItem(h,key).place,place);
  }
  assert.ok(!placeTool(h,'case','main'));
  assert.ok(!placeTool(h,'fictif','main'));
});
test('Hors prêt, aucun outil ne passe dans les mains',()=>{
  const h=oldKit(false);
  kitItem(h,'tester').place='main';
  prepareKit(h);
  assert.equal(h.held,null);
  assert.ok(h.kit.every(o=>o.place==='casier 004'));
  assert.ok(!placeTool(h,'meter','main'));
});
