import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

test('Trousse · logements, prise en main, rangement et reprise au clavier ou au doigt',async t=>{
  const http=await serve('dist');
  t.after(()=>http.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for(const [width,height,touch] of [[1280,720,false],[390,844,true],[360,740,true],[844,390,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    page.setDefaultTimeout(7500);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route(http.url,r=>r.fulfill({contentType:'text/html',body:
      '<meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<link rel="stylesheet" href="./modules/hs-district.css"><article class="les"><div class="les-layer"></div></article>'}));
    const mount=async()=>{
      await page.goto(http.url);
      await page.evaluate(async()=>{
        const {openKit,placeTool}=await import('./modules/hs-toolkit.js');
        const {newGame,equipment,loadGame,saveGame}=await import('./modules/hs-state.js');
        const {intervention}=await import('./modules/hs-intervention.js');
        const s=loadGame()||newGame(),inv=equipment(s);
        if(!s.safety.loan){
          s.shift='active';s.facts.dressed=true;s.scene='walk';s.zone='plant';
          const noop=()=>{};
          intervention({s,inv,sound:noop,speak:noop,notify:noop,save:noop,work:noop}).use('jo');
          placeTool(s.safety,'left','balisage');
          placeTool(s.safety,'keys','ceinture');
        }
        const panel=openKit(document.querySelector('.les-layer'),{s,inv,save:()=>saveGame(s),close:()=>panel.destroy()});
        window.addEventListener('keydown',panel.key);
        window.state=s;
      });
      await page.waitForFunction(()=>document.querySelector('#hs-toolkit-style')?.sheet);
      await page.evaluate(()=>Promise.all(document.getAnimations().map(anim=>anim.finished.catch(()=>{}))));
    };
    await mount();
    const tools=page.locator('[data-kit-tool]');
    const slot=k=>page.locator('[data-kit-tool="'+k+'"]');
    const activate=key=>touch?slot(key).tap():slot(key).click();
    assert.equal(await tools.count(),12);
    const fits=await tools.evaluateAll(list=>list.every(node=>{
      const r=node.getBoundingClientRect();
      return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&r.height>=44;
    }));
    assert.ok(fits,'Les logements doivent rester accessibles à '+width+' px');
    assert.equal(await slot('keys').getAttribute('aria-disabled'),'true');
    const box=await slot('left').boundingBox(),pointer=touch?page.touchscreen:page.mouse;
    await pointer[touch?'tap':'click'](box.x+box.width/2,box.y+box.height/2);
    assert.equal(await page.evaluate(()=>state.safety.held),null);
    if(process.env.KIT_CAPTURES)await page.screenshot({path:'artifacts/kit-'+width+'.png'});
    if(touch)await activate('meter');
    else{
      await slot('tester').focus();await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
    }
    await page.locator('.tk-case').waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>state.safety.held),'meter');
    await mount();
    assert.equal(await slot('meter').getAttribute('aria-pressed'),'true');
    if(process.env.KIT_CAPTURES)await page.screenshot({path:'artifacts/kit-'+width+'-main.png'});
    await activate('meter');assert.equal(await page.evaluate(()=>state.safety.held),null);
    await activate('tester');assert.equal(await page.evaluate(()=>state.safety.held),'tester');
    assert.deepEqual(errors,[]);
    await page.close();
  }
});
