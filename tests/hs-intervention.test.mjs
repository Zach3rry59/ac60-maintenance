import {release,padlocks,checkFuse} from './hs-gestures.mjs';
import {placeTool,heldTool,stowTool} from '../public/modules/hs-toolkit.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,newFreeGame,equipment,signContract,clockIn,work,finish} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {intervention,installSafety,safetyGoal} from '../public/modules/hs-intervention.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';

function setup(s=newGame()){
  const inv=equipment(s);
  s.zone='plant';s.scene='walk';
  if(!s.contract){
    signContract(s,inv,'Essai');attachBadge(s,inv);clockIn(s,inv);s.facts.dressed=true;
  }
  let plant;
  const opts={s,inv,notify(){},sound(){},speak(){},save(){},work:id=>work(s,id)};
  const safety=intervention({...opts,plant:()=>plant});
  plant=createPlant({...opts,canUse:safety.canUse});
  const sync=installSafety(plant.world,s);
  const pose={...plant.world.spawn};
  const use=id=>{
    sync();
    const target=plant.world.targets.find(t=>t.id===id&&!t.hidden);
    assert.ok(target,'cible absente '+id);
    const route=approach(plant.world,pose,target);
    assert.ok(route,'trajet '+id);
    for(let i=0;i<750&&route(.05);i++);
    assert.equal(fpsAim(pose,plant.world)?.id,id);
    if(id==='doorA'){
      assert.ok(plant.cabinets.set('A',!s.cabinets.A.open,pose));
      for(let j=0;j<14;j++)plant.tick(.05,null);
      return;
    }
    if(!safety.use(id))plant.use(id);
  };
  return {s,inv,safety,plant,use};
}
function checkSupply(t,finish=true){
  for(const id of ['restraintA','cutA','airCutA','purgeA']){
    assert.equal(safetyGoal(t.s,t.inv)?.id,id);t.use(id);
  }
  padlocks(t.s,t.safety);t.use('plateA');
  const h=t.s.safety;
  assert.equal(h.kit.find(x=>x.kind==='key').place,'ceinture');
  assert.equal(safetyGoal(t.s,t.inv)?.id,'toolCase');
  assert.ok(!t.plant.world.targets.some(x=>x.id==='proveA'));
  assert.ok(t.inv.caseCarried());
  assert.ok(!t.plant.world.targets.some(x=>x.id==='toolCase'&&!x.hidden));
  const self={tool:'tester',mode:'self',station:'A',ok:true};
  assert.ok(!t.safety.measurement(self));
  assert.ok(placeTool(h,'meter','main'));
  assert.ok(!t.safety.measurement(self));
  assert.ok(!t.safety.measurement({...self,tool:'meter'}));
  assert.ok(placeTool(h,'tester','main'));
  assert.equal(heldTool(h).id,'A004/tester');
  assert.equal(safetyGoal(t.s,t.inv)?.id,'vatSelf');
  assert.ok(t.safety.measurement(self));
  assert.ok(!t.plant.world.targets.some(x=>x.id==='testA'));
  assert.equal(safetyGoal(t.s,t.inv)?.id,'doorA');
  const contact={...self,mode:'probe',component:'Q2',expected:true,zero:true};
  assert.ok(!t.safety.measurement(contact));
  t.use('doorA');
  assert.equal(safetyGoal(t.s,t.inv)?.id,'cab/A/Q2');
  assert.ok(!t.safety.measurement({...contact,component:'Q3'}));
  assert.ok(!t.safety.measurement({...contact,zero:false}));
  assert.ok(!t.safety.measurement({...contact,station:'B'}));
  assert.ok(t.safety.measurement(contact));
  assert.equal(h.authorized||false,false);
  if(finish){assert.ok(t.safety.measurement(self));stowTool(h);if(!h.blown)t.use('doorA');}
}
for(const shortcut of [false,true])test('Jo · '+(shortcut?'pancarte sur A':'plots et chaîne')+' · raccord hors énergie, reprise et restitution',()=>{
  let t=setup();
  t.use('jo');
  assert.ok(t.s.safety.loan);
  if(shortcut)t.use('noticeA');
  else {t.use('markerLeft');t.use('markerRight');t.use('chainA');}
  checkSupply(t,false);
  t=setup(JSON.parse(JSON.stringify(t.s)));
  assert.equal(safetyGoal(t.s,t.inv)?.id,'vatSelf');
  assert.equal(heldTool(t.s.safety).id,'A004/tester');
  assert.ok(t.safety.measurement({mode:'self',tool:'tester',station:'A',ok:true}));
  stowTool(t.s.safety);
  assert.ok(t.s.safety.authorized);
  assert.equal(safetyGoal(t.s,t.inv)?.id,'doorA');t.use('doorA');
  t.use('plugA');
  for(let i=0;i<12;i++)t.plant.tick(.05,null);
  t.use('socketA');
  for(let i=0;i<24;i++)t.plant.tick(.05,null);
  assert.ok(t.s.line.connected);
  assert.ok(!t.plant.machines.A.power);
  t.use('plateA');release(t.s,t.safety);
  for(const id of [shortcut?'noticeA':'chainA']){
    assert.equal(safetyGoal(t.s,t.inv)?.id,id);t.use(id);
  }
  assert.equal(t.s.today.diagnosis.score,shortcut?85:100);
  assert.equal(t.s.line.running,false);
  assert.ok(t.plant.machines.A.power);
  assert.ok(t.safety.use('exit'));
  assert.ok(t.safety.use('clock'));
  assert.ok(t.s.safety.loan);
  t.use('case004');assert.ok(!t.s.safety.loan);
  assert.ok(t.s.safety.kit.every(o=>o.place==='casier 004'));
  assert.ok(!t.safety.use('exit'));
  finish(t.s);assert.equal(t.s.envelopes[0].amount,500);
});
test('Absence de contrôle ou sortie interrompue · prêt et coupure restent attachés à A',()=>{
  let t=setup();
  t.use('jo');t.use('noticeA');t.use('restraintA');t.use('cutA');t.use('airCutA');t.use('purgeA');padlocks(t.s,t.safety,false);
  t.plant.use('plugA');assert.ok(t.s.line.plug);assert.ok(t.s.safety.unverified);
  assert.ok(!t.s.safety.authorized);
  t.use('case004');
  t=setup(structuredClone(t.s));
  assert.ok(t.s.safety.locked&&t.s.line.isolatedA&&!t.s.safety.loan);
  t.use('jo');assert.equal(safetyGoal(t.s,t.inv).id,'toolCase');
  t.plant.use('resetA');assert.equal(t.plant.machines.A.power,false);
  assert.equal(new Set(t.s.safety.kit.map(k=>k.id)).size,t.s.safety.kit.length);
});
test('Une source présente entraîne une décharge et le secours coupe. Le pupitre était déjà noir.',()=>{
  let t=setup();t.use('jo');
  assert.equal(t.plant.machines.A.power,false);
  t.use('plugA');
  assert.equal(t.s.safety.alert.kind,'shock');assert.equal(t.s.line.isolatedA,true);assert.equal(t.s.line.plug,0);
  assert.equal(t.s.safety.shocks,1);
  t=setup(structuredClone(t.s));assert.equal(t.s.safety.alert.kind,'shock');
  t.use('plugA');assert.equal(t.s.safety.shocks,1);t.s.safety.alert=null;
  t.use('plugA');assert.ok(t.s.line.plug);
  assert.ok(t.s.safety.unverified);assert.equal(t.s.safety.shocks,1);
  assert.deepEqual(t.plant.machines.A.q2.blown,[false,false]);
});
test('Fiche forcée · protection de A seulement à la remise en énergie, reprise après rechargement',()=>{
  let t=setup();t.use('jo');for(const id of ['markerLeft','markerRight','chainA'])t.use(id);
  const secure=()=>checkSupply(t);
  const wait=()=>{for(let i=0;i<24;i++)t.plant.tick(.05,null);};
  secure();t.use('plugA');wait();t.use('plugA');wait();
  assert.ok(t.s.safety.bent&&t.s.line.connected);
  assert.deepEqual(t.plant.machines.A.q2.blown,[false,false]);
  assert.equal(safetyGoal(t.s,t.inv).id,'plugA');t.use('plateA');release(t.s,t.safety);
  assert.equal(t.s.safety.alert.kind,'fuse');assert.ok(t.plant.machines.A.q2.blown.some(Boolean));
  assert.equal(t.plant.machines.A.controlPowered,false);assert.equal(t.s.safety.shocks,undefined);
  assert.deepEqual(t.plant.machines.B.q2.blown,[false,false]);
  t=setup(structuredClone(t.s));assert.ok(t.plant.machines.A.q2.blown.some(Boolean));t.s.safety.alert=null;
  secure();t.use('plugA');assert.equal(t.s.safety.bent,false);
  assert.ok(t.s.cabinets.A.open);
  assert.equal(safetyGoal(t.s,t.inv).id,'cab/A/Q2');
  assert.ok(!t.plant.cartridge('insert'));
  assert.ok(t.plant.cartridge('pull'));assert.ok(t.plant.cartridge('remove'));
  assert.ok(t.plant.cartridge('insert'));assert.equal(t.plant.machines.A.q2.blown[1],true);
  assert.ok(t.plant.cartridge('shut'));
  checkFuse(t.s,t.plant);
  t=setup(structuredClone(t.s));
  assert.ok(t.plant.cartridge('pull'));assert.ok(t.plant.cartridge('remove',0));
  assert.ok(t.plant.cartridge('insert',0));assert.ok(t.plant.cartridge('remove'));
  assert.equal(t.s.safety.checkedFuse.A[1],undefined);
  t=setup(structuredClone(t.s));
  assert.equal(t.plant.machines.A.q2.closed,false);
  assert.equal(t.plant.machines.A.q2.fuses[1],'');
  assert.ok(t.plant.cartridge('shut'));
  assert.ok(!t.plant.damageA(false),'un tiroir vide ne répare rien');
  assert.ok(t.plant.cartridge('pull'));
  assert.ok(t.inv.pickup('magasin/secours'));
  assert.ok(t.plant.cartridge('insert'));assert.ok(t.plant.cartridge('shut'));
  t.use('cab/A/Q2');assert.ok(!t.s.safety.blown);t.use('doorA');
  assert.deepEqual(t.plant.machines.A.q2.blown,[false,false]);assert.equal(t.plant.machines.A.power,false);
  t.use('plugA');wait();t.use('socketA');wait();t.use('plateA');release(t.s,t.safety);t.use('chainA');
  assert.equal(t.s.today.diagnosis.score,75);assert.equal(t.s.line.running,false);
  assert.ok(t.s.safety.complete&&t.plant.machines.A.power);assert.equal(t.s.safety.history.length,1);
});

test('Poste A déjà en service · coupure en marche, contrôle avant verrouillage et reprise',()=>{
  let t=setup(newFreeGame());
  assert.ok(t.s.safety.complete&&t.s.safety.loan&&t.s.line.connected);
  t.s.line.running=true;
  t.use('cutA');
  assert.ok(t.s.line.isolatedA&&!t.s.safety.restraint&&!t.s.safety.complete);
  t.use('plateA');
  t.use('doorA');
  assert.ok(placeTool(t.s.safety,'tester','main'));
  const self={tool:'tester',mode:'self',station:'A',ok:true};
  assert.ok(t.safety.measurement(self));
  assert.ok(t.safety.measurement({...self,mode:'probe',component:'Q2',expected:true,zero:true}));
  assert.ok(t.safety.measurement(self));
  assert.ok(!t.s.safety.authorized);
  stowTool(t.s.safety);t.use('doorA');
  t=setup(structuredClone(t.s));
  t.use('airCutA');t.use('purgeA');padlocks(t.s,t.safety);
  for(const id of ['markerRight','markerLeft','chainA','restraintA'])t.use(id);
  assert.ok(t.s.safety.authorized);
  t.use('plateA');release(t.s,t.safety);t.use('chainA');
  assert.ok(t.s.safety.complete&&t.plant.machines.A.power);
  assert.equal(t.s.today.diagnosis.score,100);
  t.use('case004');t.use('borrow004');t.use('restraintA');
  assert.ok(t.s.safety.restraint&&!t.s.safety.complete&&!t.s.line.isolatedA);
});

test('Jo signale la chute transmise par la ligne et le malus persiste à la reprise',()=>{
  const s=newFreeGame(),inv=equipment(s),dialog=[];
  s.mode='career';
  const station={isolateA(on){
    assert.ok(on&&!s.safety.restraint);
    s.line.isolatedA=true;s.line.drops=1;return true;
  }};
  const safety=intervention({s,inv,plant:()=>station,notify(){},save(){},sound(){},
    speak:(id,line)=>dialog.push([id,line])});
  safety.use('cutA');
  assert.equal(s.today.diagnosis.score,40);
  assert.match(s.today.diagnosis.note,/chute de palettes −20/);
  assert.ok(dialog.some(([id,line])=>id==='jo'&&line.includes('pile')));
  const again=setup(structuredClone(s));
  again.use('noticeA');
  assert.equal(again.s.today.diagnosis.score,25);
});

test('Anses indépendantes, air résiduel, clé, ordre inversé et reprise sur un avertissement',()=>{
  let t=setup();t.use('jo');
  const op=(...args)=>t.safety.energy(...args);
  assert.ok(op('valve'));assert.ok(op('vent',.5));assert.equal(t.s.safety.pressure,4.5);
  assert.ok(op('bow','air'));assert.ok(placeTool(t.s.safety,'air','main'));assert.ok(op('fit','air'));
  assert.ok(!op('valve'));assert.ok(!t.s.mentor.left);
  t=setup(JSON.parse(JSON.stringify(t.s)));
  assert.equal(t.s.safety.pressure,4.5);assert.ok(t.s.safety.bows.air);
  assert.ok(!op('valve'));assert.ok(t.s.mentor.left);
  assert.ok(op('power'));assert.ok(op('power'));
  assert.ok(!t.s.line.isolatedA&&t.s.safety.valveClosed);
  assert.ok(op('keep'));assert.ok(op('unlock','air'));assert.ok(op('bow','air'));assert.ok(op('valve'));
  assert.equal(t.s.safety.pressure,6);assert.ok(!t.s.safety.locked);
});

test('Coupe sur une phase, reprise après décharge et réparation de la même borne sur A ou B',()=>{
  for(const id of ['A','B']){
    let t=setup(newFreeGame()),other=id==='A'?'B':'A';
    const target=()=>t.plant.machines[id].q2;
    const service=op=>t.plant.service(id,'Q2','3',op);
    assert.ok(placeTool(t.s.safety,'pliers','main'));
    assert.equal(service('cut').ok,false);
    assert.ok(t.plant.cabinets.set(id,true));t.s.cabinets[id].progress=1;
    const r=service('cut');assert.ok(r.ok&&r.live);
    t.safety.shock(id,'wire');
    t=setup(JSON.parse(JSON.stringify(t.s)));
    assert.equal(t.s.safety.alert.station,id);
    assert.ok(t.plant.machines[id].service['Q2:3'].cut);
    assert.equal(target().positions['106'],'');
    assert.equal(t.plant.machines[other].q2.positions['106'],'3');
    assert.ok(!t.plant.machines[id].power&&t.plant.machines[other].power);
    assert.ok(!service('repair').ok);
    t.s.safety.alert=null;
    const fixed=service('repair');assert.ok(fixed.ok&&!fixed.live);
    assert.equal(target().positions['106'],'3');
  }
});
test('Cordon retiré · le circuit de Q2 est hors tension même avec Q1 fermé',()=>{
  const t=setup();t.use('jo');t.use('doorA');
  assert.ok(placeTool(t.s.safety,'pliers','main'));
  assert.ok(!t.plant.machines.A.power);
  assert.equal(t.plant.service('A','Q2','3','cut').live,false);
});

test('Erreur de câblage de Q2 · la fusion arrive au retour de la puissance et reste sur A',()=>{
  const t=setup(newFreeGame()),h=t.s.safety;
  t.use('cutA');t.use('doorA');
  const q=t.plant.machines.A.q2;
  const turn=pin=>assert.ok(t.plant.service('A','Q2',pin,'turn').ok);
  const connect=(type,arg)=>assert.ok(t.plant.terminal(type,arg,'pliers').ok);
  placeTool(h,'driver','main');turn('1');turn('4');
  placeTool(h,'pliers','main');
  connect('terminal','1');connect('terminal','4');
  connect('lead','107');connect('terminal','4');
  connect('lead','120');connect('terminal','1');
  placeTool(h,'driver','main');turn('1');turn('4');
  stowTool(h);
  assert.deepEqual(q.blown,[false,false]);
  assert.ok(t.safety.energy('power'));
  assert.equal(h.alert?.kind,'wiring');
  assert.deepEqual(q.blown,[false,true]);
  assert.deepEqual(t.plant.machines.B.q2.blown,[false,false]);
});
test('Une ligne libre retrouve sa marche après le retour des deux énergies sans imposer le parcours conseillé',()=>{
  const t=setup(newFreeGame());
  for(const op of ['valve','power','valve','power'])assert.ok(t.safety.energy(op));
  t.plant.use('resetA');
  assert.ok(t.plant.machines.A.power&&t.s.safety.complete);
  assert.ok(t.s.safety.unverified&&t.s.today.diagnosis.score<100);
});

test('Q1 de B · le cadenas, l’étiquette et les clés du prêt restent uniques après reprise',()=>{
  let t=setup(newFreeGame());
  const h=()=>t.s.safety,place=key=>h().kit.find(o=>o.id==='A004/'+key).place;
  const use=(...args)=>t.safety.energy(...args);
  t.use('cutB');
  assert.ok(t.plant.machines.A.power&&!t.plant.machines.B.power);
  assert.ok(use('bow','powerB')&&placeTool(h(),'power','main')&&use('fit','powerB'));
  assert.ok(placeTool(h(),'tag','main')&&use('tag','B'));
  assert.ok(!use('keep','A')&&!use('untag','A')&&!use('powerB'));
  assert.equal(place('keys'),'serrure B');
  t=setup(structuredClone(t.s));
  assert.equal(place('power'),'coupure B');
  assert.equal(place('tag'),'coupure B');
  assert.ok(h().complete&&!h().tagged&&!h().locked&&!h().separated);
  assert.ok(!placeTool(h(),'power','main')&&!use('powerB'));
  assert.ok(use('keep','B'));
  assert.equal(place('keys'),'ceinture');
  t.use('case004');t=setup(structuredClone(t.s));
  assert.equal(place('power'),'coupure B');
  assert.equal(place('keys'),'responsable de consignation');
  assert.ok(!use('powerB'));
  t.use('borrow004');
  assert.ok(use('untag','B')&&use('unlock','powerB')&&use('bow','powerB'));
  assert.equal(place('keys'),'coffret');
  assert.ok(use('powerB')&&t.plant.machines.B.power);
  assert.ok(t.plant.machines.A.power&&h().complete);
});
test('Cordon extérieur · Q1 manœuvré seul ne supprime pas le défaut initial',()=>{
  let t=setup();t.use('jo');t.use('cutA');
  assert.ok(t.s.line.isolatedA&&t.s.safety.cordFault);
  t=setup(structuredClone(t.s));t.use('plugA');
  assert.equal(t.s.safety.alert.kind,'shock');
  assert.ok(!t.s.safety.cordFault&&!t.s.line.connected);
  t=setup();t.use('jo');t.use('markerLeft');t.use('markerRight');t.use('chainA');
  assert.ok(!t.s.safety.cordFault&&!t.s.line.isolatedA);
  t.use('plugA');assert.ok(t.s.line.plug&&!t.s.safety.alert&&t.s.safety.unverified);
});
test('Amont Q1 · le secours retire la source du seul poste touché, le défaut reste après reprise',()=>{
  for(const id of ['A','B']){
    let t=setup(newFreeGame());t.use('cut'+id);
    assert.ok(t.plant.cabinets.set(id,true));t.s.cabinets[id].progress=1;
    assert.ok(placeTool(t.s.safety,'pliers','main'));
    const r=t.plant.service(id,'Q1','L2','cut');
    assert.ok(r.live);t.safety.shock(id,'wire',true);
    t=setup(structuredClone(t.s));
    assert.equal(t.plant.machines[id].supplyConnected,false);
    assert.ok(t.plant.machines[id].service['Q1:L2'].cut);
    assert.ok(t.plant.machines[id==='B'?'A':'B'].power);
    assert.equal(t.s.safety.alert.station,id);
  }
});
