import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serve} from '../scripts/serve.mjs';
import {chromium} from 'playwright';

test('Poches · geste souris ou doigt, clavier, reprise et portage à deux mains',async t=>{
  const http=await serve('dist');
  t.after(()=>http.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for(const [width,height,touch] of [[1366,768,false],[390,844,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route(http.url,r=>r.fulfill({contentType:'text/html',body:
      '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./modules/hs-district.css"><article class="les"><div class="les-layer" data-panel="inventory"></div></article>'}));
    await page.goto(http.url);
    await page.evaluate(async()=>{
      const state=await import('./modules/hs-state.js');
      const {mountCargo}=await import('./modules/ac60-cargo-ui.js');
      const {acquirePhone}=await import('./modules/hs-personal.js');
      const s=state.newGame(),inv=state.equipment(s);
      acquirePhone(s,inv);
      for(const [id,title] of [['sandwich','Sandwich'],['soap','Savon'],['board','Carton double'],['soda','Limonade'],['tarp','Bâche'],['driver','Tournevis']])
        inv.add(id,id,'ceinture',title);
      const mount=()=>mountCargo(document.querySelector('.les-layer'),inv,{state:s,change:()=>state.saveGame(s)});
      Object.assign(window,{bag:{s,inv,state,mount}});
      mount();
    });
    await page.waitForFunction(()=>document.querySelector('#pockets-css')?.sheet);
    const cell=key=>page.locator('[data-pouch="'+key+'"]');
    const slot=key=>page.locator('[data-quick="'+key+'"]');
    const point=async element=>{
      const b=await element.boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    };
    const drag=async(source,target)=>{
      const a=await point(source),b=await point(target);
      if(touch){
        const session=await page.context().newCDPSession(page);
        const fire=(type,p)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
        await fire('touchStart',a);
        await fire('touchMove',{x:a.x+15,y:a.y+12});
        await fire('touchMove',b);
        await fire('touchEnd');
        await session.detach();
      }else{
        await page.mouse.move(a.x,a.y);
        await page.mouse.down();
        await page.mouse.move(b.x,b.y,{steps:8});
        await page.mouse.up();
      }
    };
    assert.equal(await page.locator('[data-cargo=phone]').count(),0);
    await drag(cell(1),slot(5));
    assert.equal(await slot(5).getAttribute('data-cargo'),'soap',String(width));
    assert.equal(await cell(1).getAttribute('data-cargo'),'','la ceinture a pris le savon');
    await drag(cell(2),cell(7));
    assert.equal(await cell(7).getAttribute('data-cargo'),'board');
    await cell(0).press('Enter');
    assert.equal(await cell(0).getAttribute('aria-pressed'),'true');
    assert.equal(await cell(0).evaluate(b=>b===document.activeElement),true);
    if(process.env.HS_HUD_CAPTURES)await page.screenshot({path:'artifacts/pockets-'+width+'.png'});
    await slot(2).press('Enter');
    assert.equal(await slot(2).getAttribute('data-cargo'),'sandwich');
    const result=await page.evaluate(()=>{
      const {state,s,mount}=bag;
      const copy=state.loadGame(),inv=state.equipment(copy);
      s.line.hands=['in/1/1','in/1/2'];s.safety={loan:true,kit:[{id:'P1',kind:'proof',ref:'Boîtier P1',place:'Trousse'}]};mount();
      return [inv.quick(5).id,inv.quick(2).id,inv.object('board').cell-8,inv.kit.items.filter(o=>o.id==='board').length];
    });
    assert.deepEqual(result,['soap','sandwich',7,1]);
    await cell(1).click();
    assert.equal(await page.getByText('Équiper',{exact:true}).count(),0);
    await page.locator('summary').click();
    assert.match(await page.locator('.pockets details').innerText(),/Boîtier P1/);
    assert.equal(await page.locator('[data-cargo=P1]').count(),0);
    assert.deepEqual(await page.evaluate(()=>bag.s.line.hands),['in/1/1','in/1/2']);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});
