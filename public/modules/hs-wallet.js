// Les sommes du jeu sont des centimes entiers, y compris dans la sauvegarde.
export function euro(cents) {
  const n = Math.abs(cents);
  return `${cents < 0 ? '−' : ''}${Math.floor(n / 100)},${String(n % 100).padStart(2, '0')} €`;
}

export function parseCents(input) {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  const match = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(String(input).trim());
  if (!match) return null;
  const cents = Number(match[1] + (match[2] || '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function createWallet() {
  return {cash: 0, bank: 0, entries: []};
}

// Une écriture unique porte les deux côtés d'un transfert et les soldes obtenus.
const movements = new Map([
  //             poche, banque, dette envers Jo, poste du bilan, signe
  ['deposit',    [-1,  1,  0]],
  ['withdraw',   [ 1, -1,  0]],
  ['advance',    [ 1,  0,  1, 'advance',   1]],
  ['parcel',     [-1,  0, -1, 'parcel',    1]],
  ['return',     [-1,  0, -1, 'returned',  1]],
  ['gift',       [ 0,  0, -1, 'gift',      1]],
  ['wage',       [ 1,  0,  0, 'wage',      1]],
  ['bonus',      [ 1,  0,  0, 'bonus',     1]],
  ['recycle',    [ 1,  0,  0, 'recycle',   1]],
  ['purchase',   [-1,  0,  0, 'purchases', 1]],
  ['refund',     [ 1,  0,  0, 'purchases',-1]],
]);

const uniqueErrands = new Set(['advance', 'parcel']);
const balance = value => Number.isSafeInteger(value) && value >= 0;

export function dueJo(state) {
  return state.wallet.entries.reduce((due, {kind, amount}) =>
    due + movements.get(kind)[2] * amount, 0);
}

// L'appelant associe l'id au geste (enveloppe datée, ticket, remise de pièces…)
// puis sauvegarde l'objet remis et le portefeuille ensemble, seulement si true.
export function post(state, operation) {
  const {id, kind, amount, label} = operation || {};
  const {wallet, day, minute} = state;
  const movement = movements.get(kind);
  if (!movement || typeof id !== 'string' || !id.trim() ||
      !Number.isSafeInteger(amount) || amount <= 0 ||
      !Number.isSafeInteger(day) || day < 1 || !Number.isFinite(minute) || minute < 0 ||
      !balance(wallet.cash) || !balance(wallet.bank)) return false;
  if (wallet.entries.some(e => e.id === id || (uniqueErrands.has(kind) && e.kind === kind))) return false;

  if (kind === 'bonus' && wallet.entries.some(e => e.kind === kind && e.day === day)) return false;
  const [pocket, account, debt] = movement;
  const cash = wallet.cash + pocket * amount;
  const bank = wallet.bank + account * amount;
  if (!balance(cash) || !balance(bank) || !balance(cash + bank)) return false;
  if (debt < 0 && amount > dueJo(state)) return false;
  if (kind === 'refund') {
    const refundable = wallet.entries.reduce((sum, e) =>
      sum + (e.kind === 'purchase' ? e.amount : e.kind === 'refund' ? -e.amount : 0), 0);
    if (amount > refundable) return false;
  }

  wallet.entries.push({id, day, minute, kind, amount, label: label || kind, cash, bank});
  wallet.cash = cash;
  wallet.bank = bank;
  return true;
}

// Flux du jour et situation au soir de ce jour. Relire le bilan ne verse rien.
export function summary(state, day = state.day) {
  const result = {
    wage: 0, bonus: 0, recycle: 0, purchases: 0, advance: 0, parcel: 0,
    returned: 0, gift: 0, cash: 0, bank: 0, due: 0,
  };
  for (const entry of state.wallet.entries) {
    if (entry.day > day) continue;
    const [, , debt, category, sign] = movements.get(entry.kind);
    result.cash = entry.cash;
    result.bank = entry.bank;
    result.due += entry.amount * debt;
    if (entry.day === day && category) result[category] += entry.amount * sign;
  }
  return result;
}
