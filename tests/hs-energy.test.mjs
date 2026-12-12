import test from 'node:test';
import assert from 'node:assert/strict';
import {makeModel} from '../public/modules/ac60-machine.js';
import {animateBarriers,buildBarriers} from '../public/modules/hs-barriers.js';
import {energyGrip,energyTravel} from '../public/modules/hs-energy.js';

const make=()=>Object.fromEntries(makeModel(buildBarriers).parts.map(p=>[p.name,p]));
test('Sectionneur et vanne répondent à un quart de tour dans les deux sens et au glissement central',()=>{
  for(const key of ['power','valve']){
    const d={key,cx:110,cy:110,x:110,y:75,r:48,from:0};
    assert.equal(energyTravel(d,75,110),1);
    assert.equal(energyTravel(d,145,110),0);
    assert.equal(energyTravel({...d,from:1,x:75,y:110},110,75),0);
    assert.equal(energyTravel({...d,y:110},55,110),1);
    assert.equal(energyTravel({...d,y:110,from:1},160,110),0);
    assert.ok(energyTravel({...d,y:110},104,110)<.63);
  }
  for(const key of ['powerBow','airBow']){
    const d={key,x:0,y:50,r:24,from:0};
    assert.equal(energyTravel(d,0,85),1);
    assert.equal(energyTravel({...d,from:1},0,20),0);
  }
});
test('Les prises intermédiaires agissent sur les pièces 3D sans modifier la partie',()=>{
  const parts=make(),s={safety:{loan:true,bows:{power:true,air:false},kit:[]}};
  const original=structuredClone(s);
  animateBarriers(parts,s);
  const a=parts.hsSafePower.matrix,b=parts.hsSafeAir.matrix;
  assert.ok(parts.hsSafeEyepower.shift[1]<parts.hsSafeEyeair.shift[1]);
  energyGrip.set(s.safety,{power:.5});
  animateBarriers(parts,s);
  assert.notDeepEqual(parts.hsSafePower.matrix,a);
  assert.deepEqual(parts.hsSafeAir.matrix,b);
  energyGrip.delete(s.safety);
  animateBarriers(parts,s);
  assert.deepEqual(parts.hsSafePower.matrix,a);
  assert.deepEqual(s,original);
});
test('Les cadenas occupent chacun leur anse, les clés quittent la platine pour la ceinture',()=>{
  const parts=make(),keys={id:'A004/keys',place:'coffret'},h={loan:true,kit:[keys,{id:'A004/air',place:'air A'}]};
  animateBarriers(parts,{safety:h});
  assert.ok(parts.hsSafeAirLock.visible&&!parts.hsSafeLock.visible);
  assert.ok(!parts.hsSafeKeys.visible);
  keys.place='serrure A';
  animateBarriers(parts,{safety:h});
  assert.ok(parts.hsSafeKeys.visible);
  keys.place='ceinture';
  animateBarriers(parts,{safety:h});
  assert.ok(!parts.hsSafeKeys.visible);
  assert.ok(parts.hsSafeEyeair.shift[1]<parts.hsSafeEyepower.shift[1]);
});
