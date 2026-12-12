// npm run build puis node --test tests/hs-errands-browser.mjs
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
  test('Courses · reprise, mensonge et preuve · ' + width, async t => {
    const mobile = width < 1000;
    const page = await browser.newPage({viewport:{width,height}, hasTouch:mobile});
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    t.after(async () => {
      await page.close();
      assert.deepEqual(errors, []);
    });
    page.setDefaultTimeout(12000);
    async function resume() {
      await page.goto(server.url + 'modules/hs-wallet.js');
      await page.setContent('<!doctype html><html lang="fr"><link rel="stylesheet" href="/modules/hs-errands.css"><body class="les" style="margin:0;background:#334844"><main class="les-layer" style="display:grid;place-content:stretch;align-items:center;height:100dvh"></main></body></html>');
      await page.evaluate(async () => {
        const {newGame, equipment, signContract, clockIn} = await import('/modules/hs-state.js');
        const {openErrand, stockErrands} = await import('/modules/hs-errands.js');
        const saved = localStorage.getItem('partie');
        const s = window.s = saved ? JSON.parse(saved) : newGame();
        const inv = equipment(s);
        stockErrands(s, inv);
        if (!saved) {
          s.scene = 'walk';
          signContract(s, inv);
          const {attachBadge} = await import('/modules/hs-personal.js');
          attachBadge(s, inv);
          if (!clockIn(s, inv)) throw Error('Pointage impossible.');
          s.line.passed = 1;
        }
        const save = () => localStorage.setItem('partie',JSON.stringify(s));
        window.visit = id => openErrand(document.querySelector('main'), {s, inv, id, save, done:save});
      });
    }
    const visit = id => page.evaluate(key => window.visit(key), id);
    async function tap(...labels) {
      for (const name of labels) {
        const button = page.getByRole('button',{name}).first();
        assert.ok(await button.count(), name + ' · ' + await page.locator('main').innerText());
        if (mobile) await button.tap();
        else await button.click();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.hs-errand')].every(node => node.scrollWidth <= node.clientWidth + 2)),name);
      }
    }
    const screen = tag => page.screenshot({path:'artifacts/errands-' + width + '-' + tag + '.png'});
    await resume();
    await visit('jo');
    const jo = await page.locator('.hs-errand').boundingBox();
    if (width > 780) assert.ok(jo.x > width/2, 'Jo visible au centre');
    else assert.ok(jo.y > height*.4, 'Portrait au-dessus du dialogue');
    await tap('Fermer');
    await visit('parcel');
    const relay = await page.locator('.hs-errand').boundingBox();
    if (width > 780) assert.ok(relay.x + relay.width < width/2, 'Dédé visible à droite du paquet');
    assert.match(await page.locator('main').innerText(),/accord à Jo/);
    await tap('Fermer');
    await visit('cupboard');
    assert.equal(await page.evaluate(() => s.facts.closet),true);
    await tap('Fermer');
    await visit('jo');
    await tap('Prendre le billet','Fermer');
    await visit('bernard');
    await tap('J’y passe','Fermer');
    await visit('momo');
    await tap('Prendre le sac','Les astuces','Garder la fiche','Voir le rayon');
    await screen('rayon');
    await tap('Sandwich','Retourner','Déposer au comptoir','Caisse','Payer','Manger','Fermer');
    await visit('dede');
    await tap('Comment lire','Retour','Je viens de la part');
    await screen('relais');
    await tap('Payer 12');
    await resume();
    await visit('jo');
    await tap('Remettre le colis','Choisir la somme','Rendre en espèces','Mentir');
    assert.equal(await page.evaluate(() => s.facts.joPrice), 1350);
    await screen('mensonge');
    await tap('Montrer le vrai ticket','Maintenir ma version','Regarder Jo','Continuer','Prendre · Carton','Fermer');
    await visit('bernard');
    await tap('Donner le sac');
    assert.deepEqual(await page.evaluate(() => [s.wallet.cash,s.facts.joStory,s.jobs.bernard]), [200,'insist','done']);
  });
}

test('Espèces · téléphone absent, appoint, double clic sur un remboursement partiel', async t => {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  t.after(() => page.close());
  await page.goto(server.url + 'modules/hs-wallet.js');
  await page.setContent('<!doctype html><html lang="fr"><link rel="stylesheet" href="/modules/hs-errands.css"><main></main></html>');
  await page.evaluate(async () => {
    const {newGame, equipment, signContract, clockIn} = await import('/modules/hs-state.js');
    const {openErrand, stockErrands} = await import('/modules/hs-errands.js');
    const {post} = await import('/modules/hs-wallet.js');
    const {acceptJo} = await import('/modules/hs-errands-state.js');
    const s = window.s = newGame();
    const inv = window.inv = equipment(s);
    stockErrands(s, inv);
    s.scene = 'walk';
    signContract(s, inv);
    const {attachBadge} = await import('/modules/hs-personal.js');
    attachBadge(s, inv);
    if (!clockIn(s, inv)) throw Error('Pointage impossible.');
    s.facts.closet = true;
    s.jobs.jo = 'offered';
    if (!acceptJo(s) || !post(s,{id:'bank',kind:'deposit',amount:2000})) throw Error('Dépôt impossible.');
    const save = () => localStorage.setItem('partie',JSON.stringify(s));
    window.visit = id => openErrand(document.querySelector('main'), {s, inv, id, save, done:save});
  });
  const button = name => page.getByRole('button',{name}).first();
  const click = async (...labels) => {
    for (const name of labels) await button(name).click();
  };
  await page.evaluate(() => visit('dede'));
  await click('Je viens de la part');
  assert.equal(await button('Faire l’appoint').count(),0);
  await click('Retour');
  await page.evaluate(async () => {
    const {acquirePhone} = await import('/modules/hs-personal.js');
    acquirePhone(s,inv);
  });
  await click('Je viens de la part','Faire l’appoint','Retirer les 12,00 € manquants','Retour','Payer 12 €');
  assert.deepEqual(await page.evaluate(() => [s.wallet.cash,s.wallet.bank]),[0,800]);
  await page.evaluate(() => visit('jo'));
  await click('Remettre le colis','Choisir la somme','Faire l’appoint','Retirer les 8,00 € manquants','Retour','Retour');
  await button('Rendre 3,00 €').dblclick();
  assert.deepEqual(await page.evaluate(() => [s.wallet.cash,s.wallet.bank,s.wallet.entries.filter(e => e.kind === 'return').length]),[500,0,1]);
});
