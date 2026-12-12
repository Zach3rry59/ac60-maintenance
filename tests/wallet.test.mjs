import test from 'node:test';
import assert from 'node:assert/strict';
import {createWallet, dueJo, euro, parseCents, post, summary} from '../public/modules/hs-wallet.js';

const fresh = () => ({day: 1, minute: 440, wallet: createWallet()});
const reload = state => JSON.parse(JSON.stringify(state));
function pay(state, kind, amount, id = kind) {
  const operation = {kind, amount, id, label: 'Ticket ' + id};
  assert.equal(post(state, operation), true, id);
  const resumed = reload(state);
  assert.equal(post(resumed, operation), false, 'Doublon après reprise · ' + id);
  assert.deepEqual(resumed, state);
}
function refuses(state, kind, amount, id = kind) {
  const before = reload(state);
  assert.equal(post(state, {kind, amount, id}), false);
  assert.deepEqual(state, before);
}
function check(state, cash, bank, due) {
  assert.deepEqual([state.wallet.cash, state.wallet.bank, dueJo(state)], [cash, bank, due]);
  const s = summary(state);
  assert.deepEqual([s.cash, s.bank, s.due], [cash, bank, due]);
}

test('Montant libre au centime près, sans arrondi et sans notation scientifique', () => {
  for (const [text, cents] of [[' 0,01 ', 1], ['2.5', 250], ['009', 900], ['8,10', 810], [2, 200]]) {
    assert.equal(parseCents(text), cents);
  }
  for (const invalid of ['', ' ', '1,', '0', '-1', '+3', '1,005', '1.000', '1e2', '1 2', '5 €',
    '0x10', '90071992547409.92', undefined, null, [], {}, Infinity, NaN]) {
    assert.equal(parseCents(invalid), null);
  }
  assert.equal(euro(0), '0,00 €');
  assert.equal(euro(-5), '−0,05 €');
  assert.equal(euro(800), '8,00 €');
  assert.equal(euro(750), '7,50 €');
});

test('Les refus sont atomiques et ne consomment jamais un identifiant', () => {
  const s = fresh();
  assert.deepEqual(s.wallet, {cash: 0, bank: 0, entries: []});
  for (const amount of [0, -1, 0.1, '1', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    refuses(s, 'advance', amount);
  }
  for (const id of ['', ' ', 1, null]) refuses(s, 'advance', 1, id);
  for (const kind of ['deposit', 'withdraw', 'parcel', 'return', 'gift', 'purchase', 'refund', 'lie', 'constructor']) {
    refuses(s, kind, 1);
  }
  pay(s, 'advance', 2000);
  refuses(s, 'bonus', 300, 'advance');
  refuses(s, 'advance', 2000, 'autre billet');
  refuses(s, 'deposit', 2001);
  refuses(s, 'gift', 2001);
  refuses(s, 'recycle', Number.MAX_SAFE_INTEGER);
  check(s, 2000, 0, 2000);
});

test('Déposer le billet, retirer à la caisse et reprendre après le débit du colis', () => {
  let s = fresh();
  pay(s, 'advance', 2000);
  pay(s, 'deposit', 2000);
  check(s, 0, 2000, 2000);
  refuses(s, 'parcel', 1200);
  refuses(s, 'withdraw', 2001);
  pay(s, 'withdraw', 1200);
  s.minute = 1019;
  pay(s, 'parcel', 1200);
  s = reload(s);
  check(s, 0, 800, 800);
  assert.deepEqual(s.wallet.entries.at(-1), {
    id: 'parcel', day: 1, minute: 1019, kind: 'parcel', amount: 1200, label: 'Ticket parcel', cash: 0, bank: 800
  });
  refuses(s, 'return', 800);
  pay(s, 'withdraw', 800, 'appoint Jo');
  refuses(s, 'parcel', 100, 'deuxième retrait');
  pay(s, 'return', 800);
  check(s, 0, 0, 0);
});

test('Le mensonge ne change rien aux comptes, le cadeau de Jo réduit uniquement la dette', () => {
  const s = fresh();
  pay(s, 'advance', 2000);
  pay(s, 'parcel', 1200);
  pay(s, 'return', 300);
  s.story = '17 €';
  check(reload(s), 500, 0, 500);
  refuses(s, 'return', 501);
  pay(s, 'gift', 200);
  check(s, 500, 0, 300);
  refuses(s, 'gift', 500, 'encore');
  pay(s, 'return', 300, 'solde');
  check(s, 200, 0, 0);
  assert.equal(summary(s).returned, 600);
  assert.equal(summary(s).gift, 200);
});

test('Nuit avec le colis payé et le ticket du sandwich, puis appoint de 5 €', () => {
  let s = fresh();
  pay(s, 'advance', 2000);
  pay(s, 'purchase', 500, 'sandwich');
  pay(s, 'parcel', 1200);
  check(s, 300, 0, 800);
  pay(s, 'wage', 3000, 'contrat-004-J1');
  pay(s, 'deposit', 3000);
  const evening = summary(s);
  s = reload(s);
  s.day++;
  check(s, 300, 3000, 800);
  refuses(s, 'wage', 3000, 'contrat-004-J1');
  pay(s, 'withdraw', 500);
  pay(s, 'return', 800);
  check(s, 0, 2500, 0);
  assert.equal(summary(s).wage, 0);
  assert.equal(summary(s).purchases, 0);
  pay(s, 'wage', 3000, 'contrat-004-J2');
  check(s, 3000, 2500, 0);
  assert.deepEqual(summary(s, 1), evening);
});

test('Retour marchand et opérations au centime après une course différée', () => {
  let s = fresh();
  pay(s, 'advance', 2000);
  pay(s, 'purchase', 500, 'sandwich');
  pay(s, 'purchase', 500, 'autre');
  refuses(s, 'parcel', 1200);
  s = reload(s);
  s.day++;
  check(s, 1000, 0, 2000);
  pay(s, 'refund', 500, 'retour-autre');
  refuses(s, 'refund', 501, 'surplus');
  pay(s, 'parcel', 1200);
  pay(s, 'deposit', 299);
  pay(s, 'return', 1);
  check(s, 0, 299, 799);
  pay(s, 'withdraw', 299);
  pay(s, 'return', 299, 'appoint');
  check(s, 0, 0, 500);
  assert.equal(summary(s).purchases, -500);
  assert.equal(summary(s, 1).purchases, 1000);
  pay(s, 'gift', 500);
  check(s, 0, 0, 0);
});

test('Bilan à 7,50 € sans double compte ni crédit automatique à la réouverture', () => {
  const s = fresh();
  s.envelopes = [{day: 1, amount: 3000, collected: false}];
  s.unclaimed = 50;
  check(s, 0, 0, 0);
  pay(s, 'advance', 2000);
  pay(s, 'parcel', 1200);
  pay(s, 'return', 800);
  pay(s, 'bonus', 300);
  refuses(s, 'bonus', 300, 'deuxième bouteille');
  pay(s, 'wage', 3000);
  pay(s, 'recycle', 50);
  pay(s, 'purchase', 2400, 'bâche');
  pay(s, 'purchase', 200, 'savon');
  check(s, 750, 0, 0);
  pay(s, 'deposit', 500);
  const before = reload(s);
  const expected = {
    wage: 3000, bonus: 300, recycle: 50, purchases: 2600, advance: 2000, parcel: 1200,
    returned: 800, gift: 0, cash: 250, bank: 500, due: 0,
  };
  assert.deepEqual(summary(s), expected);
  assert.deepEqual(summary(reload(s)), expected);
  assert.deepEqual(before, s);
});
