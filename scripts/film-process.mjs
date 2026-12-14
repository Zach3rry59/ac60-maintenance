import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {serve} from './serve.mjs';
import {recipes} from '../dist/modules/hs-process-catalog.js';
import {canalKey} from '../dist/modules/hs-state.js';

const web=await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const viewport={width:1280,height:800};
await mkdir('artifacts',{recursive:true});
const ctx=await browser.newContext({viewport,recordVideo:{dir:'artifacts',size:viewport}});
const page=await ctx.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const press=selector=>page.locator(selector).filter({visible:true}).first().click();
const started=Date.now();
try{
  await page.goto(web.url+'?parcours=canal');
  for(const [index,r] of recipes.entries()){
    if(index)await press('[data-play-canal]');
    await page.waitForTimeout(430);
    await press('[data-choice="line-'+r.id+'"]');
    await page.waitForSelector('.pl-picks');
    await page.waitForTimeout(720);
    await press('[data-track]');
    const seen=new Set();
    for(let n=0;n<200;n++){
      const label=await page.locator('.pl-track strong').innerText();
      if(label.startsWith('Quai')||label.includes('Expédié'))break;
      for(const [i,stage] of r.stages.entries())if(label.endsWith(stage.name)&&!seen.has(i)){
        seen.add(i);
        await page.waitForTimeout(1350);
        await page.screenshot({path:'artifacts/'+r.id+'-P'+(i+1)+'.png'});
      }
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(1500);
    const f=await page.evaluate(key=>{
      const s=JSON.parse(localStorage.getItem(key));return s.line.flows[s.canal.production];
    },canalKey);
    assert.equal(f.id,r.id);
    assert.equal(seen.size,4,r.name);
    const lot=[...f.dock,...f.delivered].find(lot=>lot.ids.includes(1));
    assert.ok(lot&&!lot.bad,r.product);
    assert.equal(f.rejected,0);
    assert.deepEqual(errors,[]);
    console.log(((Date.now()-started)/1000).toFixed(1),r.name,lot.ids);
    await page.screenshot({path:'artifacts/'+r.id+'-quai.png'});
    if(index+1<recipes.length){
      await press('[data-line="exit-track"]');
      await page.keyboard.press('Escape');
      await press('[data-choice="leave"]');
    }
  }
}finally{
  await ctx.close();await page.video().saveAs('artifacts/fabrications.webm');
  await browser.close();await web.close();
}
