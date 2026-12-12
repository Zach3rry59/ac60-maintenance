import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createFactory} from '../public/modules/ac60-factory.js';
import {serve} from './serve.mjs';
import {releaseMouse} from './shift-controls.mjs';

const server=await serve('dist');
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const visible=s=>page.locator(s).filter({visible:true}).first();
  const key='ac60:usine:v1:formation';
  async function begin(cabinet){
    const f=createFactory();f.configure(2,{scenario:'voisine'});
    const m=f.machines[0];m.sim.dispatch('stop');m.door=cabinet;
    if(cabinet)assert.ok(f.inventory.equip('meter'));
    const pose={x:-5.68,z:2.13,yaw:-.44,pitch:cabinet?-.23:.02};
    const save={...f.snapshot(),player:{pose,selected:1}};f.destroy();
    await page.goto(server.url);
    await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await visible('[data-fps-factory]').click();await visible('.v2-primary').click();await releaseMouse(page);
  }
  async function leaveButton(button){
    await button.hover();await page.mouse.down();
    assert.equal(await button.getAttribute('data-held'),'');
    await page.mouse.move(20,20);
    assert.equal(await button.getAttribute('data-held'),null);
    await page.mouse.up();
  }
  try{
    await begin(true);
    await visible('[data-hall-pin="Q2:3"]').click();
    await page.locator('[data-part=Q2] [data-port="3"][data-contact=red]').waitFor();
    assert.equal(await page.locator('[data-hardware]').getAttribute('data-held-tool'),'black');
    await page.getByLabel('Calibre du multimètre').selectOption('VAC');
    await visible('[data-port="4"]').click();
    const seated=page.locator('[data-hardware][data-measured=true]');
    await seated.waitFor();
    const lcd=page.locator('.hw-instrument .hw-reading');
    assert.match(await lcd.innerText(),/^0 V/);
    await visible('[data-overview]').click();
    // Large touch targets appear once the rail is legible. Zoom around Q2.
    await visible('[data-device=Q2]').hover();
    for(let i=0;i<7&&!await page.locator('[data-rail-port="U1:~ gauche"]').isVisible();i++){
      const stage=page.locator('.hw-stage'),before=await stage.getAttribute('data-camera');
      await page.mouse.wheel(0,-120);
      await page.waitForFunction(old=>document.querySelector('.hw-stage').dataset.camera!==old,before);
    }
    await visible('[data-rail-port="Q2:3"]').click();
    await visible('[data-rail-port="U1:~ gauche"]').click();
    await seated.waitFor();
    assert.match(await lcd.innerText(),/400 V/);
    await visible('[data-rail-tool=driver]').click();
    assert.equal(await page.locator('[data-contact=red],[data-contact=black]').count(),0);
    await begin(false);
    await visible('[data-hmi-page="1"]').click();
    const glass=visible('.ac-glass.in-hall');
    assert.equal(await glass.getAttribute('data-glass-page'),'1');
    await leaveButton(visible('[data-hmi=up]'));
    await visible('[data-object=test]').click();
    const close=visible('.ac-glass.ac-display');
    await close.waitFor();
    assert.equal(await close.getAttribute('data-glass-page'),'1');
    await page.setViewportSize({width:390,height:844});
    await visible('[data-hmi-page="2"]').tap();
    assert.match(await close.innerText(),/KE50 électrique/);
    await visible('[data-hmi-page="3"]').press('Enter');
    assert.match(await close.innerText(),/Aucune alarme/);
    assert.deepEqual(errors,[]);
    console.log('Mesure directe depuis le hall, Q2 et U1, commande oblique, relâchement, petit écran et clavier validés.');
  }catch(err){
    await page.screenshot({path:'artifacts/operator-controls.png'});
    throw err;
  }
}finally{
  await browser?.close();
  await server.close();
}
