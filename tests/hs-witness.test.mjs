import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment,work,signContract,recordShipment} from '../public/modules/hs-state.js';
import {nextScene} from '../public/modules/hs-finale.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import {arriveCanal,acceptOrder,enterSite,leaveSite,reportOrder,nightAt17} from '../public/modules/hs-canal.js';
import {cargoPose} from '../public/modules/hs-flow-view.js';
import {makeModel} from '../public/modules/ac60-machine.js';

function fresh(id='verrerie'){
  const s=newGame(),inv=equipment(s);
  signContract(s,inv,'Alex');
  Object.assign(s,{zone:'plant',scene:'walk',shift:'active',minute:480,day:3});
  s.facts.dressed=true;
  Object.assign(s.line,{plug:1,connected:true,incident:true,shipped:1});
  Object.assign(s.safety,{complete:true,cordFault:false});
  nextScene(s,'end');
  assert.ok(arriveCanal(s,inv));assert.ok(acceptOrder(s,id));assert.ok(enterSite(s,inv,id));
  return s;
}
function mount(s){
  const inv=equipment(s),journal=[];
  let plant;
  const options={s,inv,notify(text){journal.push(text);},sound(){},speak(_,text){journal.push(text);},save(){},work:id=>work(s,id)};
  const safety=intervention({...options,plant:()=>plant});
  plant=createPlant({...options,canUse:safety.canUse,warn:safety.warn});
  const tick=(n=1)=>{while(n-->0)plant.tick(.1,null);};
  function door(open){
    assert.ok(plant.cabinets.set('B',open));
    tick(10);
  }
  function repair(){
    assert.ok(safety.use('borrow004'));
    assert.ok(safety.energy('powerB'));door(true);
    assert.ok(placeTool(s.safety,'pliers','main'));
    assert.ok(plant.service('B','Q2','3','repair').ok);
    stowTool(s.safety);door(false);
    assert.ok(safety.energy('powerB'));
    plant.use('resetB');
  }
  function pose(){
    return cargoPose(s.line,plant.machines).positions.get(s.line.trial.id);
  }
  return {inv,plant,tick,safety,repair,door,pose,journal};
}

test('S5 ne signe aucun essai, y compris si on rend la trousse et retourne au quai',()=>{
  const s=fresh(),t=mount(s);
  t.repair();t.tick(240);t.safety.use('case004');
  assert.ok(leaveSite(s,t.inv));
  assert.equal(reportOrder(s),false);
  assert.equal(s.canal.ready,false);
});

test('Verrerie · le même casier traverse A, attend, voyage sur B et retrouve sa position après une nuit',()=>{
  let s=fresh(),t=mount(s);
  const witness=s.line.trial.id;
  assert.match(witness,/42$/);
  assert.equal(s.line.inA,witness);
  const initial=t.pose();
  t.tick(400);
  assert.equal(s.line.buffer,witness);
  assert.ok(t.pose().x>initial.x+1);
  assert.ok(s.line.stackA.length>=2);
  assert.ok(t.journal.some(text=>text.includes('prénom')));
  t.repair();
  assert.ok(t.plant.machines.B.armed);
  assert.equal(s.line.trial.passed,false);
  assert.equal(s.line.runB,false);
  t.plant.use('soloB');
  for(let n=0;n<200&&!(s.line.fork>.12);n++)t.tick();
  assert.ok(s.line.fork>.12);
  const halfway=t.pose();
  t.safety.use('case004');
  assert.ok(leaveSite(s,t.inv));assert.equal(reportOrder(s),false);assert.ok(nightAt17(s));
  s=JSON.parse(JSON.stringify(s));
  assert.ok(enterSite(s,equipment(s),'verrerie'));t=mount(s);
  assert.deepEqual(t.pose(),halfway);
  t.tick(200);
  assert.equal(s.line.trial.passed,true);
  assert.ok(t.pose().x>4);
  assert.ok(t.journal.includes('Salut, Dominique.'));
  assert.equal(t.journal.filter(text=>text.includes('prénom')).length,0);
  assert.equal(s.line.units,0);
  assert.equal(s.today.units,0);
  assert.equal(recordShipment(s,[witness,'temoin/verrerie/43']),0);
  const parts=Object.fromEntries(makeModel(t.plant.assembly).parts.map(p=>[p.name,p]));
  t.plant.animate(parts,{t:1,dt:.05},t.plant.world.spawn);
  assert.equal(parts.witness42.visible,true);
  assert.equal(parts.witness42.matrix[12],t.pose().x);
  assert.ok(leaveSite(s,t.inv));assert.ok(reportOrder(s));
  assert.equal(reportOrder(s),false);
});

test('Nouvelle coupure sur B après une réussite · réparer et réarmer ne réutilise pas la preuve',()=>{
  const s=fresh(),t=mount(s);
  t.repair();t.plant.use('autoB');t.tick(350);
  assert.equal(s.line.trial.passed,true);
  const id=s.line.trial.id;
  assert.ok(t.safety.energy('powerB'));t.door(true);
  assert.ok(placeTool(s.safety,'pliers','main'));
  for(const op of ['cut','repair'])assert.ok(t.plant.service('B','Q2','3',op).ok);
  stowTool(s.safety);t.door(false);
  assert.ok(t.safety.energy('powerB'));t.plant.use('resetB');
  assert.equal(s.line.trial.passed,false);
  t.plant.use('startB');t.tick(300);
  assert.equal(s.line.trial.passed,true);
  assert.equal(s.line.trial.id,id);
  assert.equal(s.messages.filter(m=>m.text==='Salut, Dominique.').length,1);
});
