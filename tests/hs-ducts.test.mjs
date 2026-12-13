import test from 'node:test';
import assert from 'node:assert/strict';
import {face} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {panels} from '../public/modules/hs-plant-line.js';
import {identifyLead} from '../public/modules/hs-wire-study.js';
import {useDuct,wireRuns} from '../public/modules/hs-ducts.js';
import {newFreeGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {createSimulation} from '../public/modules/ac60-simulation.js';
import {installKE50} from '../public/modules/ac60-installation.js';
import {buildCabinets,moveCabinet} from '../public/modules/hs-cabinet-view.js';
import {serviceAction,terminalState} from '../public/modules/hs-wiring.js';
import {manipulateQ2} from '../public/modules/ac60-q2.js';
import {distributionSheet,readDistribution} from '../public/modules/hs-distribution.js';

function setup(s=newFreeGame()){
  const inv=equipment(s);
  const plant=createPlant({s,inv,notify(){},speak(){},save(){},work(){}});
  return {s,inv,plant};
}
function visuals(){
  const parts=Object.fromEntries(makeModel(buildCabinets).parts.map(p=>[p.name,p]));
  for(const name of ['leaf','front','book','estop','push','on','closed'])parts[name+'A']={};
  return (s,m,key)=>{
    moveCabinet(parts,s,'A',m,[]);
    return parts['cab:A:'+key].visible;
  };
}
test('106 retiré intact sous capuchon, vide, coupure franche et serrage sont indépendants',()=>{
  const sim=createSimulation();installKE50('A',sim);sim.dispatch('power');
  const q=sim.state.q2,s={cabinets:{A:{open:true,progress:1}}};
  const state=()=>terminalState(sim.state,'Q2','3');
  const show=visuals(),visible=key=>show(s,sim.state,key);
  assert.ok(serviceAction(sim,'A','Q2','3','turn').ok);
  assert.ok(manipulateQ2(q,'terminal','3','pliers').ok);
  assert.equal(q.positions[106],'');
  assert.equal(state().cut,false);
  assert.equal(state().parked,true);
  assert.equal(state().loose,true);
  assert.ok(!visible('cut:Q2:3')&&!visible('lead:Q2:3')&&visible('park:106'));
  assert.equal(serviceAction(sim,'A','Q2','3','repair').ok,false);
  assert.ok(manipulateQ2(q,'terminal','3','pliers').ok);
  assert.ok(serviceAction(sim,'A','Q2','3','cut').ok);
  assert.ok(state().cut&&!state().parked&&state().loose);
  assert.ok(visible('cut:Q2:3')&&!visible('park:106'));
});

test('Les six goulottes de chaque poste ont des attaches distinctes et un seul cache chacune',async()=>{
  const t=setup(),{plant,s}=t;
  plant.cabinets.set('A',true);plant.cabinets.update(.7);
  const hits=plant.world.targets.filter(t=>t.duct);
  assert.equal(hits.filter(t=>!t.hidden&&t.clip).length,12);
  assert.ok(hits.filter(t=>t.station==='B').every(t=>t.hidden));
  const pose={x:panels.A,y:1.62,z:-.65,yaw:0,pitch:-.27};
  for(const t of hits.filter(t=>!t.hidden)){
    const aimed=fpsAim({...pose,...face(pose,t.p)},plant.world);
    assert.equal(aimed?.id,t.id);
  }
  const clip=(lane,side)=>hits.find(o=>o.duct===String(lane)&&o.clip===side&&o.station==='A');
  assert.equal(useDuct(s,t.inv,clip(0,1)).ok,false);
  assert.ok(plant.isolateA(true));
  for(const i of [0,1]){
    assert.ok(useDuct(s,t.inv,clip(i,1)).ok);
    assert.ok(useDuct(s,t.inv,clip(i,2)).ok);
    assert.equal(t.inv.at('main').kind,'cover');
  }
  const u=setup(structuredClone(s));
  assert.equal(u.inv.kit.items.filter(o=>o.kind==='cover'&&u.inv.carried(o)).length,2);
  const inspect=visuals();
  const shown=i=>inspect(u.s,u.plant.machines.A,'kitLid'+i);
  assert.ok(!shown(0)&&!shown(1)&&shown(2));
  assert.equal(useDuct(u.s,u.inv,clip(0,1)).ok,false,'le cache 2 ne se monte pas ici');
  assert.ok(useDuct(u.s,u.inv,clip(1,1)).ok);
  assert.ok(useDuct(u.s,u.inv,clip(1,2)).ok);
  assert.ok(!shown(0)&&shown(1)&&shown(2));
  assert.equal(u.inv.kit.items.filter(o=>o.kind==='cover'&&u.inv.carried(o)).length,1);
  assert.deepEqual(u.s.cabinets.B.ducts??{},{});
  assert.equal(useDuct(u.s,u.inv,clip(0,0)).ok,true);
  assert.equal(u.s.line.wireMark.wire,'106');
  assert.equal(inspect(u.s,u.plant.machines.A,'lifted:106'),true);
});

test('Barre pleine · le cache reste sur ses attaches et le même exemplaire se reprend après rangement',()=>{
  const {s,plant,inv}=setup();
  plant.cabinets.set('A',true);plant.cabinets.update(.7);plant.isolateA(true);
  for(let i=0;i<8;i++){
    const o=inv.add('test'+i,'book','rack','Livre '+i);
    if(!inv.pickup(o.id))break;
  }
  assert.ok(inv.grid('belt').every(slot=>slot.length));
  const target=plant.world.targets.find(t=>t.station==='A'&&t.duct==='0'&&!t.clip);
  assert.ok(useDuct(s,inv,target).ok);
  assert.equal(useDuct(s,inv,target).ok,false);
  assert.equal(s.cabinets.A.ducts[0].removed,false);
  const piece=inv.kit.items.find(o=>o.kind==='cover');
  assert.ok(piece.place.startsWith('montage/'));
  assert.ok(inv.drop(1,1));
  assert.ok(useDuct(s,inv,target).ok);
  assert.equal(inv.at('main'),piece);
});

test('Le trajet distingue les deux branches nommées 106 et les extrémités du départ Q2',()=>{
  const runs=wireRuns.filter(r=>r.wire==='106');
  assert.ok(runs.some(r=>r.from==='Q1:T1'&&r.to==='Q2:3'&&r.lanes.includes(0)));
  assert.ok(runs.some(r=>r.from==='Q1:T1'&&r.to==='KM1:3'));
  assert.ok(wireRuns.every(r=>r.length>=0&&r.from&&r.to&&r.lanes.length));
});

test('Lire la bague A1 de KM3 puis écarter cette branche précise dans la goulotte',()=>{
  const {s,plant,inv}=setup();
  plant.cabinets.set('A',true);plant.cabinets.update(.7);plant.isolateA(true);
  const run=wireRuns.find(r=>r.to==='KM3:A1');
  const lane=String(run.lanes.at(-1)),duct=plant.world.targets.find(t=>t.station==='A'&&t.duct===lane&&!t.clip);
  assert.ok(useDuct(s,inv,duct).ok&&useDuct(s,inv,duct).ok);
  assert.ok(inv.drop(1,1));
  assert.match(identifyLead(s,'A','KM3','A1',true),/fil 1003/);
  const result=useDuct(s,inv,duct);
  assert.match(result.text,/1003 · KM4:22 ↔ KM3:A1/);
  assert.equal(s.cabinets.A.ducts[lane].raised,run.id);
  assert.ok(useDuct(s,inv,duct).ok);
  assert.notEqual(s.cabinets.A.ducts[lane].raised,run.id);
});

test('Le brin écarté suit le passage de la liaison de KM3, sans révéler une rupture sous gaine',()=>{
  const sim=createSimulation();installKE50('A',sim);
  const m=sim.state;
  const run=wireRuns.find(r=>r.to==='KM3:A1'),lane=run.lanes.at(-1);
  const s={line:{connected:true},cabinets:{A:{open:true,progress:1,ducts:{[lane]:{removed:true,raised:run.id}}}}};
  const parts=Object.fromEntries(makeModel(buildCabinets).parts.map(p=>[p.name,p]));
  for(const name of ['leaf','front','book','estop','push','on','closed'])parts[name+'A']={};
  const tug=part=>parts['cab:A:'+part+':'+lane+':'+run.insulation];
  sim.dispatch('power');
  assert.ok(serviceAction(sim,'A','KM3','A1','hidden').ok);
  moveCabinet(parts,s,'A',m,[]);
  assert.ok(tug('tug').visible&&!tug('split').visible);
  assert.ok(tug('tug').shift[0]>panels.A);
  assert.ok(serviceAction(sim,'A','KM3','A1','repair').ok);
  assert.ok(serviceAction(sim,'A','KM3','A1','break').ok);
  moveCabinet(parts,s,'A',m,[]);
  assert.ok(!tug('tug').visible&&tug('split').visible);
  assert.equal(tug('split').shift[0],tug('tug').shift[0]);
});

test('Le numéro de la bague 106 suit le conducteur en cas de déplacement vers la borne 1',()=>{
  const {plant,s}=setup();
  plant.cabinets.set('A',true);plant.cabinets.update(.7);plant.isolateA(true);
  const m=plant.machines.A,show=visuals(),route=pin=>show(s,m,'route:106:'+pin);
  assert.ok(route('3')&&!route('1'));
  Object.assign(m.q2.positions,{106:'1',107:'3'});
  s.machines.A.state=structuredClone(m);
  assert.ok(!route('3')&&route('1'));
  assert.match(identifyLead(s,'A','Q2','1'),/fil 106/);
});

for(const mode of ['break','hidden'])test('Le fil 106 garde ses deux extrémités en cas de rupture '+mode,()=>{
  const sim=createSimulation();installKE50('A',sim);
  const m=sim.state;
  const s={line:{connected:true},cabinets:{A:{open:true,progress:1}},machines:{A:{state:m}}};
  const inspect=visuals(),visible=key=>inspect(s,m,key);
  const draw=()=>distributionSheet(readDistribution(s,'A'),'A');
  sim.dispatch('power');
  const before=draw();
  assert.ok(serviceAction(sim,'A','Q2','3',mode).ok);
  assert.equal(m.q2.positions[106],'3');
  assert.ok(terminalState(m,'Q2','3').cut);
  assert.equal(draw(),before);
  assert.ok(visible('lead:Q2:3')&&!visible('cut:Q2:3'));
  s.cabinets.A.ducts={0:{removed:true}};
  assert.equal(visible('fracture:106'),mode==='break');
  assert.ok(serviceAction(sim,'A','Q2','3','repair').ok);
  assert.ok(!terminalState(m,'Q2','3').cut);
});
