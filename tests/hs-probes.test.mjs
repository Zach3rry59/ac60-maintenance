import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {createIntervention} from '../public/modules/hs-intervention.js';
import {meterTerminals,readMeter} from '../public/modules/hs-meter-model.js';
import {spreadPins} from '../public/modules/hs-probes.js';
import {cabinetPin} from '../public/modules/hs-cabinet.js';

function setup(){
  const s=newGame(),inv=equipment(s);
  const plant=createPlant({s,inv,notify(){},work(){},speak(){},save(){}});
  createIntervention(s);
  function probe(a,b,range,component='Q2',station='A'){
    return readMeter({s,plant,station,tool:range?'meter':'tester',component,range,
      mode:'probe',red:component+':'+a,black:component+':'+b});
  }
  return {s,plant,probe,m:plant.machines.A};
}

test('Q2 · les deux cartouches donnent une preuve distincte, dans les deux sens',()=>{
  const {s,probe,plant}=setup();
  assert.ok(plant.damageA(true));
  assert.equal(probe(3,4,'CONT').fuseIndex,undefined);
  assert.ok(plant.isolateA(true));
  assert.equal(s.safety.proof,0);
  for(const mode of ['Ω','CONT']){
    for(const [a,b] of [[4,3],[3,4]]){
      const cut=probe(a,b,mode),good=probe(a-2,b-2,mode);
      assert.equal(cut.status,'open');assert.equal(cut.fuseIndex,1);assert.equal(cut.fuseOpen,true);
      assert.equal(good.value,0);assert.equal(good.fuseIndex,0);assert.equal(good.fuseOpen,false);
    }
    assert.equal(probe(1,3,mode).fuseIndex,undefined);
    assert.equal(probe(3,4,mode,'Q2','B').status,'live');
  }
  for(const range of [undefined,'VAC','VDC'])assert.equal(probe(3,4,range).fuseIndex,undefined);
});

test('Q2 · aucune preuve en cas de contact absent ou de porte-fusibles ouvert',()=>{
  const {m,plant,probe}=setup();
  plant.isolateA(true);plant.damageA(true);
  for(const [key,value] of [['closed',false],['mounted',false],['fuses',[null,null]]]){
    const initial=m.q2[key];m.q2[key]=value;
    assert.equal(probe(3,4,'Ω').fuseOpen,undefined);
    m.q2[key]=initial;
  }
  m.q2.tight['3']=false;
  assert.equal(probe(3,4,'Ω').fuseOpen,undefined);
  assert.equal(probe(1,3).zero,false);
  assert.equal(probe(1,3).disconnected,true);
  m.q2.tight['3']=true;
  assert.equal(probe(1,3).zero,true);
});

test('L’état du conducteur modifie la lecture sur le poste concerné',()=>{
  const {m,plant,probe}=setup();
  plant.isolateA(true);
  for(const key of ['cut','loose']){
    m.service={'U1:+':{[key]:true}};
    const r=probe('+','−','VDC','U1');
    assert.equal(r.status,'floating');assert.equal(r.disconnected,true);assert.equal(r.ok,false);
    assert.equal(probe('+','−','VDC','U1','B').value,24);
  }
  m.service={};
  assert.equal(probe('+','−','VDC','U1').value,0);
});

test('Les repères ne se chevauchent pas et gardent les vis comme points d’ancrage',()=>{
  for(const key of ['Q2','KM3','X2','MOD1','U1']){
    const pins=meterTerminals(key);
    const points=pins.map(({p,name})=>{
      const [x,y]=cabinetPin('A',key,name);
      return {x:x*160+1200,y:500-y*160,row:p[1],size:Math.max(27,name.length*7+11),visible:true};
    });
    const initial=points.map(({x,y})=>[x,y]);
    spreadPins(points,1024,720);
    assert.deepEqual(points.map(({x,y})=>[x,y]),initial);
    for(const a of points){
      assert.ok(a.cx>=a.size/2&&a.cx<=1024-a.size/2);
      for(const b of points)if(a!==b)
        assert.ok(Math.abs(a.cx-b.cx)>=(a.size+b.size)/2||Math.abs(a.cy-b.cy)>=27,key);
    }
  }
});

test('Le cadran reste libre à côté des points voisins du contacteur, en portrait et en paysage',()=>{
  for(const [w,h,margin] of [[390,844,{topMargin:235}],[678,347,{left:160}],[1200,820,{right:192}]]){
    const points=Array.from({length:10},(_,i)=>({x:w*(i%5)/4,y:i>4?h*.54:110,row:i>4?1:0,size:32,visible:true}));
    spreadPins(points,w,h,margin);
    for(const a of points){
      assert.ok(a.cx>=16+(margin.left||0)&&a.cx<=w-16-(margin.right||0));
      assert.ok(a.cy>=16+(margin.topMargin||0)&&a.cy<=h-16);
      for(const b of points)if(a!==b)assert.ok(Math.abs(a.cx-b.cx)>=32||Math.abs(a.cy-b.cy)>=32);
    }
  }
});
