import {stepWithTools} from './site-tools.mjs';
import {prepareLocks} from '../scripts/test-equipment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {newPair,kmLeads,fitContactor,liftResponse,contacts,actualTerminal,kmIssues} from '../public/modules/ac60-contactors.js';
import {AC60DiagnosticModel as circuit} from '../public/modules/ac60-electrical.js';
const isolation='begin stop secure-load separate lock-electric separate-air lock-air vent check-air identify prove-before vat prove-after'.split(' ');
const restore='clear air-return release-load unlock return'.split(' ');
const secure=(f,m)=>{prepareLocks(f);isolation.forEach(k=>assert.ok(stepWithTools(f,m,k).ok,k));};
const save=f=>JSON.parse(JSON.stringify(f.snapshot()));
test('Q2 laisse KM3 inachevé et préserve le deuxième poste, y compris dans une ancienne sauvegarde incohérente',()=>{
 const f=createFactory({rng:()=>0});f.configure(2,{scenario:'q2',goal:2,limit:2});f.advance(45);
 const [m,neighbor]=f.machines,other=structuredClone(neighbor.sim.snapshot());
 secure(f,m);f.work(m,'up-coil');f.work(m,'up-coil');assert.ok(m.sim.hiddenFaults().includes('up-coil'));
 f.finishWork(m);assert.equal(m.order.progress['up-coil'],2);assert.deepEqual(m.sim.hiddenFaults(),['up-coil']);
 assert.deepEqual(neighbor.sim.snapshot(),other);const legacy=save(f);f.destroy();
 for(const corrupt of [false,true]){
  const snap=structuredClone(legacy);if(corrupt)snap.machines[0].simulation.hiddenFaultIds=[];
  const again=createFactory({saved:snap});assert.deepEqual(again.machines[0].sim.hiddenFaults(),['up-coil']);assert.deepEqual(again.machines[1].sim.snapshot(),other);again.destroy();
 }
});
test('Mention en autonomie conditionnée par la sécurité spontanée, les aides persistantes et le cycle',()=>{
 for(const route of ['autonome','rappel','aide']){
  let f=createFactory();f.configure(1,{scenario:'q2',goal:1,limit:1});let m=f.machines[0];
  if(route==='rappel')f.physical(m,'terminal','3','driver');
  if(route==='aide')f.record(m,'aide','Potentiels affichés');
  secure(f,m);const data=save(f);f.destroy();f=createFactory({saved:data});m=f.machines[0];
  for(const [op,a] of [['handle',''],['fuse','1'],['fuse','1'],['handle','']]){
    if(op==='fuse'&&!m.sim.state.q2.fuses[a])f.inventory.pocket(f.inventory.fuses().find(o=>!o.used&&o.ref==='1 A aM').id);
    f.physical(m,op,a,'hand','1 A aM');
  }
  f.finishWork(m);restore.forEach(k=>assert.ok(stepWithTools(f,m,k).ok));m.sim.dispatch('reset');f.test(m);
  for(let i=0;i<400;i++)f.advance(.1);const r=f.shift.reports[0];assert.equal(r.autonomous,route==='autonome');assert.equal(r.assisted,route!=='autonome');assert.equal(r.marks['prise de notes'],0);f.destroy();
 }
 const f=createFactory();f.configure(1);f.finish();assert.ok(!f.shift.reports[0].autonomous);f.destroy();
});
test('KM3 et KM4 : dix bornes indépendantes, contacts liés, défauts de montage et de calibre',()=>{
 const f=createFactory();f.configure(1,{scenario:'km3',goal:1});const m=f.machines[0],s=m.sim.state,p=s.reverser;
 const measure=(a,b)=>circuit.measure(s,'Ω',a,b);
 secure(f,m);assert.equal(measure('KM3_A1','KM3_A2').status,'open');
 const act=(op,a,tool,ref)=>fitContactor(p,'KM3',op,a,tool,ref).ok;
 for(const l of kmLeads.KM3){assert.ok(act('terminal',l.pin,'driver'));assert.ok(act('terminal',l.pin,'pliers'));}
 assert.equal(actualTerminal(p,'216','KM3:1'),'');assert.equal(actualTerminal(p,'216','KM4:1'),'KM4:1');
 assert.ok(!act('holder','','hand'));assert.ok(act('latch','','driver'));assert.ok(act('holder','','hand'));assert.ok(act('bin','','hand'));assert.ok(!act('holder','','hand','2P'));
 assert.ok(act('holder','','hand','12 DC'));assert.ok(act('latch','','driver'));assert.equal(measure('KM3_A1','KM3_A2').value,60);
 for(const l of kmLeads.KM3){assert.ok(act('lead',l.id,'pliers'));assert.ok(act('terminal',l.pin,'pliers'));assert.ok(act('terminal',l.pin,'driver'));}
 const check=()=>liftResponse({...s,height:.5,power:true,armed:true},'up');assert.equal(check().burn,'KM3');
 p.KM3.ref='24 DC';assert.deepEqual(kmIssues(p),[]);assert.equal(check().motion,'up');
 p.KM4.tight['21']=false;assert.equal(check().active,'');p.KM4.tight['21']=true;
 p.KM3.positions['220']='';assert.equal(check().active,'KM3');assert.equal(check().motion,'');
 p.KM3.positions['220']='2';p.KM3.tight['6']=false;assert.equal(check().motion,'');p.KM3.tight['6']=true;
 [p.KM3.positions['220'],p.KM3.positions['206']]=['6','2'];assert.equal(check().motion,'down');
 [p.KM3.positions['220'],p.KM3.positions['206']]=['2','6'];
 [p.KM3.positions['217'],p.KM3.positions['220']]=['2','3'];assert.ok(check().trip);
 const active=[];contacts(p,'KM3',(a,b)=>active.push(a+'|'+b));
 assert.ok(active.includes('KM3_1|KM3_2'));assert.ok(!active.includes('KM4_1|KM4_2'));assert.ok(!active.includes('KM3_21|KM3_22'));assert.ok(active.includes('KM4_21|KM4_22'));f.destroy();
});

test('Bobine détériorée à la commande et conservée après recâblage et reprise',()=>{
 const f=createFactory();f.configure(2,{scenario:'km3',goal:2,limit:2});f.advance(46);
 const [m,neighbor]=f.machines,pair=m.sim.state.reverser;
 const other=structuredClone(neighbor.sim.snapshot());
 secure(f,m);
 pair.KM3.ref='12 DC';pair.KM3.damaged=false;
 f.finishWork(m);restore.forEach(k=>assert.ok(stepWithTools(f,m,k).ok));m.sim.dispatch('reset');
 assert.equal(pair.KM3.damaged,false);assert.ok(m.sim.dispatch('up'));assert.equal(pair.KM3.damaged,true);
 assert.match(pair.events.at(-1),/12 V/);assert.deepEqual(neighbor.sim.snapshot(),other);
 m.sim.dispatch('stop');const saved=save(f);f.destroy();const again=createFactory({saved}),target=again.machines[0].sim.state.reverser;
 target.KM3.positions['216']='';target.KM3.positions['216']='1';assert.equal(target.KM3.damaged,true);
 assert.deepEqual(target.events,pair.events);again.destroy();
});

test('Q6 ouvre le retour 13–14 : reprise, refus de S5 et réarmement du disjoncteur',()=>{
 const f=createFactory();f.configure(1,{scenario:'km3',goal:1});const m=f.machines[0],p=m.sim.state.reverser;
 secure(f,m);
 // Two different phases are connected to the normally closed rest contact.
 Object.assign(p.KM3.positions,{'216':'21','217':'22','1005':'1','1006':'3'});
 f.finishWork(m);restore.forEach(k=>assert.ok(stepWithTools(f,m,k).ok));m.sim.dispatch('reset');assert.ok(p.tripped);
 m.sim.dispatch('power');m.sim.dispatch('power');
 assert.equal(m.sim.dispatch('reset'),false);assert.equal(m.sim.state.armed,false);assert.match(f.test(m),/déclenché/);
 const saved=save(f);f.destroy();const again=createFactory({saved}),post=again.machines[0];assert.ok(post.sim.state.reverser.tripped);
 again.retry(post);secure(again,post);
 for(const l of kmLeads.KM3)post.sim.state.reverser.KM3.positions[l.id]=l.pin;
 assert.ok(post.sim.state.reverser.tripped);again.physical(post,'breaker','','hand','','KM3');assert.equal(post.sim.state.reverser.tripped,false);
 again.finishWork(post);restore.forEach(k=>assert.ok(again.stage(post,k).ok));assert.equal(post.sim.dispatch('reset'),true);again.destroy();
});

test('Q2 laisse fonctionner le cycle au calibre 2 A et réserve la clôture au montage conforme',()=>{
 const f=createFactory();f.configure(1,{scenario:'q2',goal:1,limit:1});const m=f.machines[0];
 for(const ref of ['2 A aM','1 A aM']){
   if(m.order.retry)f.retry(m);secure(f,m);
   for(const [op,arg] of [['handle',''],['fuse','1'],['fuse','1'],['handle','']]){
     if(op==='fuse'&&!m.sim.state.q2.fuses[arg])f.inventory.pocket(f.inventory.fuses().find(o=>!o.used&&o.ref===ref).id);
     f.physical(m,op,arg,'hand',ref);
   }
   f.finishWork(m);restore.forEach(k=>assert.ok(stepWithTools(f,m,k).ok));assert.ok(m.sim.dispatch('reset'));f.test(m);
   for(let i=0;i<400;i++)f.advance(.1);
   if(ref==='2 A aM'){assert.ok(m.sim.state.cycleComplete);assert.ok(m.order.retry);assert.equal(f.shift.closed,0);assert.ok(m.order.history.some(e=>e.kind==='écart'&&e.text.includes('2 A')));}
 }
 assert.equal(f.shift.closed,1);assert.ok(f.shift.reports[0].history.some(e=>e.text.includes('2 A')));f.destroy();
});
