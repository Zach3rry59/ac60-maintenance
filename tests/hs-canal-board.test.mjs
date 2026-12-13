import test from 'node:test';
import assert from 'node:assert/strict';
import {contracts,boardState} from '../public/modules/hs-canal-board.js';

test('Le Canal · les trois bons annoncent uniquement les symptômes et les postes',()=>{
  const sites=Object.keys(contracts);
  assert.deepEqual(sites,['verrerie','brasserie','froid']);
  assert.deepEqual(sites.map(id=>contracts[id].station),['B','A','B']);
  assert.deepEqual(sites.map(id=>contracts[id].fee),[1800,2200,2600]);
  assert.equal(new Set(sites.map(id=>contracts[id].order)).size,3);
  for(const c of Object.values(contracts)){
    assert.doesNotMatch(c.symptom,/cartouche|106|fil coupé|Q2|U1|vis desserrée/i);
    assert.ok(c.proof&&c.exhibit);
  }
});

test('Inès classe les pièces par remise du rapport et conserve les six parcours à la reprise',()=>{
  const sites=Object.keys(contracts);
  for(const a of sites)for(const b of sites.filter(id=>id!==a)){
    const order=[a,b,sites.find(id=>id!==a&&id!==b)];
    const c={active:null,ready:false,finished:{},choice:null};
    const read=()=>boardState(Object.freeze(structuredClone(c)));
    for(const [index,id] of order.entries()){
      assert.equal(read().stage,'pick');
      assert.deepEqual(read().done,order.slice(0,index));
      c.active=id;
      assert.equal(read().stage,'route');
      assert.equal(read().order[index],id);
      c.ready=true;
      assert.equal(read().stage,'report');
      assert.equal(read().done.length,index);
      c.finished[id]={day:4,fee:contracts[id].fee,errors:0};
      c.ready=false;c.active=null;
    }
    assert.equal(read().stage,'investigation');
    c.evidence=Object.fromEntries(order.map(id=>[id,{pair:['a','b']}]));
    assert.equal(read().stage,'decision');
    for(const choice of ['public','union']){
      c.choice=choice;
      assert.deepEqual(read(),{stage:'epilogue',choice,order,done:order,active:null});
    }
  }
});

test('Un bon déjà payé ne se valide plus, une pièce manquante exclut l’épilogue',()=>{
  const c={active:'froid',ready:true,choice:'union',finished:{froid:{day:6,fee:2600},inconnu:{}}};
  assert.deepEqual(boardState(c),{stage:'pick',choice:null,active:null,done:['froid'],order:['froid','verrerie','brasserie']});
});
