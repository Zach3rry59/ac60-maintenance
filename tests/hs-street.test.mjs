import test from 'node:test';
import assert from 'node:assert/strict';
import {makeModel} from '../public/modules/ac60-machine.js';
import {animateStreet,buildStreet,isSheltered,streetPoints,streetSigns,streetWorld} from '../public/modules/hs-street.js';

const model=makeModel(buildStreet);
const parts=Object.fromEntries(model.parts.map(p=>[p.name,p]));
const digits=()=>Array.from({length:4},(_,i)=>Array.from({length:7},(_,s)=>Number(parts['hsDigit'+i+'_'+s].visible)).join(''));

test('La rue ne duplique ni les noms de groupes ni les cibles, les entrées restent libres',()=>{
  assert.equal(model.parts.length,Object.keys(parts).length);
  assert.equal(streetWorld.targets.length,new Set(streetWorld.targets.map(({id})=>id)).size);
  for(const part of model.parts){
    assert.ok(part.vertices.length>0&&part.vertices.every(Number.isFinite),part.name);
  }
  for(const sign of streetSigns){
    if(sign.visibleGroup)assert.ok(parts[sign.visibleGroup]);
    assert.ok(sign.p.every(Number.isFinite)&&sign.width>0&&sign.height>0);
  }
  const {spawn}=streetWorld;
  const clear=(x,z)=>streetWorld.solids.every(({box:[l,r,,,a,b]})=>x<l-.2||x>r+.2||z<a-.2||z>b+.2);
  assert.ok(clear(spawn.x,spawn.z));
  for(const [x,,z] of [streetPoints.momoEntry,streetPoints.dedeEntry]){
    for(let i=0;i<42;i++)assert.ok(clear(x,z+.9-i*.09));
  }
});

test('Les mêmes toits couvrent le joueur et arrêtent la pluie à toute qualité',()=>{
  assert.ok(isSheltered(-7,-8)&&isSheltered(-13,-5)&&isSheltered(4,7)&&isSheltered(-1.85,7));
  assert.ok(!isSheltered(0,0)&&!isSheltered(-13,-4)&&!isSheltered(4,6));
  animateStreet(parts,{t:2,low:true});
  assert.ok(parts.hsRain0.visible&&!parts.hsRain2.visible);
  for(let i=0;i<4;i++){
    const layer=parts['hsRain'+i];
    for(const f of layer.faces)for(const [x,,z] of f.points){
      assert.ok(!isSheltered(x+layer.shift[0],z));
    }
  }
  animateStreet(parts,{t:2,reduced:true});
  assert.ok(!parts.hsRain0.visible&&!parts.hsDrop.visible&&!parts.hsBasinLeak.visible);
  animateStreet(parts,{t:2,rain:false});
  assert.ok(!parts.hsRain0.visible&&!parts.hsSplash0.visible&&!parts.hsBasinLeak.visible);
});

test('Le carton et ses réparations suivent le même état après une reprise',()=>{
  const home=Object.freeze({t:.2,phone:true,floor:true,wall:true,corners:1});
  animateStreet(parts,home);
  assert.ok(parts.hsRopeLeft.visible&&!parts.hsRopeRight.visible);
  assert.ok(parts.hsLining.visible&&parts.hsWall.visible&&parts.hsWet.visible);
  assert.deepEqual(parts.hsPhone.shift,streetPoints.phone);
  assert.equal(parts.hsDrop.shift[0],streetPoints.tin[0]);
  const pos=[2.5,.04,4.3];
  animateStreet(parts,{...home,tarp:true,phone:pos});
  assert.ok(parts.hsNewRoof.visible&&parts.hsRopeRight.visible&&!parts.hsWet.visible&&!parts.hsRoof.visible);
  assert.deepEqual(parts.hsPhone.shift,pos);
  assert.ok(parts.hsDrop.shift[0]<-3);
  animateStreet(parts,{phone:false,drop:null});
  assert.ok(!parts.hsPhone.visible&&!parts.hsDrop.visible&&!parts.hsLining.visible&&!parts.hsWall.visible);
  assert.ok(parts.hsRoof.visible&&!parts.hsNewRoof.visible);
});

test('La consigne sépare insertion, centimes à régler et pièces déjà sorties',()=>{
  animateStreet(parts,{can:true});
  assert.deepEqual(parts.hsCan.shift,streetPoints.can);
  assert.ok(!parts.hsCoins.visible);
  animateStreet(parts,{crush:.5,can:[6.5,1.2,-4.32]});
  assert.ok(parts.hsRollLeft.shift[0]>0&&parts.hsRollRight.shift[0]<0);
  animateStreet(parts,{cents:20});
  assert.deepEqual(digits(),['0000000','1011111','1110110','1011111']);
  assert.ok(!parts.hsCan.visible&&!parts.hsCoins.visible);
  animateStreet(parts,{cents:0,coins:true,binOpen:true});
  assert.ok(parts.hsCoins.visible);
  assert.deepEqual(digits(),['0000000','1011111','1011111','1011111']);
  assert.equal(parts.hsBinLid.matrix[5],1);
  animateStreet(parts,{cents:0});
  assert.ok(!parts.hsCoins.visible&&parts.hsBinLid.matrix[5]<.01);
});
