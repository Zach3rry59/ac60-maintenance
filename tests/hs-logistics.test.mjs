import {checkFuse} from './hs-gestures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment,clockIn,signContract,work,paySummary,finish,sleep,morning} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {requestTruck,packet,dropLoad,buyPallet,takeMomo,lineGoal} from '../public/modules/hs-delivery.js';
import {cargoPose} from '../public/modules/hs-plant-line.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {currentIssue,issueGoal} from '../public/modules/hs-line-issues.js';
import {dockSignal} from '../public/modules/hs-quai.js';
import {buildLoad,animateLoad} from '../public/modules/hs-load-view.js';

const eye={x:-4.61,y:1.62,z:-.46,yaw:.13,pitch:-.23};
function shift(s=newGame()){
  const inv=equipment(s),said=[];
  if(!s.contract){
    s.zone='plant';s.scene='walk';s.seed=41;
    signContract(s,inv,'Lou');attachBadge(s,inv);clockIn(s,inv);
    s.facts.dressed=true;
  }
  const plant=createPlant({s,inv,notify:t=>said.push(t),speak:(id,t)=>said.push(t),save(){},work:id=>work(s,id)});
  const use=(...ids)=>ids.forEach(id=>plant.use(id));
  function run(seconds,view=eye){
    for(let i=0;i<Math.round(seconds*10);i++)plant.tick(.1,view);
  }
  function until(done,max=130){
    let elapsed=0;
    while(!done()&&elapsed<max){run(.1);elapsed+=.1;}
    assert.ok(done(),JSON.stringify(s.line));
  }
  function start(){
    assert.ok(plant.isolateA(true));s.safety={authorized:true};
    use('plugA','socketA');run(1);assert.equal(s.line.connected,true);
    assert.ok(plant.isolateA(false));s.safety.authorized=false;
    use('resetA');run(6.5);use('estopA','resetA','startA');
    assert.equal(s.line.running,true);
  }
  function aim(id){
    const target=plant.world.targets.find(t=>t.id===id&&!t.hidden);
    assert.ok(target,id);
    const pose={...plant.world.spawn},step=approach(plant.world,pose,target);
    assert.ok(step,id);
    for(let i=0;i<700&&step(.05);i++);
    assert.equal(fpsAim(pose,plant.world)?.id,id);
    return pose;
  }
  const resume=()=>shift(JSON.parse(JSON.stringify(s)));
  return {s,l:s.line,plant,inv,use,run,until,start,resume,aim,said};
}
const ids=l=>[...l.deliveries.flatMap(d=>d.ids),...l.stock,...l.joLoad,...l.hands,...l.floor.flatMap(p=>p.ids),
  l.inlet,l.inA,l.inB,l.buffer,...l.stackA,...l.fallen,...l.load,...l.output.flat(),...l.manifest.flat()].filter(Boolean).sort();
test('Le chauffeur dépose quatre petites. Jo seul fait deux voyages sans donner le fixe',()=>{
  let t=shift();t.run(10);
  const parts=Object.fromEntries(makeModel(t.plant.assembly).parts.map(p=>[p.name,p]));
  t.plant.animate(parts,{},eye);
  assert.ok(parts.van.visible);assert.equal(t.l.dock,0);
  t.until(()=>t.l.joLoad.length===2);
  assert.equal(t.l.stock.length,0);
  t=t.resume();t.run(42);t.plant.animate(parts,{},eye);
  assert.equal(t.l.stock.length,4);assert.equal(t.l.trips,2);assert.equal(t.l.wraps,1);
  assert.equal(t.s.earned,false);
  assert.equal(t.plant.actors().find(a=>a.id==='jo').walk,0);
  assert.equal(t.s.messages.filter(m=>m.from==='Chauffeur').length,1);
  assert.deepEqual(ids(t.l),[1,2,3,4].map(i=>'in/1/'+i));
  t.aim('wrap');t.aim('palletStock');t.aim('inletA');
});
test('À deux, un voyage chacun. Les réservations et les mains survivent au rechargement',()=>{
  let t=shift();t.until(()=>t.l.joLoad.length===2);t.aim('inbound');
  t.use('inbound','inbound','inbound');
  assert.equal(t.l.hands.length,2);
  assert.equal(t.l.shared,1);
  assert.equal(packet(t.l),undefined);
  assert.ok(!t.inv.kit.items.some(o=>t.l.hands.includes(o.id)));
  t=t.resume();t.use('palletStock');t.run(40);
  assert.equal(t.l.stock.length,4);assert.equal(t.l.trips,1);
  assert.equal(t.l.helped,1);
  assert.equal(paySummary(t.s).total,500);
});
test('Le joueur en prend une seule, garde une pile au sol puis reprend avec la même cible',()=>{
  let t=shift();t.until(()=>packet(t.l)?.open);t.use('inbound');
  const id=t.l.hands[0];
  const pose={x:1,y:1.62,z:2,yaw:0,pitch:0};
  dropLoad(t.s,pose,true,t.plant.world);
  t=t.resume();t.run(34);
  assert.equal(t.l.stock.length,3);assert.equal(t.l.trips,2);
  const model=Object.fromEntries(makeModel(buildLoad).parts.map(p=>[p.name,p]));
  animateLoad(model,t.s,{t:2},pose,t.plant.world);
  t.aim('floorLoad/'+id);t.use('floorLoad/'+id);
  animateLoad(model,t.s,{t:3},pose,t.plant.world);
  assert.equal(t.l.floor.length,0);assert.equal(model.heldPallet0.visible,true);
  assert.deepEqual(t.l.hands,[id]);t.use('palletStock');assert.equal(t.l.stock.length,4);
});
test('Raccord sous consignation. La reprise et le réarmement ne donnent pas le départ',()=>{
  let t=shift();t.use('plugA','socketA');t.run(1);assert.equal(t.l.plug,0);
  t.plant.isolateA(true);
  t.s.safety={authorized:true};t.use('plugA','socketA');t.run(.4);
  t=t.resume();t.run(.8);assert.ok(t.l.connected);assert.ok(!t.plant.machines.A.power);
  t.use('resetA','startA');assert.ok(!t.plant.machines.A.armed);
  t.plant.isolateA(false);assert.ok(t.plant.machines.A.power);assert.ok(!t.plant.machines.A.armed);
  t.use('resetA');assert.ok(t.plant.machines.A.armed&&!t.l.running);
});
test('Un raccord forcé ne coupe que la commande de A, une fois, même après rechargement',()=>{
  let t=shift();
  const normalB=structuredClone(t.s.machines.B);
  const label=()=>t.plant.world.targets.find(h=>h.id==='plugA').label;
  t.s.safety.cordFault=false; // L’équipe a déjà remplacé le cordon du premier quart.
  t.plant.isolateA(true);t.use('plugA');t.run(.4);
  assert.match(label(),/Forcer/);
  t.use('socketA');t.run(1);assert.equal(t.l.connected,true);
  assert.doesNotMatch(label(),/Forcer/);
  assert.ok(t.plant.damageA(true));assert.ok(!t.plant.damageA(true));
  assert.equal(t.plant.machines.A.q2.blown.filter(Boolean).length,1);
  assert.ok(t.plant.isolateA(false));
  assert.ok(t.plant.machines.A.power&&!t.plant.machines.A.controlPowered);
  assert.ok(!t.plant.damageA(false));
  t=t.resume();t.use('resetA','startA');t.run(1);
  assert.ok(!t.plant.machines.A.controlPowered&&!t.l.running);
  assert.ok(t.plant.machines.A.q2.blown[1]);
  assert.ok(t.plant.isolateA(true));assert.ok(!t.plant.damageA(false));
  assert.ok(!t.plant.cartridge('pull'));
  Object.assign(t.s.safety,{loan:true,authorized:true,locked:true,blown:true});
  assert.ok(t.plant.cabinets.set('A',true));t.run(1);
  for(const item of t.s.safety.kit)if(item.place==='casier 004')item.place='coffret';
  checkFuse(t.s,t.plant);
  for(const step of ['pull','remove'])assert.ok(t.plant.cartridge(step));
  assert.ok(t.inv.pickup('magasin/secours'));
  for(const step of ['insert','shut'])assert.ok(t.plant.cartridge(step));
  assert.ok(t.plant.damageA(false));
  assert.ok(t.plant.cabinets.set('A',false));t.run(1);
  assert.ok(!t.plant.machines.A.controlPowered);
  assert.ok(t.plant.isolateA(false));assert.ok(t.plant.machines.A.controlPowered);
  assert.ok(!t.plant.machines.A.armed&&!t.l.running);
  assert.deepEqual(t.s.machines.B,normalB);
});
test('Deux paires puis deux achats doubles sur la même ligne. Quatre supports, une demande, huit primes',()=>{
  let t=shift();t.run(55);t.start();t.until(()=>!t.l.running,200);
  assert.equal(t.l.output.length,2);assert.equal(t.l.stock.length,0);
  assert.equal(t.l.pickup,null);assert.equal(t.l.dock,0);
  for(let i=0;i<4;i++)buyPallet(t.s);
  for(let i=0;i<2;i++){takeMomo(t.s);t.use('palletStock');}
  t.use('startA');t.until(()=>!t.l.running,200);
  assert.equal(t.l.output.length,4);assert.equal(t.l.stock.length,0);
  t.use('startA');t.run(15);assert.equal(t.l.running,false);
  requestTruck(t.s);requestTruck(t.s);t.run(6);
  t.use('ticket','startB');assert.equal(t.l.stage,'ready');
  t.use('sign','hanger');t.run(1);assert.ok(!t.l.running);
  t.use('startB');t.run(8);t=t.resume();assert.equal(t.l.manifest.length,1);
  t.run(22);assert.equal(t.l.stage,'truck');assert.equal(paySummary(t.s).total,500);
  t=t.resume();t.run(6);assert.equal(t.l.shipped,4);assert.equal(paySummary(t.s).total,1300);
  t=t.resume();requestTruck(t.s);t.use('startB');t.run(12);
  assert.equal(t.l.shipped,4);assert.equal(new Set(t.s.payroll.departures.map(e=>e.id)).size,8);
});
test('Trois palettes traitées, une expédition et deux reports. Six partent le lendemain',()=>{
  let t=shift();t.run(55);t.start();t.use('lastB');t.until(()=>!t.l.running);
  t.use('startA','finishB');t.until(()=>!t.l.running);
  assert.equal(t.l.stock.length,1);assert.equal(t.l.load.length,1);assert.equal(t.l.passed,3);
  requestTruck(t.s);t.run(6);t.use('ticket','sign','hanger','startB');t.run(15);
  assert.equal(t.l.shipped,1);assert.equal(t.l.load.length,1);assert.equal(t.l.stock.length,1);
  finish(t.s);t.s.zone='street';sleep(t.s);morning(t.s);
  assert.equal(t.s.envelopes[0].amount,700);
  t=t.resume();t.s.zone='plant';clockIn(t.s,t.inv);t.run(55);
  assert.equal(t.l.stock.length,5);assert.ok(!t.l.running);assert.equal(t.l.load.length,1);
  assert.equal(currentIssue(t.l).kind,'q2');
  t=solve(t);
  t.use('startA');t.until(()=>!t.l.running,300);
  assert.equal(t.l.output.length,3);
  requestTruck(t.s);t.run(6);t.use('ticket','startB');t.run(29);finish(t.s);
  assert.equal(t.s.envelopes[1].amount,1100);assert.equal(t.s.payroll.departures.length,8);
});

function solve(t){
  const e=currentIssue(t.l),kind=e.kind;
  assert.equal(e.phase,'open');
  const target=id=>{t.aim(id);t.use(id);};
  if(kind==='order'){
    target('slip');assert.equal(e.phase,'open');
    target('ticket');assert.ok(!t.l.ticket);
    target('slip');
  }else if(kind==='skew'){
    assert.ok(t.l.stock.includes(t.l.skew));
    t.use('startA');assert.ok(!t.l.running);
    target('skew');
  }else if(kind==='scrap'){
    assert.equal(dockSignal(t.l,t.inv).physical,true);
    target('sign');
    assert.equal(dockSignal(t.l,t.inv).physical,false);
  }else{
    target('serviceB');assert.equal(e.phase,'open');
    if(kind==='q2'){
      assert.ok(t.plant.machines.B.q2.blown[1]);assert.ok(!t.plant.machines.B.controlPowered);
      assert.ok(!t.plant.machines.A.q2.blown[1]);
      target('startB');target('plugB');
    }else{
      const signal=dockSignal(t.l,t.inv);
      assert.equal(signal.physical,false);assert.equal(signal.input,true);assert.equal(signal.detected,kind==='cell');
      target('sensor');target('inputsB');
      assert.equal(e.readings.sensor.value,signal.detected);
      assert.equal(e.readings.inputsB.value,true);
      target('serviceB');assert.equal(e.phase,'open');
      assert.equal(issueGoal(t.s,t.inv).id,'rackB');
      target('rackB');assert.equal(issueGoal(t.s,t.inv).id,'inputsB');
      t.inv.at('main').reading={pages:{18:{seenDay:t.s.day}}};target('rackB');
      target('inputsB');
    }
    target('serviceB');assert.equal(e.phase,'service');assert.ok(!t.plant.machines.B.power);
    t.run(5);t=t.resume();t.run(4);assert.equal(currentIssue(t.l).phase,'service');
    t.run(4);assert.equal(currentIssue(t.l).phase,'return');assert.ok(!t.plant.machines.B.power);
    target('serviceB');assert.ok(t.plant.machines.B.power&&!t.plant.machines.B.armed);
    assert.ok(!t.l.running);
    t.use('resetB','startB');assert.ok(t.l.runB&&!t.l.runA&&!t.l.pausedB);
  }
  assert.ok(!currentIssue(t.l));
  assert.equal(t.s.today.diagnosis.score,['order','skew','scrap'].includes(kind)?100:90);
  return t;
}
function next(t,late=false){
  finish(t.s);t.s.zone='street';sleep(t.s);morning(t.s);
  t=t.resume();t.s.zone='plant';
  if(late)t.s.minute=690;
  assert.ok(clockIn(t.s,t.inv));
  return t;
}
function afterTutorial(){
  const t=shift();t.run(55);t.start();t.use('lastB');t.until(()=>!t.l.running);
  requestTruck(t.s);t.run(6);t.use('ticket','sign','hanger','startB');t.run(15);
  assert.equal(t.l.shipped,1);
  return t;
}
test('Quatorze services reproductibles, six manifestations résolues sans achat et reprise des postes',()=>{
  let t=afterTutorial();
  const sequence=[];
  for(let i=0;i<14;i++){
    t=next(t,i%3===2);
    const plan={...t.l.plan};
    t=t.resume();assert.deepEqual(t.l.plan,plan);
    t.run(55);const e=currentIssue(t.l);
    assert.ok(e,'incident du jour '+t.s.day);
    assert.notEqual(sequence.at(-1),e.kind);
    sequence.push(e.kind);t=t.resume();
    assert.deepEqual(currentIssue(t.l),e);
    t=solve(t);
    t.use('startA');t.until(()=>!t.l.running,300);
    // Le premier quart de reprise traite également le reliquat de deux petites.
    assert.equal(t.l.output.length,i===0?3:2);
    requestTruck(t.s);t.run(6);t.use('ticket','startB');t.run(29);
    assert.equal(t.l.shipped,2+(i+1)*2);
  }
  assert.deepEqual([...new Set(sequence)].sort(),['cell','link','order','q2','scrap','skew']);
});
test('Une visite, une pause ou un changement de jour ne répare pas le poste ni ne cumule les avaries',()=>{
  let t=next(afterTutorial());t.s.life={jo:{activity:'coffee'}};
  t.run(36);assert.equal(t.l.trips,2);assert.equal(packet(t.l).ids.length,4);
  const issue=currentIssue(t.l);
  assert.equal(issue.kind,'q2');assert.equal(t.s.earned,false);
  t=next(t);t.run(40);
  assert.deepEqual(currentIssue(t.l),issue);assert.equal(t.l.issues.length,1);
  assert.ok(t.plant.machines.B.q2.blown[1]);assert.equal(t.l.stock.length,2);
  const burned=t.inv.at('poste/B/Q2/1').id;
  t=solve(t);
  assert.notEqual(t.inv.at('poste/B/Q2/1').id,burned);
  assert.equal(t.inv.object(burned).blown,true);
  assert.equal(t.inv.object(burned).place,'rebut/'+burned);
  t.use('inbound','inbound','inbound','palletStock');
  assert.equal(t.l.stock.length,4);
  t.s.life.jo=null;t.run(65);
  assert.equal(t.l.stock.length,10);
  assert.equal(new Set(ids(t.l)).size,10);
});


test('Jo reprend la pile oubliée dans le passage, jamais un homonyme dans la rue',()=>{
  let t=shift();t.until(()=>packet(t.l)?.open);t.use('inbound');
  const id=t.l.hands[0];
  dropLoad(t.s,{x:1,y:1.62,z:2,yaw:0,pitch:0},false,t.plant.world);
  t=t.resume();t.run(38);
  assert.deepEqual(t.l.floor[0].ids,[id]);
  t.s.minute+=9;t.until(()=>t.l.joLoad.includes(id));
  assert.equal(t.l.floor.length,0);
  t=t.resume();t.run(14);
  assert.equal(t.l.stock.length,4);assert.deepEqual(ids(t.l),[1,2,3,4].map(i=>'in/1/'+i));
  t.use('palletStock','palletStock');
  assert.equal(t.s.earned,false,'Répéter le geste du stock ne donne aucun fixe.');
});
test('Une bière promise pendant le trajet attend le dépôt, sans nouvelle prise ni gaffe',()=>{
  const t=shift();t.until(()=>t.l.joLoad.length===2);
  const beer=t.inv.add('drink','beer','jo','Canette de Jo');
  t.s.facts.beerId=beer.id;
  t.run(15);assert.equal(t.l.stock.length,2);
  assert.equal(t.plant.actors().find(a=>a.id==='jo').busy,false);
  assert.equal(t.l.joLoad.length,0);assert.equal(packet(t.l).ids.length,2);
  delete t.s.facts.beerId;t.run(30);
  assert.equal(t.l.stock.length,4);
});

test('Sans Jo, la dépose guidée sur A reste immobile pendant le départ du lot précédent',()=>{
  let t=shift();t.run(55);t.start();t.use('lastB');t.until(()=>!t.l.running);
  t.s.life={jo:{activity:'coffee'}};
  t.use('palletStock');
  assert.equal(lineGoal(t.s,t.inv).id,'inletA');
  const id=t.l.hands[0];
  t.aim('inletA');t.use('inletA','palletStock');
  assert.equal(lineGoal(t.s,t.inv).id,'palletStock');
  t.use('inletA','palletStock','startA');t.run(1.5);
  assert.equal(t.l.inlet,id);
  assert.ok(t.l.inletProgress>0&&t.l.inletProgress<1);
  t.use('estopA');
  const position=()=>cargoPose(t.l,t.plant.machines).positions.get(id);
  const stopped=position();
  requestTruck(t.s);t.run(6);t.use('ticket','sign','hanger','startB');
  t.run(2);assert.equal(t.l.stage,'loading');assert.deepEqual(position(),stopped);
  t=t.resume();t.run(12);assert.equal(t.l.shipped,1);assert.deepEqual(position(),stopped);
  t.use('estopA','resetA');t.run(1);assert.deepEqual(position(),stopped);
  t.use('startA');t.run(2);assert.equal(t.l.inA,id);
});
test('Déchargement partagé · Jo peut se placer devant le stock sans intercepter le dépôt',()=>{
  const {plant}=shift(),world=plant.world;
  const stock=world.targets.find(t=>t.id==='palletStock');
  const jo=world.targets.find(t=>t.id==='jo');
  world.solids.push({id:'jo',box:[2.448,2.812,0,1.75,-1.331,-1.009]});
  for(const z of [.72,.84,1.01,1.13]){
    const pose={x:4.7,y:1.62,z,yaw:1.48,pitch:-.3};
    jo.p=[4.22,1.42,.12];
    const step=approach(world,pose,stock);
    assert.ok(step);
    for(let i=0;i<200&&step(.05);i++);
    jo.p=[2.63,1.42,-1.17];
    assert.equal(fpsAim(pose,world),stock);
    assert.ok(pose.x>stock.p[0]+.85);
  }
});
