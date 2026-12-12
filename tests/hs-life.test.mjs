import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,equipment} from '../public/modules/hs-state.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {streetWorld} from '../public/modules/hs-street.js';
import {createLife} from '../public/modules/hs-life.js';
import {joAway} from '../public/modules/hs-actors-availability.js';
import {drawLine,remarks} from '../public/modules/hs-actors-lines.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';

function setup(s=newGame()){
  const inv=equipment(s);
  s.seed=48384;
  s.scene='walk';
  const lines=[],sounds=[],messages=[],invites=[];
  const game={s,inv,speak:(id,text,opts)=>lines.push([id,text,opts]),sound:cue=>sounds.push(cue),notify:t=>messages.push(t)};
  const life=createLife(game);
  let pose,world;
  const jo={id:'jo',x:-2.85,z:-.87,yaw:0};
  function move(zone,x,z){
    s.zone=zone;
    world=zone==='plant'?createPlant({...game,save(){},work(){}}).world:structuredClone(streetWorld);
    life.install(world);
    pose={...world.spawn,x,z};
    life.actors([jo],{pose});
    return world;
  }
  function advance(duration,extra={}){
    for(let i=0;i<Math.round(duration*10);i++){
      life.tick(.1,pose,{jo,invite:()=>invites.push(s.day),...extra});
    }
    return life.actors([jo],{pose});
  }
  if(s.zone==='street')move('street',-1.8,5.65);
  else move('plant',-2,9.42);
  return {...game,life,invites,lines,sounds,messages,jo,move,advance,actors:()=>life.actors([jo],{pose})};
}
function signed(){
  const s=newGame();
  s.zone='plant';s.contract={day:1};s.shift='active';s.facts.welcome=true;s.minute=420;
  return setup(s);
}
test('Une seule présence de Jo, de la rue au pupitre et à travers une sauvegarde',()=>{
  const {s,move,actors,advance}=setup();
  assert.equal(actors().filter(a=>a.id==='jo').length,1);
  assert.ok(joAway(s));
  move('plant',-2,9.3);
  assert.ok(!advance(1).some(a=>a.id==='jo'));
  const world=move('street',0,-2);
  assert.ok(advance(.8).some(a=>a.id==='jo'));
  assert.ok(!world.targets.find(t=>t.id==='jo').hidden);
  advance(6);
  assert.ok(!actors().some(a=>a.id==='jo'));
  assert.ok(world.targets.find(t=>t.id==='jo').hidden);
  const resume=setup(structuredClone(s));
  const resumed=resume.move('plant',-3,3);
  assert.deepEqual(resume.s.life.jo,s.life.jo);
  assert.equal(resume.advance(12).filter(a=>a.id==='jo').length,1);
  assert.equal(resumed.targets.find(t=>t.id==='jo').p[0],-2.85);
  assert.ok(!joAway(resume.s));
});
test('Conversation près de l’accueil avant tout envoi, priorité aux annonces',()=>{
  const {s,lines,advance}=signed();
  advance(8,{busy:true});assert.equal(lines.length,0);
  advance(13);
  assert.deepEqual(lines.slice(0,3).map(([id])=>id),['bernard','sylvie','bernard']);
  assert.ok(!s.line.shipped);
  const again=setup(structuredClone(s));
  again.advance(37);
  assert.ok(again.lines.every(([,line])=>line!==lines[0][1]));
});
test('Remise après la course · Jo garde le regard le temps de sa réplique',()=>{
  const {life,move,jo,advance}=signed();
  move('plant',jo.x,jo.z-1.6);
  const pose={x:jo.x,y:1.62,z:jo.z-1.6};
  const ask=()=>life.actors([jo],{pose,dialog:'jo'}).find(a=>a.id==='jo');
  assert.equal(ask().facePlayer,true);
  assert.equal(advance(3).find(a=>a.id==='jo').facePlayer,true);
  assert.ok(!advance(2).find(a=>a.id==='jo').facePlayer);
  jo.busy=true;jo.gesture='carry';
  assert.equal(ask().facePlayer,false);
  assert.deepEqual(ask().lookTarget,[pose.x,pose.y,pose.z]);
});
for(const kind of ['shock','fuse']){
  test('Alerte '+kind+' · Jo s’interrompt devant le joueur et le bureau reste silencieux',()=>{
    const {s,advance,move,lines,jo}=signed();
    move('plant',-3.85,-.503);
    s.safety={alert:{kind}};
    const cast=advance(20),worker=cast.find(a=>a.id==='jo');
    assert.ok(worker.alarm);
    assert.equal(worker.gesture,'stop');
    assert.equal(worker.lookTarget[0],-3.85);
    assert.ok(!cast.find(a=>a.id==='sylvie').alarm);
    assert.equal(lines.length,0);
    jo.gesture='carry';
    assert.equal(advance(.1).find(a=>a.id==='jo').gesture,'carry');
    s.safety.alert=null;jo.gesture='idle';
    assert.ok(!advance(.1).find(a=>a.id==='jo').alarm);
  });
}
test('Un passage rapide vers le quai laisse une seconde chance de surprendre la conversation',()=>{
  const {s,lines,advance,move}=signed();
  advance(1);move('plant',1,1.08);s.line.arrived=s.day;
  advance(65);
  assert.ok(s.life.officeSeen);
  assert.ok(lines.some(([who,line])=>who==='sylvie'&&line.includes('facture')));
});
test('WC et lavabo accessibles au réticule, verrou puis chasse, retour de Sylvie',()=>{
  const {s,move,advance,sounds,life}=signed();
  const world=move('plant',3,9.47);
  s.life.officeSeen=true;
  const did=[],opts={satisfy:(_,id)=>did.push(id)};
  for(const id of ['wc','sink']){
    const pose={...world.spawn},target=world.targets.find(t=>t.id===id);
    const route=approach(world,pose,target);
    assert.ok(route,id);
    for(let i=0;i<350&&route(.1);i++);
    assert.equal(fpsAim(pose,world),target);
    life.use(id,opts);
    if(id==='wc'){
      life.use(id,opts);advance(1);assert.equal(s.life.wc,'player');
      advance(4);assert.ok(!s.life.wc);assert.equal(sounds.filter(x=>x==='flush').length,1);
    }
  }
  assert.deepEqual(did,['wc','sink']);
  s.minute=440;
  advance(35);
  assert.equal(s.life.sylvie.x,-2);assert.equal(s.life.wc,null);
  assert.equal(sounds.filter(x=>x==='flush').length,2);
  assert.ok(sounds.filter(x=>x==='wash').length>=2);
  life.use('wc',opts);advance(2.6);
  assert.deepEqual(sounds.slice(-2),['click','drip']);
  const again=setup(structuredClone(s));
  assert.equal(again.s.life.wc,'player');
  again.advance(2);
  assert.deepEqual(again.sounds,['click','flush']);
  assert.equal(again.s.life.wc,null);
  assert.equal(again.s.life.flushes,3);
  assert.deepEqual(did,['wc','sink','wc']);
});
test('Invitation différée puis terminée une seule fois après le retour du joueur',()=>{
  const {s,invites,advance,move}=signed();
  s.line.shipped=1;s.shift='closed';s.minute=1020;
  move('street',1,1);advance(25);assert.equal(invites.length,0);
  move('plant',-2,9.44);advance(.3);assert.equal(invites.length,1);
  s.facts.invited=s.day;advance(28);
  assert.equal(invites.length,1);
});
test('Première pause sans panne, retour avec les mains vides et trace du gobelet',()=>{
  const {s,advance,jo,move}=signed();
  s.today.units=1;s.line.trip=1;
  jo.busy=true;advance(2);assert.equal(joAway(s),false);
  jo.busy=false;move('plant',2.03,1.56);advance(9);
  assert.ok(joAway(s));
  const copy=setup(structuredClone(s));
  assert.equal(copy.s.life.jo.task,'coffee');
  copy.advance(42);
  assert.equal(copy.s.life.cups,1);
  assert.equal(joAway(copy.s),false);
  assert.equal(copy.actors().find(a=>a.id==='jo').x,jo.x);
});
test('Un appel pendant le café rappelle Sylvie sans traverser la cloison',()=>{
  const {s,advance,life}=signed();
  s.life.officeSeen=true;s.minute=610;
  advance(13);
  assert.equal(s.life.sylvie.task,'coffee');
  life.use('bell');life.use('bell');
  for(let i=0;i<220;i++){
    advance(.1);
    const {x,z}=s.life.sylvie;
    if(z>5.08&&z<5.23)assert.ok(x< -3.54);
  }
  assert.equal(s.facts.recallSylvie,false);
  assert.equal(s.life.sylvie.x,-2);
  assert.equal(s.life.sylvie.z,6.12);
});
test('Aucun retard de pause après un saut d’heure et une fermeture hors de l’usine',()=>{
  const {s,advance,move,invites}=signed();
  s.life.officeSeen=true;
  s.minute=1008;
  advance(3);
  assert.equal(joAway(s),false);
  s.line.shipped=1;s.shift='off';s.day=2;s.minute=400;
  move('street',-1.8,5.65);advance(20);
  assert.equal(invites.length,0);
  move('plant',-2,9.37);advance(.4);
  assert.equal(invites.length,1);
});
test('La canette de Jo attend la pose, traverse le trajet puis reste sur le banc',()=>{
  const {s,advance,jo,inv}=signed();
  const can=inv.add('gift','beer','jo','Une bière');
  s.facts.beerId=can.id;s.facts.beerDay=1;
  jo.busy=true;advance(2);assert.ok(!joAway(s));
  jo.busy=false;advance(18);
  assert.equal(s.life.jo.task,'beer');assert.ok(s.life.jo.zone==='street');
  const copy=setup(structuredClone(s));
  copy.move('street',3,5.032);copy.advance(24);
  assert.ok(copy.lines.some(([,t])=>t.includes('palettes vides')));
  assert.equal(copy.inv.at('busShelf')?.id,can.id);
  copy.life.use('savedCan');
  assert.equal(copy.inv.at('main').id,can.id);
  assert.equal(copy.inv.at('main').kind,'can');
  copy.advance(21);
  assert.equal(joAway(copy.s),false);assert.equal(copy.s.facts.beerId,undefined);
});
test('Un voisin qui parle de la veille a effectivement rencontré le joueur',()=>{
  const {s,life,lines}=setup();
  life.use('resident0');
  assert.doesNotMatch(lines[0][1],/hier/);
  s.day++;
  const copy=setup(structuredClone(s));
  copy.life.use('resident0');
  copy.life.use('resident1');
  assert.match(copy.lines[0][1],/hier/);
  assert.doesNotMatch(copy.lines[1][1],/hier/);
});
test('Habitants reconnaissables le lendemain, achats du quartier indépendants',()=>{
  const {s,advance,move}=setup();
  move('street',-7,-7);
  const initial=structuredClone(s.life.residents);
  advance(60);
  assert.ok(Object.values(s.life.residents).every(a=>a.shopping>0));
  s.day++;advance(20);
  for(const [id,a] of Object.entries(s.life.residents)){
    assert.equal(a.name,initial[id].name);
    assert.deepEqual(a.profile,initial[id].profile);
  }
  assert.ok(!s.wallet.cash);
});
test('Variantes écrites distinctes et tirage sans remplacement persistant',()=>{
  for(const [id,bank] of Object.entries(remarks)){
    const lines=Object.values(bank).flat();
    assert.equal(new Set(lines).size,lines.length);
    assert.ok(lines.length>=(['dede','momo'].includes(id)?15:30),id);
    for(const [topic,pool] of Object.entries(bank)){
      let v={bags:{},seed:401};
      const drawn=pool.map(()=>{const t=drawLine(v,id,topic);v=structuredClone(v);return t;});
      assert.equal(new Set(drawn).size,pool.length);
      assert.notEqual(drawLine(v,id,topic),drawn.at(-1));
    }
  }
});
