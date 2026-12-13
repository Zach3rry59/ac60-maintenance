import test from 'node:test';
import assert from 'node:assert/strict';
import {newQ2} from '../public/modules/ac60-q2.js';
import {readDistribution,distributionSheet} from '../public/modules/hs-distribution.js';

const machine=()=>({state:{controlPowered:true,q2:newQ2()}});
const fixture=()=>({line:{connected:true,connectedB:true},machines:{A:machine(),B:machine()}});

test('Distribution · chaque Q1 garde sa position indépendamment du raccord et du poste voisin',()=>{
  const s=fixture(),before=structuredClone(s);
  const a=readDistribution(s,'A'),b=readDistribution(s,'B');
  assert.deepEqual(s,before);
  assert.deepEqual(a,b);
  s.line.isolatedB=true;
  s.machines.B.state.controlPowered=false;
  assert.deepEqual(readDistribution(s,'B'),{...b,closed:false,control:false});
  assert.deepEqual(readDistribution(s,'A'),a);
  s.line.connectedB=false;
  s.line.isolatedB=false;
  assert.deepEqual(readDistribution(s,'B'),{...b,connected:false,control:false});
  delete s.line.connectedB;
  s.line.isolatedB=true;
  assert.deepEqual(readDistribution(s,'B'),{...b,connected:false,control:false});
});

test('Distribution · un tiroir fermé ne trahit aucune cartouche, même après reprise',()=>{
  const s=fixture(),m=s.machines.A.state;
  const draw=()=>distributionSheet(readDistribution(s,'A'),'A');
  m.controlPowered=false;
  m.q2.blown=[true,false];
  const first=draw();
  m.q2.blown=[false,true];
  assert.equal(draw(),first);
  assert.equal(distributionSheet(readDistribution(structuredClone(s),'A'),'A'),first);
  m.q2.closed=false;
  assert.notEqual(draw(),first);
  const opened=draw();
  m.q2.positions[106]='';
  assert.notEqual(draw(),opened);
  assert.equal(readDistribution(s,'B').holder,'Fermé');
});

test('Distribution · les coupures de conducteur aux bornes de Q1 et de U1 se voient sur le poste concerné',()=>{
  const s=fixture(),draw=id=>distributionSheet(readDistribution(s,id),id);
  const a=draw('A'),b=draw('B');
  for(const pin of ['Q1:L1','Q1:T1','U1:~ droite','U1:+','XR2:112']){
    s.machines.A.state.service={[pin]:{cut:true}};
    assert.notEqual(draw('A'),a,pin);
    assert.equal(draw('B'),b,pin);
  }
});
