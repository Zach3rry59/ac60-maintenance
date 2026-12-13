import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

test('Dossiers de poste · références, liaisons locales, pointage et retour au même folio',async t=>{
  const http=await serve('dist');
  t.after(()=>http.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(http.url,r=>r.fulfill({contentType:'text/html',body:
    '<meta charset="utf-8"><link rel="stylesheet" href="./modules/hs-district.css"><main></main>'}));
  await page.goto(http.url);
  await page.evaluate(async()=>{
    const {openReader}=await import('./modules/hs-reader.js');
    const {newGame,equipment}=await import('./modules/hs-state.js');
    const {selectBook}=await import('./modules/hs-quai.js');
    const s=newGame(),inv=equipment(s);
    inv.hold(inv.at('rackA'));inv.hold(inv.at('rackB'));inv.stow();
    window.readerTest={s,inv,open(id){
      const book=selectBook(inv,id);
      openReader(document.querySelector('main'),{s,inv,book,save(){},done:target=>this.target=target});
    }};
    readerTest.open('startA');
  });
  const q=sel=>page.locator(sel);
  async function register(station){
    const folio=await q('[data-page]').inputValue();
    const [popup]=await Promise.all([
      page.waitForEvent('popup'),
      q('.hr-tools a').click()
    ]);
    popup.on('pageerror',e=>errors.push(e.message));
    await popup.locator('[data-bay="'+station+'"][aria-pressed=true]').waitFor();
    assert.equal(await popup.locator('[data-unit]').count(),27);
    for(const [facet,n] of [['control',12],['parts',5],['leads',3],['partial',9],['all',27]]){
      await popup.locator('#facet').selectOption(facet);
      assert.equal(await popup.locator('[data-unit]').count(),n);
    }
    assert.equal(await popup.locator('#links details').count(),station==='A'?0:3);
    const unit=popup.locator('[data-unit="'+station+'/KA1"]');
    await unit.locator('summary').click();
    await unit.locator('tbody').waitFor();
    assert.equal(await unit.locator('tbody tr').count(),18);
    assert.equal(await unit.locator('tbody strong').count(),18);
    await popup.close();
    assert.equal(await q('[data-page]').inputValue(),folio);
  }
  const before=await page.evaluate(()=>JSON.stringify(readerTest.s.line));
  assert.equal(await q('[data-page] option').count(),17);
  await register('A');
  await q('[data-close]').click();
  await page.evaluate(()=>readerTest.open('sensor'));
  assert.match(await q('.les-read header strong').innerText(),/Dossier B/);
  assert.equal(await q('[data-page] optgroup').first().locator('option').count(),17);
  await page.getByRole('button',{name:'Adaptation B'}).click();
  assert.equal(await page.evaluate(()=>readerTest.inv.object('document/2').reading.pages[18].seenDay),1);
  assert.match(await q('.hr-dock').innerText(),/Pancarte/);
  await register('B');
  await q('[data-component=beam]').click();
  await q('[data-wire="0"]').click();
  assert.equal(await q('[data-component=cell]').getAttribute('aria-pressed'),'true');
  await q('[data-locate=sensor]').click();
  assert.equal(await page.evaluate(()=>readerTest.target),'sensor');
  await page.evaluate(()=>readerTest.open('sensor'));
  assert.equal(await q('[data-page]').inputValue(),'18');
  assert.equal(await q('[data-wire="0"]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>JSON.stringify(readerTest.s.line)),before);
  await page.evaluate(()=>{readerTest.inv.hold(readerTest.inv.at('beam'));readerTest.s.line.quaFault='link';});
  await page.waitForFunction(()=>document.querySelector('[data-component=cell]').textContent.includes('Éteint'));
  assert.match(await q('[data-component=input]').innerText(),/Présence/);
  assert.match(await q('[data-component=beam]').innerText(),/Libre/);
  for(const [width,height] of [[1280,800],[360,800],[844,390]]){
    await page.setViewportSize({width,height});
    for(const n of [18,19,20]){
      await q('[data-page]').selectOption(String(n));
      assert.equal(await q('.hr-tools').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'outils · '+width);
      assert.ok(await q('[data-page]').evaluate(el=>el.clientWidth>=110),'sélecteur de folio · '+width);
      assert.equal(await q('article').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'folio '+n+' · '+width);
      if(process.env.HS_DOSSIER_CAPTURES)await page.screenshot({path:'artifacts/dossier-'+n+'-'+width+'.png'});
    }
  }
  await q('[data-page]').selectOption('2');
  await q('[data-ac60-native-folio="2"]').waitFor();
  await q('[data-close]').click();
  assert.deepEqual(errors,[]);
});
