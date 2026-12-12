import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinetLocations,device} from '../public/modules/ac60-hardware.js';
import {newQ2} from '../public/modules/ac60-q2.js';
import {handStroke,spreadPins,terminalGrip} from '../public/modules/hs-handwork.js';

test('Armoire · un clic, un tremblement ou le mauvais sens ne coupe pas de fil',()=>{
  for(const op of ['cut','turn','repair','pull','shut','remove','insert','move']){
    assert.equal(handStroke(op,0,0),'');
    assert.equal(handStroke(op,6,-9),'');
  }
  assert.equal(handStroke('cut',0,-44),'');
  assert.equal(handStroke('cut',48,32),'');
  assert.equal(handStroke('cut',0,40),'cut');
  assert.equal(handStroke('repair',0,42),'');
  assert.equal(handStroke('repair',0,-42),'repair');
});

test('Q2 · garer un fil desserré, tourner une vis et tirer le tiroir sont des gestes distincts',()=>{
  for(const dx of [-45,45]){
    assert.equal(handStroke('turn',dx,0),'turn');
    assert.equal(handStroke('cut',dx,0),'');
    assert.equal(handStroke('cut',dx,0,true),'detach');
  }
  assert.equal(handStroke('cut',4,44,true),'cut');
  for(const op of ['pull','remove']){
    assert.equal(handStroke(op,0,44),op);
    assert.equal(handStroke(op,0,-44),'');
  }
  assert.equal(handStroke('shut',0,-44),'shut');
  assert.equal(handStroke('shut',0,44),'');
});

test('Armoire · toutes les vis restent distinctes, même sur X2 et au bord du champ',()=>{
  const width=1024,height=600;
  for(const key of cabinetLocations.keys()){
    const n=device(key).pins.length;
    for(const origin of [{x:5,y:1},{x:510,y:322},{x:1024,y:598}]){
      const seen=[];
      for(let i=0;i<n;i++){
        const [x,y]=spreadPins(n,i,origin,width,height);
        const size=n>40?25:n>16?28:36;
        assert.ok(x>=size/2&&x<=width-size/2&&y>=size/2&&y<=height-size/2,key);
        assert.ok(seen.every(([a,b])=>Math.hypot(a-x,b-y)>=size),key);
        seen.push([x,y]);
      }
    }
  }
});

test('Q2 · un fil coupé doit être remplacé, un fil garé peut être déplacé',()=>{
  const m={q2:newQ2()},grip=()=>terminalGrip(m,'Q2','3','pliers');
  assert.equal(grip().lead,'106');
  assert.equal(grip().detachable,false);
  m.q2.tight[3]=false;
  assert.equal(grip().detachable,true);
  m.q2.positions['106']='';
  assert.equal(grip().op,'empty');
  m.service={'Q2:3':{cut:true,lead:'106'}};
  assert.equal(grip().op,'repair');
  assert.equal(grip().detachable,false);
  assert.equal(terminalGrip(m,'Q2','3','driver').op,'turn');
  assert.equal(terminalGrip(m,'Q2','1','pliers').op,'cut');
  assert.equal(terminalGrip({q2:newQ2()},'Q2','3','pliers').op,'cut');
});
