import {checkFuse} from './hs-gestures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {createIntervention} from '../public/modules/hs-intervention.js';
import {prepareKit,placeTool} from '../public/modules/hs-toolkit.js';
import {meterTerminals,readMeter} from '../public/modules/hs-meter-model.js';
import {meterRange,vatGesture} from '../public/modules/hs-meter-motion.js';
import {openMeter} from '../public/modules/hs-meter.js';

function setup(){
  const s=newGame(),inv=equipment(s);
  const plant=createPlant({s,inv,notify(){},work(){},speak(){},save(){}});
  const h=prepareKit(createIntervention(s));
  const results=[],sounds=[];
  const opts={s,inv,plant,save(){},notify(){},onResult:r=>results.push(r),sound:id=>sounds.push(id),
    tool:'tester',station:'A',mode:'self'};
  function equip(key){
    h.loan=true;
    for(const o of h.kit)if(o.place==='casier 004')o.place='coffret';
    assert.ok(placeTool(h,key,'main'));
  }
  function probe(station,component,a,b,range){
    return readMeter({s,plant,station,tool:range?'meter':'tester',mode:'probe',
      component,range,red:component+':'+a,black:component+':'+b});
  }
  return {s,inv,h,plant,equip,probe,opts,sounds,results};
}

test('Le VAT ne répond que dans la main, après contact, et le bip ne vaut pas une VAT',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {s,h,equip,opts,sounds,results}=setup();
  assert.equal(openMeter(null,opts),false);
  equip('meter');assert.equal(openMeter(null,opts),false);
  assert.equal(meterRange(s),'VAC');
  equip('tester');
  const start=performance.now(),job=openMeter(null,opts);
  assert.ok(job);
  assert.equal(openMeter(null,opts),false);
  assert.ok(vatGesture(s,start+120).contact<1);
  assert.deepEqual(vatGesture(s,start+500),{contact:1,light:true,press:1});
  assert.equal(vatGesture(s,start+960).light,false);
  t.mock.timers.tick(310);assert.deepEqual(sounds,['beep']);
  assert.deepEqual(results,[]);t.mock.timers.tick(790);
  assert.equal(results.length,1);assert.equal(results[0].mode,'self');
  assert.equal(h.proof,0);
  openMeter(null,opts).destroy();t.mock.timers.tick(1400);
  assert.equal(results.length,1);
});

test('Fiche A débranchée, Q2 reste sans alimentation et le poste B garde sa propre source',()=>{
  const {plant,probe}=setup();
  assert.equal(plant.machines.A.power,false);
  assert.equal(meterTerminals('X-A').length,0);
  assert.equal(probe('A','Q1','L1','L2','VAC').value,0);
  assert.equal(probe('A','Q2',1,3,'VAC').value,0);
  assert.equal(probe('A','Q2',2,4,'VAC').value,0);
  const cord=probe('A','Q2',1,3);
  assert.equal(cord.value,0);assert.equal(cord.ok,true);
  assert.equal(probe('A','Q2',1,3,'VDC').value,0);
  assert.equal(probe('B','Q2',1,3).value,400);
  assert.equal(probe('A','Q2',1,1).status,'incomplete');
  plant.isolateA(true);
  const isolated=probe('A','Q2',3,1);
  assert.ok(isolated.ok&&isolated.zero&&isolated.expected);
  assert.equal(probe('B','Q2',1,3,'VAC').value,400);
});

test('Le multimètre voit la vraie cartouche de A et laisse intacte la commande de B',()=>{
  const {s,inv,probe,plant,h,equip}=setup();
  assert.equal(probe('B','Q2',3,4,'CONT').status,'live');
  assert.equal(probe('A','Q2',3,4,'Ω').status,'unsafe');
  plant.isolateA(true);h.locked=true;h.authorized=true;h.proof=2;
  assert.equal(probe('A','Q2',3,4,'CONT').value,0);
  assert.ok(plant.damageA(true));
  assert.equal(probe('A','Q2',3,4,'CONT').status,'open');
  assert.equal(probe('A','Q2',1,2,'Ω').value,0);
  assert.equal(probe('B','U1','+','−','VDC').value,24);
  assert.equal(probe('B','U1','−','+','VDC').value,-24);
  assert.equal(plant.damageA(false),false);
  equip('meter');h.blown=true;
  assert.equal(plant.cartridge('pull'),false);
  assert.ok(plant.cabinets.set('A',true));
  s.cabinets.A.progress=1;
  checkFuse(s,plant);
  for(const step of ['pull','remove'])assert.ok(plant.cartridge(step),step);
  assert.ok(inv.pickup('magasin/secours'));
  for(const step of ['insert','shut'])assert.ok(plant.cartridge(step),step);
  assert.ok(plant.damageA(false));
  assert.equal(probe('A','Q2',3,4,'Ω').value,0);
  assert.equal(probe('A','KM3','A1','A2','Ω').value,240);
});

test('Une borne sans nœud électrique ne donne jamais une lecture',()=>{
  assert.equal(meterTerminals('Q2').length,4);
  assert.equal(meterTerminals('Q3').length,4);
  const {probe,plant}=setup();
  assert.equal(Math.round(probe('B','XP1','phase','N','VAC').value),230);
  plant.machines.B.service={'Q3:4':{cut:true}};
  assert.equal(probe('B','XP1','phase','N','VAC').status,'floating');
  assert.equal(meterTerminals('inconnu').length,0);
  assert.equal(setup().probe('B','U1','+','PE','VDC').status,'incomplete');
});
