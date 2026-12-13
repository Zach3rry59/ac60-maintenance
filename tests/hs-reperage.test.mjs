import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment,work,signContract,workGoal} from '../public/modules/hs-state.js';
import {nextScene} from '../public/modules/hs-finale.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {placeTool} from '../public/modules/hs-toolkit.js';
import {readMeter} from '../public/modules/hs-meter-model.js';
import {markWire,identifyLead} from '../public/modules/hs-wire-study.js';
import {beginTraining,practiceGoal,practiceVat,signPractice} from '../public/modules/hs-training.js';
import {arriveCanal,acceptOrder,enterSite,canalGoal} from '../public/modules/hs-canal.js';
import {nextTarget} from '../public/modules/hs-encounters.js';

function setup(){
  const s=newGame(),inv=equipment(s);
  signContract(s,inv,'Alex');
  Object.assign(s,{zone:'plant',scene:'walk',shift:'active',minute:480,day:3});
  s.facts.dressed=true;
  Object.assign(s.line,{plug:1,connected:true,incident:true,shipped:1,issues:[{kind:'fuseA',phase:'done'}]});
  Object.assign(s.safety,{complete:true,cordFault:false});
  beginTraining(s);
  Object.assign(s.training,{phone:true,inventory:true});
  return s;
}
function mount(s){
  const inv=equipment(s);
  let plant;
  const options={s,inv,notify(){},sound(){},speak(){},save(){},work:id=>work(s,id)};
  const safety=intervention({...options,plant:()=>plant});
  plant=createPlant({...options,canUse:safety.canUse,warn:safety.warn});
  return {s,inv,plant,safety};
}
function open(t,k){
  assert.ok(t.plant.cabinets.set(k,true));
  for(let i=0;i<15;i++)t.plant.tick(.1,null);
}
function held(t,tool){assert.ok(placeTool(t.s.safety,tool,'main'));}
function locked(){
  const t=mount(setup());
  t.safety.use('borrow004');
  assert.ok(t.safety.energy('powerB'));
  assert.ok(t.safety.energy('bow','powerB'));
  held(t,'power');
  assert.ok(t.safety.energy('fit','powerB'));
  assert.ok(t.safety.energy('keep','B'));
  open(t,'B');held(t,'tester');
  return t;
}
const auto=station=>({station,tool:'tester',mode:'self',ok:true});
const probe=(t,station,black='Q2:3')=>readMeter({...t,station,tool:'tester',mode:'probe',component:'Q2',red:'Q2:1',black});
for(const [id,k,target] of [['verrerie','B','Q2'],['brasserie','A','U1'],['froid','B','Q2']]){
  test('Diagnostic libre · '+id+' · HUD et trajet secrets avant la troisième aide',async()=>{
    const s=setup(),inv=equipment(s);
    mount(s);nextScene(s,'end');arriveCanal(s,inv);
    assert.ok(acceptOrder(s,id));assert.ok(enterSite(s,inv,id));
    const t=mount(s);t.safety.use('borrow004');
    t.safety.energy(k==='A'?'power':'powerB');
    open(t,k);
    assert.equal(nextTarget(s,t.inv),'cabinet'+k);
    const {advanceHint}=await import('../public/modules/hs-canal.js');
    for(let n=0;n<3;n++){
      assert.equal(canalGoal(s).id,'cabinet'+k);
      assert.doesNotMatch(workGoal(s,t.inv).join(' '),/Q2|U1|106|fil coupé|pince|tournevis|multimètre|cartouche|borne [134]/i);
      assert.equal(advanceHint(s),n+1);
    }
    const restored=structuredClone(s);
    assert.equal(advanceHint(restored),3);assert.equal(canalGoal(restored).id,'cab/'+k+'/'+target);
    assert.equal(canalGoal(restored).id,nextTarget(restored,equipment(restored)));
    restored.canal.active='autre';
    assert.equal(advanceHint(restored),0);
  });
}

test('Exercice B · ni les contrôles de A ni la simple pose des pointes ne signent la coupe',()=>{
  const t=locked(),{s,safety}=t;
  safety.measurement(auto('A'));
  assert.equal(safety.measurement(probe(t,'B')),false);
  held(t,'pliers');
  assert.equal(t.plant.service('B','Q2','3','cut').ok,false);
  assert.equal(t.plant.machines.B.q2.positions[106],'3');
  assert.ok(!s.training.snipped);
});
test('Exercice B · les trois traces concernent le même poste, le même exercice et le même prêt',()=>{
  let t=locked();
  assert.ok(t.safety.measurement(auto('B')));
  assert.equal(t.safety.measurement(probe(t,'B','Q2:2')),false);
  assert.ok(t.safety.measurement(probe(t,'B')));
  assert.ok(!practiceVat(t.s));
  t=mount(structuredClone(t.s));
  t.safety.measurement(auto('A'));
  assert.ok(!practiceVat(t.s));
  assert.ok(t.safety.measurement(auto('B')));
  assert.ok(practiceVat(t.s));
  assert.equal(t.s.line.readings.filter(r=>r.station==='B').length,3);
  assert.equal(t.s.safety.proof===2,false);
  assert.ok(t.safety.energy('unlock','powerB'));
  assert.equal(practiceVat(t.s),false);
  t.safety.use('case004');t.safety.use('borrow004');
  held(t,'power');t.safety.energy('fit','powerB');t.safety.energy('keep','B');
  assert.equal(practiceVat(t.s),false);
});
test('Exercice B · le réarmement seul et un essai du poste A ne signent jamais la fiche',()=>{
  const t=locked(),{s}=t;
  markWire(s,'B','106','sheet');
  assert.equal(practiceGoal(s,t.inv).id,'vatSelf');
  t.safety.measurement(auto('B'));
  assert.equal(practiceGoal(s,t.inv).id,'cab/B/Q2');
  t.safety.measurement(probe(t,'B'));
  assert.equal(practiceGoal(s,t.inv).id,'vatSelf');
  t.safety.measurement(auto('B'));
  held(t,'pliers');
  assert.ok(t.plant.service('B','Q2','3','cut').ok);
  assert.ok(s.training.snipped);
  assert.ok(t.plant.service('B','Q2','3','repair').ok);
  held(t,'driver');
  assert.ok(t.plant.service('B','Q2','3','turn').ok);
  assert.ok(t.plant.service('B','Q2','3','turn').ok);
  assert.ok(t.plant.cabinets.set('B',false));
  for(let i=0;i<15;i++)t.plant.tick(.1,null);
  for(const [op,key] of [['unlock','powerB'],['bow','powerB'],['powerB']])assert.ok(t.safety.energy(op,key));
  t.plant.use('resetB');
  assert.ok(!s.training.verified);
  s.line.trial={station:'A',passed:true};
  assert.equal(signPractice(s,t.plant.machines.B,()=>{},()=>{}),false);
});
for(const sheetFirst of [true,false]){
  test('Repérage croisé du vrai 106 de B, reprise depuis '+(sheetFirst?'le schéma':'la platine'),()=>{
    let t=locked();
    const sheet=()=>markWire(t.s,'B','106','sheet');
    const locate=()=>identifyLead(t.s,'B','Q2','3');
    markWire(t.s,'A','106','sheet');
    identifyLead(t.s,'B','Q2','1');
    (sheetFirst?sheet:locate)();
    assert.ok(!t.s.training.distribution);
    assert.deepEqual(t.s.line.wireMark,{station:'B',wire:'106',source:sheetFirst?'sheet':'cabinet'});
    t=mount(structuredClone(t.s));
    (sheetFirst?locate:sheet)();
    assert.ok(t.s.training.distribution);
  });
}
test('Le repérage suit la bague déplacée et ne reconnaît pas une borne vide',()=>{
  const t=locked();
  const b=t.s.machines.B.state;
  markWire(t.s,'B','106','sheet');
  b.q2.positions[106]='';
  assert.equal(identifyLead(t.s,'B','Q2','3'),undefined);
  assert.ok(!t.s.training.distribution);
  b.q2.positions[107]='3';b.q2.positions[106]='1';
  identifyLead(t.s,'B','Q2','3');assert.ok(!t.s.training.distribution);
  identifyLead(t.s,'B','Q2','1');assert.ok(t.s.training.distribution);
});
