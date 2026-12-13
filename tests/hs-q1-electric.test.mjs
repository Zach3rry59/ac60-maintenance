import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from '../public/modules/ac60-simulation.js';
import {installKE50} from '../public/modules/ac60-installation.js';
import {AC60DiagnosticModel as circuit} from '../public/modules/ac60-electrical.js';
import {meterTerminals,readMeter} from '../public/modules/hs-meter-model.js';
import {serviceAction} from '../public/modules/hs-wiring.js';

function setup(){
  const sims={A:createSimulation(),B:createSimulation()},plant={machines:{}};
  for(const [id,sim] of Object.entries(sims)){
    installKE50(id,sim);
    plant.machines[id]=Object.assign(sim.state,{supplyConnected:true,q1Closed:true});
  }
  function probe(station,component,a,b,range){
    return readMeter({plant,station,component,mode:'probe',tool:range?'meter':'tester',range,
      red:component+':'+a,black:component+':'+b});
  }
  return {sims,...plant.machines,probe};
}

test('Q1 · chaque poste garde ses quatre pôles, sa fiche et son alimentation aval',()=>{
  const {A,B,probe}=setup();
  assert.deepEqual(meterTerminals('Q1').map(p=>p.name),
    ['N amont','N aval','L1','T1','L2','T2','L3','T3']);
  for(const id of ['A','B']){
    for(const i of [1,2,3]){
      assert.equal(probe(id,'Q1','L'+i,'N amont','VAC').value,230);
      assert.equal(probe(id,'Q1','T'+i,'N aval').value,230);
      assert.equal(probe(id,'Q1','T'+i,'T'+(i%3+1)).value,400);
      assert.equal(probe(id,'Q1','L'+i,'T'+i).value,0);
    }
    assert.equal(probe(id,'U1','~ droite','~ gauche','VAC').value,400);
    assert.equal(probe(id,'U1','+','−','VDC').value,24);
  }
  A.power=A.q1Closed=false;
  assert.equal(probe('A','Q1','L1','L2').value,400);
  assert.equal(probe('A','Q1','L1','T1').status,'floating');
  assert.equal(probe('A','Q1','L1','T1','Ω').status,'live');
  assert.equal(probe('A','Q1','T1','T2').value,0);
  assert.equal(probe('A','Q2',1,3).value,0);
  assert.equal(probe('A','U1','+','−').value,0);
  assert.equal(probe('B','Q2',1,3).value,400);
  assert.equal(probe('B','U1','+','−').value,24);
  B.power=false; // arrêt de l'alimentation aval pendant une intervention déléguée
  assert.equal(probe('B','Q1','L1','L2').value,400);
  assert.equal(probe('B','Q1','T1','T2').value,0);
  assert.equal(circuit.controlPowered(B),false);
});

test('Q1 · la fiche enlève la source sans déplacer les contacts',()=>{
  const {B,probe}=setup();
  B.power=B.supplyConnected=false;
  assert.equal(circuit.potential(B,'SRC_L1'),null);
  assert.equal(probe('B','Q1','L1','L2').value,0);
  assert.equal(probe('B','Q2',1,3).value,0);
  for(const [a,b] of [['L1','T1'],['L2','T2'],['L3','T3'],['N amont','N aval']]){
    B.q1Closed=true;
    assert.equal(probe('B','Q1',a,b,'CONT').value,0);
    B.q1Closed=false;
    assert.equal(probe('B','Q1',a,b,'Ω').status,'open');
  }
  B.supplyConnected=true;
  assert.equal(circuit.potential(B,'SRC_L1'),230);
  assert.equal(probe('B','Q1','L1','N amont').value,230);
  assert.equal(probe('B','Q2',1,3).value,0);
});

test('Q1 · outil, coupure, reprise et perte de la commande sur le seul circuit atteint',()=>{
  const {sims,A,probe}=setup();
  const act=(pin,op)=>serviceAction(sims.A,'A','Q1',pin,op);
  assert.equal(act('T1','cut').live,true);
  assert.equal(A.controlPowered,false);
  assert.equal(probe('A','Q2',1,3).status,'floating');
  assert.equal(probe('A','U1','+','−').value,0);
  assert.equal(probe('A','XP1','phase','N').value,230);
  assert.equal(probe('B','U1','+','−').value,24);
  const saved=sims.A.snapshot();
  assert.ok(act('T1','repair').ok);
  assert.equal(A.controlPowered,true);
  assert.ok(sims.A.restore(saved));
  assert.equal(A.controlPowered,false);
  assert.equal(probe('A','Q2',1,3).ok,false);
  assert.ok(act('T1','repair').ok);
  assert.equal(act('N aval','turn').live,false);
  assert.equal(A.controlPowered,true);
  assert.equal(probe('A','XP1','phase','N').status,'floating');
  assert.equal(A.drivePowered,false);
  assert.ok(act('N aval','turn').ok);
  assert.equal(act('L3','cut').live,true);
  assert.equal(A.controlPowered,true);
  assert.equal(probe('A','XP1','phase','N').status,'floating');
});

test('Q1 ouvert · un outil sur l’amont rencontre la source uniquement si la fiche est raccordée',()=>{
  const {sims,B}=setup();
  B.q1Closed=B.power=false;
  const cut=pin=>serviceAction(sims.B,'B','Q1',pin,'cut');
  assert.equal(cut('T1').live,false);
  assert.equal(cut('L1').live,true);
  assert.equal(cut('N amont').live,false);
  B.supplyConnected=false;
  assert.equal(cut('L2').live,false);
});

test('Q2 · un fusible ouvert laisse les deux phases en entrée et interrompt U1',()=>{
  const {A,probe}=setup();
  A.q2.blown[1]=true;
  assert.equal(probe('A','Q1','T1','T2').value,400);
  assert.equal(probe('A','Q2',1,3).value,400);
  assert.equal(probe('A','Q2',3,4).value,400);
  assert.equal(probe('A','Q2',1,2).value,0);
  assert.equal(probe('A','U1','~ droite','~ gauche').value,0);
  assert.equal(probe('A','U1','+','−').value,0);
  assert.equal(circuit.controlPowered(A),false);
});
