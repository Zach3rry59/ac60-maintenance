import test from 'node:test';
import assert from 'node:assert/strict';
import {createBench,K_DEFINITION,readBench} from '../public/modules/hs-passive.js';

for(const name of ['K','KA27']){
  test('Banc '+name+' · dix bornes, quatre contacts liés, défaut(s) locaux',()=>{
    const b=createBench(name,K_DEFINITION);
    assert.deepEqual(new Set(b.definition.pins),new Set(['A1','A2','13','14','23','24','33','34','41','42']));
    const pair=(a,z)=>readBench(b,name+':'+a,name+':'+z);
    for(const pressed of [false,true]){
      b.actuated=pressed;
      for(const pin of [13,23,33,41]){
        const closed=pin===41?!pressed:pressed;
        assert.equal(pair(pin,pin+1).status,closed?'value':'open');
      }
    }
    b.actuated=false;
    b.contacts['13-14']='welded';b.contacts['41-42']='open';
    assert.equal(pair(13,14).value,.2);
    assert.equal(pair(23,24).status,'open');
    assert.equal(pair(41,42).status,'open');
    delete b.contacts['13-14'];
    assert.equal(pair(41,42).status,'open');
    assert.equal(pair(13,14).status,'open');
  });
}

test('Banc · liaison, enroulement, spires, retour extérieur et cordons',()=>{
  const b=createBench(),other=createBench('K');
  const read=(a='K:A1',z='K:A2',options)=>readBench(b,a,z,options);
  assert.equal(read().value,240.2);
  assert.equal(read('X:1','K:A1').value,.2);
  b.broken['X:1']=true;
  assert.equal(read('X:1','K:A1').status,'open');
  assert.equal(read().value,240.2);
  b.coilFault='open';
  assert.equal(read().status,'open');
  assert.equal(readBench(other,'K:A1','K:A2').value,240.2);
  b.coilFault='short';
  assert.equal(read().value,.2);
  b.coilFault='low';
  assert.ok(read().value>.2&&read().value<240);
  b.coilFault='';
  b.paths.push(['K:A1','K:A2',120]);
  assert.equal(read().value,80.2);
  assert.equal(read('K:A1','K:A2',{leads:0}).value,80);
  b.paths.pop();
  assert.equal(read().value,240.2);
  b.paths.push(['K:13','K:14',0]);
  assert.equal(read('K:13','K:14',{range:'CONT'}).value,.2);
  b.paths.pop();
  assert.equal(read('K:13','K:14').status,'open');
  assert.equal(read('K:A1','K:47').ok,false);
  assert.equal(read('K:A1','K:A2',{seated:[false,true]}).ok,false);
  assert.equal(read('K:A1','K:A2',{leads:-1}).ok,false);
  assert.equal(read('K:A1','K:A2',{range:'VAC'}).value,0);
});

test('Deux supports différents · la fusion suit la pièce et le défaut de logement reste sur le banc',()=>{
  const b=createBench(),{F1,F2}=b.holders;
  const read=(a,z)=>readBench(b,a,z);
  assert.equal(F1.cartridges.length,1);assert.equal(F2.cartridges.length,2);
  assert.equal(read('F1:1','F1:2').value,.2);
  assert.equal(read('F2:3','F2:4').value,.2);
  F1.open=true;
  assert.equal(read('F1:1','F1:2').status,'open');
  const fuse=F1.cartridges[0];
  fuse.blown=true;
  b.tray=fuse;F1.cartridges[0]=null;
  assert.equal(read('TRAY:1','TRAY:2').status,'open');
  [b.tray,F2.cartridges[1]]=[F2.cartridges[1],b.tray];
  assert.equal(read('TRAY:1','TRAY:2').value,.2);
  assert.equal(read('F2:3','F2:4').status,'open');
  assert.equal(read('F2:1','F2:2').value,.2);
  F2.contacts[0]='open';
  assert.equal(read('F2:1','F2:2').status,'open');
  F1.open=false;
  assert.equal(read('F1:1','F1:2').status,'open');
  assert.equal(F2.cartridges[1].id,fuse.id);
  b.tray=null;
  assert.equal(read('TRAY:1','TRAY:2').ok,false);
});
