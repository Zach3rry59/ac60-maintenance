import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {panels} from '../public/modules/hs-plant-line.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {device,terminalPosition} from '../public/modules/ac60-hardware.js';
import {cabinetMount} from '../public/modules/ac60-hardware-camera.js';
import {cabinetFuse,cabinetHandle,cabinetPin,cabinetPoint,cabinetWire} from '../public/modules/hs-cabinet.js';
import {buildCabinets,moveCabinet} from '../public/modules/hs-cabinet-view.js';

test('Les 73 repères X2 restent entre les vis et le fil part de la vis visée',()=>{
  for(const id of ['A','B']){
    const [x,y]=cabinetPoint(id,'X2'),pins=device('X2').pins;
    for(const [index,{name}] of pins.entries()){
      const [dx,dy]=terminalPosition(index,pins.length);
      const [u,v]=cabinetPin(id,'X2',name),[a,b]=cabinetWire(id,'X2',name);
      assert.equal(u,x+dx*cabinetMount.scale);
      assert.ok(Math.abs(Math.abs(v-y-dy*cabinetMount.scale)-.112*cabinetMount.scale)<1e-8);
      assert.equal(a,u);
      assert.ok((v-y-dy*cabinetMount.scale)*(b-v)>0);
    }
    assert.equal(cabinetWire(id,'Q2','absent'),null);
    assert.ok(cabinetFuse(id,0)[0]<cabinetFuse(id,1)[0]);
    assert.ok(cabinetHandle(id,true)[1]<cabinetHandle(id,false)[1]);
  }
});

test('La vraie platine conserve les vis et les fils de chaque poste après fermeture et reprise',()=>{
  const game=newGame();
  createPlant({s:game,inv:equipment(game),notify(){},speak(){},save(){},work(){}});
  const m=game.machines.A.state;
  m.q2.tight['1']=false;
  m.service={'Q2:3':{cut:true},'X2:10':{cut:true,loose:true}};
  const save=JSON.parse(JSON.stringify(game));
  const parts=Object.fromEntries(makeModel(buildCabinets).parts.map(p=>[p.name,p]));
  const fixed=['leaf','front','book','estop','push','on','closed'];
  for(const id of ['A','B']){
    for(const key of fixed)parts[key+id]={};
    for(const name of ['shipping','validated','wrongOrder'])parts[name]={};
    const local=key=>parts['cab:'+id+':'+key],state=save.machines[id].state;
    const move=progress=>moveCabinet(parts,{cabinets:{[id]:{progress}}},id,state,[]);
    for(let i=0;i<2;i++){
      move(1);
      for(const pin of ['Q2:3','X2:10']){
        assert.equal(local('cut:'+pin).visible,id==='A');
        assert.equal(local('lead:'+pin).visible,id==='B');
        const [key,name]=pin.split(':');
        const target=cabinetWire(id,key,name);
        assert.ok(local('cut:'+pin).shift.every((v,n)=>Math.abs(v-target[n])<1e-8));
      }
      assert.equal(local('loose:Q2:1').visible,id==='A');
      assert.equal(local('loose:X2:10').visible,id==='A');
      assert.equal(local('carrier').shift[0],panels[id]);
      move(0);
      assert.ok(Object.values(parts).filter(p=>p.name?.startsWith('cab:'+id+':')).every(p=>!p.visible));
    }
  }
});
