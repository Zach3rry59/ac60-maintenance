import {test} from 'node:test';
import assert from 'node:assert/strict';
import {actionFor,createGesture} from '../public/modules/hs-action.js';
const s={shift:'active',line:{hands:[]}};
test('Une seule entrée par geste, pas de consommation pendant un trajet ou une perte de cible',()=>{
  let t={id:'clock',label:'Pointer'},route=false,cancelled=0;
  const inv={at:()=>({id:'casse-croûte',kind:'sandwich',ref:'Sandwich'})},done=[];
  const g=createGesture({resolve:()=>actionFor(s,inv,t,route),execute:a=>done.push(a.kind),cancel:()=>cancelled++});
  g.begin('E');g.tick(.5);g.end('E');
  assert.equal(cancelled,1);
  g.begin('E');g.tick(.4);t=null;g.tick(.4);g.end('E');
  assert.equal(cancelled,2);
  assert.deepEqual(done,[]);
  route=true;g.begin('touch');route=false;g.begin('touch');g.end('touch');
  assert.deepEqual(done,['cancel']);
  g.begin('R');g.begin('R',true);g.end('R');
  assert.deepEqual(done,['cancel','item']);
});
test('Un maintien validé pointe une fois. Le bouton prioritaire reste disponible en charge.',()=>{
  const inv={at:()=>null},done=[];
  const g=createGesture({resolve:()=>actionFor(s,inv,{id:'clock'}),execute:a=>done.push(a.id),cancel:()=>assert.fail()});
  g.begin('R');g.tick(.4);g.tick(.4);g.tick(.8);g.end('R');
  assert.deepEqual(done,['clock']);
  const loaded={...s,line:{hands:['1','2']}};
  assert.equal(actionFor(loaded,inv,{id:'estopA'}).kind,'use');
  assert.equal(actionFor(loaded,inv,{id:'rackA'}).kind,'blocked');
  assert.equal(actionFor(loaded,inv,null).kind,'place');
});
