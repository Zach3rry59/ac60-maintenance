import test from 'node:test';
import assert from 'node:assert/strict';
import {takeColdSpare} from '../public/modules/hs-fuse-shift.js';
import {newGame,equipment,work,signContract,workGoal} from '../public/modules/hs-state.js';
import {nextScene,readyForFinale} from '../public/modules/hs-finale.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import {readMeter} from '../public/modules/hs-meter-model.js';
import {lessons,answerLesson} from '../public/modules/hs-carnet.js';
import {beginTraining,practiceGoal} from '../public/modules/hs-training.js';
import {arriveCanal,acceptOrder,enterSite,leaveSite,reportOrder,decideCase,nightAt17,worldId,canalGoal} from '../public/modules/hs-canal.js';

function setup(){
  const s=newGame(),inv=equipment(s);
  signContract(s,inv,'Alex');
  Object.assign(s,{zone:'plant',scene:'walk',shift:'active',minute:480,day:3});
  s.facts.dressed=true;
  Object.assign(s.line,{plug:1,connected:true,incident:true,shipped:1,issues:[{kind:'fuseA',phase:'done'}]});
  Object.assign(s.safety,{complete:true,cordFault:false});
  return s;
}
function mount(s){
  const inv=equipment(s);
  let plant;
  const options={s,inv,notify(){},sound(){},speak(){},save(){},work:id=>work(s,id)};
  const safety=intervention({...options,plant:()=>plant});
  plant=createPlant({...options,canUse:safety.canUse,warn:safety.warn});
  return {s,inv,plant,safety};
}
function door({plant},k,open){
  assert.ok(plant.cabinets.set(k,open));
  for(let i=0;i<15;i++)plant.tick(.1,null);
}
function town(){
  const s=setup();
  const {inv}=mount(s);
  nextScene(s,'end');
  assert.ok(arriveCanal(s,inv));
  assert.equal(arriveCanal(s,inv),false);
  assert.equal(worldId(s),'canal/rue');
  return s;
}
test('Trois rapports, trois réparations sur les postes de la carrière et une seule fin',()=>{
  let s=town();
  for(const [id,k,component,pin] of [['verrerie','B','Q2','3'],['brasserie','A','U1','+'],['froid','B','Q2','4']]){
    const inv=equipment(s);
    assert.ok(acceptOrder(s,id));
    assert.ok(enterSite(s,inv,id));
    assert.equal(worldId(s),'canal/'+id);
    const t=mount(s),other=k==='B'?'A':'B',rotor=k==='B'?'powerB':'power';
    assert.equal(t.plant.machines[other].controlPowered,true);
    assert.equal(t.plant.machines[k].controlPowered,false,id+' · symptôme');
    assert.ok(t.safety.use('borrow004'));
    assert.equal(leaveSite(s,inv),false);
    assert.ok(t.safety.energy(rotor));
    door(t,k,true);
    assert.equal(canalGoal(s).id,'cab/'+k+'/'+component);
    if(id==='froid'){
      assert.ok(t.plant.cartridge('pull',1,k));
      assert.equal(t.plant.cartridge('remove',1,k),false);
      assert.ok(t.plant.cartridge('shut',1,k));
      assert.ok(placeTool(s.safety,'meter','main'));
      const r=readMeter({s,plant:t.plant,station:k,component,tool:'meter',mode:'probe',range:'Ω',red:'Q2:3',black:'Q2:4'});
      t.safety.measurement(r);stowTool(s.safety);
      assert.equal(s.safety.checkedFuse.B[1],true);
      assert.equal(canalGoal(s).id,'cupboard');
      for(const op of ['pull','remove'])assert.ok(t.plant.cartridge(op,1,k),op);
      assert.equal(t.plant.cartridge('insert',1,k),false);
      takeColdSpare(s,inv);
      for(const op of ['insert','shut'])assert.ok(t.plant.cartridge(op,1,k),op);
      assert.equal(inv.object('canal/froid/rechange').place,'froid/B/Q2/1');
    }else{
      assert.ok(placeTool(s.safety,id==='verrerie'?'pliers':'driver','main'));
      assert.ok(t.plant.service(k,component,pin,id==='verrerie'?'repair':'turn').ok);
      stowTool(s.safety);
    }
    door(t,k,false);
    assert.ok(t.safety.energy(rotor));
    assert.ok(t.plant.machines[k].controlPowered);
    t.safety.use('case004');
    assert.ok(leaveSite(s,inv));
    assert.equal(reportOrder(s),false,'S5 manquant');
    assert.ok(nightAt17(s));
    s=structuredClone(s);
    const bag=equipment(s);
    assert.ok(enterSite(s,bag,id));
    const u=mount(s);
    assert.ok(u.plant.machines[k].controlPowered);
    u.plant.use('reset'+k);
    assert.ok(leaveSite(s,bag));
    assert.ok(reportOrder(s),id);
    assert.equal(reportOrder(s),false);
    assert.equal(acceptOrder(s,id),false);
  }
  assert.equal(s.wallet.entries.filter(o=>o.id.startsWith('canal/')).length,3);
  assert.ok(decideCase(s,'union'));
  assert.equal(decideCase(s,'public'),false);
  assert.equal(readyForFinale(s),false);
});
test('Quitter la verrerie avec un fil coupé, explorer la brasserie et retrouver la coupure',()=>{
  let s=town();
  let inv=equipment(s);
  acceptOrder(s,'verrerie');enterSite(s,inv,'verrerie');
  const t=mount(s);
  t.safety.energy('powerB');
  assert.ok(leaveSite(s,inv));
  assert.ok(enterSite(s,inv,'brasserie'));
  const other=mount(s);
  assert.equal(other.plant.machines.B.q2.positions[106],'3');
  assert.ok(other.plant.machines.A.controlPowered&&other.plant.machines.B.controlPowered);
  assert.ok(leaveSite(s,inv));
  s=structuredClone(s);inv=equipment(s);
  assert.ok(enterSite(s,inv,'verrerie'));
  const back=mount(s);
  assert.equal(back.plant.machines.B.q2.positions[106],'');
  assert.ok(s.line.isolatedB);
  assert.equal(back.plant.machines.A.q2.positions[106],'3');
  assert.equal(reportOrder(s),false);
});
test('Le carnet seul ne valide pas le fil 106. Coupure, reprise, remise en état et essai réel de B',()=>{
  let s=setup();
  s.facts.fusesStored=1;
  beginTraining(s);
  s.envelopes=[1,2,3].map(day=>({amount:500,day}));
  for(const l of lessons)assert.ok(answerLesson(s,l.id,l.correct));
  Object.assign(s.training,{distribution:true,phone:true,inventory:true});
  assert.equal(readyForFinale(s),false);
  const t=mount(s);
  assert.equal(practiceGoal(s,t.inv).id,'borrow004');
  t.safety.use('borrow004');
  assert.ok(t.safety.energy('powerB'));
  assert.ok(t.safety.energy('bow','powerB'));
  assert.ok(placeTool(s.safety,'power','main'));
  assert.ok(t.safety.energy('fit','powerB'));
  assert.ok(t.safety.energy('keep','B'));
  door(t,'B',true);
  assert.ok(placeTool(s.safety,'pliers','main'));
  assert.ok(t.plant.service('B','Q2','3','cut').ok);
  assert.equal(s.training.snipped,true);
  s=structuredClone(s);
  const u=mount(s);
  assert.match(workGoal(s,u.inv)[1],/remplacer/);
  assert.ok(u.plant.service('B','Q2','3','repair').ok);
  assert.ok(placeTool(s.safety,'driver','main'));
  for(let n=0;n<2;n++)assert.ok(u.plant.service('B','Q2','3','turn').ok);
  stowTool(s.safety);door(u,'B',false);
  assert.ok(u.safety.energy('unlock','powerB'));
  assert.ok(u.safety.energy('bow','powerB'));
  assert.ok(u.safety.energy('powerB'));
  u.plant.use('resetB');
  assert.equal(s.training.verified,3);
  assert.equal(readyForFinale(s),false);
  u.safety.use('case004');
  assert.ok(readyForFinale(s));
});
test('Le ticket d’une partie antérieure survit à la lecture facultative du carnet',()=>{
  const s=setup();
  s.envelopes=[1,2,3].map(day=>({amount:500,day}));
  beginTraining(s);
  assert.ok(answerLesson(s,lessons[0].id,lessons[0].correct));
  assert.ok(readyForFinale(s));
});
test('Un incident à la verrerie laisse la coupure sur B et réduit la prime une seule fois',()=>{
  const s=town(),inv=equipment(s);
  acceptOrder(s,'verrerie');enterSite(s,inv,'verrerie');
  const t=mount(s);
  t.safety.use('borrow004');door(t,'B',true);
  assert.ok(placeTool(s.safety,'pliers','main'));
  const r=t.plant.service('B','Q1','L1','cut');
  assert.ok(r.live&&r.ok);
  t.safety.shock('B','wire',true);
  assert.equal(s.safety.alert.station,'B');
  assert.ok(s.machines.B.state.service['Q1:L1'].cut);
  assert.equal(s.line.connectedB,false);
  assert.equal(leaveSite(s,inv),false);
  assert.equal(t.plant.machines.A.power,true);
  s.safety.alert=null;
  for(const [part,pin] of [['Q1','L1'],['Q2','3']])assert.ok(t.plant.service('B',part,pin,'repair').ok);
  stowTool(s.safety);
  door(t,'B',false);t.plant.use('plugB');
  assert.ok(t.safety.energy('powerB'));
  t.plant.use('resetB');
  t.safety.use('case004');
  assert.ok(leaveSite(s,inv));
  assert.ok(reportOrder(s));
  assert.equal(s.canal.finished.verrerie.fee,1600);
  assert.equal(reportOrder(s),false);
});
