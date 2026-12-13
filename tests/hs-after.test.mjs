import {newGame,equipment,signContract} from '../public/modules/hs-state.js';
import {attachBadge} from '../public/modules/hs-personal.js';
import {nightAt17,canalGoal,enterSite,leaveSite,arriveCanal} from '../public/modules/hs-canal.js';
import {morningChoice,sendCase,meetTeam,acceptNight,nightAction} from '../public/modules/hs-after.js';
import {canalWorld,buildCanal,animateCanal,canalActors,syncCanal} from '../public/modules/hs-canal-street.js';
import {makeModel} from '../public/modules/ac60-machine.js';
import {createPlant} from '../public/modules/hs-plant.js';
import {approach} from '../public/modules/hs-walk.js';
import {fpsAim} from '../public/modules/ac60-fps-controls.js';
import {animateActors} from '../public/modules/hs-actors.js';
import test from 'node:test';
import assert from 'node:assert/strict';

function arrival(){
  const s=newGame(),inv=equipment(s);
  signContract(s,inv,'Mireille');
  attachBadge(s,inv);
  s.finale={stage:'end'};
  assert.ok(arriveCanal(s,inv));
  s.canal.finished={brasserie:{fee:2200},verrerie:{fee:1800},froid:{fee:2600}};
  return s;
}
function walk(world,pose,id){
  const t=world.targets.find(o=>o.id===id);
  assert.ok(t&&!t.hidden,id+' visible');
  const route=approach(world,pose,t);
  assert.ok(route,id+' accessible');
  for(let i=0;i<620&&route(.05);i++);
  assert.equal(fpsAim(pose,world)?.id,id);
}
const render=build=>Object.fromEntries(makeModel(build).parts.map(p=>[p.name,p]));
for(const [ending,id] of [['public','courrier'],['union','malik']]){
  test('Le Canal · '+id+' attend le réveil, reste accessible et ne double pas les SMS',()=>{
    let s=arrival();
    const world=structuredClone(canalWorld),pose={...world.spawn},parts=render(buildCanal);
    sendCase(s,ending);
    assert.equal(canalGoal(s).id,'bed');
    assert.equal(morningChoice(s.canal),null);
    assert.doesNotMatch(s.messages.at(-1).text,/journal|Malik|enveloppe|Courrier|presse/);
    syncCanal(world,s);
    assert.equal(meetTeam(s,id),false);
    assert.equal(acceptNight(s),false);
    const frame=()=>{
      const f={t:1,canal:s.canal,actors:canalActors(s,pose)};
      syncCanal(world,s);animateCanal(parts,f,pose);animateActors(parts,f,f.actors);
    };
    frame();
    assert.ok(parts.newsPile.visible&&!parts.lastCopy.visible&&!parts.meal.visible);
    walk(world,pose,'ines');walk(world,pose,'bed');
    s=structuredClone(s);
    assert.ok(nightAt17(s));frame();
    assert.equal(parts.newsPile.visible,ending!=='public');
    assert.equal(parts.lastCopy.visible,ending==='public');
    assert.equal(parts.meal.visible,ending==='union');
    assert.equal(morningChoice(s.canal),ending);
    assert.equal(canalGoal(s).id,id);
    walk(world,pose,id);
    assert.ok(meetTeam(s,id));
    s=structuredClone(s);frame();
    assert.equal(parts.lastCopy.visible,false);
    const n=s.messages.length;
    meetTeam(s,id);
    assert.equal(s.messages.length,n);
    assert.equal(canalGoal(s).id,'ines');
    walk(world,pose,'ines');
    assert.ok(nightAt17(s));
    assert.equal(s.messages.length,n+1);
    assert.equal(s.canal.choice,ending);
    assert.ok(s.canal.morning.seen);
  });
}
test('Une décision R16 retrouve la scène sans vote ni nouvelle nuit',()=>{
  const s=arrival();
  s.canal.choice='union';
  assert.equal(canalGoal(s).id,'malik');
  assert.ok(meetTeam(s,'malik'));
  assert.ok(s.canal.morning.woke);
});
test('Nuit 13 · un seul pointage et une seule rémunération malgré la reprise, la sortie et un geste à contretemps',()=>{
  let s=arrival();
  s.canal.choice='public';
  assert.ok(meetTeam(s,'courrier'));
  assert.ok(acceptNight(s));
  assert.equal(acceptNight(s),false);
  assert.equal(s.minute,1320);
  assert.equal(canalGoal(s).id,'froid');
  assert.equal(nightAction(s,'nightClock'),undefined);
  const balance=s.wallet.cash;
  const enter=()=>{
    const inv=equipment(s),noop=()=>{};
    if(!s.canal.site)assert.ok(enterSite(s,inv,'froid'));
    const plant=createPlant({s,inv,notify:noop,work:noop,speak:noop,sound:noop,save:noop});
    const world=plant.world,pose={...world.spawn};
    const parts=render(plant.assembly);
    return id=>{
      const f={t:2,dt:.05,actors:plant.actors()};
      plant.animate(parts,f,pose);animateActors(parts,f,f.actors);
      assert.equal(canalGoal(s).id,id);
      walk(world,pose,id);
      return nightAction(s,id);
    };
  };
  let step=enter();
  assert.equal(nightAction(s,'nightGuide'),undefined);
  assert.match(step('nightClock'),/Mireille/);
  assert.equal(nightAction(s,'nightClock'),undefined);
  assert.match(step('nightJo'),/ensemble/);
  step('nightClock');
  assert.ok(leaveSite(s,equipment(s)));
  s=structuredClone(s);step=enter();
  assert.match(step('nightGuide'),/cran/);
  step('nightClock');
  assert.equal(s.wallet.cash,balance);
  s=structuredClone(s);step=enter();
  assert.match(step('nightClock'),/payée/);
  assert.equal(nightAction(s,'nightClock'),undefined);
  assert.equal(s.wallet.cash,balance+1200);
  assert.equal(s.wallet.entries.filter(o=>o.id==='canal/nuit13').length,1);
  assert.equal(s.messages.filter(o=>o.from==='Pointeuse').length,1);
});
