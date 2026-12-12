import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from '../public/modules/ac60-simulation.js';
import {installKE50} from '../public/modules/ac60-installation.js';
import {AC60DiagnosticModel as circuit} from '../public/modules/ac60-electrical.js';
import {cabinetLocations,connections,device} from '../public/modules/ac60-hardware.js';
import {serviceAction,serviceFault,terminalState} from '../public/modules/hs-wiring.js';

function station(id='A'){
  const sim=createSimulation();
  installKE50(id,sim);
  return sim;
}

test('Q2 · la coupure reste physique après le choc, la reprise et le réarmement',()=>{
  const a=station(),b=station('B');
  const result=serviceAction(a,'A','Q2','3','cut');
  assert.ok(result.ok&&result.live);
  assert.match(result.text,/106/);
  assert.equal(a.state.q2.positions[106],'');
  assert.equal(a.state.controlPowered,false);
  assert.equal(a.state.power,true); // the plant handles the shock after the gesture
  assert.equal(b.state.q2.positions[106],'3');
  assert.equal(serviceFault(b.state),'');
  assert.equal(serviceAction(a,'A','Q2','3','cut').ok,false);
  a.dispatch('power');
  const save=a.snapshot(),sim=station();
  assert.ok(sim.restore(save));
  const read=()=>circuit.measure(sim.state,'Ω','Q1_L1','Q2_IN');
  assert.equal(read().status,'open');
  assert.match(serviceFault(sim.state),/Q2:3/);
  assert.deepEqual(terminalState(sim.state,'Q2','3'),{cut:true,loose:false});
  assert.equal(serviceAction(sim,'A','Q2','3','repair').live,false);
  assert.equal(read().value,0);
  assert.equal(sim.state.q2.positions[106],'3');
  assert.equal(serviceFault(sim.state),'');
  assert.ok(save.state.service['Q2:3'].cut);
  assert.equal(a.state.q2.positions[106],'');
  sim.dispatch('power');
  assert.equal(sim.state.controlPowered,true);
  assert.ok(sim.dispatch('reset'));
});

test('B · serrage et coupure indépendants, même en présence du fusible fondu',()=>{
  const sim=station('B'),m=sim.state;
  m.q2.blown[1]=true;
  sim.dispatch('power');
  const act=op=>serviceAction(sim,'B','Q2','1',op);
  assert.ok(act('turn').ok);
  assert.ok(act('cut').ok);
  assert.deepEqual(terminalState(m,'Q2','1'),{cut:true,loose:true});
  assert.ok(act('repair').ok);
  assert.equal(m.q2.tight[1],false);
  assert.match(serviceFault(m),/desserrée/);
  assert.ok(act('turn').ok);
  assert.equal(serviceFault(m),'');
  sim.dispatch('power');
  assert.equal(m.controlPowered,false);
  assert.ok(m.q2.blown[1]);
});

test('U3 · les deux extrémités, le scénario et la reprise conservent leurs défauts propres',()=>{
  const sim=station(),m=sim.state;
  const act=(tag,pin,op)=>serviceAction(sim,'A',tag,pin,op);
  assert.ok(act('U3','LI1','cut').ok);
  assert.equal(circuit.responds(m,'feed'),false);
  assert.equal(circuit.responds(m,'eject'),true);
  assert.deepEqual(sim.hiddenFaults(),[]);
  assert.deepEqual(m.faultIds,['feed-wire']);
  assert.ok(sim.presentPallet());
  assert.ok(sim.dispatch('feed'));
  sim.tick(1);
  assert.equal(m.position,1);
  assert.equal(m.blockedCommand,'feed');
  sim.dispatch('stop');
  act('MOD3','Q0.2.6','turn');
  sim.setHiddenFaults(['feed-wire']);
  const save=sim.snapshot();
  assert.ok(sim.restore(save));
  act('U3','LI1','repair');
  assert.equal(terminalState(m,'MOD3','Q0.2.6').loose,true);
  sim.dispatch('restart');
  assert.match(serviceFault(m),/MOD3/);
  act('MOD3','Q0.2.6','turn');
  assert.deepEqual(m.faultIds,['feed-wire']);
  assert.equal(serviceFault(m),'');
  assert.ok(sim.repairFault('feed-wire'));
  assert.deepEqual(m.faultIds,[]);
});

test('Élévateur, convoyeur, taquets, alimentation, capteurs et sécurité réagissent sur le bon circuit',()=>{
  for(const [key,pin,read,initial,broken] of [
    ['Q6','2',m=>circuit.responds(m,'up'),true,false],
    ['Q4','3',m=>m.drivePowered,true,false],
    ['U1','~ droite',m=>m.controlPowered,true,false],
    ['KA1','IN1',m=>m.safetyHealthy,true,false],
    ['X2','65',m=>circuit.responds(m,'retract'),true,false],
    ['X2','18',m=>circuit.potential(m,'B1'),24,0],
    ['KM3','1',m=>circuit.potential(m,'KM3_1'),230,null]
  ]){
    const sim=station(),m=sim.state,tag=key+':'+pin;
    assert.equal(read(m),initial,tag);
    const result=serviceAction(sim,'A',key,pin,'cut');
    assert.ok(result.ok,tag);
    assert.equal(read(m),broken,tag);
    assert.ok(serviceAction(sim,'A',key,pin,'repair').ok,tag);
    if(!m.armed)sim.dispatch('reset');
    assert.equal(read(m),initial,tag);
  }
});

test('Toute borne montée accepte la vis, chaque fil existant est retrouvable sur la même borne',()=>{
  const sim=station(),m=sim.state;
  sim.dispatch('power');
  for(const key of cabinetLocations.keys())for(const {name} of device(key).pins){
    const tag=key+':'+name;
    const act=op=>serviceAction(sim,'A',key,name,op);
    assert.ok(act('turn').ok,tag);
    assert.equal(terminalState(m,key,name).loose,true,tag);
    const wired=connections(key,name).length>0;
    assert.equal(act('cut').ok,wired,tag);
    assert.equal(terminalState(m,key,name).cut,wired,tag);
    if(wired)assert.ok(act('repair').ok,tag);
    assert.ok(act('turn').ok,tag);
    assert.equal(serviceFault(m),'',tag);
  }
  assert.deepEqual(m.service,{});
  assert.equal(serviceAction(sim,'A','Q2','inconnue','cut').ok,false);
  assert.equal(serviceAction(sim,'A','Q2','3','repair').ok,false);
  const old=sim.snapshot();
  delete old.state.service;
  assert.ok(sim.restore(old));
  assert.deepEqual(m.service,{});
});
