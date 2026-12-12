import test from 'node:test';
import assert from 'node:assert/strict';
import {rate,migratePay,recordShipment,paySummary,sealPay} from '../public/modules/hs-pay.js';
const fresh=()=>({version:2,shift:'active',contract:{rate},earned:true,day:1,envelopes:[],messages:[]});
test('Départ du camion · de zéro à huit petites palettes, les achats ne sont pas du salaire',()=>{
  for(const [n,total] of [[0,500],[2,700],[4,900],[8,1300]]){
    const s=fresh();
    const ids=Array.from({length:n},(_,i)=>'load/'+i);
    assert.equal(recordShipment(s,ids),100*n);
    const copy=structuredClone(s);
    assert.equal(recordShipment(copy,ids),0);
    assert.equal(paySummary(copy).total,total);
    assert.equal(paySummary(copy).due,0);
    sealPay(copy);sealPay(copy);
    assert.equal(paySummary(copy).due,total);
    assert.equal(copy.envelopes.length,1);
    assert.equal(copy.envelopes[0].ids.length,n);
    if(n===8){
      assert.equal(total-4*50,1100);
      assert.equal(total-4*50+200,1300);
    }
  }
});
test('Report · le départ paie chaque exemplaire une seule fois, même au service suivant',()=>{
  const s=fresh();
  recordShipment(s,['a','b']);
  assert.equal(recordShipment(s,['c']),0);
  sealPay(s);s.day=2;
  const copy=structuredClone(s);
  assert.equal(recordShipment(copy,['a','b']),0);
  assert.equal(recordShipment(copy,['c','d','e','f','g','h']),600);
  sealPay(copy);
  assert.deepEqual(copy.envelopes.map(e=>e.amount),[700,1100]);
  assert.equal(paySummary(copy).due,1800);
  assert.equal(new Set(copy.payroll.departures.map(e=>e.id)).size,8);
});
test('Ancien contrat en cours · avenant unique et aucun rattrapage des convois précédents',()=>{
  const s={...fresh(),version:1,contract:{rate:3000},minute:900,day:2,
    envelopes:[{day:1,amount:3000,collected:false}],line:{stage:'truck',load:['old/1','old/2']}};
  migratePay(s);migratePay(s);
  assert.equal(s.messages.length,1);sealPay(s);
  assert.equal(paySummary(s).due,6000);
  s.day++;s.contract.rate=rate;s.earned=false;
  assert.equal(recordShipment(s,s.line.load),0);
  sealPay(s);
  assert.equal(s.envelopes.length,2);
  assert.equal(paySummary(s).total,0);
});
