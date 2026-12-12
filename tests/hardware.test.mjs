import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {devices,sections,connections} from '../public/modules/ac60-hardware.js';
import {ac60NativeDevices} from '../public/modules/ac60-native-sheet.js';
import {AC60DiagnosticModel as circuit} from '../public/modules/ac60-electrical.js';
import {createSimulation} from '../public/modules/ac60-simulation.js';
import {createFactory} from '../public/modules/ac60-factory.js';

test('Repères des folios et voies physiques des cartes',()=>{
  for(let page=2;page<=17;page++){
    for(const {id} of ac60NativeDevices(page)){
      if(/^[IQ]0\./.test(id))assert.ok(devices.find(d=>d.id===(id[0]==='I'?'MOD1':'MOD3')).pins.some(p=>p.name===id));
      else assert.ok(devices.some(d=>d.id===id&&d.pages.includes(page)));
    }
  }
  assert.ok(connections('S8','II/14').some(l=>l.wire==='701'&&l.other.startsWith('I0.1.16')));
});
test('S8 commute deux contacts indépendants, y compris hors tension et après reprise',()=>{
  const sim=createSimulation();
  for(const [mode,air,hyd] of [['air',24,0],['hydraulic',0,24],['electric',0,0]]){
    assert.ok(sim.dispatch('s8-'+mode));
    assert.equal(circuit.measure(sim.state,'VDC','S8_AIR','M0').value,air);
    assert.equal(circuit.measure(sim.state,'VDC','S8_HYD','M0').value,hyd);
    const copy=createSimulation();assert.ok(copy.restore(sim.snapshot()));assert.equal(copy.state.driveSelector,mode);
    if(mode!=='electric')assert.equal(sim.dispatch('cycle'),false);
  }
  sim.dispatch('power');sim.dispatch('s8-air');
  assert.equal(circuit.measure(sim.state,'Ω','S8_AIR','DC_PLUS').value,0);
  assert.notEqual(circuit.measure(sim.state,'Ω','S8_HYD','DC_PLUS').value,0);
});
test('Inspection tactile du pupitre, des rails et des circuits d’air sur un poste',async()=>{
  const server=await serve('dist');
  const f=createFactory({rng:()=>.1});f.configure(1,{limit:1,goal:1});
  const save={...f.snapshot(),player:{pose:{x:-6.02,z:2.83,yaw:0,pitch:-.12}}};f.destroy();
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true});
    const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(process.env.CI?45000:10000);
    await p.goto(process.env.CHECK_URL||server.url);
    await p.evaluate(s=>localStorage.setItem('ac60:usine:v1:formation',JSON.stringify(s)),save);
    await p.locator('[data-fps-factory]').tap();await p.locator('.v2-primary').tap();
    const tap=async selector=>{if(selector.startsWith('[data-zone=')){await p.locator('.v2-bar [data-do=orders]').tap();await p.locator('[data-tablet-app=post]').tap();}const target=p.locator(selector).filter({visible:true}).first();if(selector.startsWith('[data-object='))await target.tap();await target.tap();};
    // Custom shifts start with the actual paper in the outside pocket.
    await tap('[data-object=pocket]');
    await tap('[data-object=s8]');await tap('[data-detent=air]');
    assert.match(await p.locator('.hw-state').innerText(),/pneumatique/);
    await p.getByRole('button',{name:'Bloc de contacts'}).tap();
    await p.getByRole('button',{name:'Pointe rouge'}).tap();await tap('[data-port="II/14"]');
    await p.getByRole('button',{name:'Face avant'}).tap();
    await tap('[data-detent=hydraulic]');assert.match(await p.locator('.hw-state').innerText(),/hydraulique/);
    await p.getByRole('button',{name:'Élec. 7',exact:true}).tap();await p.locator('[data-bookmode]').selectOption('pdf');await p.locator('[data-probe]').selectOption('act');
    await p.getByRole('button',{name:'0 · Élec.',exact:true}).tap();await tap('[data-do=close]');
    await tap('[data-object=s8]');assert.match(await p.locator('.hw-state').innerText(),/électrique/);
    await tap('[data-do=close]');await tap('[data-object=door]');
    await p.locator('.v2-workspace').waitFor({state:'visible'});
    const panelBounds=await p.locator('.v2-workspace').boundingBox(),barBounds=await p.locator('.v2-bar').boundingBox();
    assert.ok(panelBounds.y+panelBounds.height<=barBounds.y,'La platine laisse toute la barre de commandes accessible');
    for(const zone of Object.keys(sections)){
      await tap('[data-zone='+zone+']');
      const labels=await p.locator('[data-device]').evaluateAll(nodes=>nodes.map(el=>el.dataset.device).sort());
      assert.deepEqual(labels,devices.filter(d=>d.section===zone).map(d=>d.id).sort());
    }
    await tap('[data-zone=air]');await tap('[data-device="0Z10"]');
    await tap('[data-port="sortie"]');assert.match(await p.locator('.hw-route').innerText(),/0Z10.*sortie/);
    await tap('[data-zone=cabinet]');await tap('[data-device=U1]');
    await p.getByRole('button',{name:'Pointe noire'}).tap();await tap('[data-port="−"]');
    assert.match(await p.locator('.hw-reading').innerText(),/—/);
    await p.getByRole('button',{name:'Pointe rouge'}).tap();await tap('[data-port="+"]');
    await p.locator('[data-hardware][data-measured=true]').waitFor();
    assert.match(await p.locator('.hw-reading').innerText(),/24 V/);
    await tap('[data-zone=cabinet]');await tap('[data-device=MOD1]');
    await p.getByLabel('Borne ou orifice').selectOption('I0.1.16');assert.match(await p.locator('.hw-route').innerText(),/701/);
    await tap('[data-do=close]');await tap('[data-do=orders]');await tap('[data-tablet-app=carnet]');
    await p.locator('.fps-tablet-page textarea').fill('Relevé de contrôle');await tap('[data-do=close]');
    await tap('[data-do=orders]');await tap('[data-tablet-app=carnet]');assert.equal(await p.locator('.fps-tablet-page textarea').inputValue(),'Relevé de contrôle');
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await server.close();}
});