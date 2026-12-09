import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

for(const mobile of [false,true]){
  test(mobile?'Intervention tactile':'Intervention clavier et souris',async()=> {
    const site=await serve('dist');
    let browser;
    try{
      browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,locale:'fr-FR'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(process.env.CI ? 30000 : 7500);
      const hit=async selector=>{
        const el=page.locator(selector).filter({visible:true}).first();
        if(mobile)await el.tap();else await el.click();
      };
      const op=name=>hit('[data-op="'+name+'"]');
      const pin=i=>hit('[data-pin="'+i+'"] circle');
      const lead=i=>hit('[data-lead="'+i+'"] text');
      const control=id=>hit('[data-safety-action="'+id+'"]');
      const cabinet=()=>hit('[data-ms-station=armoire]');
      const binder=()=>mobile?hit('[data-fps-schema]'):page.keyboard.press('c');
      await page.goto(process.env.CHECK_URL||site.url);
      await hit('[data-fps-play]');await binder();await cabinet();
      assert.equal(await page.locator('.cb-picture [data-part]').count(),23);
      await hit('[data-part=KM3]');await pin(0);
      assert.match(await page.locator('.cb-work output').textContent(),/verrouillée/);
      await op('safe');
      for(const id of ['begin','stop','secure-load','separate','lock-electric','separate-air','lock-air','vent','check-air','identify','prove-before','vat','prove-after']){
        if(id.startsWith('lock-')){await control(id);await hit('[data-safety-object=rack]');}
        await control(id);
      }
      await hit('[data-fps-panel-close]');await binder();await cabinet();
      for(const [device,count] of [['KM3',10],['U3',2]]){
        await hit('[data-part="'+device+'"]');
        await lead(0);
        assert.match(await page.locator('.cb-work output').textContent(),/serré/);
        for(let i=0;i<count;i++){await pin(i);await lead(i);}
        await op('remove');await op('bin');await op('wrong');
        assert.match(await page.locator('.cb-work output').textContent(),/incompatible/);
        await op('spare');await op('mount');await op('check');
        assert.match(await page.locator('.cb-work output').textContent(),/refusé/);
        // An incorrect but tightened wire must still fail the check.
        await lead(0);await pin(1);await pin(1);await op('check');
        assert.match(await page.locator('.cb-work output').textContent(),/refusé/);
        await pin(1);await lead(0);
        for(let i=0;i<count;i++){await lead(i);await pin(i);await pin(i);}
        await op('check');
        if(device==='KM3'){
          await op('plan');assert.equal(await page.locator('[data-ms-folio]').inputValue(),'11');
          await cabinet();
        }
      }
      await op('safe');
      for(const id of ['clear','air-return','release-load','unlock','return'])await control(id);
      const state=await page.evaluate(()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('tsmi:mission:ac60-palette:v1:')&&!k.includes(':record')))));
      assert.equal(state.stage,'repare');assert.equal(state.safety.stage,'returned');
      assert.deepEqual(state.machine.hiddenFaultIds,[]);assert.deepEqual(errors,[]);
    }finally{await browser?.close();await site.close();}
  });
}
