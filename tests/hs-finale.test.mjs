import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,workGoal,equipment} from '../public/modules/hs-state.js';
import {nextScene,finalTask,readyForFinale} from '../public/modules/hs-finale.js';
import {raining} from '../public/modules/hs-shelter-state.js';

test('La fin demande trois services distincts et le retour du prêt',()=>{
  const s=newFreeGame();delete s.mode;
  s.envelopes=[1,2,2].map(day=>({day,amount:500}));
  assert.equal(readyForFinale(s),false);
  s.envelopes.push({day:3,amount:500});
  assert.equal(readyForFinale(s),false);
  s.safety.loan=false;assert.equal(readyForFinale(s),true);
  nextScene(s,'summons');assert.equal(finalTask(s)[0],'sylvie');
  nextScene(s,'escort');assert.ok(raining(s));
  nextScene(s,'exit');assert.ok(!raining(s));
  nextScene(s,'bus');assert.equal(finalTask(s)[0],'bus');
  nextScene(s,'end');assert.equal(readyForFinale(s),false);
});
test('Les deux départs libres partagent la trousse et la panne de carrière',()=>{
  for(const fault of [true,false]){
    const s=newFreeGame(fault),inv=equipment(s);
    assert.equal(s.safety.complete,!fault);assert.equal(s.safety.loan,true);
    assert.ok(s.safety.kit.some(k=>k.kind==='vat'&&k.place==='coffret'));
    if(fault)assert.match(workGoal(s,inv)[0],/Baliser/);
    assert.equal(readyForFinale(s),false);
  }
});
