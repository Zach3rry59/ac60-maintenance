import test from 'node:test';
import assert from 'node:assert/strict';
import {createInventory} from '../public/modules/ac60-inventory.js';
import {compatible} from '../public/modules/ac60-cargo.js';
import {annex} from '../public/modules/ac60-stores.js';
import {mountCart,moveCart} from '../public/modules/ac60-cart.js';

const clone=value=>JSON.parse(JSON.stringify(value));
function setup(bag={}){
  const inv=createInventory(bag);
  const world={bounds:[-8.3,8.3,-3.2,6.85],solids:[],targets:[]};
  const mark=(key,p,label)=>{
    const t={key,p,label};world.targets.push(t);return t;
  };
  const store=annex(world,[],mark,inv),cart=mountCart(inv,mark,world);
  const get=key=>world.targets.find(t=>t.key===key);
  function use(key){
    cart.update(1);store.update();
    const t=get(key);assert.ok(t&&!t.disabled,key);
    return t.cart?cart.use(t):store.use(t);
  }
  return {inv,world,store,cart,use,get};
}

test('Case 7, sol, plateau mobile, reprise, étagère puis case 2 avec le même instrument',()=>{
  const bag={},a=setup(bag),{inv}=a;
  inv.object('meter').range='VAC';
  assert.ok(inv.assign(7,'meter'));
  assert.equal(inv.quick(2).id,'');
  assert.ok(inv.equipSlot(7));assert.equal(inv.at('main').kind,'meter');
  a.store.update({x:0,y:1.55,z:4,pitch:-.89,yaw:0});
  assert.equal(a.get('surface/floor').disabled,false);
  a.store.use(a.get('surface/floor'));
  assert.equal(inv.quick(7).available,false);assert.equal(inv.equipSlot(7),false);
  assert.equal(inv.at('main'),undefined);assert.equal(inv.at('sol/0').id,'meter');
  a.use('ground/0');a.use('cart/item1');
  const before=a.get('cart/item1').p[0];moveCart(inv.kit.cart,1,0,a.world);a.cart.update(1);
  assert.ok(a.get('cart/item1').p[0]>before+.9);
  const b=setup(clone(bag));b.cart.update(1);
  assert.deepEqual(b.get('cart/item1').p,a.get('cart/item1').p);
  assert.equal(b.inv.equipSlot(7),false);
  b.use('cart/item1');b.use('surface/étagère/1');
  assert.equal(b.inv.quick(7).available,false);
  b.use('surface/étagère/1');b.inv.assign(2,'meter');b.inv.stow();
  assert.ok(b.inv.equipSlot(2));assert.equal(b.inv.at('main').range,'VAC');
  assert.equal(b.inv.kit.items.filter(o=>o.id==='meter').length,1);
});

test('Tiroir ouvert sauvegardé, place occupée, cadenas personnel et raccourci sans téléportation',()=>{
  const bag={},a=setup(bag);
  a.use('cart/drawer1');a.use('cart/item4');a.inv.assign(8,'C01');
  a.inv.equip('meter');a.use('cart/item4');a.cart.update(1);
  assert.equal(a.get('cart/item4').item,'meter');
  assert.equal(a.inv.transfer('C01','tiroir/1',0),false);
  a.use('cart/drawer1');assert.equal(a.inv.transfer('meter','main'),false);
  a.use('cart/drawer1');
  const b=setup(clone(bag));b.cart.update(1);
  assert.equal(b.get('cart/item4').item,'meter');
  b.use('cart/item4');assert.equal(b.inv.at('main').kind,'meter');
  assert.ok(b.inv.equipSlot(8));assert.equal(b.inv.at('main').id,'C01');
  assert.ok(b.inv.transfer('C01','plateau/2'));assert.equal(b.inv.equipSlot(8),false);
  assert.equal(b.inv.object('KC01').place,'anneau');
});

test('Stock fini, deux retraits, retour unitaire et par pile, sériels conservés',()=>{
  const bag={},a=setup(bag),ref='1 A aM',ids=a.inv.kit.items.map(o=>o.id);
  const start=a.inv.stockCount(ref);assert.equal(start,2);
  a.use('stock/0');a.use('stock/0');
  assert.equal(a.inv.stockCount(ref),0);
  assert.equal(a.inv.stockFuse(ref),false);
  assert.equal(a.inv.deposit(a.inv.at('main').id,'2 A aM'),false);
  a.use('return/0/1');assert.equal(a.inv.stockCount(ref),1);
  a.use('stock/0');
  const id=a.inv.at('main').id;
  assert.ok(a.inv.arrange(id,a.inv.freeCell(),2));
  assert.equal(a.inv.stack(id).length,2);
  const b=setup(clone(bag));assert.equal(b.inv.stack(id).length,2);
  b.use('return/0/pile');assert.equal(b.inv.stockCount(ref),start);
  assert.deepEqual(b.inv.kit.items.map(o=>o.id),ids);
  assert.equal(new Set(ids).size,ids.length);
  const small=createInventory({},{initial:[{kind:'part',id:'A',ref,place:'casier/1'}]});
  assert.equal(small.stockCount(ref),0);assert.equal(small.withdraw(ref,2,'casier/1'),false);
  assert.equal(small.withdraw(ref,1,'casier/1').id,'A');
  assert.ok(small.deposit('A',ref,1,'casier/1'));
});

test('Pas de diagnostic caché, séparation au contrôle et retours sans destruction',()=>{
  const bag={},a=setup(bag),{inv}=a;
  const [p,q,r]=inv.fuses();
  for(const o of [p,q]){o.used=true;o.from='poste/2/Q2/0';}
  p.damaged=true;q.damaged=false;
  assert.ok(compatible(p,q));assert.equal(compatible(p,r),false);
  assert.equal(compatible(p,{...q,format:'autre'}),false);
  assert.equal(compatible(inv.object('C01'),inv.object('C02')),false);
  assert.equal(compatible(inv.object('meter'),inv.object('meter')),false);
  assert.equal(inv.stack(p.id).length,2);
  inv.inspect(p.id,'hs','Contrôle au banc');
  assert.equal(inv.stack(p.id).length,1);
  assert.equal(inv.deposit(p.id,p.ref),false);assert.equal(inv.deposit(q.id,q.ref),false);
  inv.equip(p.id);
  assert.equal(inv.transfer(p.id,'déchets'),false);
  for(const place of ['bac','hs','retour','électrique']){
    a.use('surface/'+place);
    assert.equal(inv.at(place).id,p.id);
    a.use('surface/'+place);assert.equal(inv.at('main'),p);
  }
  const b=setup(clone(bag)),held=b.inv.at('main');
  assert.equal(held.id,p.id);assert.ok(held.damaged);
  assert.equal(held.from,p.from);assert.equal(held.lastCheck,'Contrôle au banc');
});

test('Les piles se divisent, se déplacent et se regroupent sans fusion des réglages',()=>{
  const inv=createInventory({}),[p,q,r]=inv.fuses(),i=q.pouch;
  assert.ok(inv.arrange(p.id,inv.freeCell(),1));assert.notEqual(p.pouch,i);
  assert.ok(inv.arrange(p.id,i));assert.equal(inv.stack(q.id).length,2);
  assert.equal(inv.arrange(p.id,r.pouch,1),false);
  const cell=r.pouch;
  assert.ok(inv.arrange(p.id,cell));
  assert.equal(r.pouch,i);assert.equal(p.pouch,cell);assert.equal(q.pouch,cell);
  assert.ok(inv.assign(2,p.id));assert.ok(inv.equipSlot(2));assert.equal(inv.at('main').id,p.id);
  assert.ok(inv.equipSlot(1));assert.equal(inv.at('main'),undefined);
});
