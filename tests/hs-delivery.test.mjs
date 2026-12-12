import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareLine,arrival,requestTruck,openPacket,packet,handCount,dropLoad,takeGround,takeLoad,storeLoad,buyPallet,takeMomo} from '../public/modules/hs-delivery.js';

const fresh=()=>({day:1,minute:420,shift:'active',contract:{},zone:'plant',
  line:{order:1,shipped:0,stage:'idle',stock:[],load:[],units:0}});
const saved=s=>JSON.parse(JSON.stringify(s));
const pose={x:1,y:1.62,z:0,yaw:0};
test('Un bon du matin, quatre identifiants, aucune double prise sur la dernière',()=>{
  let s=fresh();
  assert.ok(arrival(s));assert.equal(arrival(s),false);
  assert.equal(packet(s.line),undefined);
  s.line.deliveries[0].t=12;
  let p=packet(s.line);
  assert.equal(openPacket(s,p),true);
  assert.equal(openPacket(s,p),false);
  takeLoad(s,p.ids);takeLoad(s,p.ids);takeLoad(s,p.ids);
  assert.equal(handCount(s),2);
  s=saved(s);p=packet(s.line);
  const a=s.line.hands[0];
  dropLoad(s,pose,true);
  assert.equal(handCount(s),1);
  assert.equal(s.line.floor[0].ids[0],a);
  s.zone='street';takeGround(s,a);
  assert.equal(handCount(s),1);
  s.zone='plant';takeGround(s,a);
  assert.equal(handCount(s),2);
  storeLoad(s,()=>true);
  assert.equal(s.line.helped,1);
  s.line.joLoad.push(p.ids.shift());
  takeLoad(s,p.ids);takeLoad(s,p.ids);
  assert.equal(handCount(s),1);
  assert.deepEqual([...s.line.stock,...s.line.hands,...s.line.joLoad].sort(),[1,2,3,4].map(i=>'in/1/'+i));
  assert.equal(packet(s.line),undefined);
  assert.equal(s.line.wraps,1);
  s.day=2;assert.ok(arrival(s));assert.equal(s.line.deliveries.at(-1).ids.length,4);
  assert.equal(handCount(s),1);
});
test('Enlèvement distinct et idempotent, un achat chez Momo ne téléporte aucune palette',()=>{
  const s=fresh();arrival(s);
  requestTruck(s);assert.equal(s.line.pickup,null);
  s.line.output.push(['a','b']);
  requestTruck(s);const id=s.line.pickup;requestTruck(s);
  assert.ok(id);assert.notEqual(s.line.deliveries[0].id,id);assert.equal(s.line.pickup,id);
  const paid=Array.from({length:4},()=>buyPallet(s));
  assert.equal(handCount(s),0);
  takeMomo(s);takeMomo(s);
  assert.deepEqual(s.line.hands,paid.slice(0,2));
  const resumed=saved(s);resumed.day++;
  storeLoad(resumed,()=>true);
  takeMomo(resumed);
  assert.deepEqual(resumed.line.hands,paid.slice(2));
  assert.deepEqual(resumed.line.momo,[]);
});
test('Migration R7 idempotente au chargement, en transit et après départ',()=>{
  for(const stage of ['ready','loading','truck','gone']){
    const s=fresh();
    Object.assign(s.line,{stage,units:2,load:['1-1','1-2'],dock:1});
    const l=prepareLine(s);
    assert.deepEqual(l.load,[]);
    if(stage==='gone'){assert.equal(l.order,2);assert.equal(l.pickup,null);assert.equal(l.manifest.length,0);}
    else assert.deepEqual(stage==='truck'?l.manifest:l.output,[['1-1','1-2']]);
    assert.deepEqual(prepareLine(saved(s)),l);
  }
});
