import {stepWithTools} from './site-tools.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory,equipment} from '../public/modules/ac60-factory.js';
import {equipmentForFault} from '../public/modules/ac60-condition.js';
import {displayReading,continuity,voltageTester} from '../public/modules/ac60-instruments.js';
import {hinge,localPoint,operateBreaker} from '../public/modules/ac60-mechanisms.js';
import {harness,channels} from '../public/modules/ac60-loom.js';
import {hardwareLayout} from '../public/modules/ac60-hardware-camera.js';
import {breakPose,breakDialogue,team,breakSpot,coffeeVisit} from '../public/modules/ac60-crew.js';
import {prepareLocks} from '../scripts/test-equipment.mjs';

function workbench(){
  const f=createFactory();
  f.configure(1,{scenario:'q2',goal:1,limit:1});
  prepareLocks(f);
  for(const key of 'begin stop secure-load separate lock-electric separate-air lock-air vent check-air identify prove-before vat prove-after'.split(' '))
    assert.equal(stepWithTools(f,f.machines[0],key).ok,true,key);
  return f;
}
const reload=f=>{const saved=structuredClone(f.snapshot());f.destroy();return createFactory({saved});};

test('Chaque défaut programmable appartient à un composant du poste',()=>{
  const f=createFactory();f.configure(2,{scenario:'voisine'});
  const [a,b]=f.machines;
  for(const {id} of equipment){
    const tag=equipmentForFault(id),first=a.installation.get(tag)?.condition;
    assert.ok(first?.drivers.includes(id),id);
    assert.ok(first.healthy,id);
    assert.ok(first.causes.length>=2,id);
    assert.notEqual(first,b.installation.get(tag).condition);
    assert.equal(first.inject('inconnu'),false);
  }
  assert.ok(a.installation.get('KM3').condition.inject('up-coil'));
  assert.ok(!a.installation.get('KM3').condition.healthy);
  assert.ok(b.installation.get('KM3').condition.healthy);
  f.destroy();
});

test('Les deux pointes contrôlent le point demandé, une autre paire ne valide rien',()=>{
  const m={order:{defects:['q2-fuse']},safety:{state:{next:11}}};
  let volts=24,beeps=0;
  const vat=voltageTester(m,()=>({status:'value',value:volts}),()=>{},()=>{},()=>beeps++);
  vat.place('red','Q2:1','a');vat.place('black','Q2:3','b');
  assert.equal(beeps,1);assert.equal(vat.closing,false);
  volts=0;
  vat.place('black','Q2:2','other');assert.equal(vat.closing,false);
  vat.place('black','Q2:3','a');assert.equal(vat.closing,false);
  assert.ok(vat.place('black','Q2:3','b'));assert.ok(vat.closing);
  assert.equal(m.safety.state.next,11);
});

test('Ohmmètre auto et seuil du bip de continuité',()=>{
  const r=value=>({status:'value',unit:'Ω',value});
  for(const input of [null,{status:'open'},r(Infinity),r(60e6)])assert.equal(displayReading(input,'Ω'),'OL');
  assert.equal(displayReading(r(1500),'Ω'),'1,5 kΩ');
  assert.equal(displayReading(r(12e6),'Ω'),'12 MΩ');
  assert.equal(displayReading({status:'live'},'Ω'),'⚠');
  assert.ok(continuity(r(49)));assert.ok(!continuity(r(50)));assert.ok(!continuity({status:'open'}));
});

test('La cartouche déposée conserve son numéro et sa fusion de la poche au sol, puis au porte-fusible',()=>{
  let f=workbench(),m=f.machines[0];
  const op=(action,arg='',ref='1 A aM')=>f.physical(m,action,arg,'hand',ref);
  op('handle');op('fuse','1');
  const removed=f.inventory.at('main');
  assert.ok(removed.damaged);assert.ok(f.inventory.pocket(removed.id));
  assert.equal(f.inventory.at('main'),undefined);assert.ok(f.inventory.pocket(removed.id));
  assert.ok(f.inventory.transfer(removed.id,'plateau/1'));
  assert.ok(f.inventory.transfer(removed.id,'main'));assert.ok(f.inventory.dropFuse(-1,3));
  f=reload(f);m=f.machines[0];
  assert.equal(f.inventory.at('sol/0').id,removed.id);
  assert.match(op('fuse','1'),/cartouche/i);
  assert.ok(f.inventory.transfer(removed.id,'main'));op('fuse','1');
  assert.equal(m.sim.state.q2.blown[1],true);
  op('fuse','1');
  assert.equal(f.inventory.at('main').id,removed.id);
  const fresh=f.inventory.stockFuse('1 A aM');assert.notEqual(fresh.id,removed.id);
  op('fuse','1');assert.equal(m.sim.state.q2.blown[1],false);
  assert.equal(f.inventory.object(removed.id).place,'ceinture');f.destroy();
});

test('Q6 et caches restent ouverts après reprise, avec la bonne clé et sans perdre Q1',()=>{
  let f=workbench(),m=f.machines[0];
  const press=k=>operateBreaker(m,f.inventory,k);
  assert.match(press('tab'),/Ouvre/);press('toggle');assert.ok(m.sim.state.reverser.open);
  assert.match(press('lock'),/languette/);press('tab');assert.match(press('lock'),/servante/);
  prepareLocks(f);press('lock');const id=f.inventory.mounted(m,'Q6').id;
  assert.notEqual(id,f.inventory.mounted(m,'Q1').id);
  m.ducts[1]=true;f=reload(f);m=f.machines[0];
  assert.equal(f.inventory.mounted(m,'Q6').id,id);assert.match(press('toggle'),/condamné/);
  assert.match(f.finishWork(m),/goulotte/);m.ducts[1]=false;assert.match(f.finishWork(m),/Q6/);
  press('unlock');assert.equal(f.inventory.at('main').id,id);
  press('tab');press('toggle');assert.equal(m.sim.state.reverser.open,false);
  assert.ok(f.inventory.mounted(m,'Q1'));f.destroy();
});

test('La porte entraîne le pupitre sans le déformer et les fils rejoignent les bornes repérées',()=>{
  const handle=[-1.916,1.21,.93],stop=[-2.304,1.04,.91];
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  for(const t of [.18,.52,1]){
    const map=p=>localPoint(hinge(t),p);
    assert.ok(Math.abs(distance(map(handle),map(stop))-distance(handle,stop))<1e-8);
    assert.ok(map(handle)[2]>handle[2]);
  }
  const layout=hardwareLayout('cabinet'),wires=harness(layout);
  assert.equal(channels(layout).length,6);
  assert.ok(wires.every(w=>w.route.flat().every(Number.isFinite)));
  assert.ok(wires.some(w=>w.wire==='120'&&w.a?.ref==='Q2:4'&&w.b?.ref==='U1:~ droite'));
  assert.ok(wires.some(w=>w.wire==='220'&&w.a?.ref==='KM3:2'&&w.b?.ref==='X1:4'));
});

test('Pause de quart · prises de parole, gestes décalés et places individuelles',()=>{
  const at=coffee=>coffeeVisit({id:2,coffee});
  assert.equal(at(.65),null);assert.ok(at(.79).pour);assert.equal(at(.79).fetch,1);
  assert.equal(at(.90).fetch,0);assert.deepEqual(at(1).point,breakSpot(2));
  assert.equal(team.Inès.role,'Conductrice');assert.notDeepEqual(team.Inès.kit,team.Jo.kit);
  assert.ok(breakPose(4.6,0).sip>.99);assert.equal(breakPose(4.6,1).sip,0);
  assert.ok(breakPose(4.6,2,true).smoker);
  assert.deepEqual([0,1,2].map(n=>breakDialogue(n,'Jo',false)[0]),['Jo','Fatou','Jo']);
  assert.equal(breakDialogue(0,null,true)[0],'Pascal');
  for(let i=1;i<=10;i++)for(let j=1;j<i;j++)
    assert.ok(Math.hypot(...breakSpot(i).map((v,k)=>v-breakSpot(j)[k]))>.72);
});
