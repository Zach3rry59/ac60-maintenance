import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment,workGoal} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {takeSpare,canFitFuse} from '../public/modules/hs-fuse-shift.js';
import {discrepancies} from '../public/modules/ac60-q2.js';

function setup(s=newFreeGame()){
  const inv=equipment(s),messages=[];
  const plant=createPlant({s,inv,notify:t=>messages.push(t),work(){},sound(){},speak(){},save(){}});
  function open(k='A'){
    assert.ok(plant.cabinets.set(k,true));
    for(let i=0;i<8;i++)plant.tick(.1,null);
    assert.ok(!plant.cartridge('pull',0,k));
    assert.ok(plant['isolate'+k](true));
    assert.ok(plant.cartridge('pull',0,k));
  }
  return {s,inv,plant,open,messages,q:plant.machines.A.q2};
}
test('Q2 · retrait sans diagnostic, transport jusqu’à B, identité et état à la reprise',()=>{
  let t=setup();
  assert.ok(t.plant.damageA(true));t.open();
  const o=t.inv.at('poste/A/Q2/1');
  assert.ok(o?.id);
  assert.ok(t.plant.cartridge('remove',1));
  assert.equal(t.inv.at('main'),o);
  assert.equal(o.checked,'inconnu');assert.equal(o.blown,true);
  assert.equal(t.q.fuses[1],'');
  assert.equal(t.q.blown[1],false);
  assert.ok(t.plant.cartridge('remove',0));
  const healthy=t.inv.at('main');
  assert.equal(healthy.blown,false);assert.equal(healthy.checked,'inconnu');
  assert.notEqual(o.id,healthy.id);assert.equal(o.cell,healthy.cell);
  assert.ok(t.plant.cartridge('insert',0));
  assert.equal(t.q.blown[0],false);
  assert.ok(t.inv.pickup(o.id));t.open('B');
  assert.ok(t.plant.cartridge('remove',0,'B'));
  assert.ok(t.inv.pickup(o.id));
  assert.ok(t.plant.cartridge('insert',0,'B'));
  t=setup(JSON.parse(JSON.stringify(t.s)));
  assert.equal(t.inv.at('poste/B/Q2/0').id,o.id);
  assert.equal(t.plant.machines.B.q2.blown[0],true);
  assert.equal(t.q.fuses[1],'');
  assert.ok(t.plant.cartridge('shut',0,'B'));
  assert.ok(t.plant.isolateB(false));
  assert.equal(t.plant.machines.B.controlPowered,false);
});
test('Barre saturée · aucun changement du support, des pièces ou des piles',()=>{
  const t=setup();t.open();
  for(let n=0;n<8;n++){
    const o=t.inv.add('essai/'+n,'book','dépose','Dossier '+n);
    assert.ok(t.inv.pickup(o.id));
  }
  t.inv.stow();
  const before=JSON.stringify(t.s);
  assert.equal(t.plant.cartridge('remove'),false);
  assert.equal(JSON.stringify(t.s),before);
  assert.ok(t.inv.assign(4,''));
  assert.ok(t.plant.cartridge('remove'));
  assert.equal(t.inv.at('main').cell,3);
});
test('Un logement vide exige une pièce réelle en main, le calibre est distinct de la remise en marche',()=>{
  const t=setup();t.open();assert.ok(t.plant.cartridge('remove'));
  t.inv.stow();assert.equal(canFitFuse(t.s,'A',1),false);
  assert.equal(t.plant.cartridge('insert'),false);
  const piece=t.inv.add('banc/fusible','fuse','dépose','Cartouche 2 A aM');
  Object.assign(piece,{format:'14×51',rating:'2 A aM',type:'aM'});
  assert.ok(t.inv.pickup(piece.id));
  assert.equal(t.plant.cartridge('insert'),false);
  piece.format='10×38';
  assert.ok(t.plant.cartridge('insert'));
  assert.equal(t.inv.at('main'),undefined);
  assert.equal(t.inv.at('poste/A/Q2/1'),piece);
  assert.ok(t.plant.cartridge('shut'));assert.ok(t.plant.isolateA(false));
  assert.equal(t.plant.machines.A.controlPowered,true);
  assert.ok(discrepancies(t.q).some(x=>x.includes('2 A aM')));
});
test('Elle ne repart plus · trois états persistants, un symptôme, remise en état sans crédit sur S5',()=>{
  const observations=[];
  for(const n of [1,2,3]){
    let t=setup(newFreeGame({call:n}));
    assert.equal(t.plant.machines.A.controlPowered,false);
    assert.equal(t.plant.machines.B.controlPowered,true);
    observations.push(workGoal(t.s,t.inv));
    const previous=structuredClone(t.q);
    t=setup(JSON.parse(JSON.stringify(t.s)));
    assert.deepEqual(t.q,previous);
    if(n===3){
      assert.ok(t.plant.machines.A.service['Q2:3']?.cut);
      assert.ok(t.q.fuses.every(Boolean));continue;
    }
    t.open();
    if(n===2){assert.equal(t.q.blown[1],true);assert.ok(t.plant.cartridge('remove'));}
    assert.equal(t.q.fuses[1],'');t.inv.stow();
    assert.match(takeSpare(t.s,t.inv),/1 A aM/);
    assert.ok(t.plant.cartridge('insert'));assert.ok(t.plant.cartridge('shut'));
    assert.ok(t.plant.cabinets.set('A',false));
    for(let i=0;i<10;i++)t.plant.tick(.1,null);
    assert.ok(t.plant.isolateA(false));t.plant.use('resetA');
    assert.equal(t.s.line.trial.passed,false);
    t.plant.use('startA');
    for(let i=0;i<350;i++)t.plant.tick(.1,null);
    assert.equal(t.s.line.trial.passed,true);
    assert.equal(t.s.line.call.result.conform,true);
    assert.equal(t.s.line.call.result.diagnosed,false);
  }
  assert.deepEqual(observations[0],observations[1]);
  assert.deepEqual(observations[1],observations[2]);
});
