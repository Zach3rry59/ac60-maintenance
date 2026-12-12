import assert from 'node:assert/strict';
import {placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import {readMeter} from '../public/modules/hs-meter-model.js';
import {intervention} from '../public/modules/hs-intervention.js';

export function padlocks(s,safety,tag=true){
  const h=s.safety;
  for(const key of ['power','air']){
    assert.ok(safety.energy('bow',key));
    assert.ok(placeTool(h,key,'main'));
    assert.ok(safety.energy('fit',key));
  }
  assert.ok(safety.energy('keep'));
  if(tag){
    assert.ok(placeTool(h,'tag','main'));
    assert.ok(safety.energy('tag'));
  }
}
export function release(s,safety){
  const h=s.safety;
  assert.ok(safety.energy('untag'));
  for(const k of ['air','power']){
    assert.ok(safety.energy('unlock',k));
    assert.ok(safety.energy('bow',k));
  }
  assert.ok(s.line.isolatedA&&h.valveClosed);
  assert.ok(safety.energy('valve'));
  assert.ok(safety.energy('retain'));
  assert.ok(safety.energy('power'));
}
export function checkFuse(s,plant){
  const safety=intervention({s,plant:()=>plant,save(){},speak(){},notify(){},sound(){}});
  const h=s.safety;
  assert.ok(placeTool(h,'meter','main'));
  for(const i of [0,1]){
    const r=readMeter({s,plant,station:'A',component:'Q2',tool:'meter',mode:'probe',range:'Ω',
      red:'Q2:'+(i*2+2),black:'Q2:'+(i*2+1)});
    assert.equal(r.fuseIndex,i);
    safety.measurement(r);
    assert.equal(h.checkedFuse.A[i],!!i);
  }
  stowTool(h);
}
