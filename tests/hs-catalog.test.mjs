import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetKeys,variant,bindUnit,defineVariant} from '../public/modules/hs-catalog.js';
import {cabinetPin,cabinetPoint} from '../public/modules/hs-cabinet.js';
import {device,connections} from '../public/modules/ac60-hardware.js';
import {meterTerminals} from '../public/modules/hs-meter-model.js';
import {equipment,newFreeGame} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {dock} from '../public/modules/hs-quai.js';

const s=newFreeGame(),inv=equipment(s);
const plant=createPlant({s,inv,notify(){},speak(){},save(){},work(){},sound(){}});
const physical=(station,key)=>plant.world.targets.find(t=>t.id==='cab/'+station+'/'+key).unit;
test('Inventaire des faces de jeu · deux platines, départs d’option et renvois B',()=>{
  assert.equal(cabinetKeys.length,27);
  assert.equal(new Set(cabinetKeys.map(key=>variant(key).definition)).size,26);
  assert.deepEqual(cabinetKeys.filter(k=>variant(k).option),['Q5','Q8','KM2']);
  assert.deepEqual(cabinetKeys.filter(k=>variant(k).accessory),['XM1']);
  assert.deepEqual(dock().folios.map(f=>f.page),[18,19,20]);
  assert.deepEqual(dock().folios[0].path,['beam','cell','input','order']);
  assert.equal(variant('QUA-1'),undefined);
  assert.equal(variant('M2'),undefined);
  assert.equal(plant.world.targets.filter(t=>t.unit).length,54);
});
for(const key of cabinetKeys)test('Bibliothèque · '+key+' · '+variant(key).ref,()=>{
  const def=variant(key),first=physical('A',key),second=physical('B',key);
  assert.notEqual(first.id,second.id);
  assert.equal(first.definition,second.definition);
  assert.ok(first.state&&second.state);
  assert.notEqual(first.state,second.state);
  assert.ok(Object.isFrozen(first.definition.faults));
  assert.ok(Object.isFrozen(def.pins)&&Object.isFrozen(first.definition));
  assert.equal(def.source,'SCAC6000001G');
  assert.deepEqual(new Set(def.pins.map(p=>p.name)),new Set(device(key).pins.map(p=>p.name)));
  const points=meterTerminals(key);
  for(const p of points)assert.ok(p.node&&def.pins.some(t=>t.name===p.name));
  for(const t of [first,second]){
    assert.deepEqual(t.position,cabinetPoint(t.station,key));
    const places=new Set();
    assert.equal(t.pins.length,def.pins.length);
    for(const pin of t.pins){
      assert.ok(pin.role&&pin.page&&def.pages.includes(pin.page));
      const p=cabinetPin(t.station,key,pin.name);
      assert.deepEqual(p,pin.offset.map((v,i)=>v+t.position[i]));
      assert.deepEqual(p,pin.position);
      assert.equal(pin.node||undefined,points.find(item=>item.name===pin.name)?.node);
      assert.equal(pin.state.cut,false);
      assert.ok(p.every(Number.isFinite));
      places.add(p.join(','));
      assert.ok(t.connections(pin.name).every(link=>link.station===t.station));
    }
    assert.equal(places.size,def.pins.length);
  }
});
test('Folio 1 · les deux branches de 106 survivent indépendamment au retrait sur A',()=>{
  const first=physical('A','Q2'),second=physical('B','Q2');
  assert.equal(first.state,plant.machines.A.q2);
  assert.notEqual(first.state,second.state);
  assert.equal(variant('Q1').contacts.length,4);
  assert.equal(variant('Q2').rating,'1 A aM');
  const wire=t=>t.connections('3').find(l=>l.wire==='106')?.other;
  assert.equal(wire(first),'Q1:T1');
  const before=first.state.positions['106'];
  const pin=first.pins.find(p=>p.name==='3');
  assert.ok(pin.links.some(l=>l.wire==='106'));
  try{
    first.state.positions['106']='';
    assert.equal(wire(first),undefined);
    assert.ok(pin.state.parked);
    assert.ok(!pin.links.some(l=>l.wire==='106'));
    assert.equal(wire(second),'Q1:T1');
    assert.ok(physical('A','Q1').connections('T1').some(l=>l.other==='KM1:3'));
  }finally{first.state.positions['106']=before;}
});
test('Folios 2, 3, 4 et 10 · départs, fonction de KA1, rack, interverrouillage',()=>{
  assert.deepEqual(['Q4','Q5','Q6','Q8'].map(k=>variant(k).poles),[2,3,3,3]);
  assert.ok(connections('Q4','2').some(l=>l.wire==='222'&&l.other==='U3:N'));
  assert.ok(connections('KA1','24').some(l=>l.wire==='313'&&l.other==='KM1:A1'));
  assert.equal(variant('KA1').family,'safety');
  assert.ok(!variant('KA1').coil);
  assert.deepEqual(['MOD0','MOD1','MOD3'].map(k=>variant(k).ref),['BMXP342020','BMXDDI3202K','BMXDRA1605']);
  assert.equal(variant('MOD1').pins.filter(p=>/^I0\./.test(p.name)).length,32);
  assert.equal(variant('MOD3').pins.filter(p=>/^Q0\./.test(p.name)).length,16);
  assert.equal(variant('KM3').definition,variant('KM4').definition);
  assert.ok(connections('KM3','A1').some(l=>l.wire==='1003'));
  assert.ok(connections('KM4','A1').some(l=>l.wire==='1006'));
  assert.deepEqual(variant('KM3').auxiliary,[['21','22','NF']]);
});
test('Les vues du catalogue suivent la poignée, le déclenchement de Q6 et le bouchon solidaire',()=>{
  const front=physical('A','Q1'),other=physical('B','Q1'),protector=physical('A','Q6');
  assert.ok(front.mechanism.closed&&other.mechanism.closed);
  assert.ok(plant.cabinets.set('A',true));
  plant.cabinets.update(.7);
  assert.ok(plant.isolateA(true));
  assert.equal(front.mechanism.closed,false);
  assert.equal(other.mechanism.closed,true);
  assert.ok(protector.definition.faults.includes('trip'));
  assert.ok(!plant.damageDevice('A','Q6','blown').ok);
  assert.ok(plant.damageDevice('A','Q6','trip').ok);
  assert.ok(protector.mechanism.tripped);
  assert.ok(plant.appliance('A','Q6','off').ok);
  assert.equal(protector.mechanism.tripped,false);
  assert.ok(protector.mechanism.open);
  assert.ok(plant.appliance('A','XF1','plug').ok);
  assert.equal(physical('A','XF1').mechanism,physical('A','XM1').state);
  assert.ok(physical('A','XM1').mechanism.open);
  assert.equal(physical('B','XM1').mechanism.open,false);
});
test('Un montage neuf est défini par les données, indépendamment des repères AC60',()=>{
  const model=defineVariant('essai',{family:'fuse',poles:1},['1','2']);
  const mount=(station,key)=>{
    const state={open:false};
    return bindUnit({station,key,model,position:[0,0,0],read:()=>state,trace:()=>[]});
  };
  const a=mount('Proche','F1'),b=mount('Loin','F12');
  assert.equal(a.definition,b.definition);
  a.state.open=true;
  assert.equal(b.state.open,false);
  assert.throws(()=>defineVariant('essai',{family:'fuse',poles:2},['1','2']),/Borne absente/);
});
