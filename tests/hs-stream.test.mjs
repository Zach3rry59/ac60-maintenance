import test from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,equipment,work} from '../public/modules/hs-state.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {cargoPose,truckSlot} from '../public/modules/hs-flow-view.js';
import {dockSignal} from '../public/modules/hs-quai.js';
import {inletSignal,requestTruck} from '../public/modules/hs-delivery.js';
import {approach} from '../public/modules/hs-walk.js';

function setup(n,s=newFreeGame()){
  const inv=equipment(s),l=s.line;
  if(n){l.deliveries=[];l.plan=null;l.stock=Array.from({length:n},(_,i)=>'n/'+i);}
  const opts={s,inv,notify(){},save(){},sound(){},speak(){},work:id=>work(s,id)};
  const safety=intervention({...opts,plant:()=>plant});
  const plant=createPlant({...opts,canUse:safety.canUse});
  const use=(...ids)=>ids.forEach(id=>{if(!safety.use(id))plant.use(id);});
  const step=()=>plant.tick(.1,null);
  function until(done,max=8000){
    for(let n=0;n<max&&!done();n++)step();
    assert.ok(done(),JSON.stringify({stage:l.stage,jam:l.jam,A:l.runA,B:l.runB,stack:l.stackA,buffer:l.buffer,load:l.load,output:l.output,base:l.baseB,inlet:l.inlet}));
  }
  function aim(id){
    const t=plant.world.targets.find(t=>t.id===id&&!t.hidden);
    assert.ok(t,id);assert.ok(approach(plant.world,{...plant.world.spawn},t),id);
  }
  return {s,l,inv,plant,use,step,until,aim,again:()=>setup(null,structuredClone(s))};
}
const ids=l=>[...l.stock,...l.joLoad,l.inlet,...l.stackA,...l.fallen,...l.hands,l.inA,l.buffer,l.inB,...l.load,...l.output.flat(),...l.manifest.flat()].filter(Boolean).sort();
test('Marche continue · 18 identifiants, A et B en parallèle, 9 places sans traversée et une seule paie',()=>{
  let t=setup(18),all=ids(t.l),overlap=false,stack=false,arrived=false;
  t.use('startA');
  t.until(()=>{
    const {l,plant}=t;
    overlap||=plant.machines.A.running&&plant.machines.B.running;
    stack||=l.stackA.length>0;
    arrived||=!!l.joBase;
    assert.deepEqual(ids(l),all);
    assert.equal(l.output.length,l.outputBases.length);
    assert.ok(l.load.length<=2&&l.stackA.length<=4);
    return !l.running;
  });
  assert.ok(overlap&&stack&&arrived);
  assert.equal(t.l.output.length,9);assert.equal(new Set(t.l.outputBases).size,9);
  const bases=t.l.outputBases.slice();
  requestTruck(t.s);t.until(()=>t.l.dock===1);
  t.use('ticket','sign','hanger','faultB','sendB');
  t.until(()=>!!t.l.jam);
  assert.equal(t.l.progress,.38);assert.equal(dockSignal(t.l,t.inv).source,'lot');
  t=t.again();t.aim('loading');t.use('sendB');t.step();assert.equal(t.l.progress,.38);
  t.use('loading','sendB');
  t.until(()=>{
    const {l,plant}=t;
    assert.deepEqual(ids(l),all);
    const {bases:poses}=cargoPose(l,plant.machines);
    assert.equal(poses.length,9);
    for(let i=0;i<9;i++)for(let j=i+1;j<9;j++){
      const delta=poses[i].map((x,k)=>Math.abs(x-poses[j][k]));
      assert.ok(delta[0]>=1.199||delta[1]>=.279||delta[2]>=.796,JSON.stringify({i,j,delta,p:l.progress}));
    }
    return l.stage==='truck';
  });
  assert.deepEqual(t.l.manifestBases,bases);
  assert.deepEqual(cargoPose(t.l,t.plant.machines).bases,bases.map((_,i)=>truckSlot(i)));
  t=t.again();t.until(()=>!t.l.running);
  assert.equal(t.l.shipped,9);assert.equal(t.s.today.shipped,9);
  assert.equal(new Set(t.s.payroll.departures.map(e=>e.id)).size,18);
});
test('Coupure sans retenue · chute visible, reprise, récupération des mêmes palettes et pénalité',()=>{
  let t=setup(3);const all=ids(t.l);
  t.use('soloA');t.until(()=>t.l.stackA.length===3);
  assert.equal(t.l.runB,false);
  t.use('cutA');
  assert.equal(t.l.fallen.length,3);assert.equal(t.l.drops,1);assert.equal(t.l.stackA.length,0);
  assert.match(t.s.today.diagnosis.note,/chute/);
  t.step();t.step();t=t.again();t.until(()=>t.l.fallTime===1);
  t.aim('fallenA');
  for(const id of t.l.fallen)assert.ok(cargoPose(t.l,t.plant.machines).positions.get(id).y<.2);
  t.use('fallenA','fallenA','palletStock','fallenA','palletStock');
  assert.deepEqual(t.l.stock.slice().sort(),all);
  assert.deepEqual(ids(t.l),all);
});
test('A consignée avec retenue garde la pile. B finit sa charge, même après rechargement',()=>{
  let t=setup(6);
  t.use('startA');t.until(()=>t.l.stackA.length&&t.l.inB);
  const kept=t.l.stackA.slice();
  t.use('restraintA','cutA');assert.equal(t.l.runA,false);assert.equal(t.l.runB,true);
  t=t.again();t.until(()=>t.l.load.length===1);
  assert.equal(t.l.drops,0);assert.deepEqual(t.l.stackA,kept);
});
test('ENT-1 · galet bloqué, arrêt indépendant, position conservée et reprise au pupitre',()=>{
  let t=setup(4);
  t.aim('baseRack');t.use('faultA','startA');t.until(()=>!!t.l.jam);
  assert.equal(inletSignal(t.l),true);assert.ok(!t.l.runA&&t.l.runB);
  const pos=t.l.inletProgress;
  t=t.again();t.aim('inlet');t.use('startA');t.step();assert.equal(t.l.inletProgress,pos);
  t.use('inlet');t.step();assert.equal(t.l.inletProgress,pos);
  t.use('startA');t.until(()=>!t.l.running);assert.equal(t.l.output.length,2);
});
test('R11 · reprise d’un support à moitié rempli, sans inventer ni payer une autre palette',()=>{
  const t=setup(1);
  Object.assign(t.l,{stream:undefined,load:['ancien'],units:1,baseB:null});
  const r=t.again();
  assert.ok(r.l.baseB);
  r.use('startA');r.until(()=>!r.l.running);
  assert.deepEqual(r.l.output,[['ancien','n/0']]);assert.equal(r.l.shipped,0);
});

test('Jeu libre sain · pas de panne imposée et une seule livraison à la fois',()=>{
  const t=setup();
  assert.ok(!t.l.plan);
  t.use('restock');assert.equal(t.l.deliveries.length,1);
  t.until(()=>t.l.stock.length===4);
  const old=ids(t.l);
  t.use('restock','restock');
  assert.equal(t.l.deliveries.length,1);
  assert.equal(t.l.stock.length,4);
  t.until(()=>t.l.stock.length===8);
  assert.ok(old.every(id=>t.l.stock.includes(id)));
  assert.equal(new Set(t.l.stock).size,8);
});
