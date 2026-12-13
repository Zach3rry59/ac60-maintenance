import test from 'node:test';
import assert from 'node:assert/strict';
import {joGreeting} from '../public/modules/hs-talk.js';
import {advise,mentorReply} from '../public/modules/hs-mentor.js';

test('Au pointage, Jo reprend la réponse donnée à Bernard puis le travail interrompu',()=>{
  const s={day:5,contract:{day:5},facts:{answer:'pressure'},line:{issues:[]}};
  assert.match(joGreeting(s),/fuit/);
  assert.match(joGreeting(s),/004/);
  const reprise=structuredClone(s);
  reprise.day++;
  assert.match(joGreeting(reprise),/\bG\b/);
  reprise.facts.fusesStored=5;
  assert.doesNotMatch(joGreeting(reprise),/Q1/);
  reprise.safety={complete:true};
  assert.match(joGreeting(reprise),/A et B.*Q1/);
  reprise.line.issues.push({kind:'fuseA',phase:'open'});
  assert.doesNotMatch(joGreeting(reprise),/bus/);
  reprise.line.issues[0].phase='done';
  assert.match(joGreeting(structuredClone(reprise)),/J.*carnet 004/);
});

test('Jo ne commente plus les gestes après le départ des Ateliers',()=>{
  const s={shift:'active',day:3,zone:'plant',safety:{alert:{kind:'shock'}}};
  assert.ok(advise(s,'wire'));
  assert.ok(s.mentor.reply);
  s.safety.alert=null;
  s.canal={};
  const calls=[];
  mentorReply(s,(...args)=>calls.push(args));
  assert.equal(advise(s,'wire',(...args)=>calls.push(args)),false);
  assert.deepEqual(calls,[]);
  assert.equal(s.mentor.left,undefined);
});
