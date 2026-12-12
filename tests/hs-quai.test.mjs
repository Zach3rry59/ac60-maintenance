import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {installation,dock,dockSignal,cutsBeam,selectBook,mountTargets,useMount,updateMount,falling} from '../public/modules/hs-quai.js';
import {buildMount,animateMount} from '../public/modules/hs-quai-view.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';

test('Deux postes de regroupement, une seule cellule haute puis une liaison en défaut',()=>{
  const a=installation('B'),b=installation('B2',8);
  const s=newGame(),other=newGame(),inv=equipment(s);
  assert.notEqual(a.components[1].id,b.components[1].id);
  inv.add('B2/sign','sign','B2/hanger');
  inv.hold(inv.at('beam'));
  other.line.quaFault='cell';
  const clear={physical:false,detected:false,input:false,source:null};
  assert.deepEqual(dockSignal(s.line,inv,a),clear);
  assert.deepEqual(dockSignal(other.line,inv,b),{...clear,detected:true,input:true});
  other.line.quaFault='link';
  assert.deepEqual(dockSignal(other.line,inv,b),{...clear,input:true});
  assert.deepEqual(dockSignal(s.line,inv,a),clear);
  inv.move(inv.at('B2/hanger'),'B2/beam');
  assert.equal(dockSignal(other.line,inv,b).source,'B2/sign');
  assert.deepEqual(dockSignal(s.line,inv,a),clear);
});

test('Les deux attaches restent visables à vide, refus en marche et reprise au sol',()=>{
  const s=newGame(),inv=equipment(s),world={targets:[],solids:[]};
  mountTargets((id,label,p,r)=>world.targets.push({id,label,p,r,range:2.1}));
  const hits=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  const parts=Object.fromEntries(makeModel(buildMount).parts.map(p=>[p.name,p]));
  function aim(x){
    const pose={x,y:1.62,z:-.68,yaw:0,pitch:-.27};
    updateMount(hits,s,inv);
    animateMount(parts,s,inv,pose);
    return fpsAim(pose,world);
  }
  const use=x=>useMount(s,inv,aim(x).id);
  assert.equal(dockSignal(s.line,inv).source,'sign');
  use(4.57);assert.equal(inv.at('main').id,'sign');
  assert.equal(aim(4.57).label,'Raccrocher ici');
  assert.equal(parts.cartonPreview.visible,true);
  assert.equal(parts.sensorOn.visible,false);
  assert.equal(aim(5.9).label,'Ranger la pancarte');
  assert.ok(parts.parkedPreview.visible&&!parts.cartonPreview.visible);
  use(5.9);assert.equal(inv.at('hanger').id,'sign');
  use(5.9);use(4.57);
  assert.equal(dockSignal(s.line,inv).physical,true);
  use(4.57);
  Object.assign(s.line,{running:true,units:2});
  assert.match(use(5.9),/mouvement/);
  assert.equal(inv.at('main').id,'sign');
  s.line.running=false;
  assert.ok(inv.drop(4.57,-1.23,.73));
  inv.object('sign').ground.zone='plant';
  const loaded=JSON.parse(JSON.stringify(s)),again=equipment(loaded);
  assert.equal(again.object('sign').angle,.73);
  assert.equal(dockSignal(loaded.line,again).physical,false);
  assert.equal(again.kit.items.filter(o=>o.kind==='sign').length,1);
  assert.equal(loaded.line.running,false);
});

test('Géométrie du passage du lot, interruption et objet hors axe',()=>{
  const s=newGame(),inv=equipment(s),l=s.line;
  inv.hold(inv.at('beam'));
  Object.assign(l,{stage:'loading',progress:.38,load:['1-1','1-2']});
  assert.equal(dockSignal(l,inv).source,'lot');
  l.progress=.99;
  assert.equal(dockSignal(l,inv).source,null);
  const box={p:[4.74,1.055,-2.16],size:[.5,.1,.05],yaw:0};
  assert.ok(cutsBeam(dock().beam,box));
  assert.ok(!cutsBeam(dock().beam,{...box,yaw:Math.PI/2}));
});

test('C suit le dossier en main, puis le poste visé, même après échange des pochettes',()=>{
  const s=newGame(),inv=equipment(s);
  const a=inv.at('rackA'),b=inv.at('rackB');
  inv.hold(a);inv.move(b,'rackA');inv.move(a,'rackB');
  assert.equal(selectBook(inv,'sensor'),undefined);
  inv.hold(b);inv.hold(a);
  assert.equal(selectBook(inv,'inputsB'),a);
  inv.stow();
  for(const id of ['sensor','sign','hanger','ticket','rackB','startB','serviceB'])assert.equal(selectBook(inv,id),b);
  assert.equal(selectBook(inv,'startA'),a);
});

test('Un objet en vol, une étiquette au quai et une pancarte rangée se distinguent',()=>{
  const s=newGame(),inv=equipment(s);
  inv.move(inv.at('beam'),'hanger');
  const o=inv.add('loose-slip/1','paper','beam');
  assert.equal(dockSignal(s.line,inv).source,o.id);
  inv.hold(o);inv.drop(4.57,-1.7);
  o.ground.zone='plant';
  falling.set(o,[4.57,1.07,-2.05]);
  assert.equal(dockSignal(s.line,inv).source,o.id);
  falling.delete(o);
  assert.equal(dockSignal(s.line,inv).physical,false);
});
