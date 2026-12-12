import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {createFactory,operatorSituation} from '../public/modules/ac60-factory.js';
import {bay,operatorPoint,serviceObjects} from '../public/modules/ac60-hall.js';

test('Inès distingue la pause entre deux cycles d’un arrêt demandé sur le poste sain',()=>{
  const f=createFactory();f.configure(2,{scenario:'voisine'});
  const [healthy,incident]=f.machines;
  let intervals=0;
  for(let i=0;i<800;i++){
    f.advance(.1);
    const s=healthy.sim.state;
    if(!incident.order||s.running||!s.cycleComplete)continue;
    assert.equal(operatorSituation(healthy),'operating');
    assert.equal(operatorSituation(incident),'witness');
    if(++intervals===3)break;
  }
  assert.equal(intervals,3);
  healthy.sim.dispatch('stop');
  assert.equal(operatorSituation(healthy),'stopped');
  f.advance(.1);
  assert.equal(healthy.sim.state.running,false);
  assert.equal(operatorSituation(healthy),'stopped');
  f.destroy();
});

test('Depuis le couloir, chaque opérateur laisse les commandes, les dossiers et les retenues visibles',()=>{
  for(let id=1;id<=10;id++){
    const [x,,z]=operatorPoint({id,coffee:0});
    const post=bay(id);
    assert.ok(x> -8.05&&x<8.05);
    assert.ok(z>post.z+.9&&z<post.z+2.25);
    assert.equal(serviceObjects.prover,undefined);
    for(const key of ['rack','pocket','load','q1']){
      const [localX]=serviceObjects[key];
      assert.ok(Math.abs(post.x+localX-x)>.58,key+' au poste '+id);
    }
  }
});

test('RDV au pupitre pendant la pause de Jo, y compris après une reprise',()=>{
  const f=createFactory();f.configure(2,{scenario:'voisine'});
  const m=f.machines[1],home=operatorPoint(m);
  for(let i=0;i<1300;i++)f.advance(.1);
  assert.equal(m.coffee,1);
  assert.notDeepEqual(operatorPoint(m),home);
  f.meetOperator(m);
  assert.equal(m.coffee,1);
  assert.deepEqual(operatorPoint(m,true),home);
  f.advance(3);
  assert.ok(m.coffee>0&&m.coffee<1);
  const resumed=createFactory({saved:f.snapshot()});
  f.destroy();
  const jo=resumed.machines[1];
  assert.ok(jo.calledBack);
  for(let i=0;i<1400;i++)resumed.advance(.1);
  assert.equal(jo.coffee,0);
  assert.deepEqual(operatorPoint(jo),home);
  assert.ok(jo.order);
  resumed.destroy();
});

test('Plafond progressif, objectif fini, endless et reprise du quart',()=>{
  for(const mode of ['mission','endless']){
    const f=createFactory({rng:()=>.1});f.configure(10,{mode,goal:1,limit:2});
    assert.equal(f.numberOfFaults(),1);
    for(let i=0;i<1150;i++){f.advance(.1);assert.ok(f.numberOfFaults()<=2);}
    assert.equal(f.numberOfFaults(),2);
    assert.equal(f.machines.filter(m=>m.order).length,mode==='mission'?1:2);
    const m=f.machines.find(m=>m.order);
    assert.ok(Math.hypot(operatorPoint(m)[0]-bay(m.id).x,operatorPoint(m)[2]-bay(m.id).z)>3);
    const resumed=createFactory({saved:f.snapshot()});assert.equal(resumed.shift.id,f.shift.id);assert.equal(resumed.numberOfFaults(),2);
    assert.equal(resumed.finish(),true);assert.equal(resumed.finish(),false);const time=resumed.shift.seconds;resumed.advance(500);assert.equal(resumed.shift.seconds,time);
    resumed.destroy();f.destroy();
  }
});
test('Parcours tactile de dix machines, ordre, armoire, tablette, sortie et classement',async()=>{
  const server=await serve('dist');let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark'});
    page.setDefaultTimeout(process.env.CI?45000:15000);
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    const act=id=>page.locator('[data-do="'+id+'"]').filter({visible:true}).first().tap();
    await page.goto(process.env.CHECK_URL||server.url);
    await page.locator('[data-fps-factory]').tap();
    await page.locator('[name=count]').selectOption('10');await page.locator('[name=mode]').selectOption('endless');
    await page.locator('[name=limit]').selectOption('2');await page.locator('[name=name]').fill('Équipe A');
    await page.locator('.v2-primary').tap();
    await page.locator('.v2-world canvas[data-renderer]').waitFor();
    assert.equal(await page.locator('[data-object=door]').count(),10);
    await act('orders');const ticket=page.locator('[data-guide]').first();assert.match(await ticket.innerText(),/OT-/);
    await ticket.tap();
    // Use the nearby first bay for the physical checks independently of the randomly assigned OT.
    await act('directions');await page.locator('[data-guide="1"]').tap();
    const door=page.locator('[data-post="1"][data-object=door]');
    await door.waitFor();await page.waitForFunction(()=>!document.querySelector('.v2-focus')?.textContent.includes('Trajet'));
    await act('book');
    assert.equal(await page.locator('[data-bookmode]').count(),0);
    const canvas=page.locator('.v2-world > canvas');
    for(const [event,x,y] of [['pointerdown',210,420],['pointermove',320,342],['pointerup',320,342]]){
      await canvas.dispatchEvent(event,{pointerType:'touch',pointerId:53,clientX:x,clientY:y,button:0,bubbles:true});
    }
    const pocket=page.locator('[data-post="1"][data-object=pocket]');
    await pocket.tap();await pocket.tap();
    await act('directions');await page.locator('[data-guide="1"]').tap();
    await door.waitFor();await page.waitForFunction(()=>!document.querySelector('.v2-focus')?.textContent.includes('Trajet'));
    await door.tap();await page.waitForFunction(()=>document.querySelector('.uf-toast')?.textContent.includes('ouverte'));
    await act('book');await page.locator('[data-bookmode]').selectOption('pdf');assert.equal(await page.locator('[data-page] option').count(),17);
    if(process.env.CHECK_URL){
      await page.locator('.original-page canvas[data-ready]').waitFor();
      const ink=await page.locator('.original-page canvas').evaluate(el=>{
        const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
        let black=0,total=0;
        for(let y=0;y<el.height;y+=4)for(let x=0;x<el.width;x+=4){total++;if(pixels[(y*el.width+x)*4]<70)black++;}
        return black/total;
      });
      assert.ok(ink>.006&&ink<.18,'Traits du folio de distribution visibles et sans aplats noirs');
    }await page.locator('[data-page]').selectOption('16');await act('close');
    await act('home');assert.match(await page.locator('.v2-resume').innerText(),/10 postes/);
    await page.locator('[data-fps-factory]').tap();await page.locator('.v2-primary').tap();
    await act('directions');await act('guide-exit');const doorOut=page.locator('[data-object=exit]');await doorOut.waitFor();await doorOut.tap();
    await act('finish');assert.match(await page.locator('.v2-ranking').innerText(),/Équipe A/);
    await act('home');assert.match(await page.locator('.v2-resume').innerText(),/Quart terminé/);
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await server.close();}
});
