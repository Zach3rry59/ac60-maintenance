import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {post} from '../public/modules/hs-wallet.js';
import {consume,cart} from '../public/modules/hs-errands-state.js';
import {contents,unpack} from '../public/modules/hs-parcel-state.js';
import {selectItem,checkoutIssue,checkout} from '../public/modules/hs-canal-shop.js';

const food='epicerie',home='quincaillerie';
function visit(){
  const s=newGame();
  s.canal={site:null,home:{}};
  s.scene='walk';s.zone='street';
  const inv=equipment(s);
  assert.ok(post(s,{kind:'wage',id:'paie',amount:2000}));
  return {s,inv};
}

test('Nina · les trois recettes reprennent le même ticket du panier au carton puis au repas',()=>{
  let {s,inv}=visit();
  const ids=['sandwich','maroilles','soda'].map(k=>selectItem(inv,food,k,s).id);
  assert.equal(new Set(ids).size,3);
  assert.ok(selectItem(inv,home,'radio',s));
  assert.ok(checkout(s,inv,food));
  assert.equal(s.wallet.cash,1650);
  assert.ok(!checkout(s,inv,food));
  s=structuredClone(s);inv=equipment(s);
  assert.equal(cart(inv,home).length,1);
  const box=inv.at('main'),ticket=inv.object(box.ticket);
  assert.match(box.ref,/Nina/);
  assert.equal(ticket.box,box.id);
  assert.deepEqual(ticket.lines,ids);
  assert.deepEqual(contents(inv,box).map(o=>o.id),ids);
  assert.deepEqual(contents(inv,box).map(o=>o.paid),[120,170,60]);
  for(const id of ids){
    const item=inv.object(id);
    assert.ok(!consume(s,inv,item,false));
    assert.ok(unpack(s,inv,box,item));
    assert.ok(!unpack(s,inv,box,item));
    const need=item.kind==='sandwich'?'food':'water';
    s.needs[need]=10;
    assert.ok(consume(s,inv,item,false));
    assert.ok(s.needs[need]>10);
    assert.ok(!consume(s,inv,item,false));
  }
  assert.equal(box.kind,'board');
  assert.equal(inv.at('main').kind,'can');
});

test('Le Pont · une seule installation par objet, avec reprise avant et après le paiement',()=>{
  let {s,inv}=visit();
  const chosen=['lamp','radio','sofa'];
  const ids=chosen.map(k=>selectItem(inv,home,k,s).id);
  assert.equal(selectItem(inv,home,'radio',s),false);
  s=structuredClone(s);inv=equipment(s);
  assert.equal(checkoutIssue(s,inv,home),'');
  assert.ok(checkout(s,inv,home));
  assert.equal(s.wallet.cash,400);
  s=structuredClone(s);inv=equipment(s);
  assert.deepEqual(s.canal.home,{lamp:true,radio:true,sofa:true});
  for(const [i,key] of chosen.entries()){
    const o=inv.object(ids[i]);
    assert.ok(inv.object(o.ticket).lines.includes(o.id));
    assert.equal(o.place,'logis/'+key);
    assert.equal(selectItem(inv,home,key,s),false);
  }
  assert.ok(!checkout(s,inv,home));
  assert.equal(s.wallet.entries.length,2);
});

test('Le Canal · lieu, coût et main occupée laissent les achats au comptoir en cas de refus',()=>{
  const {s,inv}=visit();
  assert.equal(selectItem(inv,food,'radio',s),false);
  assert.equal(selectItem(inv,home,'pliers',s),false);
  assert.equal(selectItem(inv,home,'__proto__',s),false);
  assert.ok(selectItem(inv,food,'soda',s));
  inv.hold(inv.object('poster'));
  assert.ok(!checkout(s,inv,food));
  inv.stow();s.zone='plant';s.canal.site='froid';
  assert.ok(!checkout(s,inv,food));
  s.zone='street';s.canal.site=null;
  assert.ok(post(s,{kind:'deposit',id:'tout',amount:2000}));
  assert.ok(!checkout(s,inv,food));
  assert.equal(s.wallet.cash,0);
  assert.equal(s.wallet.bank,2000);
  assert.equal(cart(inv,food).length,1);
  assert.equal(inv.kit.items.filter(o=>o.kind==='order').length,0);
});
