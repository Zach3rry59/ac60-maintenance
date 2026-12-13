import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,newFreeGame,signContract,clockIn,finish,morning,sleep,equipment,work} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {fuseDue,fuseGoal,fusePending,takeSpare,canFitFuse} from '../public/modules/hs-fuse-shift.js';
import {currentIssue} from '../public/modules/hs-line-issues.js';
import {checkFuse} from './hs-gestures.mjs';

function resume(state){
  const s=structuredClone(state),inv=equipment(s);
  const context={s,inv,notify(){},sound(){},speak(){},save(){},work:id=>work(s,id)};
  const safety=intervention({...context,plant:()=>plant});
  const plant=createPlant({...context,canUse:safety.canUse});
  plant.tick(.1,null);
  return {s,plant,safety,inv};
}
function dayOne(){
  const s=newGame();
  s.zone='plant';s.scene='walk';s.facts.dressed=true;
  Object.assign(s.line,{plug:1,connected:true});
  const inv=equipment(s);
  signContract(s,inv,'Essai');attachBadge(s,inv);clockIn(s,inv);
  for(const id of [1,2]){
    const f=inv.add('parcel/fuse'+id,'fuse','closet','Fusible Q2 · '+id+'/2');
    f.owner='company';
  }
  s.line.incident=true;
  s.facts.fusesStored=s.day;
  return resume(s);
}
function tomorrow({s,inv}){
  finish(s);s.zone='street';sleep(s);morning(s);s.zone='plant';
  assert.ok(clockIn(s,inv));
  return resume(s);
}

test('Quart suivant le colis · écran noir sur A, multimètre, vrai rechange et reprise du tiroir ouvert',()=>{
  let t=dayOne();
  assert.equal(fuseDue(t.s),false);
  assert.equal(t.plant.machines.A.controlPowered,true);
  t=tomorrow(t);
  const q=()=>t.plant.machines.A.q2;
  assert.equal(currentIssue(t.s.line).kind,'fuseA');
  assert.equal(t.plant.machines.A.controlPowered,false);
  assert.equal(t.plant.machines.B.controlPowered,true);
  assert.deepEqual(q().blown,[false,true]);
  assert.equal(fuseGoal(t.s).id,'startA');
  t.plant.use('startA');
  assert.equal(fuseGoal(t.s).id,'borrow004');
  assert.match(takeSpare(t.s,t.inv),/Emprunte/);
  assert.ok(t.safety.use('borrow004'));
  assert.equal(fuseGoal(t.s).id,'markerLeft');
  assert.ok(t.safety.energy('power'));
  assert.ok(t.plant.cabinets.set('A',true));
  t.s.cabinets.A.progress=1;
  assert.ok(t.plant.cartridge('pull'));
  assert.ok(t.plant.cartridge('remove'),'diagnostic facultatif');
  assert.ok(t.plant.cartridge('insert'));assert.equal(q().blown[1],true);
  assert.ok(t.plant.cartridge('shut'));
  checkFuse(t.s,t.plant);
  assert.equal(fuseGoal(t.s).id,'cupboard');
  assert.ok(t.plant.cartridge('pull'));
  assert.ok(t.plant.cartridge('remove',0),'cartouche saine');
  assert.ok(t.plant.cartridge('insert',0));
  assert.ok(t.plant.cartridge('remove'));
  t.inv.stow();assert.ok(!t.plant.cartridge('insert'),'aucune réserve fictive');
  t=resume(t.s);
  assert.ok(!q().fuses[1]);
  assert.equal(fuseGoal(t.s).id,'cupboard');
  assert.match(takeSpare(t.s,t.inv),/Fusible Q2/);
  assert.match(takeSpare(t.s,t.inv),/déjà/);
  t=resume(t.s);
  assert.equal(t.inv.object('parcel/fuse1').place,'main');
  assert.equal(t.inv.object('parcel/fuse2').place,'closet');
  assert.ok(t.safety.use('case004'));
  assert.ok(!canFitFuse(t.s,'A',1),'rechange dans la trousse rendue');
  assert.ok(t.safety.use('jo'));
  assert.ok(canFitFuse(t.s,'A',1));
  assert.ok(t.plant.cartridge('insert'));
  assert.equal(t.inv.object('parcel/fuse1').place,'poste/A/Q2/1');
  t=resume(t.s);
  assert.ok(!t.plant.cartridge('insert'));
  assert.ok(t.plant.cartridge('shut'));
  assert.ok(t.safety.use('cab/A/Q2'));
  assert.ok(!fusePending(t.s));
  assert.equal(currentIssue(t.s.line),undefined);
  assert.equal(t.s.line.issues.at(-1).installed,'parcel/fuse1');
  assert.equal(t.inv.object('parcel/fuse2').place,'closet');
  assert.ok(t.plant.cabinets.set('A',false));
  assert.ok(t.safety.energy('power'));
  t=resume(t.s);
  assert.equal(t.plant.machines.A.controlPowered,true);
  assert.equal(t.s.line.runA,false);
  assert.equal(t.s.line.issues.filter(e=>e.kind==='fuseA').length,1);
  assert.equal(fuseDue(t.s),false);
});

test('Le colis ne supprime pas une panne en cours et ne déclenche rien en libre',()=>{
  let t=dayOne();
  const old={id:'B/1',kind:'order',phase:'open',day:1,station:'B',readings:{},text:'Bon erroné'};
  t.s.line.issues.push(old);t.s.line.orderMismatch=true;
  t=tomorrow(t);
  assert.equal(t.plant.machines.A.controlPowered,true);
  assert.deepEqual(currentIssue(t.s.line),old);
  t.plant.use('ticket');t.plant.use('slip');t.plant.tick(.1,null);
  assert.equal(currentIssue(t.s.line).kind,'fuseA');
  assert.equal(t.s.line.issues[0].phase,'done');
  t=tomorrow(t);
  assert.equal(t.s.line.issues.filter(e=>e.kind==='fuseA').length,1);
  assert.equal(t.plant.machines.A.controlPowered,false);
  const free=newFreeGame();
  free.facts.fusesStored=1;free.day=2;
  equipment(free).add('parcel/fuse2','fuse','closet','Fusible Q2');
  const sandbox=resume(free);
  assert.ok(!fusePending(sandbox.s));
  assert.ok(!canFitFuse(sandbox.s,'A',1),'sans fusible en main');
  assert.equal(sandbox.plant.machines.A.controlPowered,true);
});
