import test from 'node:test';
import assert from 'node:assert/strict';
import {buildHands} from '../public/modules/ac60-hands.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {fpsProjection} from '../public/modules/ac60-fps-renderer.js';
import {buildKitHands,kitHands} from '../public/modules/hs-toolkit-view.js';
import {prepareKit,placeTool} from '../public/modules/hs-toolkit.js';

test('La vraie paire de pointes du VAT atteint un même point avec ses deux poignets',t=>{
  const original=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:false});
  t.after(()=>{if(original)globalThis.matchMedia=original;else delete globalThis.matchMedia;});
  const h=prepareKit({loan:true,kit:[{id:'A004/tester',kind:'vat',ref:'VAT',place:'coffret'}]});
  const shape=makeModel(g=>{buildHands(g);buildKitHands(g);});
  const parts=Object.fromEntries(shape.parts.map(p=>[p.name.slice(5),p]));
  const host={querySelector:()=>null},s={safety:h},inv={kit:{},at:()=>null};
  let contact=0;
  const hands=kitHands(host,s,inv,{vatGesture:()=>({contact,press:contact,light:contact===1})});
  hands.register(shape.parts);
  const pose={x:0,y:1.62,z:0,pitch:0,yaw:0};
  const draw=()=>hands.draw(fpsProjection(pose,390,844),{dt:.02},pose,true,false);
  const tip=p=>[0,1,2].map(i=>p.matrix[12+i]+.193*p.matrix[4+i]);
  placeTool(h,'tester','main');draw();
  assert.ok(tip(parts.vat)[0]>tip(parts.return)[0]);
  contact=1;draw();
  assert.deepEqual(tip(parts.vat),tip(parts.return));
  for(const [probe,hand] of [[parts.vat,parts.glove11],[parts.return,parts['glove-11']]]){
    assert.deepEqual(hand.matrix.slice(0,12),probe.matrix.slice(0,12));
    const distance=Math.hypot(...[12,13,14].map(i=>hand.matrix[i]-probe.matrix[i]));
    assert.ok(distance/probe.matrix[10]<.05);
  }
  assert.ok(parts.signal.visible&&parts.wire0.visible&&parts.wire13.visible);
  placeTool(h,'meter','main');draw();
  assert.ok(parts.meter.visible&&parts.meterRed.visible&&parts.meterDial.visible);
  assert.ok(parts.meterRed.matrix[12]>.02);
  assert.ok(!parts.signal.visible&&!parts.vat.visible&&!parts.wire0.visible);
  for(const key of ['driver','pliers']){
    placeTool(h,key,'main');draw();
    assert.ok(parts[key].visible);
    assert.ok(!parts.meter.visible&&!parts.meterBlack.visible);
  }
});
