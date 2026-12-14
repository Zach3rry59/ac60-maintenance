import test from 'node:test';
import assert from 'node:assert/strict';
import {newCanal} from '../public/modules/hs-process-menu.js';
import {enterSite,leaveSite} from '../public/modules/hs-canal.js';
import {enterLine,exitLine} from '../public/modules/hs-process-hall.js';
import {recipes} from '../public/modules/hs-process-catalog.js';
import {createFlow,tickFlow,paired,status,startIncident,sendLot,supply,
  command,secured,lockPlace,testVat,reading,observe,intervene} from '../public/modules/hs-process-flow.js';
import {pins,faultsFor,deviceStatus,poweredAt,measure,service} from '../public/modules/hs-process-devices.js';
import {equipment,newFreeGame,newGame,saveGame,loadGame} from '../public/modules/hs-state.js';
import {kitItem,heldTool,placeTool} from '../public/modules/hs-toolkit.js';
import {intervention} from '../public/modules/hs-intervention.js';

const copy=value=>JSON.parse(JSON.stringify(value));
function until(f,done,seconds=200,feed=true,shipping=true){
  for(let i=0;i<seconds*10&&!done();i++)tickFlow(f,.1,feed,shipping);
  assert.ok(done(),f.id+' · '+f.stations.map(p=>p.reason).join(' / '));
}
function advance(f,seconds,feed=true,shipping=true){
  for(let i=0;i<seconds*10;i++)tickFlow(f,.1,feed,shipping);
}
function reconcile(f){
  const lots=[...f.scrap,...f.dock,...f.delivered];
  for(const p of f.stations){
    assert.ok(p.queue.length<=2);
    lots.push(...p.queue);
    if(p.item)lots.push(p.item);
  }
  assert.ok(f.dock.length<=3);
  assert.deepEqual(lots.flatMap(item=>item.ids).sort((a,b)=>a-b),
    Array.from({length:f.serial},(_,i)=>i+1),f.id+' · identifiants perdus ou dupliqués');
}

for(const recipe of recipes){
  test(recipe.name+' · de l’entrée à l’expédition, saturation et reprise sans perte',()=>{
    let f=createFlow(recipe);
    const group=paired(f.id)?2:1;
    advance(f,12,false);
    assert.equal(f.serial,0);
    until(f,()=>f.dock.length===3&&f.stations.every(p=>!p.running&&p.queue.length===2),160,true,false);
    assert.equal(f.sent,0);
    assert.equal(f.stations[3].reason,'Quai plein');
    reconcile(f);
    const saved=copy(f);
    advance(f,5,true,false);
    assert.deepEqual(f.dock,saved.dock);
    assert.deepEqual(f.stations,saved.stations);
    f=saved;
    sendLot(f);
    assert.equal(f.sent,3);
    until(f,()=>f.sent===24/group);
    reconcile(f);
    assert.equal(f.cases,group===2?0:12);
    assert.equal(f.supply,0);
    assert.equal(f.rejected,0);
    assert.deepEqual(f.stations.map(p=>p.completed),[24,24,24,24/group]);
    assert.deepEqual(f.delivered.flatMap(v=>v.ids),Array.from({length:24},(_,i)=>i+1));
    for(const item of f.delivered)assert.ok(!item.bad&&item.ids.length===group);
    supply(f);
    until(f,()=>f.serial>24,3);
    assert.equal(f.serial,25);
    reconcile(f);
  });
}

test('Les repères partagés ont des identités distinctes. Chaque rupture bloque son poste seulement.',()=>{
  assert.equal(recipes.length,6);
  const installed=new Set();
  for(const recipe of recipes){
    const f=createFlow(recipe);
    for(const [i,p] of f.stations.entries()){
      assert.ok(p.devices.some(d=>d.spec.family!=='cylinder'),'Un point électrique pour contrôler le poste');
      assert.equal(new Set(p.devices.map(d=>d.spec.ref)).size,p.devices.length);
      for(const [k,d] of p.devices.entries()){
        assert.ok(!installed.has(d.id));
        installed.add(d.id);
        for(const key of ['ref','link','source','effect','family','label'])assert.ok(d.spec[key]);
        assert.ok(faultsFor(d).length>4);
        const line=createFlow(recipe);
        assert.ok(startIncident(line,i,k,'cut'));
        assert.deepEqual(line.stations.map(q=>status(q).blocked),line.stations.map((_,j)=>i===j));
        assert.ok(deviceStatus(d).ok);
      }
    }
  }
});

const noop=()=>{};
test('Le casier de fabrication ne peut pas retirer le balisage laissé au quai',()=>{
  const t=game();
  assert.ok(exitLine(t.s));
  t.use('borrow004');t.take('left');t.use('markerLeft');
  assert.equal(kitItem(t.h,'left').place,'balisage');
  assert.ok(enterLine(t.s,'sirop'));
  t.use('case004');
  assert.equal(t.h.loan,true);
  assert.equal(kitItem(t.h,'left').place,'balisage');
  assert.ok(t.h.posts[0]);
  assert.ok(exitLine(t.s));
  t.use('case004');
  assert.equal(t.h.loan,false);
});

test('Le réassort ne renvoie ni une ancienne pièce ni un identifiant dupliqué',()=>{
  const t=game(),f=t.f,p=f.stations[1],k=p.devices.findIndex(d=>d.spec.ref==='5YV1-B');
  t.use('borrow004');protect(t,1);t.take('pliers');
  const replace=()=>{
    if(p.stock[k].length){
      for(let j=0;j<2;j++)intervene(f,1,k,t.h,null,'spare',null,null,t.inv);
    }
    t.take('pliers');return intervene(f,1,k,t.h,'pliers','replace',null,null,t.inv);
  };
  replace();replace();
  assert.equal(p.stock[k].length,0);
  assert.equal(replace(),'5YV1-B · Casier vide.');
  assert.equal(p.removed.length,2);
  supply(f);supply(f);
  assert.equal(p.stock[k].length,2);
  replace();
  const ids=[...p.removed.map(d=>d.id),p.devices[k].id,...p.stock[k]];
  assert.equal(new Set(ids).size,5);
});

test('Sur le même départ, la paire permutée, la coupure et la vis suivent les bagues désignées',()=>{
  const {f}=game(),p=f.stations[0],d=p.devices[0];
  const fault=(id,...site)=>startIncident(f,0,0,id,site);
  assert.equal(fault('cut','F20'),false);
  assert.equal(fault('swap','F2','F2'),false);
  assert.ok(status(p).ok);
  assert.ok(fault('swap','F2','F4'));
  assert.ok(fault('cut','F4'));
  assert.ok(fault('loose','F3'));
  const [a,b,c,e]=pins(copy(d));
  assert.ok(a.tight&&!a.cut&&a.wire==='F1');
  assert.ok(b.tight&&b.cut&&b.wire==='F4');
  assert.ok(!c.tight&&!c.cut&&c.wire==='F3');
  assert.ok(e.tight&&!e.cut&&e.wire==='F2');
});

function game(id='sirop'){
  const s=newCanal(),r=recipes.find(v=>v.id===id),inv=equipment(s);
  assert.ok(enterSite(s,inv,r.site));
  assert.ok(enterLine(s,id));
  return context(s);
}
function context(s){
  const inv=equipment(s),f=s.line.flows[s.canal.production],h=s.safety;
  const hand=intervention({s,inv,sound:noop,speak:noop,save:noop,notify:noop,work:noop});
  const use=id=>hand.use(id);
  const take=tool=>assert.ok(placeTool(h,tool,'main'),'prise de '+tool);
  const act=(i,op)=>command(f,i,op,s,inv);
  return {s,inv,h,f,use,take,act};
}
function protect({h,f,take,act},i){
  const p=f.stations[i],k=p.devices.findIndex(d=>d.spec.family!=='cylinder');
  assert.ok(k>=0);
  const d=p.devices[k];
  act(i,'stop');act(i,'isolate');
  take('power');act(i,'lock');
  assert.equal(kitItem(h,'power').place,lockPlace(f,i));
  assert.ok(secured(f,i,h));
  act(i,'secure');
  take('tester');testVat(f,i,h);
  assert.equal(p.vat,1);
  const [a,b]=pins(d);
  observe(f,i,k,h,reading(f,i,k,b.id,a.id,h));
  assert.equal(p.vat,2);
  testVat(f,i,h);
  assert.equal(p.vat,3);
}
function resume({act,f},i){
  const p=f.stations[i];
  act(i,'secure');act(i,'lock');act(i,'isolate');
  assert.ok(!p.isolated&&!p.running&&!p.armed);
  act(i,'start');
  assert.equal(p.enabled,false);
  act(i,'reset');
  assert.ok(p.armed&&!p.enabled);
  act(i,'start');
  assert.equal(p.trial.result,'en essai');
}

test('Une observation du mauvais appareil et une mesure au multimètre ne valident jamais le VAT',()=>{
  const {h,f,take,use,act}=game();
  const p=f.stations[0];
  act(0,'isolate');
  assert.equal(p.isolated,false);
  act(0,'stop');act(0,'isolate');
  act(0,'lock');assert.equal(p.locked,false);
  use('borrow004');
  take('power');act(0,'lock');act(0,'secure');
  assert.ok(p.safe);
  take('tester');testVat(f,0,h);
  const other=reading(f,0,2,'A1','A2',h);
  assert.equal(other.status,'value');
  assert.ok(other.zero);
  observe(f,0,0,h,other);
  assert.equal(p.vat,1);
  observe(f,0,2,h,other);
  assert.equal(p.vat,1);
  observe(f,0,0,h,reading(f,0,0,'1','2',h));
  assert.equal(p.vat,1);
  take('meter');
  observe(f,0,0,h,reading(f,0,0,'1','3',h));
  assert.equal(p.vat,1);
  take('driver');intervene(f,0,0,h,'driver','turn','1');
  assert.equal(f.repairs,0);
});

test('Siroperie · intervention interrompue, défauts simultanés et preuve par la pièce neuve au quai',()=>{
  let t=game(),f=t.f,p=f.stations[1];
  const k=p.devices.findIndex(d=>d.spec.ref==='5YV1-B');
  until(f,()=>p.item&&p.progress>.23);
  const frozen=copy(p.item),position=p.progress;
  assert.ok(startIncident(f,1,k,'coil'));
  assert.ok(startIncident(f,1,k,'loose'));
  assert.equal(p.running,false);
  advance(f,30);
  assert.equal(p.progress,position);
  assert.deepEqual(p.item,frozen);
  assert.equal(p.queue.length,2);
  assert.equal(f.stations[0].reason,'File pleine');
  assert.equal(f.stations[2].reason,'Attente amont');
  t.use('borrow004');t.take('meter');t.h.range='Ω';
  assert.equal(reading(f,1,k,'A1','A2',t.h).status,'live');
  t.take('driver');
  intervene(f,1,k,t.h,'driver','turn','A1');
  assert.equal(f.repairs,0);
  protect(t,1);
  t.use('case004');assert.ok(t.h.loan);
  assert.equal(exitLine(t.s),false);
  assert.equal(enterLine(t.s,'grain'),false);
  assert.equal(startIncident(f,1,k,'cut'),false);
  t.take('meter');
  const r=reading(f,1,k,'A1','A2',t.h);
  assert.equal(r.status,'open');
  observe(f,1,k,t.h,r);
  assert.match(f.history.at(-1).text,/OL/);
  const old=p.devices[k].id,spare=p.stock[k][0];
  t.take('driver');intervene(f,1,k,t.h,'driver','replace');
  assert.equal(p.devices[k].id,old);
  t.take('pliers');intervene(f,1,k,t.h,'pliers','replace',null,null,t.inv);
  assert.equal(p.devices[k].id,old);
  const handle=()=>intervene(f,1,k,t.h,null,'spare',null,null,t.inv);
  handle();assert.equal(t.inv.at('main').id,spare);
  t.inv.stow();assert.equal(t.inv.object(spare).place,'ceinture');
  handle();assert.equal(t.inv.at('main').id,spare);
  assert.ok(t.inv.drop(-1,4));
  t=context(copy(t.s));f=t.f;p=f.stations[1];
  handle();assert.ok(t.inv.object(spare).ground);
  assert.equal(p.stock[k].length,1);
  assert.ok(t.inv.pickup(spare));
  handle();assert.equal(t.inv.object(spare).place,'poste/sirop/1/'+k+'/plateau');
  t=context(copy(t.s));f=t.f;p=f.stations[1];
  assert.equal(t.inv.object(spare).place,'poste/sirop/1/'+k+'/plateau');
  t.take('pliers');intervene(f,1,k,t.h,'pliers','replace',null,null,t.inv);
  assert.equal(t.inv.object(spare).place,'poste/sirop/1/'+k);
  assert.equal(p.devices[k].id,spare);
  assert.equal(p.removed[0].id,old);
  assert.equal(status(p).blocked,true);
  t=context(copy(t.s));f=t.f;p=f.stations[1];
  assert.ok(secured(f,1,t.h));
  assert.equal(heldTool(t.h).id,'A004/pliers');
  assert.equal(p.devices[k].id,spare);
  assert.equal(p.stock[k].length,1);
  assert.equal(pins(p.devices[k])[0].tight,false);
  assert.equal(p.vat,3);
  t.take('meter');assert.equal(reading(f,1,k,'A1','A2',t.h).value,240.2);
  t.take('driver');intervene(f,1,k,t.h,'driver','turn','A1');
  assert.ok(status(p).ok);
  resume(t,1);
  assert.equal(p.trial.ids,undefined);
  until(f,()=>p.trial.ids);
  const proof=copy(p.trial.ids);
  assert.notDeepEqual(proof,frozen.ids);
  t.act(1,'stop');t.act(1,'start');
  assert.deepEqual(p.trial.ids,proof);
  until(f,()=>p.trial.result==='validé');
  assert.ok(f.dock.some(v=>v.ids.includes(proof[0])));
  assert.ok(p.trial.proof.includes(proof[0]));
  assert.equal(p.trial.proof.length,2);
  assert.match(f.history.at(-1).text,/conforme au quai/);
  assert.equal(f.repairs,2);
  reconcile(f);
});

test('Un produit altéré reste au rebut après réparation même si le contrôle est maintenant sain',()=>{
  const t=game('grain'),{f}=t,p=f.stations[0];
  const k=p.devices.findIndex(d=>d.spec.ref==='AG C3');
  assert.ok(startIncident(f,0,k,'drift'));
  until(f,()=>p.item?.bad);
  const bad=p.item.id;
  assert.ok(p.running&&!status(p).blocked);
  t.use('borrow004');protect(t,0);
  t.take('driver');intervene(f,0,k,t.h,'driver','align');
  resume(t,0);
  until(f,()=>f.rejected===1);
  assert.equal(f.scrap[0].id,bad);
  assert.equal(f.scrap[0].badAt,0);
  assert.equal(f.cases,12);
  assert.equal(p.trial.result,'en essai');
  until(f,()=>p.trial.result==='validé');
  assert.ok(!p.trial.proof.includes(bad));
  reconcile(f);
});

test('Le changement de site respecte les machines en attente et les trois sauvegardes distinctes',()=>{
  const data=new Map(),storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(key,value)=>data.set(key,value),getItem:key=>data.get(key)??null
  }});
  try{
    const story=newGame(),free=newFreeGame();
    assert.ok(saveGame(story)&&saveGame(free));
    const {s,inv,f}=game('billes');
    advance(f,6);
    startIncident(f,0,0,'coil');
    const before=copy(f);
    assert.ok(exitLine(s)&&leaveSite(s,inv));
    assert.ok(enterSite(s,inv,'froid')&&enterLine(s,'bois'));
    advance(s.line.flows.bois,12);
    assert.ok(saveGame(s));
    assert.deepEqual(loadGame(),copy(story));
    assert.deepEqual(loadGame('free'),copy(free));
    const restored=loadGame('canal'),bag=equipment(restored);
    assert.equal(restored.canal.production,'bois');
    assert.ok(exitLine(restored)&&leaveSite(restored,bag));
    assert.ok(enterSite(restored,bag,'verrerie')&&enterLine(restored,'billes'));
    assert.deepEqual(restored.line.flows.billes,before);
    assert.equal(status(restored.line.flows.billes.stations[0]).blocked,true);
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage);
    else delete globalThis.localStorage;
  }
});

test('Les six ateliers reprennent sur ordre volontaire après correction d’un raccord et passage au quai',()=>{
  for(const {id} of recipes){
    const t=game(id),{f,h}=t,i=2,p=f.stations[i];
    const k=p.devices.findIndex(d=>d.spec.family!=='cylinder');
    const pin=pins(p.devices[k])[0];
    until(f,()=>p.item&&p.progress>.35);
    const interrupted=p.item.id;
    assert.ok(startIncident(f,i,k,'cut'));
    t.act(i,'reset');t.act(i,'start');
    assert.equal(p.enabled,false);
    t.use('borrow004');protect(t,i);
    t.take('pliers');intervene(f,i,k,h,'pliers','cut',pin.id);
    assert.ok(status(p).ok);
    resume(t,i);
    until(f,()=>p.trial.ids);
    const sample=p.trial.ids[0];
    assert.ok(sample>interrupted);
    t.act(i,'estop');
    const progress=p.progress;
    advance(f,2);assert.equal(p.progress,progress);
    t.act(i,'estop');t.act(i,'start');
    assert.equal(p.enabled,false);
    t.act(i,'reset');t.act(i,'start');
    assert.equal(p.trial.ids[0],sample);
    until(f,()=>p.trial.result==='validé');
    assert.ok(f.dock.some(v=>v.ids.includes(sample)));
    reconcile(f);
  }
});

test('Le défaut d’alimentation se propage sur sa branche et la mesure suit le même état',()=>{
  const t=game(),{f,h}=t,p=f.stations[0];
  const at=ref=>p.devices.find(d=>d.spec.ref===ref);
  const k=ref=>p.devices.indexOf(at(ref));
  const volts=(ref,a,b)=>reading(f,0,k(ref),a,b,h);
  t.use('borrow004');t.take('meter');h.range='VDC';
  assert.equal(volts('27B7','+','−').value,24);
  assert.ok(startIncident(f,0,k('03Q6'),'blown'));
  assert.equal(volts('27B7','+','−').value,0);
  assert.equal(volts('03Q6','1','2').value,24);
  assert.equal(volts('03AL1','+','−').value,24);
  assert.equal(poweredAt(p,at('04VAR1')),true);
  assert.equal(poweredAt(p,at('5YV1-B')),true);
  h.range='Ω';
  assert.ok(['live','unsafe'].includes(volts('27B7','F1','+').status));
  assert.ok(startIncident(f,0,k('03AL1'),'output'));
  assert.equal(poweredAt(p,at('5YV1-B')),false);
  h.range='VDC';
  assert.equal(volts('03Q6','1','2').value,0);
  h.range='VAC';
  assert.equal(volts('03AL1','L','N').value,230);
  assert.equal(volts('04VAR1','L','N').value,230);
  assert.equal(volts('04Q1','1','3').value,230);
  assert.ok(startIncident(f,0,k('04Q1'),'trip'));
  assert.equal(volts('04VAR1','L','N').value,0);
  assert.equal(volts('04Q1','1','3').value,230);
});

test('Chaque renvoi retrouve sa source locale après reprise et distingue la commande de la séparation',()=>{
  for(const recipe of recipes){
    const f=copy(createFlow(recipe));
    for(const p of f.stations){
      for(const d of p.devices){
        assert.equal(poweredAt(p,d),d.spec.family!=='cylinder',recipe.id+'/'+d.spec.ref);
        if(!d.spec.upstream)continue;
        const source=p.devices.find(v=>v.spec.ref===d.spec.upstream);
        assert.ok(source);
        const pin=pins(source)[0];
        assert.ok(service(source,'turn',pin.id).ok);
        assert.equal(poweredAt(p,d),false);
        assert.ok(service(source,'turn',pin.id).ok);
        assert.equal(poweredAt(p,d),true);
      }
    }
  }
  const f=createFlow(recipes.find(r=>r.id==='sirop')),p=f.stations[0];
  const [breaker,drive,contactor,motor]=p.devices;
  assert.equal(measure(motor,'U','V','VAC',poweredAt(p,motor)).value,230);
  command(f,0,'stop',{});
  assert.ok(poweredAt(p,breaker)&&poweredAt(p,drive));
  assert.ok(!poweredAt(p,contactor)&&!poweredAt(p,motor));
  command(f,0,'isolate',{});
  assert.equal(p.devices.some(d=>poweredAt(p,d)),false);
});
