import test from 'node:test';
import assert from 'node:assert/strict';
import {makeModel} from '../public/modules/ac60-machine.js';
import {localPoint} from '../public/modules/ac60-mechanisms.js';
import {flankPoint,q1Point,energyTravel} from '../public/modules/hs-energy.js';
import {buildBarriers,animateBarriers,barrierSigns} from '../public/modules/hs-barriers.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';

test('Q1 de A et B · chaque poignée est sur la tôle gauche et pivote de I vers 0',()=>{
  const parts=Object.fromEntries(makeModel(buildBarriers).parts.map(p=>[p.name,p]));
  const s={line:{isolatedA:false,isolatedB:false},safety:{}};
  const signs=barrierSigns();
  for(const [id,panelX,handle] of [['A',-5.55,parts.hsSafePower],['B',-1.43,parts.hsSafePowerB]]){
    const tip=()=>{
      animateBarriers(parts,s,null,{reduced:true});
      return localPoint(handle.matrix,[0,.09,0]);
    };
    const top=tip(),origin=q1Point(id,[-6.43,1.41,-1.934]);
    assert.ok(Math.abs(origin[0]-panelX+.066)<1e-6);
    assert.equal(origin[2],-2.385);
    assert.equal(top[2],origin[2]);
    assert.ok(top[1]>origin[1]);
    s.line['isolated'+id]=true;
    const left=tip();
    assert.equal(left[0],top[0]);
    assert.ok(left[2]<origin[2]);
    const legend=signs.find(p=>p.text==='Q1 • '+id);
    assert.equal(legend.yaw,-Math.PI/2);
    assert.equal(legend.p[2],origin[2]);
    assert.ok(legend.p[0]<panelX&&legend.p[0]>origin[0]);
    const zero=signs.find(p=>p.text==='0'&&Math.abs(p.p[0]-panelX)<.1);
    assert.ok(zero.p[2]<left[2]);
  }
  assert.equal(signs.filter(p=>p.text.includes('SECTIONNEUR')).length,2);
  const air=signs.find(p=>p.text.includes('COMPRESSEUR'));
  assert.equal(air.yaw,Math.PI/2);
  assert.deepEqual(parts.hsSafeAir.matrix.slice(12,15),flankPoint([-6,1.41,-1.934]));
  assert.ok(air.p[2]>0&&parts.hsSafeAir.matrix[14]>0);
  const grip={key:'power',x:60,y:92,cx:60,cy:60,r:48,from:0};
  assert.equal(energyTravel(grip,15,93),1);
  assert.equal(energyTravel(grip,96,93),0);
});

test('Sectionneur A · manœuvre isolée à l’arrêt avant et après restitution de la trousse',()=>{
  const s=newFreeGame(),inv=equipment(s);
  let plant;
  const opts={s,inv,notify(){},sound(){},speak(){},save(){},work(){}};
  const safety=intervention({...opts,plant:()=>plant});
  plant=createPlant({...opts,canUse:safety.canUse});
  for(const loan of [true,false]){
    if(!loan)safety.use('case004');
    assert.equal(s.safety.loan,loan);
    for(const off of [true,false]){
      assert.equal(safety.energy('power'),true);
      assert.equal(s.line.isolatedA,off);
      assert.equal(s.safety.separated,off);
      assert.equal(plant.machines.A.power,!off);
      assert.equal(s.safety.complete,true);
      assert.equal(plant.machines.B.power,true);
    }
  }
  assert.equal(safety.energy('valve'),false);
  safety.use('borrow004');
  assert.equal(safety.energy('power'),true);
  assert.equal(safety.energy('bow','power'),true);
  assert.equal(s.safety.complete,false);
  assert.equal(safety.energy('power'),false);
  assert.equal(s.line.isolatedA,true);
});
