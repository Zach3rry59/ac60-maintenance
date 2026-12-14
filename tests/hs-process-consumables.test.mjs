import test from 'node:test';
import assert from 'node:assert/strict';
import {recipes} from '../public/modules/hs-process-catalog.js';
import {command,createFlow,packagingShortage,packagingStock,paired,starvePackaging,supply,tickFlow} from '../public/modules/hs-process-flow.js';

const plans={
  sirop:[1,'caps',1,'bouchons','Plus de bouchons'],
  grain:[1,'caps',1,'bouchons','Plus de bouchons'],
  billes:[0,'caps',1,'bouchons','Plus de bouchons'],
  papier:[2,'film',2,'nappes de film','Plus de film'],
  bois:[2,'film',1,'longueurs de film','Plus de film'],
  savon:[3,'sleeves',1,'étuis','Plus d’étuis']
};
const copy=value=>JSON.parse(JSON.stringify(value));
function until(f,done,verify=()=>{}){
  for(let n=0;n<1500&&!done();n++){
    tickFlow(f,.3);
    verify();
  }
  assert.ok(done(),f.id+' · '+f.stations.map(p=>p.reason).join(' / '));
}
for(const recipe of recipes){
  const {id,name}=recipe,[station,key,quantity,label,reason]=plans[id];
  const group=paired(id)?2:1;
  function verify(f,n){
    const p=f.stations[station],pack=f.stations[3];
    // PRODUCTIS réserve le bouchon avant l’entrée sur la ligne. Les autres
    // postes prennent le consommable en sortant la pièce de leur file.
    const taken=station===0?f.serial:p.completed+Number(!!p.item);
    assert.equal(f.packaging[key],(n-taken)*quantity);
    if(group===2)assert.equal(f.cases,n/2-pack.completed-Number(!!pack.item));
    assert.equal(packagingShortage(f),'');
  }
  test(name+' · chaque emballage compte une fois, y compris après reprise de l’ancienne partie',()=>{
    let f=createFlow(recipe);
    assert.equal(packagingStock(f),24*quantity+' '+label+(group===2?' · 12 boîtes':''));
    until(f,()=>f.stations[station].progress>.25,()=>verify(f,24));
    const legacy=copy(f);
    delete legacy.packaging;
    assert.equal(packagingStock(legacy),packagingStock(f));
    assert.deepEqual(legacy.packaging,f.packaging);
    delete legacy.packaging;
    f=legacy;
    const item=f.stations[station].item.id;
    command(f,station,'stop',{});
    f=copy(f);
    for(let i=0;i<12;i++)tickFlow(f,.2,false);
    assert.equal(f.stations[station].item.id,item);
    verify(f,24);
    command(f,station,'start',{});
    until(f,()=>f.sent===24/group,()=>verify(f,24));
    assert.equal(f.packaging[key],0);
    assert.equal(f.rejected,0);
    assert.equal(f.serial,24);
    supply(f);
    verify(f,48);
    until(f,()=>f.sent===48/group,()=>verify(f,48));
    assert.equal(f.packaging[key],0);
    assert.equal(f.serial,48);
  });

  test(name+' · rupture, accumulation puis réassort indépendant à magasin de matière plein',()=>{
    let f=createFlow(recipe);
    supply(f);
    f.packaging[key]=quantity-1;
    until(f,()=>f.stations[station].reason===reason&&(!station||f.stations[station].queue.length===2));
    f=copy(f);
    const p=f.stations[station],queue=copy(p.queue);
    for(let j=0;j<20;j++)tickFlow(f,.3);
    assert.equal(packagingShortage(f),reason);
    assert.equal(p.running,false);
    assert.equal(p.item,null);
    assert.deepEqual(p.queue,queue);
    assert.equal(f.packaging[key],quantity-1);
    if(station===0)assert.equal(f.serial,0);
    else assert.equal(queue[0].id,1);
    const raw=f.supply;
    assert.ok(raw>24);
    assert.ok(supply(f).includes(label));
    assert.equal(f.supply,raw);
    verify(f,48);
    assert.equal(supply(f),'Le magasin est plein.');
    until(f,()=>f.sent===48/group,()=>verify(f,48));
    assert.deepEqual(f.delivered.flatMap(v=>v.ids),Array.from({length:48},(_,i)=>i+1));
  });
}

test('Une boîte manquante retient les deux flacons sans reprendre leurs bouchons',()=>{
  const f=createFlow(recipes.find(r=>r.id==='sirop')),p=f.stations[3];
  supply(f);f.cases=0;
  until(f,()=>p.reason==='Plus de boîtes');
  assert.equal(packagingShortage(f),'Plus de boîtes');
  const caps=f.packaging.caps;
  assert.deepEqual(p.queue.map(v=>v.id),[1,2]);
  supply(f);
  assert.equal(f.cases,24);
  assert.equal(f.packaging.caps,caps);
  tickFlow(f,.1);
  assert.deepEqual(p.item.ids,[1,2]);
  assert.equal(f.cases,23);
});

test('Rupture au carnet en plein cycle · les emballages déjà prélevés restent avec leurs pièces',()=>{
  for(const recipe of recipes){
    const f=createFlow(recipe),[station,key,,label,reason]=plans[f.id],p=f.stations[station];
    until(f,()=>p.progress>.25);
    const reserved=p.completed+1+(station===0?p.queue.length:0);
    assert.ok(starvePackaging(f).includes(label));
    assert.equal(f.history.at(-1).i,station);
    assert.equal(f.packaging[key],0);
    until(f,()=>p.reason===reason);
    assert.equal(p.completed,reserved);
    supply(f);
    until(f,()=>f.sent===(paired(f.id)?24:48));
    assert.equal(f.packaging[key],0);
    assert.equal(f.serial,48);
  }
});
