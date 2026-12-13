import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {cabinetKeys} from '../public/modules/hs-catalog.js';
import {deviceStatus} from '../public/modules/hs-device-view.js';
import {kmLeads,kmIssues} from '../public/modules/ac60-contactors.js';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';

function setup(s=newFreeGame()){
  const inv=equipment(s),noop=()=>{};
  const plant=createPlant({s,inv,notify:noop,work:noop,speak:noop,sound:noop,save:noop});
  const use=(key,action,index)=>plant.appliance('A',key,action,index);
  return {s,inv,plant,a:plant.machines.A,b:plant.machines.B,use};
}
function open(t){
  assert.ok(t.plant.cabinets.set('A',true));
  t.plant.cabinets.update(.7);
  assert.ok(t.plant.isolateA(true));
}
test('Deux postes, toutes les façades et leurs repères se lisent sans mission',()=>{
  const t=setup(),model=makeModel(t.plant.assembly);
  const parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
  assert.equal(model.parts.length,Object.keys(parts).length);
  for(const key of cabinetKeys){
    if(key!=='Q2')assert.equal(typeof deviceStatus(t.a,key),'string');
    if(!['Q2','KM3','KM4'].includes(key)){
      assert.ok(t.a.appliances[key].id.endsWith('A/'+key));
      assert.ok(t.b.appliances[key].id.endsWith('B/'+key));
    }
  }
  open(t);t.plant.cabinets.set('B',true);t.plant.cabinets.update(.7);
  assert.equal(parts['cab:A:drawerQ8'].faces,parts['cab:B:drawerQ8'].faces);
  assert.ok(t.use('Q8','pull').ok);
  assert.ok(t.use('Q8','remove',1).ok);
  t.plant.animate(parts,{t:0},{...t.plant.world.spawn});
  for(const i of [0,1,2]){
    assert.equal(parts['cab:A:Q8fuse'+i].visible,i!==1);
    assert.equal(parts['cab:B:Q8fuse'+i].visible,false);
  }
  assert.equal(parts['cab:A:U1Led0'].visible,false);
  assert.equal(parts['cab:B:U1Led0'].visible,true);
});
test('Q4 et Q8 · cartouche fondue déplacée et indisponible sur les autres postes',()=>{
  let t=setup();
  assert.ok(!t.use('Q4','pull').ok);
  t.plant.cabinets.set('A',true);t.plant.cabinets.update(.7);
  assert.ok(!t.use('Q4','pull').ok,'sous tension');
  open(t);
  const before=t.a.appliances.Q4.fuses[1].id;
  assert.ok(t.plant.damageDevice('A','Q4','blown',1).ok);
  assert.ok(t.use('Q4','pull').ok);assert.ok(t.use('Q8','pull').ok);
  assert.ok(t.use('Q8','remove',2).ok);
  const spare=t.inv.at('main');
  assert.equal(spare.checked,'inconnu');t.inv.stow();
  assert.ok(t.use('Q4','remove',1).ok);
  assert.equal(t.inv.at('main').id,before);
  assert.equal(t.inv.at('main').checked,'inconnu');
  assert.equal(t.inv.at('main').blown,true);
  assert.ok(t.use('Q8','insert',2).ok);
  assert.ok(!t.use('Q4','insert',1).ok);
  t=setup(JSON.parse(JSON.stringify(t.s)));
  assert.equal(t.a.appliances.Q4.fuses[1],null);
  assert.equal(t.a.appliances.Q8.fuses[2].id,before);
  assert.equal(t.a.appliances.Q8.fuses[2].blown,true);
  assert.equal(t.b.appliances.Q8.fuses[2].blown,false);
  assert.equal(t.inv.object(before).place,'poste/A/Q8/2');
  assert.ok(t.inv.hold(t.inv.object(spare.id)));
  assert.ok(t.use('Q4','insert',1).ok);assert.ok(t.use('Q4','shut').ok);
  assert.equal(t.a.appliances.Q4.fuses[1].blown,false);
  assert.equal(t.a.appliances.Q8.fuses[2].blown,true);
});
test('Le déclenchement impose le passage par arrêt, le bouchon et la consigne persistent',()=>{
  let t=setup();open(t);
  for(const key of ['Q3','Q5','Q6']){
    assert.ok(t.plant.damageDevice('A',key,'trip').ok);
    assert.equal(deviceStatus(t.a,key),'Déclenché');
    assert.equal(t.use(key,'on').ok,false);
    assert.ok(t.use(key,'off').ok);assert.equal(deviceStatus(t.a,key),'Ouvert');
    assert.ok(t.use(key,'on').ok);assert.equal(deviceStatus(t.a,key),'Fermé');
  }
  assert.equal(t.use('KA1','on').ok,false);
  assert.ok(t.use('XM1','plug').ok);assert.ok(t.use('R1','dial',-1).ok);
  assert.ok(t.plant.damageDevice('A','KA1','output').ok);
  t=setup(structuredClone(t.s));
  assert.equal(t.a.appliances.KA1.fault,'output');
  assert.equal(t.a.appliances.R1.setting,90);assert.equal(t.b.appliances.R1.setting,100);
  assert.equal(deviceStatus(t.a,'XF1'),'Bouchon décroché');
  assert.ok(t.use('XF1','plug').ok);assert.equal(deviceStatus(t.a,'XM1'),'Bouchon en place');
});
test('KM3 · le défaut suit la pièce déposée et la repose exige le bon corps de contacteur',()=>{
  const t=setup();open(t);
  const p=t.a.reverser.KM3;
  assert.ok(t.plant.damageDevice('A','KM3','welded').ok);
  assert.equal(t.use('KM3','holder').ok,false);
  const h=t.s.safety;
  const grip=tool=>assert.ok(placeTool(h,tool,'main'));
  const turn=pin=>{
    const action=t.plant.service('A','KM3',pin,'turn');
    assert.ok(action.ok);assert.equal(action.live,false);
  };
  const pliers=(op,arg)=>t.plant.terminal(op,arg,'pliers','A','KM3').ok;
  grip('pliers');
  assert.equal(pliers('terminal','A1'),false);
  grip('driver');
  for(const {pin} of kmLeads.KM3)turn(pin);
  grip('pliers');
  for(const {pin} of kmLeads.KM3)assert.ok(pliers('terminal',pin));
  stowTool(h);
  assert.equal(t.use('KM3','holder').ok,false);
  assert.ok(placeTool(t.s.safety,'driver','main'));
  assert.ok(t.use('KM3','latch').ok);stowTool(t.s.safety);
  assert.ok(t.use('KM3','holder').ok);
  const old=t.inv.at('main');
  assert.equal(old.contactFaults['1-2'],'welded');
  assert.ok(t.use('KM3','holder').ok);
  assert.equal(p.contactFaults['1-2'],'welded');
  assert.ok(t.use('KM3','holder').ok);
  t.inv.stow();
  assert.equal(t.use('KM3','holder').ok,false);
  const wrong=t.inv.object('magasin/power');
  assert.ok(t.inv.hold(wrong));
  assert.equal(t.use('KM3','holder').ok,false);
  assert.equal(t.inv.at('main'),wrong);
  t.inv.stow();
  const fresh=t.inv.object('magasin/KM3');
  assert.ok(t.inv.hold(fresh));
  assert.ok(t.use('KM3','holder').ok);
  assert.equal(p.contactFaults,undefined);assert.equal(p.objectId,fresh.id);
  assert.equal(old.contactFaults['1-2'],'welded');
  assert.equal(fresh.place,'poste/A/KM3');
  grip('driver');
  assert.ok(t.use('KM3','latch').ok);
  grip('pliers');
  for(const {id,pin} of kmLeads.KM3){
    assert.ok(pliers('lead',id));
    assert.ok(pliers('terminal',pin));
  }
  grip('driver');
  for(const {pin} of kmLeads.KM3)turn(pin);
  stowTool(h);
  assert.deepEqual(kmIssues(t.a.reverser),[]);
  const restored=setup(JSON.parse(JSON.stringify(t.s)));
  assert.deepEqual(kmIssues(restored.a.reverser),[]);
  assert.equal(restored.a.reverser.KM3.objectId,fresh.id);
  assert.equal(restored.inv.object(old.id).contactFaults['1-2'],'welded');
});
