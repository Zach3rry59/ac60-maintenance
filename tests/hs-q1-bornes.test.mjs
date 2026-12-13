import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetLocations,device} from '../public/modules/ac60-hardware.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {cabinetKeys,cabinetPins,cabinetPoint,cabinetPin,cabinetWire} from '../public/modules/hs-cabinet.js';
import {buildCabinets,cabinetSigns,moveCabinet} from '../public/modules/hs-cabinet-view.js';
import {panels} from '../public/modules/hs-plant-line.js';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {face} from '../public/modules/hs-walk.js';
import {spreadPins} from '../public/modules/hs-probes.js';
import {terminalGrip} from '../public/modules/hs-handwork.js';

test('La visée de Q1 et des 26 appareils de la platine reste indépendante dans chaque baie',()=>{
  const s=newGame();
  const {world,cabinets:doors}=createPlant({s,inv:equipment(s),notify(){},speak(){},save(){},work(){}});
  assert.deepEqual(cabinetKeys,[...cabinetLocations.keys(),'Q1']);
  const names=cabinetPins('Q1').map(p=>p.name);
  assert.deepEqual(names,['N amont','L1','L2','L3','N aval','T1','T2','T3']);
  assert.deepEqual(new Set(names),new Set(device('Q1').pins.map(p=>p.name)));
  for(const id of ['A','B']){
    const pose={x:panels[id],y:1.62,z:-.65};
    const aim=p=>fpsAim({...pose,...face(pose,p)},world)?.id;
    const target='cab/'+id+'/Q1',q=world.targets.find(t=>t.id===target);
    assert.ok(q.hidden);
    doors.set(id,true,pose);doors.update(.6);
    assert.ok(!q.hidden);
    for(const key of cabinetKeys)assert.equal(aim(cabinetPoint(id,key)),'cab/'+id+'/'+key);
    const points=names.map((name,i)=>{
      const p=cabinetPin(id,'Q1',name),w=cabinetWire(id,'Q1',name);
      assert.equal(aim(p),target);assert.equal(aim(w),target);
      assert.equal(w[0],p[0]);assert.equal(w[1]>p[1],i<4);
      assert.equal(p[1]>q.p[1],i<4);
      return {x:p[0]*80,y:-p[1]*80,row:p[1],visible:true,size:Math.max(27,name.length*7+11)};
    });
    spreadPins(points,320,480);
    assert.equal(new Set(points.map(p=>p.cy)).size,2);
    for(let i=0;i<4;i++){
      assert.equal(points[i].x,points[i+4].x);
      if(i)assert.ok(points[i].cx-points[i-1].cx>points[i-1].size);
    }
    const strips=cabinetSigns((text,x,y,z,width)=>({text,x,y,z,width}),id).filter(t=>t.x===q.p[0]&&Math.abs(t.y-q.p[1])<.03&&t.paint);
    const printed=[];
    for(const strip of strips)strip.paint({fillText:text=>printed.push(text)},640,64);
    assert.deepEqual(printed,names);
    doors.set(id,false,pose);doors.update(.6);
    assert.ok(q.hidden);
  }
});

test('Le témoin, les vis et les fils de Q1 suivent leur propre machine après reprise',()=>{
  const parts=Object.fromEntries(makeModel(buildCabinets).parts.map(p=>[p.name,p]));
  const states=JSON.parse(JSON.stringify({
    A:{q1Closed:false,service:{'Q1:N amont':{loose:true},'Q1:T3':{cut:true}}},
    B:{q1Closed:true}
  }));
  for(const [id,m] of Object.entries(states)){
    for(const key of ['leaf','front','book','estop','push','on','closed'])parts[key+id]={};
    for(const key of ['shipping','validated','wrongOrder'])parts[key]={};
    const local=key=>parts['cab:'+id+':'+key];
    const show=progress=>moveCabinet(parts,{cabinets:{[id]:{progress}}},id,m,[]);
    show(1);
    assert.equal(local('Q1').visible,true);
    assert.equal(local('Q1closed').visible,m.q1Closed);
    assert.equal(local('Q1open').visible,!m.q1Closed);
    assert.equal(local('loose:Q1:N amont').visible,id==='A');
    assert.equal(local('cut:Q1:T3').visible,id==='A');
    assert.equal(local('lead:Q1:T3').visible,id==='B');
    assert.equal(terminalGrip(m,'Q1','T3','pliers').op,id==='A'?'repair':'cut');
    for(const {name} of cabinetPins('Q1')){
      const lead=local('lead:Q1:'+name),target=cabinetWire(id,'Q1',name);
      assert.ok(lead.shift.every((v,i)=>Math.abs(v-target[i])<1e-8));
    }
    m.q1Closed=!m.q1Closed;show(1);
    assert.equal(local('Q1closed').visible,m.q1Closed);
    show(0);
    for(const key of ['Q1','Q1closed','Q1open','cut:Q1:T3','lead:Q1:T3','loose:Q1:N amont'])assert.ok(!local(key).visible);
  }
});
