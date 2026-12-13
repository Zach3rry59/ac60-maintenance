import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment,work} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {coupler,panels} from '../public/modules/hs-plant-line.js';
import {porterPose,porterStep} from '../public/modules/hs-porter.js';
import {animateActors} from '../public/modules/hs-actors.js';

function setup(){
  const s=newFreeGame(),inv=equipment(s);
  s.seed=0;
  Object.assign(s.line,{deliveries:[],resupply:1,passed:4,stock:['p1','p2']});
  createPlant({s,inv,notify(){},save(){},work(){},speak(){}});
  const outputs=[];
  const fx={pose:{x:-4.6,y:1.62,z:.4,pitch:-.13,yaw:0},plugPoint:coupler(panels.A,1),seesA:()=>true,
    checkpoint(){},say:text=>outputs.push(text),sound(){},notify(){},
    unplugA(){outputs.push('contact');return true;}};
  return {s,fx,outputs};
}
function play(s,fx,until){
  for(let i=0;i<320;i++){
    const prev=porterPose(s.line);
    porterStep(s,.05,fx);
    const next=porterPose(s.line);
    if(prev&&next)assert.ok(Math.hypot(next.x-prev.x,next.z-prev.z)<.1,'pas de téléportation');
    if(until?.(next))return;
  }
  assert.ok(!until,'Trajet de Jo interrompu');
}
test('Jo rejoint la fiche. Contact réel de sa main, un seul retrait, même en rechargeant deux fois',()=>{
  const {s,fx,outputs}=setup();
  play(s,fx,a=>a?.walk===1);
  const resumed=structuredClone(s);
  play(resumed,fx,a=>a?.gesture==='unplug'&&a.progress===1);
  assert.equal(outputs.length,1);
  assert.match(outputs[0],/sans-fil/);
  const parts={'hs:jo:HandR':{}};
  animateActors(parts,{reduced:true},[porterPose(resumed.line)]);
  const wrist=parts['hs:jo:HandR'].matrix.slice(12,15);
  assert.ok(Math.hypot(...fx.plugPoint.map((p,i)=>p-wrist[i]))<.08);
  play(resumed,fx,()=>outputs.includes('contact'));
  const again=structuredClone(resumed);
  play(again,fx);
  assert.equal(outputs.filter(v=>v==='contact').length,1);
  assert.equal(again.line.sabotage.phase,'done');
  assert.equal(again.messages.filter(m=>m.from==='Jo').length,1);
  assert.equal(again.line.porter,null);
  assert.deepEqual(again.line.stock,['p1','p2']);
});

test('Créneau de Jo distinct de la première livraison, du tuto et des autres pannes',()=>{
  for(const block of [
    ({s})=>{s.line.resupply=0;},({s})=>{s.mode='career';s.safety.loan=false;},
    ({s})=>{s.safety.complete=false;},({s})=>{s.seed=1;},
    ({s})=>{s.line.stackA=['levée'];},({s})=>{s.line.issues=[{phase:'open'}];},
    ({s})=>{s.safety.held='tester';},({s})=>{s.life={jo:{task:'coffee'}};},
    ({fx})=>{fx.seesA=()=>false;},({fx})=>{fx.pose.z=-1.45;}
  ]){
    const t=setup();
    block(t);play(t.s,t.fx);
    assert.equal(t.s.line.sabotage,undefined,String(block));
  }
  const {s,fx}=setup();
  s.mode='career';s.safety.loan=false;s.day=2;
  play(s,fx);
  assert.equal(s.line.sabotage.phase,'done');
});

test('La main du joueur, une intervention ou une charge arrivée en cours de trajet ont la priorité',()=>{
  for(const interrupt of [
    s=>{s.line.connected=false;},s=>{s.cabinets.A.open=true;},s=>{s.line.inA='p3';},
    s=>{s.day++;},s=>{s.zone='street';},s=>{s.safety.alert={kind:'shock'};}
  ]){
    const {s,fx,outputs}=setup();
    play(s,fx,a=>a?.gesture==='unplug');
    interrupt(s);
    play(s,fx);
    assert.equal(s.line.sabotage.phase,'interrupted');
    assert.equal(outputs.includes('contact'),false);
  }
});

test('Deux livraisons en libre, Jo coupe A, le joueur rebranche et les huit palettes finissent sur B',()=>{
  let s=newFreeGame();
  s.seed=0;
  const pose={x:-4.6,y:1.62,z:.4,pitch:-.13,yaw:0};
  const create=()=>createPlant({s,inv:equipment(s),notify(){},save(){},speak(){},work:id=>work(s,id)});
  let plant=create();
  const resume=()=>{s=structuredClone(s);plant=create();};
  function until(done){
    for(let i=0;i<1800&&!done();i++)plant.tick(.1,pose);
    assert.ok(done(),String(done));
  }
  until(()=>s.line.stock.length===4);
  plant.use('startA');
  until(()=>s.line.output.length===2);
  assert.ok(!s.line.sabotage);
  plant.use('restock');
  until(()=>s.line.porter?.goal==='prank');
  resume();
  until(()=>!s.line.connected);
  resume();
  assert.equal(plant.machines.A.power,false);
  assert.equal(plant.machines.B.power,true);
  assert.equal(s.line.drops,0);
  plant.use('plugA');plant.use('socketA');
  until(()=>s.line.connected);
  assert.equal(s.line.runA,false);
  plant.use('resetA');plant.use('startA');
  until(()=>s.line.output.length===4);
  assert.deepEqual(s.line.output.flat().sort(),
    ['in/1','libre/1'].flatMap(id=>[1,2,3,4].map(n=>id+'/'+n)));
  assert.equal(s.messages.filter(m=>m.text.includes('débranché A')).length,1);
});
