import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const server=await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
const errors=[];
await mkdir('artifacts',{recursive:true});
try{
  for(const mobile of [false,true]){
    const viewport=mobile?{width:844,height:390}:{width:1280,height:720};
    const page=await browser.newPage({viewport,locale:'fr-FR',hasTouch:mobile,isMobile:mobile});
    page.setDefaultTimeout(40000);
    page.on('pageerror',err=>{if(errors.length>2)return;errors.push(err.message);console.log('ERREUR',err.stack);});
    const hit=async t=>{const el=page.locator(t);if(mobile)await el.tap();else await el.click();};
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers:libre']));
    const shot=async n=>page.screenshot({path:'artifacts/magasin-'+(mobile?'mobile-':'pc-')+n+'.jpg',quality:90});
    await page.goto(server.url);
    await hit('[data-play-free]');
    await hit('[data-choice="calls"]');
    await hit('[data-choice="call-2"]');
    await page.locator('[data-help]').waitFor();
    await page.waitForFunction(()=>localStorage['ac60:usine:v1:formation:les-ateliers:libre']);
    const s=await saved();assert.equal(s.line.call.n,2);
    console.log('Appel lancé',mobile,s.pose);
    await page.addInitScript(()=>{
      const k='ac60:usine:v1:formation:les-ateliers:libre';
      if(!localStorage[k])return;
      const data=JSON.parse(localStorage[k]);
      data.pose={x:5.82,y:1.62,z:2.86,yaw:Math.PI,pitch:-.23};
      localStorage[k]=JSON.stringify(data);
    });
    await page.reload();
    await hit('[data-play-free]');
    await hit('[data-choice="resume-free"]');
    await page.locator('[data-help]').waitFor();
    await page.waitForTimeout(1000);
    await shot('ferme');
    console.log('Pose', (await saved()).pose,await page.locator('.hh-use span').textContent());
    if(mobile)await hit('.hh-use');else await page.keyboard.press('e');
    await page.waitForTimeout(1200);
    await shot('ouvert');
    const spare=n=>'[data-cab="spare/'+n+'"]';
    for (const n of [0,2,4,5,1,3]){
      console.log(n, await page.locator(spare(n)).boundingBox());
      await hit(spare(n));
      await page.locator(spare(n)).waitFor({state:'hidden'});
      const o=(await saved()).equipment.kit.items.find(o=>o.place==='main');
      console.log('En main',o?.ref);
      assert.equal(o?.id,['magasin/secours','magasin/reserve','magasin/KM3','magasin/KM4','magasin/power','magasin/2A'][n]);
    }
    await shot('vide');await page.close();
  }
}finally{await browser.close();await server.close();}
assert.deepEqual(errors,[]);
