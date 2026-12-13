import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from '../public/modules/ac60-simulation.js';
import {installKE50} from '../public/modules/ac60-installation.js';
import {readMeter} from '../public/modules/hs-meter-model.js';
import {serviceAction} from '../public/modules/hs-wiring.js';
import {displayReading} from '../public/modules/ac60-instruments.js';

function setup(){
  const sims={A:createSimulation(),B:createSimulation()},plant={machines:{}};
  for(const [id,sim] of Object.entries(sims)){
    installKE50(id,sim);
    plant.machines[id]=Object.assign(sim.state,{supplyConnected:false,q1Closed:false,power:false});
  }
  const probe=(red,black,options={})=>readMeter({plant,station:'A',component:red.split(':')[0],
    mode:'probe',tool:'meter',range:'Ω',red,black,...options});
  return {sims,...plant.machines,probe};
}

test('Fol. 1/13 · une pointe sur Q1, l’autre sur Q2, à chaque bout du 106',()=>{
  const {sims,A,probe}=setup();
  assert.equal(probe('Q1:T1','Q2:3').value,0);
  assert.equal(probe('Q2:3','Q1:T1',{leads:.2}).value,.2);
  assert.equal(probe('Q1:T1','Q2:3',{tool:'tester'}).expected,false);
  A.q2.positions[106]='';
  assert.equal(probe('Q1:T1','Q2:3').status,'open');
  A.q2.positions[106]='3';
  assert.ok(serviceAction(sims.A,'A','Q1','T1','cut').ok);
  assert.equal(probe('Q1:T1','Q2:3').status,'open');
  assert.equal(probe('Q1:T1','Q2:3',{station:'B'}).value,0);
  assert.ok(serviceAction(sims.A,'A','Q1','T1','repair').ok);
  assert.equal(probe('Q1:T1','Q2:3').value,0);
  A.supplyConnected=true;
  assert.equal(probe('Q2:3','Q1:L1').status,'live');
  A.power=A.q1Closed=true;
  assert.equal(probe('Q1:T1','Q2:1',{range:'VAC'}).value,400);
  assert.equal(probe('Q2:1','Q1:T1',{tool:'tester'}).expected,false);
});

test('Fol. 10/13 · le 1003 interrompu ne change pas la bobine KM3',()=>{
  const {sims,A,probe}=setup();
  assert.equal(probe('KM4:22','KM3:A1').value,0);
  assert.ok(serviceAction(sims.A,'A','KM3','A1','cut').ok);
  assert.equal(probe('KM3:A1','KM3:A2').value,240);
  assert.equal(probe('KM4:22','KM3:A1').status,'open');
  A.reverser.KM3.damaged=true;
  assert.equal(probe('KM3:A1','KM3:A2').status,'open');
  assert.ok(serviceAction(sims.A,'A','KM3','A1','repair').ok);
  assert.equal(probe('KM4:22','KM3:A1').value,0);
  assert.equal(probe('KM3:A1','KM3:A2').status,'open');
  assert.equal(probe('KM3:A1','KM3:A2',{station:'B'}).value,240);
});

test('Pointe mal posée, nœud inconnu, électronique et circuit ouvert restent distincts',()=>{
  const {probe}=setup();
  for(const r of [
    probe('KM3:A1','KM3:A2',{seated:[true,false]}),
    probe('U1:PE','KM3:A2'),probe('KM3:A1','KM3:A1'),
    probe('U1:~ gauche','U1:~ droite'),probe('U3:L1','U3:N'),
    probe('U1:+','Q1:T1')
  ]){
    assert.equal(r.ok,false);
    assert.notEqual(displayReading(r,'Ω'),'OL');
  }
  assert.equal(displayReading(probe('KM3:1','KM3:2'),'Ω'),'OL');
});

test('KM3 et KM4 · collage, usure et liaisons indépendantes après reprise',()=>{
  const {A,sims,probe}=setup();
  const part=A.reverser.KM3;
  part.contactFaults={'1-2':'welded','21-22':'resistive'};
  assert.equal(probe('KM3:1','KM3:2').value,0);
  assert.equal(probe('KM3:3','KM3:4').status,'open');
  assert.equal(probe('KM3:21','KM3:22').value,18);
  assert.equal(probe('KM4:21','KM4:22').value,0);
  const saved=sims.A.snapshot();
  part.contactFaults={};
  assert.equal(probe('KM3:1','KM3:2').status,'open');
  assert.ok(sims.A.restore(saved));
  assert.equal(probe('KM3:1','KM3:2').value,0);
  assert.equal(probe('KM3:21','KM3:22').value,18);
});
test('Le 106 sectionné sous gaine perd sa continuité sans quitter son logement',()=>{
  const {sims,A,probe}=setup();
  A.service['Q2:3']={lead:'106',hidden:true,cut:true};
  A.q1Closed=A.supplyConnected=A.power=true;
  sims.A.refreshService();
  assert.equal(A.q2.positions[106],'3');
  assert.equal(A.controlPowered,false);
  A.q1Closed=A.power=false;
  assert.equal(probe('Q1:T1','Q2:3').status,'open');
  assert.equal(probe('Q2:3','Q2:4').value,0);
  assert.equal(probe('Q1:T1','Q2:3',{station:'B'}).value,0);
  delete A.service['Q2:3'];
  assert.equal(probe('Q1:T1','Q2:3').value,0);
});
test('Fol. 1 et 2 · Q3, Q4, Q5, Q6 et Q8 ont leurs propres pôles et départs',()=>{
  const {A,probe}=setup();
  const live=()=>({blown:false});
  A.appliances={Q3:{},Q4:{fuses:[live(),live()]},Q5:{},Q6:{},Q8:{fuses:[live(),live(),live()]}};
  for(const [key,poles] of [['Q3',2],['Q4',2],['Q5',3],['Q6',3],['Q8',3]]){
    const part=key==='Q6'?A.reverser:A.appliances[key];
    for(let i=1;i<=poles;i++){
      const read=()=>probe(key+':'+(2*i-1),key+':'+(2*i));
      assert.equal(read().value,0,key+' '+i);
      part.open=true;
      assert.equal(read().status,'open');
      part.open=false;
      if(part.fuses){
        part.fuses[i-1].blown=true;
        assert.equal(read().status,'open');
        part.fuses[i-1].blown=false;
      }
    }
  }
  for(const [a,b] of [['Q3:4','XP1:phase'],['Q4:2','U3:N'],['Q5:2','KM2:1'],['Q6:2','KM3:1'],['Q8:6','X1:9']]){
    assert.equal(probe(a,b).value,0,a);
  }
  A.appliances.Q3.tripped=true;
  assert.equal(probe('Q3:1','Q3:2').status,'open');
  A.appliances.Q3.fault='contact';
  A.appliances.Q3.tripped=false;
  assert.equal(probe('Q3:1','Q3:2').status,'open');
  assert.equal(probe('Q3:3','Q3:4').value,0);
  assert.equal(probe('Q3:1','Q3:2',{station:'B'}).value,0);
});

test('Auxiliaires liés, réglage de R1, départ de sortie et pont XM1',()=>{
  const {A,probe}=setup();
  A.appliances={R1:{setting:20},XM1:{},KM1:{},KM2:{}};
  assert.equal(probe('Q6:13','Q6:14').value,0);
  A.reverser.tripped=true;
  assert.equal(probe('Q6:13','Q6:14').status,'open');
  assert.equal(probe('Q6:21','Q6:22').value,0);
  assert.equal(probe('KM1:61','KM1:62').value,0);
  assert.equal(probe('KM2:1','KM2:2').status,'open');
  A.appliances.KM2.fault='welded';
  assert.equal(probe('KM2:1','KM2:2').value,0);
  assert.equal(probe('KM2:3','KM2:4').status,'open');
  assert.equal(probe('XF1:9','XF1:10').value,0);
  A.appliances.XM1.open=true;
  assert.equal(probe('XF1:9','XF1:10').status,'open');
  assert.equal(probe('R1:curseur','U3:AI1').value,0);
  const a=probe('R1:curseur','R1:YE').value;
  A.appliances.R1.setting=80;
  assert.ok(a>0&&probe('R1:curseur','R1:YE').value===4*a);
  assert.equal(probe('MOD3:Q0.2.14','KM2:A1').value,0);
});

test('Défaut d’un pôle et perte de signal sur une seule instance',()=>{
  const {A,probe,sims}=setup();
  A.appliances={Q1:{},U1:{},KA1:{},Q4:{fuses:[{blown:false},{blown:false}]}};
  A.power=A.supplyConnected=A.q1Closed=A.armed=true;
  const refresh=()=>sims.A.refreshService();
  const voltage=(a,b)=>probe(a,b,{range:'VDC'}).value;
  refresh();assert.equal(A.controlPowered,true);
  A.appliances.Q1.fault='pole';refresh();
  assert.equal(A.controlPowered,false);
  assert.equal(probe('Q1:L1','Q1:L2',{range:'VAC'}).value,400);
  A.appliances.Q1.fault='';A.appliances.U1.fault='output';refresh();
  assert.equal(voltage('U1:+','U1:−'),0);
  A.appliances.U1.fault='';A.appliances.KA1.fault='output';refresh();
  assert.equal(voltage('U1:+','U1:−'),24);
  assert.equal(A.safetyHealthy,false);
  assert.equal(voltage('KA1:14','U1:−'),0);
  A.appliances.KA1.fault='';A.armed=true;refresh();
  assert.equal(A.drivePowered,true);
  A.appliances.Q4.fuses[0].blown=true;refresh();
  assert.equal(A.drivePowered,false);
});
test('Folio 3 · un contact S4 défaillant n’ouvre pas artificiellement les deux canaux',()=>{
  const {A,probe}=setup();
  const status=n=>probe('KA1:T'+n,'KA1:IN'+n).status;
  assert.equal(status(1),'value');assert.equal(status(2),'value');
  A.faultIds=['s4-contact'];
  assert.equal(status(1),'open');assert.equal(status(2),'value');
  A.estop=true;
  assert.equal(status(2),'open');
  A.estop=false;A.faultIds=[];
  A.service={'X2:3':{cut:true}};
  assert.equal(status(1),'value');assert.equal(status(2),'open');
  A.service={};A.openGuards=['S7'];
  assert.equal(status(1),'open');assert.equal(status(2),'open');
  assert.equal(probe('KA1:41','KA1:42').value,0);
  assert.equal(probe('KA1:33','KA1:34').status,'open');
});
test('Fol. 2, 9 et 10 · perte de liaison après la sortie, paires sur deux appareils',()=>{
  const {sims,probe}=setup();
  for(const [a,b] of [['MOD3:Q0.2.6','U3:LI1'],['MOD3:Q0.2.7','U3:LI2'],
    ['MOD3:Q0.2.8','X2:34'],['X2:33','KM4:21'],['X2:42','KM3:21']]){
    assert.equal(probe(a,b).value,0,a);
    assert.ok(serviceAction(sims.A,'A',...a.split(':'),'cut').ok);
    assert.equal(probe(a,b).status,'open',a);
    assert.equal(probe(a,b,{station:'B'}).value,0,a);
    assert.ok(serviceAction(sims.A,'A',...a.split(':'),'repair').ok);
    assert.equal(probe(a,b).value,0,a);
  }
});
test('La paire ne prend aucun relevé sur un appareil retiré du rail',()=>{
  const {A,probe}=setup();
  for(const [part,ref] of [[A.q2,'Q2:3'],[A.reverser.KM3,'KM3:1'],[A.reverser.KM4,'KM4:A1']]){
    part.mounted=false;
    for(const [red,black] of [[ref,'Q1:T1'],['Q1:T1',ref]]){
      const reading=probe(red,black);
      assert.equal(reading.status,'incomplete');
      assert.equal(reading.ok,false);
    }
    part.mounted=true;
  }
});

test('Les bobines sans mesure documentée restent hors modèle, y compris KM2',()=>{
  const {A,probe}=setup();
  for(const key of ['KM1','KM2'])assert.equal(probe(key+':A1',key+':A2').status,'electronic');
  A.appliances={KM2:{fault:'coil'}};
  assert.equal(probe('KM2:A1','KM2:A2').status,'open');
});
