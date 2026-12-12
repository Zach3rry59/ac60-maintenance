import test from 'node:test';
import assert from 'node:assert/strict';
import {basePose,baseRack,baseDock,porterPose,porterStep,reserveCount,stageBase} from '../public/modules/hs-porter.js';

const callbacks={checkpoint(){},say(){},notify(){},sound(){}};
function shift(extra={}){
  return {day:1,minute:420,zone:'plant',facts:{},line:{
    incident:true,jo:6.12,stage:'production',runA:false,runB:false,stock:[],deliveries:[],floor:[],
    joLoad:[],hands:[],load:[],...extra}};
}
function run(s,until,steps=500){
  for(let i=0;i<steps;i++){
    porterStep(s,.05,callbacks);
    if(until?.(s.line))return;
  }
  assert.ok(!until,'Trajet de Jo interrompu');
}
test('A reçoit une nouvelle petite même quand les deux postes et le tampon sont occupés',()=>{
  let s=shift({stock:['p1','p2'],runA:true,inA:'a',inB:'b',buffer:'c',load:['d']});
  run(s,l=>l.joLoad.length);
  s=structuredClone(s);
  run(s,l=>l.inlet);
  assert.equal(s.line.inlet,'p1');
  run(s);
  assert.deepEqual(s.line.stock,['p2']);
  s.line.inlet=null;
  run(s,l=>l.inlet);
  assert.equal(s.line.inlet,'p2');
  assert.deepEqual(s.line.stock,[]);
});
test('Les grandes passent de la réserve aux mains de Jo, puis sur les rouleaux et B, une seule à la fois',()=>{
  let s=shift({runB:true});
  const ids=new Set();
  for(let i=0;i<9;i++){
    const count=reserveCount(s.line);
    run(s,l=>l.joBase);
    const id=s.line.joBase;
    ids.add(id);
    assert.deepEqual(basePose(s.line),{x:baseRack[0],y:.8+.14*(count-1),z:baseRack[1],yaw:0});
    assert.equal(reserveCount(s.line),count-1);
    stageBase(s);
    assert.ok(!s.line.manualBase);
    run(s,l=>l.porter.hold>=.97);
    const pose=basePose(s.line);
    assert.deepEqual(porterPose(s.line).handTarget,[pose.x,pose.y,pose.z]);
    s=structuredClone(s);
    assert.deepEqual(basePose(s.line),pose);
    run(s,l=>l.porter.hold>=3.18);
    const p=basePose(s.line);
    assert.ok(Math.hypot(p.x-baseDock[0],p.z-baseDock[1])<.02);
    run(s,l=>l.baseB);
    assert.equal(s.line.baseB,id);
    assert.equal(basePose(s.line),null);
    s.line.baseB=null;s.line.baseTransfer=.6;
    run(s,null,80);
    assert.ok(!s.line.joBase&&!s.line.baseB);
    s.line.baseTransfer=0;
  }
  assert.equal(ids.size,9);
});
test('La pose manuelle pendant la pause utilise les mêmes rouleaux sans doubler une réservation',()=>{
  const s=shift({runB:true});
  run(s,l=>l.porter.goal==='basePick');
  stageBase(s);
  const id=s.line.manualBase.id;
  run(s,null,15);
  s.life={jo:{task:'coffee'}};
  const resumed=structuredClone(s);
  stageBase(resumed);
  run(resumed,l=>l.baseB);
  assert.equal(resumed.line.baseB,id);
  assert.equal(resumed.line.baseSerial,1);
  assert.ok(!resumed.line.joBase&&!resumed.line.manualBase);
});

test('Jo lève la petite à la hauteur du stock et recule avant de se retourner. Une dépose concurrente reste en place',()=>{
  const s=shift({runA:true,stock:['p1','p2','p3','p4']});
  run(s,l=>l.joLoad.length);
  const target=porterPose(s.line).handTarget;
  assert.equal(target[1],.92+3*.14);
  run(s,null,9);
  const clear=porterPose(s.line).handTarget;
  assert.ok(clear[1]>target[1]&&clear[2]>target[2]);
  s.line.inlet='joueur';
  run(s,l=>!l.joLoad.length);
  assert.equal(s.line.inlet,'joueur');
  assert.deepEqual(s.line.stock.sort(),['p1','p2','p3','p4']);
});
