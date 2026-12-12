import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createInventory} from '../public/modules/ac60-inventory.js';
import {acquirePhone,attachBadge,hasPhone,hasBadge,normalizePersonal} from '../public/modules/hs-personal.js';
import {advanceNeeds,needLevels,normalizeNeeds,satisfy,sleepNeeds} from '../public/modules/hs-needs.js';

const start=()=>({version:2,scene:'walk',day:2,home:{hygiene:12},facts:{},equipment:{}});
function load(s){
  const inv=createInventory(s.equipment,{initial:[],issue:false});
  normalizePersonal(s,inv);
  normalizeNeeds(s);
  return inv;
}

test('Prendre le téléphone et recevoir le badge n’occupe ni main ni raccourci',()=>{
  const s=start(),inv=load(s);
  const tool=inv.add('meter','meter','main','Multimètre');
  assert.equal(hasPhone(s)||hasBadge(s),false);
  assert.equal(acquirePhone(s,inv),true);
  assert.equal(acquirePhone(s,inv),false);
  assert.equal(attachBadge(s,inv),false);
  s.contract={};
  inv.move(inv.object('badge'),'desk');
  assert.equal(attachBadge(s,inv),true);
  assert.equal(attachBadge(s,inv),false);
  assert.equal(hasPhone(s)&&hasBadge(s),true);
  for(const id of ['phone','badge']){
    const personal=inv.object(id);
    assert.equal(inv.hold(personal),false);
    assert.equal(inv.transfer(id,'main'),false);
    assert.equal(inv.move(personal,'sol/2'),false);
    assert.equal(inv.assign(2,id),false);
    assert.equal(inv.equip(id),false);
    assert.equal(personal.place,'tenue');
    assert.equal(personal.pouch,undefined);
    assert.equal(inv.carried(personal),false);
    assert.equal(inv.at('main'),tool);
  }
  assert.equal(inv.kit.slots[1],'meter');
});

test('V1 · ancien duplicata et objets égarés, contrat signé, deux raccourcis réattribués et main occupée',()=>{
  for(const phone of ['home','sol/0','ceinture']){
    const s=start();
    s.version=1;
    s.contract={day:1};
    const old=createInventory(s.equipment,{initial:[],issue:false});
    old.add('phone','phone',phone).ground={x:1,z:2};
    old.add('cancelled/2','badge','sol/1');
    old.add('badge','badge','sol/2');
    old.add('book-A','book','main');
    old.add('book-B','book','ceinture');
    old.kit.slots.splice(0,8,'hand','book-A','book-B','phone','badge','cancelled/2','','');
    const inv=load(s);
    s.version=2;
    assert.equal(hasPhone(s)&&hasBadge(s),true);
    assert.deepEqual(inv.kit.slots,['hand','book-A','book-B','','','','','']);
    assert.equal(inv.at('main').id,'book-A');
    assert.equal(inv.object('book-B').place,'ceinture');
    assert.equal(inv.kit.items.filter(o=>o.kind==='badge').length,1);
    assert.equal(inv.kit.items.some(o=>o.ground),false);
    const saved=JSON.stringify(s),restored=JSON.parse(saved);
    load(restored);load(restored);
    assert.equal(JSON.stringify(restored),saved);
  }
  const s=start();
  s.version=1;s.contract={day:1};
  assert.equal(load(s).object('badge').place,'tenue');
});

test('Une pancarte ou un dossier de la société peut toujours être posé puis repris',()=>{
  const inv=load(start());
  for(const kind of ['sign','book']){
    const obj=inv.add(kind,kind,'main');
    obj.owner='company';
    assert.ok(inv.drop(1,2));
    assert.equal(inv.at('sol/0'),obj);
    assert.ok(inv.transfer(kind,'main'));
    assert.equal(inv.at('main'),obj);
  }
});

test('Besoins · marche, charge, pluie, pause, WC, lavabo et coucher persistent sans fuite de temps',()=>{
  const idle=start(),walking=start(),loaded=start();
  for(const s of [idle,walking,loaded])normalizeNeeds(s);
  for(let i=0;i<240;i++){
    advanceNeeds(idle,.25);
    advanceNeeds(walking,.25,{distance:.6});
    advanceNeeds(loaded,.25,{distance:.6,load:2,rain:true});
  }
  for(const key of ['energy','food','water']){
    assert.ok(loaded.needs[key]<walking.needs[key]&&walking.needs[key]<idle.needs[key]);
  }
  assert.ok(loaded.home.hygiene>idle.home.hygiene);
  const before=needLevels(loaded);
  loaded.scene='recap';
  advanceNeeds(loaded,.2,{distance:1});
  loaded.scene='walk';
  advanceNeeds(loaded,600);
  assert.deepEqual(needLevels(loaded),before);
  for(const kind of ['sandwich','soda','sink'])assert.equal(satisfy(loaded,kind),true);
  for(const key of ['food','water','hygiene'])assert.ok(needLevels(loaded)[key]>before[key]);
  assert.ok(loaded.needs.wc<before.wc);
  satisfy(loaded,'wc');satisfy(loaded,'soap');
  assert.equal(loaded.needs.wc,100);assert.equal(loaded.home.hygiene,100);
  loaded.needs.energy=17;
  const dry=structuredClone(loaded);
  sleepNeeds(dry,true);sleepNeeds(loaded);
  assert.ok(dry.needs.energy>loaded.needs.energy&&loaded.needs.energy>17);
  const restored=JSON.parse(JSON.stringify(dry));
  normalizeNeeds(restored);
  assert.deepEqual(needLevels(restored),needLevels(dry));
});
