import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetKeys} from '../public/modules/hs-catalog.js';
import {devices} from '../public/modules/ac60-hardware.js';
import {meterTerminals} from '../public/modules/hs-meter-model.js';
import {stationScope} from '../public/modules/hs-coverage.js';

for(const station of ['A','B'])test('Registre · inventaire du poste '+station+' calculé sur le dossier et le réseau',()=>{
  const {units,pins,targets,points,extensions,outside}=stationScope(station);
  assert.deepEqual(units.map(r=>r.key),cabinetKeys);
  assert.equal(pins,324);
  assert.equal(targets,pins);
  assert.equal(points,units.reduce((n,r)=>n+meterTerminals(r.key).length,0));
  assert.deepEqual(units.filter(u=>u.replaceable).map(u=>u.key).sort(),['KM3','KM4','Q2','Q4','Q8']);
  assert.deepEqual(units.filter(u=>u.variant.option).map(u=>u.key).sort(),['KM2','Q5','Q8']);
  const all=[...units,...outside];
  assert.equal(all.length,devices.length);
  assert.deepEqual(new Set(all.map(u=>u.id)),new Set(devices.map(d=>station+'/'+d.id)));
  for(const u of all)assert.ok(u.label&&u.group,u.id);
  for(const u of units){
    assert.ok(u.gesture&&u.spare&&u.limit,u.id);
    assert.equal(u.targets,meterTerminals(u.key,true).length,u.id);
    assert.equal(u.points,meterTerminals(u.key).length,u.id);
    for(const pin of u.pins)assert.ok(pin.links.every(l=>l.station===station),u.id+' '+pin.name);
  }
  assert.deepEqual(extensions.map(f=>f.page),station==='B'?[18,19,20]:[]);
  for(const f of extensions)assert.ok(f.links.length&&f.links.every(l=>l.from.name&&l.to.name&&l.action));
});
test('Registre · un poste absent ne peut pas emprunter la platine A',()=>{
  assert.throws(()=>stationScope('C'),/Poste inconnu/);
});
