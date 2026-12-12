import {releaseMouse,engageObject} from '../scripts/shift-controls.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {createFactory,equipment} from '../public/modules/ac60-factory.js';
test('Quart complet sur le matériel 3D, cadenas et score après passage par la porte',async()=>{
  const server=await serve('dist');
  const index=equipment.findIndex(p=>p.id==='q4-fuse');
  const draws=[0,(index+.1)/equipment.length];
  const factory=createFactory({rng:()=>draws.shift()??0});factory.configure(1,{mode:'mission',limit:1,goal:1});
  factory.shift.name='Essai atelier';
  const save={...factory.snapshot(),player:{pose:{x:-6.28,z:2.25,yaw:0,pitch:-.17}}};factory.destroy();
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:680}});
    page.setDefaultTimeout(process.env.CI?45000:10000);
    await page.goto(server.url);await page.evaluate(save=>localStorage.setItem('ac60:usine:v1:formation',JSON.stringify(save)),save);
    await page.locator('[data-fps-factory]').click();await page.locator('.v2-primary').click();await releaseMouse(page);
    const act=k=>page.locator('[data-do="'+k+'"]').filter({visible:true}).first().click();
    const at=k=>page.locator('[data-post="1"][data-object="'+k+'"]');
    const go=async()=>{await act('directions');await act('workpoint');await page.waitForTimeout(140);await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));};
    const touch=async(k,guide=false)=>{if(guide)await go();await at(k).click();await engageObject(page,k);};
    await touch('plate');await touch('stop');await touch('load',true);await touch('q1',true);
    await touch('rack',true);await touch('q1',true);await touch('valve',true);await touch('rack',true);
    await touch('valve',true);await touch('vent');await touch('gauge');await touch('plate',true);await touch('prover');
    await touch('door');await touch('vat');await touch('prover');await touch('part/Q4');
    for(const action of ['piece','piece','bin','spare','piece','piece'])await page.locator('[data-gesture="'+action+'"]').click();
    await act('close');await touch('door');await touch('valve',true);await touch('load',true);await touch('q1',true);await touch('q1');
    await touch('reset');await touch('test');await act('trial');
    await page.waitForFunction(()=>document.querySelector('[data-goal-line]').textContent.includes('Mission accomplie'),{},{timeout:65000});
    await act('directions');await act('guide-exit');await page.locator('[data-object=exit]').click();await act('finish');
    const rows=await page.evaluate(()=>JSON.parse(localStorage.getItem('tsmi:usine:classement:v2')));
    assert.equal(rows[0].closed,1);assert.ok(rows[0].points>0);
  }finally{await browser?.close();await server.close();}
});
