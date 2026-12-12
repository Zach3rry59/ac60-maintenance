// npm run build puis node --test tests/hs-parcel-browser.mjs
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {serve} from '../scripts/serve.mjs';

let server, browser;
before(async () => {
  await mkdir('artifacts', {recursive:true});
  server = await serve('dist');
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

for (const [width, height] of [[390,844],[844,390],[1366,768]]) {
  test('Commande · même carton après reprise, ouverture au doigt ou à la souris · ' + width, async t => {
    const mobile = width < 1000;
    const page = await browser.newPage({viewport:{width,height}, hasTouch:mobile});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    t.after(async () => { await page.close(); assert.deepEqual(errors, []); });
    page.setDefaultTimeout(7500);
    async function resume() {
      await page.goto(server.url + 'modules/hs-wallet.js');
      await page.setContent('<!doctype html><html lang="fr"><link rel="stylesheet" href="/modules/hs-district.css"><link rel="stylesheet" href="/modules/hs-parcel.css"><style>*{box-sizing:border-box}</style><body class="les" style="margin:0;background:#334844"><main class="les-layer"></main></body></html>');
      await page.evaluate(async () => {
        const {newGame, equipment} = await import('/modules/hs-state.js');
        const {post} = await import('/modules/hs-wallet.js');
        const shop = await import('/modules/hs-errands-state.js');
        const {openParcel} = await import('/modules/hs-parcel-view.js');
        const saved = localStorage.getItem('partie');
        const s = saved ? JSON.parse(saved) : newGame(), inv = equipment(s);
        const save = () => localStorage.setItem('partie',JSON.stringify(s));
        if (!saved) {
          post(s,{id:'pay',kind:'wage',amount:1500});
          for (const kind of ['soap','sandwich','soda','board','beer','soap','soda']) shop.selectItem(inv,'momo',kind);
          shop.checkout(s,inv,'momo');
          save();
        }
        openParcel(document.querySelector('main'),{s,inv,save,done:save});
      });
      await page.waitForSelector('.hp-goods');
      await page.waitForTimeout(540);
    }
    const hit = selector => mobile ? page.locator(selector).first().tap() : page.locator(selector).first().click();
    const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('partie')).equipment.kit.items);
    const shot = name => page.screenshot({path:'artifacts/parcel-' + width + '-' + name + '.jpg',quality:90});
    await resume();
    await shot('open');
    assert.equal(await page.locator('[data-article]').count(), 6);
    await hit('[aria-label="Couche suivante"]');
    assert.equal(await page.locator('[data-article]').count(), 1);
    await hit('[aria-label="Couche précédente"]');
    await hit('[data-article=beer]');
    assert.equal(await page.locator('footer strong').textContent(), 'Bière pour Jo');
    await hit('[data-unpack=ceinture]');
    assert.equal((await snapshot()).find(o => o.kind === 'beer').place,'ceinture');
    await hit('[data-close-parcel]');
    await page.waitForSelector('.hp-parcel',{state:'detached'});
    await resume();
    assert.equal(await page.locator('[data-article=beer]').count(),0);
    if (width === 390) {
      const session = await page.context().newCDPSession(page);
      const center = async selector => {
        const {x,y,width,height} = await page.locator(selector).boundingBox();
        return {x:x+width/2,y:y+height/2};
      };
      const a = await center('[data-article=sandwich]'), b = await center('[data-unpack=main]');
      const touch = (type,...touchPoints) => session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await touch('touchStart',a);
      await touch('touchMove',{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
      await touch('touchMove',b);
      await touch('touchEnd');
      await session.detach();
    } else if (mobile) {
      await hit('[data-article=sandwich]');
      await hit('[data-unpack=main]');
    } else {
      await page.locator('[data-article=sandwich]').dragTo(page.locator('[data-unpack=main]'));
    }
    await page.waitForSelector('.hp-parcel',{state:'detached'});
    const items = await snapshot(), order = items.find(o => o.kind === 'order');
    assert.equal(items.find(o => o.place === 'main').kind,'sandwich');
    assert.equal(order.place, 'ceinture');
    assert.equal(items.filter(o => o.place === 'carton/' + order.id).length,5);

    await page.evaluate(async () => {
      const {equipment,signContract,clockIn} = await import('/modules/hs-state.js');
      const {attachBadge} = await import('/modules/hs-personal.js');
      const shop = await import('/modules/hs-errands-state.js');
      const s = JSON.parse(localStorage.getItem('partie')), inv = equipment(s);
      s.scene = 'walk';
      signContract(s,inv);
      attachBadge(s,inv);
      clockIn(s,inv);
      shop.stockErrands(s,inv);
      s.facts.closet = true;
      s.jobs.jo = 'offered';
      shop.acceptJo(s);
      shop.collectParcel(s,inv);
      localStorage.setItem('partie',JSON.stringify(s));
    });
    await resume();
    assert.equal(await page.locator('[data-article=beer]').count(),2);
    assert.equal(await page.locator('[data-unpack]').count(),0);
    await hit('[data-article=smokes]');
    assert.equal(await page.locator('footer strong').textContent(),'Paquet de cigarettes');
    await page.waitForTimeout(180);
    await shot('jo');
    await hit('[data-close-parcel]');
    await page.waitForSelector('.hp-parcel',{state:'detached'});
    assert.equal((await snapshot()).filter(o => o.place === 'carton/parcel').length,3);
  });
}
