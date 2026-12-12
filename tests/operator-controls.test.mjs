import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {probePair} from '../public/modules/ac60-instruments.js';
import {hallPins} from '../public/modules/ac60-contact-hall.js';
import {glassTransform,manualKeys,pulpitState} from '../public/modules/ac60-pulpit.js';

test('Deux pointes physiques, lecture uniquement après contact et retrait indépendant',()=>{
  const pair=probePair(),samples=[],sample=(a,b)=>samples.push([a,b]);
  assert.equal(pair.active,'red');
  assert.equal(pair.place('inconnu',null),false);
  assert.equal(pair.place('Q2:3','Q2_IN'),true);
  assert.equal(pair.active,'black');
  assert.equal(pair.seat(true,sample),false);
  pair.place('Q2:4','Q2_OUT');
  assert.equal(pair.seat(false,sample),false);
  assert.equal(pair.seat(true,sample),true);
  assert.equal(pair.seat(true,sample),false);
  pair.place('Q2:4','Q2_OUT');
  assert.equal(pair.reported,false);
  assert.equal(pair.active,'black');
  pair.place('U1:~ gauche','U1_AC2');
  pair.seat(true,sample);
  assert.deepEqual(samples,[['Q2_IN','Q2_OUT'],['Q2_IN','U1_AC2']]);
  pair.clear();
  assert.equal(pair.any,false);
  assert.equal(pair.active,'red');
});

test('Sans ordre, les deux appareils partagent le circuit de leur poste uniquement',t=>{
  const f=createFactory();t.after(()=>f.destroy());
  f.configure(2,{scenario:'voisine'});
  const [a,b]=f.machines;
  assert.equal(a.order,null);
  const pins=hallPins(a),get=ref=>pins.find(p=>p.ref===ref);
  assert.notEqual(get('Q2:3').item,hallPins(b).find(p=>p.ref==='Q2:3').item);
  const read=()=>f.sample(a,'VAC',get('Q2:3').node,get('U1:~ gauche').node);
  const initial=read();
  assert.equal(initial.status,'value');
  assert.equal(initial.value,400);
  b.sim.dispatch('power');
  assert.deepEqual(read(),initial);
});

test('Le pupitre suit le poste, le kit demandé, le manque d’air et les six commandes',t=>{
  const f=createFactory();t.after(()=>f.destroy());
  f.configure(2,{scenario:'voisine'});
  const [a,b]=f.machines;
  const state=()=>pulpitState(a);
  assert.equal(state().power,true);
  assert.equal(state().reasons.up,'');
  assert.equal(state().reasons.down,'Position basse');
  assert.equal(state().reasons.feed,'');
  assert.equal(state().reasons.eject,'Pas de palette');
  assert.equal(state().reasons.retract,'Pile sans appui');
  assert.equal(state().reasons.extend,'Déjà sortis');
  assert.ok(a.sim.dispatch('cycle'));
  for(const [key] of manualKeys)assert.equal(state().reasons[key],'Mouvement en cours');
  assert.equal(pulpitState(b).reasons.up,'');
  a.sim.dispatch('stop');
  a.sim.dispatch('s8-air');
  assert.match(state().selector,/II$/);
  assert.equal(state().reasons.up,'Ramener S8 sur 0');
  a.sim.dispatch('s8-electric');
  const noAir={...a,safety:{state:{...a.safety.state,airIsolated:true}}};
  assert.equal(pulpitState(noAir).reasons.start,'Manque d’air');
  a.sim.dispatch('estop');
  assert.match(state().alarm,/S4/);
  a.sim.dispatch('power');
  assert.equal(state().power,false);
  assert.equal(pulpitState(b).power,true);
});

test('La projection oblique de la vitre suit sa profondeur jusque dans le quatrième coin',()=>{
  const project=([x,y])=>{
    const depth=2+.35*x+.12*y;
    return {depth,x:430+180*x/depth,y:320-180*y/depth};
  };
  const matrix=glassTransform(project);
  for(const [u,v] of [[0,0],[1,1],[.5,.5],[.17,.82]]){
    const x=u*600,y=v*302,w=x*matrix[3]+y*matrix[7]+1;
    const pixel=project([-2.537+.504*u,1.709-.254*v]);
    assert.ok(Math.abs((x*matrix[0]+y*matrix[4]+matrix[12])/w-pixel.x)<.001);
    assert.ok(Math.abs((x*matrix[1]+y*matrix[5]+matrix[13])/w-pixel.y)<.001);
  }
  assert.equal(glassTransform(()=>({depth:-1})),null);
});
