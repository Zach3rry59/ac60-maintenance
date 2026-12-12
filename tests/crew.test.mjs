import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {releaseMouse} from '../scripts/shift-controls.mjs';

test('Sur le plan du quart, rejoindre les collègues puis chercher et ranger une cartouche',async()=>{
  const site=await serve('dist');
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1080,height:690}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(process.env.CI?90000:30000);
    const click=key=>page.locator(key).filter({visible:true}).first().click();
    const visit=async zone=>{
      await click('[data-do=directions]');
      await click('[data-do=guide-'+zone+']');
    };
    const hear=async names=>{
      const speaker=page.locator('.break-talk:visible b').filter({hasText:names});
      await speaker.waitFor();
      return speaker.innerText();
    };
    await page.goto(site.url+'?parcours=voisine');
    await click('.v2-primary');await releaseMouse(page);
    await visit('coffee');
    // Listen through the normal player UI, with whatever interruption the OT causes.
    const first=await hear(/René|Fatou/i);
    const next=await hear(/René/i.test(first)?/Fatou/i:/René/i);
    assert.notEqual(first,next);
    await visit('yard');await hear(/Pascal/i);
    await visit('store');await click('[data-object="stock/0"]');
    await page.locator('.ac-carry').waitFor();
    await page.keyboard.press('p');
    await page.locator('.ac-carry').waitFor({state:'hidden'});
    assert.equal(await page.locator('.break-talk:visible').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await site.close();}
});
