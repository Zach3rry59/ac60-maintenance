import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createLife} from '../public/modules/hs-life.js';
import {joActor} from '../public/modules/hs-plant-line.js';
import {joAway} from '../public/modules/hs-actors-availability.js';
import {porterStep,stageBase} from '../public/modules/hs-porter.js';
import {absent,advise} from '../public/modules/hs-mentor.js';

function tutorial(){
  const s=newGame();
  Object.assign(s,{scene:'walk',shift:'active',contract:{day:1},zone:'plant',minute:420});
  equipment(s);
  s.safety.loan=true;
  return s;
}
const pose={x:-3.1,y:1.6,z:.4,yaw:0};
const effects={say(){},sound(){},notify(){},checkpoint(){}};
function play(s,speak=()=>{}){
  const life=createLife({s,inv:equipment(s),speak});
  function tick(){
    porterStep(s,.05,effects);
    life.tick(.05,pose,{jo:joActor(s),busy:true});
  }
  function until(done){
    for(let i=0;i<900;i++){
      tick();
      if(done())return;
    }
    assert.fail('Trajet de Jo interrompu');
  }
  return {life,tick,until};
}

test('Jo distingue les erreurs et se souvient du premier geste après une reprise',()=>{
  let s=tutorial();
  const replies=[],speak=(id,text)=>{assert.equal(id,'jo');replies.push(text);};
  const mistakes=['wire','live','power','air','lock','fuse','probe','fall','plug'];
  for(const kind of mistakes){
    assert.ok(advise(s,kind,speak));
    assert.equal(absent(s),false);
  }
  assert.equal(new Set(replies).size,mistakes.length);
  assert.match(replies[5],/multimètre/);
  s=structuredClone(s);
  assert.ok(advise(s,'fuse',speak));
  assert.match(replies.at(-1),/café/);
  assert.ok(absent(s));
  assert.equal(advise(s,'wire',speak),false);
  s.day++;
  assert.equal(absent(s),false);
  assert.ok(advise(s,'fuse',speak));
  assert.equal(absent(s),false);
  s.mode='free';
  assert.equal(advise(s,'fuse',speak),false);
});

test('La réplique attend la fin de l’alerte, même après rechargement',()=>{
  let s=tutorial();
  const lines=[],speak=(id,text)=>lines.push(text);
  s.safety.alert={kind:'shock',step:0};
  advise(s,'wire',speak);
  s=structuredClone(s);
  const {tick}=play(s,speak);
  tick();
  assert.equal(lines.length,0);
  s.safety.alert=null;
  tick();tick();
  assert.equal(lines.length,1);
  assert.match(lines[0],/fil/);
});

test('Jo dépose sa palette, fait signe, prend son café et reprend le même stock. Le joueur peut alimenter B entre-temps',()=>{
  let s=tutorial();
  Object.assign(s.line,{runA:true,incident:true,stage:'production',stock:['p1','p2']});
  const {until,tick}=play(s);
  until(()=>s.line.joLoad.length);
  advise(s,'probe',()=>{});
  advise(s,'probe',()=>{});
  tick();
  assert.equal(joAway(s),false);
  assert.deepEqual(s.line.joLoad,['p1']);
  until(()=>joAway(s));
  assert.equal(s.line.inlet,'p1');
  assert.deepEqual(s.line.joLoad,[]);
  assert.equal(s.life.jo.plan[0].action,'stop');
  until(()=>s.life.jo?.plan[0]?.action==='sip');
  assert.equal(s.life.jo.x,3.069);
  s=structuredClone(s);
  const resume=play(s);
  assert.ok(resume.life.use('jo'));
  stageBase(s);
  s.line.inlet=null;
  resume.until(()=>s.line.baseB);
  assert.ok(joAway(s));
  assert.deepEqual(s.line.stock,['p2']);
  resume.until(()=>!joAway(s));
  assert.equal(s.life.cups,1);
  assert.ok(absent(s));
  resume.until(()=>s.line.inlet==='p2');
  assert.deepEqual(s.line.stock,[]);
});

test('Une grande palette en cours de dépose arrive sur B avant la pause',()=>{
  const s=tutorial();
  Object.assign(s.line,{runB:true,incident:true,stage:'production'});
  const {until}=play(s);
  until(()=>s.line.joBase);
  const base=s.line.joBase;
  advise(s,'power',()=>{});
  advise(s,'power',()=>{});
  until(()=>joAway(s));
  assert.equal(s.line.baseB,base);
  assert.equal(s.line.joBase,null);
});

test('Jo déjà au café termine cette même pause sans recommencer un trajet',()=>{
  const s=tutorial();
  s.today.units=1;
  const {until,tick}=play(s);
  until(()=>s.life.jo?.plan[0]?.action==='sip');
  const jo=s.life.jo;
  advise(s,'air',()=>{});
  advise(s,'air',()=>{});
  tick();
  assert.equal(s.life.jo,jo);
  assert.ok(jo.mentorBreak);
  until(()=>!joAway(s));
  tick();
  assert.equal(joAway(s),false);
  assert.equal(s.life.cups,1);
});
