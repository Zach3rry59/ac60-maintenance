import test from 'node:test';
import assert from 'node:assert/strict';
import {shiftFeedback} from '../public/modules/ac60-shift.js';

test('La localisation du VAT reste lisible quand Jo ouvre un OT dans la même image',()=>{
  const text='AC60-02 · Jo · L’installation ne répond pas à la remise en service.';
  const location='VAT · sur la servante';
  const notice=shiftFeedback({kind:'ot'},text,location);
  assert.ok(notice.includes(location)&&notice.includes(text));
  assert.equal(shiftFeedback({kind:'ot'},text,''),text);
  for(const kind of ['protection','incident','rappel de sécurité']){
    assert.equal(shiftFeedback({kind},'Arrêt demandé',location),'Arrêt demandé');
  }
});
