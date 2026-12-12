import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {kitItem,placeTool} from '../public/modules/hs-toolkit.js';
import {createLock,lockStep,fitted,pressure} from '../public/modules/hs-lock-state.js';
import {needleAngle} from '../public/modules/hs-lock-art.js';

function borrowed(){
  const s=newGame();
  equipment(s);
  const h=s.safety;
  h.loan=true;
  for(const item of h.kit)item.place='coffret';
  return s;
}
function isolated(){
  const s=borrowed();
  Object.assign(s.safety,{separated:true,air:true,restraint:true,valveClosed:true,pressure:0});
  s.line.isolatedA=true;
  return s;
}
function seat(panel,key){
  assert.ok(panel.use('take',key).ok);
  assert.ok(panel.use('place',key).ok);
}
function tagged(){
  const s=isolated(),h=s.safety;
  const panel=createLock(s,'lockA',()=>{if(h.locked)h.tagged=true;else h.locked=true;return true;});
  for(const key of ['air','power','keys','tag'])seat(panel,key);
  return s;
}
const reload=s=>JSON.parse(JSON.stringify(s));
test('La poignée ne valide pas une séparation refusée par le poste',()=>{
  const s=borrowed();
  const cut=createLock(s,'cutA',()=>false);
  assert.equal(cut.step(),'cut');
  assert.equal(cut.use('cut').ok,false);
  assert.ok(!s.safety.separated);
  assert.equal(lockStep(s.safety,'airCutA'),'valve');
  Object.assign(s.safety,{complete:true,cleared:true});s.line.running=true;
  assert.equal(cut.step(),'cut');
  assert.equal(lockStep(s.safety,'restraintA'),'retain');
  s.line.hands=['P1'];
  assert.equal(cut.step(),'blocked');
});
test('Pression retenue vanne fermée, purge partielle et lecture indépendante sur le cadran',()=>{
  const s=borrowed();
  s.safety.separated=true;s.line.isolatedA=true;
  let calls=0;
  const air=createLock(s,'airCutA',()=>++calls);
  assert.equal(air.step(),'valve');
  assert.ok(!air.use('retain').ok);
  assert.equal(s.safety.restraint,false);
  assert.ok(!air.vent(3));
  assert.ok(air.use('valve').ok);
  assert.equal(pressure(s.safety),6);
  assert.equal(needleAngle(pressure(s.safety)),67.5);
  assert.ok(!air.use('gauge').ok);
  assert.ok(!air.vent(-1)&&!air.vent(NaN));
  assert.ok(air.vent(.75));
  const copy=reload(s),again=createLock(copy,'airCutA',()=>++calls);
  assert.equal(pressure(copy.safety),3.75);
  assert.ok(needleAngle(pressure(copy.safety))<needleAngle(6));
  assert.equal(again.step(),'purge');
  assert.ok(!again.use('gauge').ok);
  assert.ok(again.vent(1.25));
  assert.equal(pressure(copy.safety),0);
  assert.equal(needleAngle(pressure(copy.safety)),-135);
  assert.equal(calls,0);
  assert.equal(lockStep(copy.safety,'lockA'),'fit');
  assert.equal(again.step(),'gauge');
  assert.ok(again.use('gauge').finished);
  assert.equal(calls,1);
});
test('Le bon cadenas dans le bon œillet, sans double ni prise depuis un autre lieu',()=>{
  const s=isolated(),h=s.safety,ids=h.kit.map(k=>k.id);
  const panel=createLock(s,'lockA',()=>assert.fail('Validation prématurée'));
  placeTool(h,'power','plateau');
  assert.ok(!panel.use('take','power').ok);
  assert.ok(!panel.use('place','power').ok);
  assert.ok(panel.use('take','air').ok);
  assert.ok(!panel.use('place','power').ok);
  assert.equal(h.held,'air');
  assert.ok(panel.use('place','air').ok);
  assert.equal(h.held,null);
  const copy=reload(s),again=createLock(copy,'lockA',id=>id==='lockA');
  assert.ok(fitted(copy.safety,'air'));
  assert.ok(!again.use('take','air').ok);
  assert.equal(kitItem(copy.safety,'power').place,'plateau');
  placeTool(copy.safety,'power','coffret');
  seat(again,'power');
  assert.equal(again.step(),'keep');
  assert.ok(!again.use('place','keys').ok);
  seat(again,'keys');
  assert.equal(kitItem(copy.safety,'keys').place,'ceinture');
  assert.deepEqual(copy.safety.kit.map(k=>k.id),ids);
});
test('Étiquette, clé requise et reprise en serrure avant de libérer le second cadenas',()=>{
  const s=tagged(),h=s.safety;
  const panel=createLock(s,'lockA',()=>assert.fail('Retrait prématuré'));
  assert.equal(panel.step(),'blocked');
  assert.ok(!panel.use('untag').ok);
  h.cleared=true;
  s.cabinets={A:{open:true}};
  assert.equal(panel.step(),'blocked');
  s.cabinets.A.open=false;
  assert.equal(panel.step(),'untag');
  placeTool(h,'keys','responsable de consignation');
  assert.ok(!panel.use('untag').ok);
  assert.ok(fitted(h,'tag'));
  placeTool(h,'keys','ceinture');
  assert.ok(panel.use('untag').ok);
  assert.ok(!panel.use('turn').ok);
  assert.ok(panel.use('insert','power').ok);
  const copy=reload(s);
  let allow=false;
  const again=createLock(copy,'lockA',()=>allow);
  assert.equal(again.step(),'turn');
  assert.equal(copy.safety.keyIn,'power');
  assert.equal(kitItem(copy.safety,'keys').place,'serrure A');
  assert.ok(again.use('turn').ok);
  assert.ok(!fitted(copy.safety,'power')&&fitted(copy.safety,'air'));
  assert.ok(fitted(copy.safety,'keys'));
  assert.ok(!again.use('insert','power').ok);
  assert.ok(again.use('insert','air').ok);
  assert.ok(!again.use('turn').ok);
  assert.ok(fitted(copy.safety,'air'));
  assert.equal(again.step(),'turn');
  allow=true;
  assert.ok(again.use('turn').finished);
  for(const key of ['power','air','tag'])assert.equal(kitItem(copy.safety,key).place,'coffret');
});

test('Le cadenas air peut précéder la coupure électrique, chaque œillet suit sa poignée',()=>{
  const s=borrowed(),h=s.safety;
  const panel=createLock(s,'lockA',()=>true);
  assert.ok(panel.use('take','power').ok);
  assert.ok(!panel.use('place','power').ok);
  const air=createLock(s,'airCutA',()=>true);
  assert.ok(air.use('valve').ok);
  seat(panel,'air');
  assert.equal(panel.step(),'fit');
  assert.ok(!h.separated&&!h.restraint&&fitted(h,'air'));
  const restraint=createLock(s,'restraintA',()=>{h.restraint=true;});
  assert.ok(restraint.use('retain').finished);
  assert.ok(h.restraint&&!h.separated);
  h.separated=true;
  seat(panel,'power');
  assert.equal(panel.step(),'keep');
});
