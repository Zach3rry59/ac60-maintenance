import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {createFactory,equipment,operatorLocation} from '../public/modules/ac60-factory.js';

const isolate=['begin','stop','secure-load','separate','lock-electric','separate-air','lock-air','vent','check-air','identify','prove-before','vat','prove-after'];
const restore=['clear','air-return','release-load','unlock','return'];
const advance=(f,secs)=>{for(let i=0;i<secs*10;i++)f.advance(.1);};
function seeded(...values){let idx=0;return ()=>values[idx++]??.1;}
test('Dix postes indépendants, ordres simultanés, café et reprise après fermeture',()=>{
  let f=createFactory({rng:seeded(.65,.94,.01,.28,.98)});
  assert.throws(()=>f.configure(0));assert.throws(()=>f.configure(11));f.configure(10);
  let m=f.machines[6];assert.equal(m.sim.hiddenFaults().length,3);assert.equal(new Set(f.machines.map(x=>x.operator)).size,10);
  assert.equal(f.machines[0].order,null);
  advance(f,97);assert.equal(operatorLocation(m),'Au café');assert.ok(f.machines.filter(x=>x.order).length>=3);
  assert.equal(f.events.filter(e=>e.machine===7&&e.kind==='café').length,1);
  const old=m.order.id, snapshot=f.snapshot();f.destroy();f=createFactory({saved:snapshot});
  assert.equal(f.machines[6].order.id,old);assert.equal(operatorLocation(f.machines[6]),'Au café');
  f.configure(1);const age=f.snapshot().machines[6].order.age;advance(f,2);f.configure(10);assert.equal(f.machines[6].order.age,age);
  f.read();assert.equal(f.unread,0);f.destroy();
});
for(const [i,p] of equipment.entries())test('Diagnostic et remise en service · '+p.name,()=>{
  const f=createFactory({rng:seeded(0,0,(i+.1)/equipment.length)});
  f.configure(1);const m=f.machines[0];assert.deepEqual(m.sim.hiddenFaults(),[p.id]);
  assert.match(f.work(m,p.id),/verrouillée/);
  assert.equal(f.measure(m,'Ω',p.a,p.b).status,'unsafe');
  for(const id of isolate)assert.equal(m.safety.act(id).ok,true,id);
  assert.equal(f.measure(m,'Ω',p.a,p.b).status,'open');
  for(let n=0;n<(p.type==='fuse'?3:7);n++)f.work(m,p.id);
  assert.equal(m.safety.state.repaired,true);assert.deepEqual(m.sim.hiddenFaults(),[]);
  for(const id of restore)assert.equal(m.safety.act(id).ok,true,id);
  m.sim.dispatch('reset');assert.match(f.test(m),/Essai en cours/);
  advance(f,22);assert.equal(m.total,1);assert.equal(m.order,null);f.destroy();
});
test('Plusieurs pièces doivent être remontées avant de libérer le même poste',()=>{
  const f=createFactory({rng:seeded(0,.99,0,0,0)});f.configure(2);const m=f.machines[0];
  const other=f.machines[1].sim;for(const id of isolate)m.safety.act(id);
  const ids=m.sim.hiddenFaults();assert.equal(ids.length,3);
  for(const [idx,id] of ids.entries()){
    for(let n=0;n<7;n++)f.work(m,id);
    assert.equal(m.safety.state.repaired,idx===2);assert.equal(other.state.power,true);
  }
  f.destroy();
});
test('Usine tactile, tablette, contrôles et sauvegarde des postes',async()=>{
  const server=await serve('dist');
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:'dark'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(process.env.CI ? 30000 : 7500);
    await page.goto(process.env.CHECK_URL||server.url);
    const contrast=selector=>page.locator(selector).first().evaluate(el=>{
      const rgb=s=>(s.match(/[\d.]+/g)||[]).slice(0,3).map(v=>{
        const c=Number(v)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
      });
      const light=color=>rgb(color).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
      const fg=light(getComputedStyle(el).color);
      let surface=el;
      while(surface.parentElement&&getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')surface=surface.parentElement;
      const bg=light(getComputedStyle(surface).backgroundColor);
      return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
    });
    await page.locator('[data-fps-factory]').waitFor();
    assert.ok(await contrast('.fp-titlecopy h1')>=4.5,'Titre lisible sur téléphone');
    const tap=sel=>page.locator(sel).filter({visible:true}).first().tap();
    const action=id=>tap('[data-action="'+id+'"]');
    await tap('[data-fps-factory]');await page.locator('[name=count]').selectOption('10');await tap('.uf-setup [type=submit]');
    assert.equal(await page.locator('.uf-station').count(),10);assert.equal(await page.locator('.uf-floor [data-operator]').count(),10);
    assert.ok(await page.locator('.uf-map').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Plan complet sur téléphone');
    assert.ok(await contrast('.uf-station strong')>=4.5,'Repère machine lisible');
    await action('tablet');const ticket=page.locator('.uf-ticket').first();const title=await ticket.innerText();await ticket.tap();
    assert.match(title,new RegExp((await page.locator('.uf-summary h2').innerText()).split(' · ')[0]));
    await page.locator('.uf-viewport canvas[data-renderer]').waitFor();await action('repair');
    await action('gesture');assert.match(await page.locator('.uf-toast').innerText(),/verrouillée/);
    await action('safe');await tap('[data-safety-action=begin]');await action('meter');
    await page.locator('[data-range]').selectOption('Ω');await action('measure');assert.match(await page.locator('[data-reading]').innerText(),/bloquée/);
    await action('exit');await tap('[data-fps-factory]');assert.equal(await page.locator('[name=count]').inputValue(),'10');
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await server.close();}
});
