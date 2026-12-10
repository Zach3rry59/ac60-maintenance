import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createFactory} from '../public/modules/ac60-factory.js';
import {serve} from '../scripts/serve.mjs';

test('Premier cycle, incident au poste 02 et reprise avant et après le signal',()=>{
  let f=createFactory();f.configure(2,{scenario:'voisine'});
  for(const time of [2,20,60]){
    for(let i=0;i<time*10;i++)f.advance(.1);
    const saved=JSON.parse(JSON.stringify(f.snapshot()));f.destroy();f=createFactory({saved});
    assert.equal(f.machines[0].order,null);
    assert.deepEqual(f.machines[0].sim.state.q2.blown,[false,false]);
    assert.deepEqual(f.machines[1].sim.state.q2.blown,[false,time!==2]);
    assert.equal(f.events.filter(e=>e.kind==='ot').length,time===2?0:1);
  }
  f.destroy();
});

test('390 × 844 · S4 immédiat, lecture sans aide, sélection distincte de 21 et A1 sur poste sain',async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const tap=selector=>page.locator(selector).filter({visible:true}).first().tap();
    const f=createFactory({rng:()=>.9});f.configure(2,{limit:1,goal:1});
    const key='ac60:usine:v1:formation',pose={x:-6.28,z:2.25,yaw:0,pitch:-.17};
    await page.goto(server.url);
    await page.evaluate(({key,saved})=>localStorage.setItem(key,JSON.stringify(saved)),{key,saved:{...f.snapshot(),player:{pose,selected:1}}});
    f.destroy();await tap('[data-fps-factory]');await tap('.v2-primary');
    const station=kind=>'[data-object="'+kind+'"][data-post="1"]';
    const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await tap(station('s4'));assert.equal((await save()).machines[0].simulation.state.estop,true);
    await tap(station('s4'));assert.equal((await save()).machines[0].simulation.state.estop,false);
    await tap(station('door'));await tap(station('door'));await tap('[data-device=KM3]');
    await tap('[data-tool=driver]');
    for(const pin of ['21','A1','21']){
      await tap('[data-port="'+pin+'"]');
      assert.equal(await page.locator('[data-apply-pin]').getAttribute('data-apply-pin'),pin);
      assert.equal(await page.locator('[data-port="'+pin+'"]').getAttribute('aria-pressed'),'true');
    }
    await tap('[data-do=close]');await tap('[data-do=home]');
    const snapshot=await save();
    assert.equal(snapshot.machines[0].safety.unsafeAttempts,0);
    assert.equal(snapshot.events.filter(e=>e.kind==='aide').length,0);
    assert.equal(snapshot.machines[0].simulation.state.productionRequested,false);
    assert.ok(snapshot.machines[0].simulation.state.reverser.KM3.tight['21']);
    assert.ok(snapshot.machines[0].simulation.state.reverser.KM3.tight.A1);
  }finally{await browser.close();await server.close();}
});
