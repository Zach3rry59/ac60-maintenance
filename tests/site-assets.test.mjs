import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {bookFor,restraintAt,siteAction} from '../public/modules/ac60-site-assets.js';
import {prepareLocks} from '../scripts/test-equipment.mjs';

function workshop(){
  const f=createFactory({rng:()=>.1});
  f.configure(2,{goal:1,limit:1});
  return f;
}
const reload=f=>{
  const saved=JSON.parse(JSON.stringify(f.snapshot()));
  f.destroy();
  return createFactory({saved});
};
test('Seule la retenue du poste peut être posée, puis reprise après le retour de l’air',()=>{
  let f=workshop(),[a,b]=f.machines;
  const step=id=>assert.ok(f.stage(a,id).ok,id);
  const take=(m,key)=>assert.ok(siteAction(f.inventory,m,key).ok);
  prepareLocks(f);step('begin');step('stop');
  take(a,'brick');
  assert.match(f.stage(a,'secure-load').message,/adaptée et vérifiée/);
  assert.equal(a.safety.state.next,2);
  assert.equal(a.safety.state.loadSecured,false);
  take(a,'brick');take(b,'rack');
  assert.equal(f.stage(a,'secure-load').ok,false);
  take(b,'rack');take(a,'rack');step('secure-load');
  assert.ok(!f.inventory.transfer(a.restraintId,'main'));
  assert.ok(!siteAction(f.inventory,a,'rack').ok);
  assert.ok(!restraintAt(f.inventory,b.id));
  f=reload(f);[a,b]=f.machines;
  assert.equal(restraintAt(f.inventory,a.id).id,a.restraintId);
  for(const id of ['separate','lock-electric','separate-air','lock-air','vent','check-air','identify'])step(id);
  assert.equal(f.stage(a,'prove-before').ok,false);
  assert.ok(f.inventory.equip('vat'));step('prove-before');
  assert.ok(f.inventory.transfer('vat','plateau/1'));
  f=reload(f);[a,b]=f.machines;
  assert.equal(f.stage(a,'vat').ok,false);
  assert.ok(f.inventory.transfer('vat','main'));step('vat');step('prove-after');
  assert.ok(a.safety.canRepair());
  assert.equal(b.safety.state.loadSecured,false);
  f.finishWork(a);step('clear');
  assert.equal(f.stage(a,'release-load').ok,false);
  step('air-return');step('release-load');
  assert.equal(f.inventory.at('main').id,a.restraintId);
  take(a,'rack');
  assert.equal(f.inventory.mounted(a,'rack').id,a.restraintId);
  assert.equal(f.inventory.kit.items.filter(o=>o.id===a.restraintId).length,1);
  f.destroy();
});

test('Migration d’une intervention avec charge déjà retenue et ancien classeur',()=>{
  const f=workshop(),[m]=f.machines;
  f.stage(m,'begin');f.stage(m,'stop');siteAction(f.inventory,m,'rack');
  assert.ok(f.stage(m,'secure-load').ok);
  const saved=structuredClone(f.snapshot());
  delete saved.shift.equipment.kit;
  f.destroy();
  const g=createFactory({saved});
  assert.equal(restraintAt(g.inventory,1).id,m.restraintId);
  assert.equal(g.inventory.kit.items.filter(o=>o.kind==='book').length,2);
  assert.ok(g.stage(g.machines[0],'separate').ok);
  g.destroy();
});

test('Les dossiers conservent leurs exemplaires, annotations et lieux de dépôt',()=>{
  let f=workshop(),[a,b]=f.machines;
  const paper=f.inventory.mounted(b,'pocket'),state=structuredClone(a.sim.snapshot());
  assert.ok(siteAction(f.inventory,b,'pocket').ok);
  assert.equal(f.inventory.mounted(b,'pocket'),undefined);
  assert.equal(bookFor(f.inventory,a).item,paper);
  assert.match(paper.ref,/AC60-02.*KE50.*G/);
  paper.reading={page:6,zoom:'1.5',focusId:'S8',pdfZoom:{6:true}};
  assert.ok(f.inventory.transfer(paper.id,'plateau/1'));
  assert.notEqual(bookFor(f.inventory,b).item,paper);
  assert.deepEqual(a.sim.snapshot(),state);
  f=reload(f);[a,b]=f.machines;
  const restored=f.inventory.at('plateau/1');
  assert.equal(restored.id,paper.id);
  assert.deepEqual(restored.reading,paper.reading);
  assert.ok(f.inventory.transfer(restored.id,'main'));
  assert.ok(siteAction(f.inventory,b,'pocket').ok);
  assert.equal(f.inventory.mounted(b,'pocket'),restored);
  assert.equal(f.inventory.kit.items.filter(o=>o.id===paper.id).length,1);
  f.destroy();
});
