import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {readMeter} from '../public/modules/hs-meter-model.js';
import {recordCall} from '../public/modules/hs-calls.js';
import {kmLeads} from '../public/modules/ac60-contactors.js';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import {useDuct} from '../public/modules/hs-ducts.js';

test('Quatre appels · signatures aux pointes, deux défauts en série et essai après intervention',()=>{
  for(const n of [1,2,3,4]){
    const s=newFreeGame({call:n}),inv=equipment(s),noop=()=>{};
    const plant=createPlant({s,inv,notify:noop,save:noop,work:noop,sound:noop,speak:noop}),m=plant.machines.A;
    const isolate=()=>{
      assert.ok(plant.isolateA(true));assert.ok(plant.cabinets.set('A',true));
      for(let i=0;i<8;i++)plant.tick(.1,null);
    };
    const trial=()=>{
      assert.ok(plant.cabinets.set('A',false));
      for(let i=0;i<9;i++)plant.tick(.1,null);
      assert.ok(plant.isolateA(false));plant.use('resetA');plant.use('startA');
      for(let i=0;i<350;i++)plant.tick(.1,null);
    };
    const tool=id=>assert.ok(placeTool(s.safety,id,'main'));
    const act=(key,op)=>{const r=plant.appliance('A',key,op);assert.ok(r.ok,r.text);};
    isolate();tool('meter');
    for(const [red,black] of [['Q2:3','Q2:4'],['Q1:T1','Q2:3'],['KM3:1','KM3:2']]){
      const r=readMeter({s,plant,station:'A',component:red.split(':')[0],tool:'meter',mode:'probe',range:'Ω',red,black});
      assert.ok(r.ok);recordCall(s,r);
    }
    const pairs=n===3?['Q1:T1,Q2:3']:['Q2:3,Q2:4'];
    if(n===4)pairs.push('KM3:1,KM3:2');
    assert.deepEqual(s.line.call.observations,pairs);
    stowTool(s.safety);
    if(n===3){
      const lane=m.service['Q2:3'].lane;
      const clips=()=>{for(const clip of [1,2]){
        const r=useDuct(s,inv,{station:'A',duct:lane,clip});assert.ok(r.ok,r.text);
      }};
      clips();const cover=inv.at('main');
      tool('pliers');
      assert.ok(plant.service('A','Q2','3','repair').ok);
      stowTool(s.safety);inv.pickup(cover.id);clips();
    }else{
      assert.ok(plant.cartridge('pull'));
      if(n!==1)assert.ok(plant.cartridge('remove'));
      assert.ok(inv.pickup(n===1?'magasin/2A':'magasin/secours'));
      assert.ok(plant.cartridge('insert'));assert.ok(plant.cartridge('shut'));
    }
    trial();
    if(n===4){
      assert.ok(m.reverser.tripped);
      assert.equal(s.line.trial.passed,false);
      isolate();
      const terminal=(op,arg,id)=>{const r=plant.terminal(op,arg,id,'A','KM3');assert.ok(r.ok,r.text);};
      tool('driver');for(const {pin} of kmLeads.KM3)terminal('terminal',pin,'driver');
      tool('pliers');for(const {pin} of kmLeads.KM3)terminal('terminal',pin,'pliers');
      tool('driver');act('KM3','latch');stowTool(s.safety);
      act('KM3','holder');assert.equal(inv.at('main').contactFaults['1-2'],'welded');
      assert.ok(inv.pickup('magasin/KM3'));act('KM3','holder');
      tool('driver');act('KM3','latch');
      tool('pliers');for(const {pin,id} of kmLeads.KM3){terminal('lead',id,'pliers');terminal('terminal',pin,'pliers');}
      tool('driver');for(const {pin} of kmLeads.KM3)terminal('terminal',pin,'driver');
      stowTool(s.safety);act('Q6','off');act('Q6','on');
      for(let i=0;i<20;i++)plant.tick(.1,null);
      if(s.line.fallen.length){plant.use('fallenA');plant.use('inletA');}
      assert.equal(s.line.inlet,s.line.trial.id);
      trial();
      assert.notEqual(s.line.inlet,s.line.trial.id);
    }
    assert.ok(s.line.trial.passed,'Appel '+n);
    assert.ok(s.line.call.result.diagnosed);
    assert.equal(s.line.call.result.conform,n!==1);
  }
});
