import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newFreeGame,newGame,equipment,morning,sleep} from '../public/modules/hs-state.js';
import {activeBelt,assignBelt,beltItem,prepareBelt,useBelt} from '../public/modules/hs-belt.js';
import {heldTool,kitItem,placeTool,stowTool} from '../public/modules/hs-toolkit.js';
import {intervention} from '../public/modules/hs-intervention.js';
import {checkout,checkoutIssue,selectItem,printBook} from '../public/modules/hs-errands-state.js';
import {contents,unpack} from '../public/modules/hs-parcel-state.js';

const cell=(zone,index)=>({zone,index});
const belt=i=>cell('belt',i),pocket=i=>cell('pocket',i);
const reload=s=>JSON.parse(JSON.stringify(s));
function loan(s,inv){
  const messages=[],noop=()=>{};
  const station=intervention({s,inv,sound:noop,speak:noop,notify:m=>messages.push(m),save:noop,work:noop});
  return id=>{station.use(id);return messages.at(-1);};
}

test('Prêt 004 · les outils dans la mousse ne remplissent aucune case',()=>{
  const s=newFreeGame(),inv=equipment(s);
  prepareBelt(s,inv);
  assert.deepEqual(inv.kit.slots,Array(8).fill(''));
  assert.ok(placeTool(s.safety,'meter','main'));
  assert.equal(inv.object('A004/meter'),kitItem(s.safety,'meter'));
  assert.equal(inv.at('main'),heldTool(s.safety));
  assert.equal(inv.grid('case')[1].length,0);
  assert.equal(inv.quick(1).id,'A004/meter');
  assert.equal(inv.quick(1).active,true);
  assert.equal(useBelt(s,inv,1),true);
  assert.equal(heldTool(s.safety),null);
  assert.equal(activeBelt(s,inv),0);
  assert.equal(inv.quick(1).id,'A004/meter');
  assert.equal(useBelt(s,inv,1),true);
  assert.equal(activeBelt(s,inv),1);
  assert.equal(assignBelt(s,inv,8,'A004/meter'),true);
  assert.equal(activeBelt(s,inv),8);
  assert.equal(useBelt(s,inv,1),false);
  assert.equal(stowTool(s.safety),true);
  assert.equal(inv.grid('belt')[7][0],kitItem(s.safety,'meter'));
  assert.equal(inv.grid('pocket').flat().includes(kitItem(s.safety,'meter')),false);
});

test('Le multimètre quitte la barre pour le sol, puis la servante, une poche et le poste B',()=>{
  const s=newFreeGame(),inv=equipment(s),id='A004/meter';
  assert.ok(placeTool(s.safety,'meter','main'));
  assert.ok(inv.drop(1.3,-1.2,.25));
  assert.equal(activeBelt(s,inv),0);
  assert.ok(inv.kit.slots.every(id=>!id));
  assert.equal(placeTool(s.safety,'meter','main'),false);
  assert.equal(assignBelt(s,inv,5,id),false);
  assert.ok(inv.pickup(id));
  assert.ok(inv.put('plateau/2',.4));
  assert.equal(inv.object(id).angle,.4);
  assert.equal(inv.object(id).ground,undefined);
  assert.equal(useBelt(s,inv,1),false);
  assert.equal(inv.transferCell(cell('plateau',2),pocket(0)),false);
  inv.openStorage('plateau');
  assert.ok(inv.transferCell(cell('plateau',2),pocket(0)));
  const copy=reload(s),bag=equipment(copy);
  assert.equal(bag.grid('pocket')[0][0],kitItem(copy.safety,'meter'));
  assert.ok(bag.transferCell(pocket(0),belt(6)));
  assert.equal(useBelt(copy,bag,7),true);
  assert.equal(heldTool(copy.safety).id,id);
  assert.equal(bag.kit.items.filter(o=>o.id===id).length,1);
  assert.equal(JSON.stringify(copy).split('"id":"'+id+'"').length,2);
  bag.stow();copy.line.hands=['in/1/1'];
  assert.equal(useBelt(copy,bag,7),false);
  assert.equal(bag.transferCell(belt(6),pocket(1)),false);
  copy.line.hands=[];copy.safety.loan=false;
  assert.equal(useBelt(copy,bag,7),false);
  assert.equal(beltItem(copy,bag,7).available,false);
});

test('Migration du prêt antérieur · raccourcis fantômes retirés, sélection et cadenas en place conservés',()=>{
  const s=reload(newFreeGame());
  delete s.equipment.kit.layout;
  s.equipment.kit.loanShortcuts=true;
  s.equipment.kit.slots=['hand','A004/tester','A004/meter','copy','A004/power','A004/tag','',''];
  s.safety.held='meter';
  kitItem(s.safety,'meter').place='main';
  kitItem(s.safety,'power').place='coupure B';
  kitItem(s.safety,'case').place='poste A';
  const inv=equipment(s);
  assert.deepEqual(inv.kit.slots,['','','A004/meter','copy','','','','']);
  assert.equal(inv.kit.active,3);
  assert.equal(inv.object('A004/power').place,'coupure B');
  assert.equal(inv.caseCarried(),true);
  assert.equal(useBelt(s,inv,4),true);
  assert.equal(heldTool(s.safety),null);
  assert.equal(inv.quick(3).id,'A004/meter');
  const copy=reload(s);equipment(copy);equipment(copy);
  assert.deepEqual(copy.equipment.kit.slots,inv.kit.slots);
});

test('Barre pleine · aucune éviction, reprise après une nuit et restitution sans téléportation',()=>{
  const s=newGame(),inv=equipment(s);
  Object.assign(s,{scene:'walk',shift:'active',zone:'plant'});s.facts.dressed=true;
  const use=loan(s,inv);use('jo');
  for(const key of ['meter','tester','driver','pliers','left','right','notice','tag'])assert.ok(placeTool(s.safety,key,'main'));
  const before=JSON.stringify(s);
  assert.equal(placeTool(s.safety,'power','main'),false);
  assert.equal(inv.reason,'Barre pleine · I pour ranger');
  assert.equal(JSON.stringify(s),before);
  assert.ok(inv.transferCell(belt(0),pocket(0)));
  assert.ok(placeTool(s.safety,'power','main'));
  assert.ok(inv.drop(1,1));
  assert.match(use('case004'),/Cadenas électrique/);
  assert.ok(s.safety.loan);
  s.zone='street';assert.ok(sleep(s));assert.ok(morning(s));
  const copy=reload(s),bag=equipment(copy);
  assert.equal(bag.grid('pocket')[0][0].id,'A004/meter');
  assert.equal(bag.object('A004/power').place,'sol/0');
  copy.zone='plant';assert.ok(bag.pickup('A004/power'));
  loan(copy,bag)('case004');
  assert.equal(copy.safety.loan,false);
  assert.ok(copy.safety.kit.every(o=>o.place==='casier 004'));
  assert.ok(bag.kit.slots.every(id=>!id));
});

test('La trousse se transporte sur le dos et ne permet ni cycle ni accès à distance',()=>{
  const s=newFreeGame(),inv=equipment(s),bag=inv.object('A004/case');
  assert.ok(inv.pickup(bag.id));
  assert.equal(inv.transferCell(belt(0),cell('case',12)),false);
  assert.equal(inv.move(bag,'coffret'),false);
  assert.ok(inv.drop(1,1));
  assert.equal(inv.caseReachable(),false);
  assert.equal(placeTool(s.safety,'meter','main'),false);
  assert.equal(inv.transferCell(cell('case',1),belt(1)),false);
  inv.openStorage('case');
  assert.ok(placeTool(s.safety,'meter','main'));
  inv.openStorage(null);
  assert.ok(inv.pickup(bag.id));
  assert.ok(inv.transferCell(belt(1),cell('back',0)));
  assert.equal(inv.caseCarried(),true);
  assert.ok(inv.transferCell(belt(0),cell('case',1)));
  assert.equal(inv.object('A004/meter').place,'coffret');
  const a=inv.add('box1','order','plateau/0','a'),b=inv.add('box2','order','carton/box1','b');
  assert.equal(inv.move(a,'carton/'+b.id),false);
  assert.equal(a.place,'plateau/0');
  assert.equal(inv.add('box3','order','carton/box3'),false);
  assert.equal(inv.object('box3'),undefined);
});

test('La reprise du prêt attend une case pour les clés confiées à la responsable',()=>{
  const s=newFreeGame(),inv=equipment(s),use=loan(s,inv);
  assert.ok(placeTool(s.safety,'power','main'));
  assert.ok(placeTool(s.safety,'power','coupure B'));
  use('case004');
  const keys=inv.object('A004/keys');
  assert.equal(keys.place,'responsable de consignation');
  for(let n=0;n<8;n++)assert.ok(inv.add('papier'+n,'paper','main'));
  inv.stow();
  assert.match(use('borrow004'),/Barre pleine/);
  assert.equal(s.safety.loan,false);
  assert.equal(keys.place,'responsable de consignation');
  assert.ok(inv.transferCell(belt(4),pocket(5)));
  use('borrow004');
  assert.equal(s.safety.loan,true);
  assert.equal(keys.place,'ceinture');
  assert.equal(keys.cell,4);
  assert.equal(inv.object('A004/power').place,'coupure B');
});

test('Piles · chaque numéro, son état caché et ses mesures suivent le transfert partiel',()=>{
  const s=newFreeGame(),inv=equipment(s);
  const parts=Array.from({length:6},(_,i)=>Object.assign(inv.add('test'+i,'fuse','dépose','2 A gG'),{
    damaged:i===0,checked:'inconnu',used:true,rating:2,format:'10 × 38',stackLimit:4}));
  for(const o of parts)assert.ok(inv.pickup(o.id));
  assert.deepEqual(inv.grid('belt').map(st=>st.length),[4,2,0,0,0,0,0,0]);
  assert.ok(inv.transferCell(belt(0),pocket(2),3));
  assert.ok(inv.transferCell(pocket(2),belt(1),3));
  assert.deepEqual(inv.grid('belt').map(st=>st.length),[1,4,0,0,0,0,0,0]);
  const left=inv.grid('pocket')[2];
  assert.equal(left.length,1);
  const copy=reload(s),bag=equipment(copy);
  const item=bag.object('test0');
  assert.equal(item.damaged,true);
  assert.equal(item.checked,'inconnu');
  assert.equal(bag.inspect(item.id,'hs','OL'),true);
  assert.equal(item.lastCheck,'OL');
  assert.equal(bag.stack(item.id).length,1);
  for(const o of parts)assert.equal(bag.grid('pocket').concat(bag.grid('belt')).flat().filter(p=>p.id===o.id).length,1);
});

test('Transfert partiel depuis un plateau et échange avec la main active',()=>{
  const s=newFreeGame(),inv=equipment(s);
  const part=n=>Object.assign(inv.add('p'+n,'fuse','dépose','2 A'),{stackLimit:3});
  for(let n=0;n<3;n++)assert.ok(inv.pickup(part(n).id));
  inv.openStorage('plateau');
  assert.ok(inv.transferCell(belt(0),cell('plateau',3)));
  for(let n=3;n<5;n++)assert.ok(inv.pickup(part(n).id));
  for(let n=0;n<7;n++)assert.ok(inv.add('papier'+n,'paper','main'));
  assert.ok(inv.pickup('p0',3));
  assert.equal(inv.at('main').id,'p0');
  assert.deepEqual(inv.grid('plateau')[3].map(o=>o.id),['p1','p2']);
  const before=JSON.stringify(s);
  assert.equal(inv.pickup('p1'),false);
  assert.equal(inv.transferCell(belt(0),belt(1),1),false);
  assert.equal(JSON.stringify(s),before);
  assert.ok(inv.transferCell(belt(0),belt(1)));
  assert.equal(inv.at('main').id,'p0');
  assert.equal(inv.quick(2).active,true);
  assert.equal(inv.quick(1).id,'papier0');
});

test('Barre pleine · le débit, le tirage et le déballage attendent une place',()=>{
  const s=newFreeGame(),inv=equipment(s);
  s.wallet.cash=2500;
  for(let n=0;n<8;n++)assert.ok(inv.add('papier'+n,'paper','main'));
  inv.stow();
  assert.ok(selectItem(inv,'momo','soda'));
  const before=JSON.stringify(s);
  assert.match(checkoutIssue(s,inv,'momo'),/Barre pleine/);
  assert.equal(checkout(s,inv,'momo'),false);
  assert.equal(printBook(s,inv,1),false);
  assert.equal(inv.reason,'Barre pleine · I pour ranger');
  assert.equal(JSON.stringify(s),before);
  assert.ok(inv.transferCell(belt(2),pocket(1)));
  assert.ok(checkout(s,inv,'momo'));
  const box=inv.at('main'),[soda]=contents(inv,box);
  assert.equal(unpack(s,inv,box,soda),false);
  assert.equal(inv.reason,'Barre pleine · I pour ranger');
  assert.equal(box.kind,'order');
  assert.equal(soda.place,'carton/'+box.id);
  assert.ok(inv.transferCell(belt(2),pocket(3)));
  assert.ok(unpack(s,inv,box,soda));
  assert.equal(inv.at('main'),soda);
  assert.equal(box.kind,'board');
});

test('Les plots, la chaîne et la trousse ne se téléportent pas après une dépose',()=>{
  const s=newFreeGame(),inv=equipment(s),use=loan(s,inv);
  s.zone='plant';
  assert.ok(inv.pickup('A004/chain'));
  assert.ok(inv.drop(0,0));
  use('markerLeft');
  assert.match(use('markerRight'),/Chaîne/);
  assert.deepEqual(s.safety.posts,[true,false]);
  assert.equal(inv.object('A004/chain').place,'sol/0');
  assert.ok(inv.pickup('A004/chain'));
  use('markerRight');assert.ok(s.safety.posts.every(Boolean));
  use('chainA');
  assert.ok(inv.pickup('A004/case'));
  inv.openStorage('case');
  assert.ok(inv.put('plateau/1'));
  assert.equal(inv.caseReachable(),false);
  s.cabinets={A:{open:false}};
  s.safety.cleared=true;
  assert.match(use('chainA'),/trousse/);
  assert.equal(inv.object('A004/chain').place,'balisage');
});

test('Le tiroir refermé ne fournit plus son multimètre à distance',()=>{
  const s=newFreeGame(),inv=equipment(s);
  assert.ok(placeTool(s.safety,'meter','main'));
  assert.equal(inv.put('tiroir/1/0'),false);
  inv.openStorage('tiroir/1');
  assert.ok(inv.put('tiroir/1/0'));
  inv.openStorage(null);
  assert.equal(inv.pickup('A004/meter'),false);
  assert.equal(inv.object('A004/meter').place,'tiroir/1/0');
  inv.openStorage('tiroir/1');
  assert.ok(inv.pickup('A004/meter'));
  assert.equal(inv.at('main').id,'A004/meter');
});
