import test from 'node:test';
import assert from 'node:assert/strict';
import {animateActors,buildActors} from '../public/modules/hs-actors.js';
import {phrase} from '../public/modules/hs-actors-voices.js';
import {fpsProjection} from '../public/modules/ac60-fps-renderer.js';

function setup(){
  const parts={};
  buildActors({group:key=>parts[key]={},box(){},cyl(){},face(){}},['jo']);
  return (z,extra={},reduced=false)=>{
    animateActors(parts,{t:16.5+z,reduced},[{id:'jo',z,walk:1,...extra}]);
    return Object.fromEntries(Object.entries(parts).filter(([,p])=>p.visible).map(([k,p])=>{
      assert.ok(Array.from(p.matrix).every(Number.isFinite),k);
      return [k.split(':')[2],Array.from(p.matrix)];
    }));
  };
}
for(const reduced of [true,false]){
  test('Pas au sol, flexion du genou, puis immobilité · mouvements réduits '+reduced,()=>{
    const draw=setup();
    draw(0);
    const a=draw(.04),b=draw(.18);
    assert.ok(Math.abs(a.LegR[14]-b.LegR[14])<1e-5);
    assert.ok(b.LegL[13]>.04);
    assert.notDeepEqual(a.ShinL,b.ShinL);
    assert.ok(b.ThighL[14]>a.ThighL[14]);
    const stop=draw(.18);
    assert.ok(Math.abs(stop.LegL[13])<1e-5);
    assert.ok(Math.abs(stop.LegR[13])<1e-5);
    assert.ok(Math.abs(stop.LegR[14]-.192)<1e-5);
  });
}
test('Les deux poignets restent sur la charge, les accessoires sont rangés',()=>{
  const draw=setup();
  draw(0);
  for(const z of [.1,.2,.3]){
    const p=draw(z,{gesture:'carry',handTarget:[0,1.04,z+.41],beer:true,coffee:true,smoke:true});
    assert.ok(!p.Cup&&!p.Stub&&!p.Can);
    for(const side of ['HandL','HandR']){
      assert.ok(Math.abs(p[side][14]-z-.343)<1e-5);
      assert.ok(Math.abs(Math.abs(p[side][12])-.29)<1e-5);
    }
  }
});
test('Regard, mâchoire, canette, cigarette et voix de quartier',()=>{
  const draw=setup(),a=draw(0,{lookTarget:[1,1.5,2],beer:true}),b=draw(0,{lookTarget:[-1,1.5,2],talk:.8,smoke:true});
  assert.notDeepEqual(a.Pupils,b.Pupils);
  assert.ok(a.Can&&!a.Jaw&&!a.Stub&&b.Jaw&&b.Stub&&!b.Can);
  for(const id of ['resident0','resident1','resident2'])assert.ok(phrase(id,'Ça tombe bien !').duration>.18);
});
test('Jo se tourne vers la personne derrière lui et reprend sa pose de travail',()=>{
  const draw=setup(),back={lookTarget:[0,1.62,-2],facePlayer:true};
  draw(0);
  const first=draw(0,back);
  assert.ok(first.Head[10]>-0.1);
  for(let i=0;i<34;i++)draw(0,back);
  assert.ok(draw(0,back).Head[10]<-.9);
  assert.ok(draw(0).Head[10]<-.9);
  for(let i=0;i<34;i++)draw(0);
  assert.ok(draw(0).Head[10]>.9);
});
test('Alerte au poste · main ouverte et aucune bouffée même en parlant',()=>{
  const draw=setup(),a=draw(0,{gesture:'stop',alarm:true,talk:.7,near:true});
  assert.ok(a.Palm);
  assert.ok(!a.Puff0&&!a.Puff1&&!a.Puff2);
});
test('À dix mètres, la silhouette garde ses bras et ses jambes. Derrière soi, seuls les proches gardent leur ombre',()=>{
  const parts={};
  buildActors({group:key=>parts[key]={},box(){},cyl(){},face(){}},['jo']);
  const cam=fpsProjection({x:0,y:1.62,z:0,pitch:0,yaw:0},980,600);
  const draw=z=>animateActors(parts,{t:5},[{id:'jo',x:0,z,distance:Math.abs(z)}],cam);
  draw(-10);
  for(const name of ['Body','Head','UpperL','ForeR','LegR','ThighL','ShinL']){
    assert.ok(parts['hs:jo:Far'+name].visible);
    assert.ok(!parts['hs:jo:'+name].visible);
  }
  draw(-5);
  assert.ok(parts['hs:jo:Head'].visible&&parts['hs:jo:Stubble'].visible);
  draw(8);
  assert.ok(Object.values(parts).every(p=>!p.visible));
  draw(2);
  assert.ok(parts['hs:jo:Body'].visible);
});
