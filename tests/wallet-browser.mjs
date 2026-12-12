// npm run build puis node --test tests/wallet-browser.mjs
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {serve} from '../scripts/serve.mjs';

let server, browser;
before(async () => {
  await mkdir('artifacts', {recursive: true});
  server = await serve('dist', Number(process.env.WALLET_PORT || 0));
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function openPage(t, width = 390, height = 844) {
  const page = await browser.newPage({viewport: {width, height}, hasTouch: true});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(4000);
  await page.goto(server.url + 'modules/hs-wallet.js');
  await page.setContent('<!doctype html><html lang="fr"><meta charset="utf-8"><body style="margin:0;background:#334844"><main></main></body></html>');
  return page;
}

async function bank(page, appoint) {
  await page.evaluate(async appoint => {
    const {createWallet, post} = await import('/modules/hs-wallet.js');
    const {mountBank} = await import('/modules/hs-bank.js');
    const load = () => JSON.parse(localStorage.getItem('partie'));
    window.state = load() || {
      day: 1, minute: 1019, contract: {rate: 3000, day: 1}, earned: true,
      wallet: createWallet(), basket: ['sandwich']
    };
    if (!load()) post(state, {kind: 'advance', amount: 2000, id: 'jo', label: 'Avance de Jo'});
    window.success = [];
    window.audio = [];
    window.unmount = mountBank(document.querySelector('main'), state, {
      save() {
        if (window.fail) return false;
        localStorage.setItem('partie', JSON.stringify(state));
        return true;
      },
      changed() { success.push(load().wallet); },
      close() { unmount(); },
      sound(kind) { audio.push(kind); },
      appoint
    });
  }, appoint);
}

const button = (page, name) => page.getByRole('button', {name, exact: true});

test('Banque · annulation, erreur, double validation, reprise et appoint sans toucher au panier', async t => {
  const page = await openPage(t);
  await bank(page);
  const tap = name => button(page, name).tap();
  const amount = page.getByRole('textbox');
  const validate = button(page, 'Valider');
  await tap('Déposer');
  for (const invalid of ['0', '1,002', '20,01', '-12', '1,2.3', 'e']) {
    await amount.fill(invalid);
    assert.ok(await validate.isDisabled());
  }
  await amount.fill('12,32');
  assert.match(await page.getByText(/^Après/).innerText(), /7,68 €.*12,32 €/);
  await tap('Annuler');
  assert.equal(await page.evaluate(() => success.length), 0);
  await tap('Déposer');
  await tap('Tout');
  await page.evaluate(() => window.fail = true);
  await tap('Valider');
  assert.match(await page.getByRole('status').innerText(), /Sauvegarde impossible/);
  assert.deepEqual(await page.evaluate(() => [success.length, state.wallet.cash, state.wallet.entries.length]), [0, 2000, 1]);
  await page.evaluate(() => window.fail = false);
  await validate.dblclick();
  assert.equal(await page.getByRole('status').innerText(), 'Votre dépôt a été avalé avec succès.');
  assert.deepEqual(await page.evaluate(() => [success.length, state.wallet.cash, state.wallet.bank, audio]), [1, 0, 2000, ['deposit']]);
  await page.reload();
  await page.setContent('<main></main>');
  await bank(page, 1200);
  await button(page, 'Retirer les 12,00 € manquants').dblclick();
  assert.deepEqual(await page.evaluate(() => [success.length, state.wallet.cash, state.wallet.bank, state.basket]), [1, 1200, 800, ['sandwich']]);
  await tap('Retirer');
  await amount.fill('0,05');
  await amount.press('Enter');
  assert.deepEqual(await page.evaluate(() => [success.length, state.wallet.cash, state.wallet.bank]), [2, 1205, 795]);
  await page.getByText('Opérations', {exact: true}).tap();
  assert.ok(await page.getByText(/Avance de Jo/).isVisible());
  assert.ok(await page.getByText(/À rendre à Jo · 20,00 €/).isVisible());
  assert.ok(await page.getByText(/Journée acquise · 30,00 €/).isVisible());
  await page.screenshot({path: 'artifacts/wallet-bank.png', fullPage: true});
  await tap('Retour');
  assert.equal(await page.getByRole('region').count(), 0);
});
