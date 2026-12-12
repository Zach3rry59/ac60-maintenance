import test from 'node:test';
import assert from 'node:assert/strict';
import {equipment,newGame} from '../public/modules/hs-state.js';
import {prepareShelter,lay,adjust,runoff,protectedBed,collecting,capacity,raining,afterNight,tickShelter} from '../public/modules/hs-shelter-state.js';
import {animateStreet,buildStreet,joIntro,streetView,streetPoints,streetWorld} from '../public/modules/hs-street.js';
import {fpsProjection} from '../public/modules/ac60-fps-renderer.js';
import {makeModel} from '../public/modules/ac60-machine.js';

function setup(){
  const s=newGame(),inv=equipment(s);
  inv.add('card','board','main','Emballage');
  inv.add('tarp','tarp','ceinture','Bâche');
  inv.add('bucket','bucket','ceinture','Seau');
  inv.add('pins','staple8','ceinture','Agrafes').count=2;
  prepareShelter(s,inv);return {s,inv};
}
const lock=(s,inv,id)=>adjust(s,inv,id,'first')&&adjust(s,inv,id,'second');
const parts=Object.fromEntries(makeModel(buildStreet).parts.map(p=>[p.name,p]));
const draw=s=>animateStreet(parts,{...s.home,t:.1,rain:raining(s)});

test('Le regard reste dans la rue, le téléphone et Jo sont visables en portrait et paysage',()=>{
  const {s}=setup();
  let prev;
  for(let i=0;i<190;i++){
    const dawn={stage:'intro',t:i/10},jo=joIntro(dawn);
    const cam=streetView({dawn:{...dawn,busy:true}},s,streetWorld.spawn);
    if(prev){
      assert.ok(Math.hypot(prev.x-jo.x,prev.z-jo.z)<.09);
      assert.ok(Math.hypot(prev.cam.x-cam.x,prev.cam.z-cam.z)<.14);
    }
    prev={...jo,cam};
    for(const [w,h] of [[390,844],[1280,720]]){
      const projection=fpsProjection(cam,w,h);
      if(i===63){
        const {visible,x,y}=projection.project(streetPoints.phone);
        assert.ok(visible&&Math.hypot(x-w/2,y-h/2)<1);
      }
      if(i===181){
        const {visible,x,y}=projection.project([jo.x,1.58,jo.z]);
        assert.ok(visible&&Math.abs(x/w-.5)<.1&&Math.abs(y/h-.5)<.12);
        const dist=Math.hypot(jo.x-cam.x,jo.z-cam.z);
        assert.ok(dist>=1.5&&dist<=2);
      }
    }
  }
});

test('Une seule feuille sert au lit, à la paroi ou au sol, sans réapparition après reprise',()=>{
  const {s,inv}=setup(),money=JSON.stringify(s.wallet);
  assert.equal(protectedBed(s),false);
  assert.ok(lay(s,inv,'card','floor'));
  assert.ok(lay(s,inv,'card','wall',1));
  assert.ok(!inv.at('floor')&&inv.at('wall')===inv.object('card'));
  assert.ok(lay(s,inv,'card','cover')&&adjust(s,inv,'card','first'));
  draw(s);assert.ok(parts.hsCeiling.visible&&parts.hsDampBed.visible&&!parts.hsWall.visible);
  assert.equal(lay(s,inv,'card','floor'),false);
  const loaded=JSON.parse(JSON.stringify(s)),bag=equipment(loaded);
  prepareShelter(loaded,bag);assert.deepEqual(loaded.home,s.home);
  assert.equal(adjust(loaded,bag,'card','second'),true);
  assert.equal(protectedBed(loaded),true);
  assert.ok(adjust(loaded,bag,'card','staple'));
  assert.equal(adjust(loaded,bag,'card','staple'),false);
  assert.equal(bag.object('pins').count,1);
  draw(loaded);
  assert.ok(parts.hsCeiling.visible&&!parts.hsLeak.visible&&parts.hsSeamcover.visible&&parts.hsRain0.visible);
  assert.equal(JSON.stringify(loaded.wallet),money);
  assert.ok(adjust(loaded,bag,'card','release')&&bag.carried(bag.object('card')));
  bag.move(bag.object('card'),'sol/1');
  assert.equal(lay(loaded,bag,'card','cover'),false);
  assert.equal(protectedBed(loaded),false);
});

test('La bâche de travers dirige la pluie sur l’oreiller, le seau réutilisable se remplit',()=>{
  const {s,inv}=setup();
  assert.ok(lay(s,inv,'tarp','roof')&&adjust(s,inv,'tarp','rotate')&&lock(s,inv,'tarp'));
  assert.equal(runoff(s.home),'pillow');
  draw(s);assert.ok(parts.hsNewRoof.visible&&parts.hsDampPillow.visible);
  const turned=parts.hsNewRoof.matrix;
  assert.ok(lay(s,inv,'bucket','drip'));
  assert.equal(collecting(s.home),false);
  assert.ok(lay(s,inv,'bucket','drip',-1));
  const sounds=[];
  tickShelter(s,1.5,x=>sounds.push(x),streetWorld.spawn);
  assert.deepEqual(sounds,['tin']);
  assert.ok(collecting(s.home)&&protectedBed(s));
  draw(s);assert.ok(parts.hsZinc.visible&&parts.hsWater.visible&&!parts.hsDampPillow.visible);
  afterNight(s);assert.equal(s.home.water,capacity);
  assert.equal(protectedBed(s),false);
  assert.ok(adjust(s,inv,'bucket','empty')&&adjust(s,inv,'bucket','release'));
  assert.ok(lock(s,inv,'tarp')&&adjust(s,inv,'tarp','rotate')&&lock(s,inv,'tarp'));
  assert.equal(protectedBed(s),true);
  draw(s);
  assert.notDeepEqual(turned,parts.hsNewRoof.matrix);
  assert.ok(!parts.hsDampPillow.visible&&!parts.hsZinc.visible&&parts.hsRain0.visible);
  s.facts.bernardJailed=true;
  draw(s);assert.ok(!parts.hsRain0.visible&&!parts.hsLeak.visible);
});

test('Une ancienne bâche entamée garde son premier coin et son exemplaire',()=>{
  const {s,inv}=setup();
  inv.move(inv.object('tarp'),'roof');s.home={corners:1};
  prepareShelter(s,inv);
  assert.deepEqual(s.home.pieces.roof,{id:'tarp',pins:1,shift:0,turn:0});
  assert.ok(adjust(s,inv,'tarp','second')&&s.home.tarp);
  const snap=JSON.stringify(s.home);
  prepareShelter(s,inv);assert.equal(JSON.stringify(s.home),snap);
});
