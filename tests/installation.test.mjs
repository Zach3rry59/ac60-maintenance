import assert from 'node:assert/strict';
import test from 'node:test';
import {createFactory} from '../public/modules/ac60-factory.js';
import {devices} from '../public/modules/ac60-hardware.js';
import {assembleStation} from '../public/modules/ac60-installation.js';

test('La nomenclature précède le premier OT et reste propre à chaque poste',()=>{
  const f=createFactory();f.configure(2,{scenario:'voisine'});
  const [a,b]=f.machines;
  const shipped=devices.filter(item=>!['kh','kp'].includes(item.section));
  assert.equal(f.numberOfFaults(),0);
  assert.equal(a.installation.size,shipped.length);
  for(const item of shipped){
    const first=a.installation.get(item.id),second=b.installation.get(item.id);
    assert.ok(first&&second);
    assert.notEqual(first,second);
    assert.notEqual(first.uid,second.uid);
    assert.equal(first.pins,second.pins);
    assert.equal(a.installation.section(item.section).includes(first),true);
  }
  const q=b.installation.get('Q2'),first=a.installation.get('Q2');
  assert.equal(q.state.blown[1],false);
  for(let n=0;n<200&&!b.order;n++)f.advance(.1);
  assert.equal(b.installation.get('Q2'),q);
  assert.equal(q.state.blown[1],true);assert.equal(first.state.blown[1],false);
  assert.ok(q.connections('4').some(l=>l.wire==='120'));
  q.state.positions['120']='';
  assert.ok(!q.connections('4').some(l=>l.wire==='120'));
  assert.ok(first.connections('4').some(l=>l.wire==='120'));
  const r=createFactory({saved:f.snapshot()});
  assert.equal(r.machines[1].installation.get('Q2').state.blown[1],true);
  assert.ok(!r.machines[1].installation.get('Q2').connections('4').some(l=>l.wire==='120'));
  r.destroy();f.destroy();
});

test('Un banc différent peut composer ses propres équipements sans scénario de panne',()=>{
  const motor={id:'M7',section:'tapis',pins:[]};
  let speed=0;
  const bindings={read:()=>speed,trace:()=>[]};
  const bench=assembleStation('banc',[motor],bindings);
  assert.equal(bench.get('M7').state,0);speed=120;assert.equal(bench.get('M7').state,120);
  assert.throws(()=>assembleStation('banc',[motor,motor],bindings),/double/);
});
