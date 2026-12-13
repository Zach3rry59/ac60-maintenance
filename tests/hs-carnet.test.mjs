import test from 'node:test';
import assert from 'node:assert/strict';
import {answerLesson,lessonProgress,lessons} from '../public/modules/hs-carnet.js';

test('Carnet 004 · une fiche réussie ne valide aucun geste de la mission',()=>{
  const game={safety:{loan:true,proof:1},training:{checked:{wire:false}},facts:{dressed:true}};
  const before=structuredClone(game);
  assert.deepEqual(lessonProgress(game),{done:0,total:9});
  assert.equal(answerLesson(game,'unknown',0),false);
  assert.equal(answerLesson(game,'q1',-1),false);
  assert.deepEqual(game,before);
  const q1=lessons.find(l=>l.id==='q1');
  for(const i of [undefined,NaN,null,String(q1.correct),...q1.answers.map((_,n)=>n).filter(n=>n!==q1.correct)])
    assert.equal(answerLesson(game,'q1',i),false);
  assert.deepEqual(game,before);
  for(let n=0;n<3;n++)assert.equal(answerLesson(game,'q1',q1.correct),true);
  assert.deepEqual(lessonProgress(game),{done:1,total:9});
  before.training.lessons={q1:true};
  assert.deepEqual(game,before);
});

test('Carnet 004 · reprise d’une ancienne partie, réponses en ordre libre et progression persistante',()=>{
  let game={};
  assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
  for(const [index,l] of [...lessons].reverse().entries()){
    assert.equal(l.tips.length,3);
    assert.equal(new Set(l.answers).size,3);
    assert.ok(l.answers[l.correct]&&l.why);
    assert.equal(answerLesson(game,l.id,l.correct),true);
    game=JSON.parse(JSON.stringify(game));
    assert.deepEqual(lessonProgress(game),{done:index+1,total:lessons.length});
    assert.equal(answerLesson(game,l.id,(l.correct+1)%3),false);
    assert.equal(lessonProgress(game).done,index+1);
  }
  game.training.lessons.future=true;
  game.training.lessons.q1='oui';
  assert.equal(lessonProgress(game).done,lessons.length-1);
});
