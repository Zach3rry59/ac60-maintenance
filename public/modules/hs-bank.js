import {paySummary, rate, premium} from './hs-pay.js';
import {dueJo, euro, parseCents, post} from './hs-wallet.js';

const styles = `
.hs-bank{box-sizing:border-box;padding:.75em;background:#172d2c;color:#fff4d8;
  font:500 1rem/1.35 system-ui;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;isolation:isolate}
.hs-bank *{box-sizing:border-box}
.hs-bank [hidden]{display:none}
.hs-bank .hb-row{display:flex;align-items:center;gap:.45em;justify-content:space-between}
.hs-bank .hb-row>*{min-width:0}
.hs-bank .hb-pair>*{flex:1}
.hs-bank button,.hs-bank input{min-height:44px;font:inherit;border:1px solid #82a6a0;
  border-radius:6px;padding:.4em .6em;margin:0;color:#fffae7;background:#274847}
.hs-bank button{font-weight:700;cursor:pointer;touch-action:manipulation}
.hs-bank button:hover,.hs-bank button[aria-pressed=true]{background:#9df2c9;color:#102926}
.hs-bank button:disabled{background:#324341;color:#c0cec7;cursor:default;border-color:transparent}
.hs-bank :focus-visible{outline:3px solid #ffd478;outline-offset:2px}
.hs-bank .hb-balances{padding:.75em 0;position:relative}
.hs-bank .hb-balances strong{display:block;color:#9df2c9;font:700 1.24em/1.35 ui-monospace,monospace}
.hs-bank .hb-slip{margin-top:.65em;padding:.6em;border-block:1px dashed #93876b;
  background:#fff1cf;color:#253433;font-size:.94em}
.hs-bank .hb-slip b{display:block}
.hs-bank .hb-preview,.hs-bank form,.hs-bank .hb-op{margin:.5em 0}
.hs-bank .hb-preview:empty{margin:0}
.hs-bank input{flex:1;width:5em;background:#fffaeb;color:#172d2c;user-select:text}
.hs-bank .hb-validate:not(:disabled),.hs-bank .hb-topup{background:#ffd478;color:#192725}
.hs-bank .hb-topup{width:100%;margin-bottom:.5em}
.hs-bank summary{padding:.75em 0;cursor:pointer;font-weight:700}
.hs-bank .hb-op{border-top:1px dashed #628782;padding-top:.45em;font-size:.94em}
.hs-bank .hb-op small{display:block;color:#b9d9cf}
.hs-bank .hb-slot{position:absolute;inset:auto 0 0 0;height:100%;overflow:hidden;pointer-events:none}
.hs-bank .hb-slot i{position:absolute;top:10%;left:50%;width:32%;height:78%;text-align:center;
  font:bold italic 1.3em/1.85 Georgia;color:#204e42;background:repeating-linear-gradient(45deg,#a1caa8,#d4e6b5 3px);
  border:3px double #427859;box-shadow:0 3px 6px #0008;opacity:0}
@keyframes hb-swallow{0%{opacity:0;transform:translate(-145%,30%) rotate(-12deg)}
  30%{opacity:1}72%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(120%,-10%) scale(.6)}}
@media (prefers-reduced-motion:no-preference){
 .hs-bank .hb-slot i{animation:hb-swallow .52s ease-in both}
 .hs-bank .hb-slot i.hb-out{animation-direction:reverse}
}`;

function joRecord(state) {
  const {entries} = state.wallet;
  const advance = entries.find(e => e.kind === 'advance');
  if (!advance) return '';
  const parcel = entries.find(e => e.kind === 'parcel');
  const price = parcel?.amount ?? 1200;
  return `Avance reçue ${euro(advance.amount)} · Relais ${parcel ? 'réglé' : 'à régler'} ${euro(price)} · ` +
    `Monnaie prévue ${euro(advance.amount - price)}`;
}

function contractRecord(state) {
  const {contract, day, envelopes = []} = state;
  if (!contract) return '';
  const tariff = contract.rate === rate ? euro(rate) + ' par journée travaillée + ' +
    euro(premium) + ' par petite palette expédiée' : euro(contract.rate) + ' par journée travaillée';
  const lines = ['Signé J' + contract.day + ' · ' + tariff];
  const pay = paySummary({...state, envelopes});
  if (pay.total && !envelopes.some(e => e.day === day)) {
    lines.push('Journée acquise · ' + euro(pay.total) + ' à retirer à la sortie');
    if (pay.bonus) lines.push('Dont ' + euro(pay.bonus) + ' pour ' + pay.count + ' petites expédiées');
  }
  for (const e of envelopes) {
    lines.push('J' + e.day + ' · ' + euro(e.amount) + (e.collected ? ' retirés J' + e.paidOn : ' à retirer'));
  }
  return lines.join('\n');
}

function receipt(entry) {
  const {day, minute, kind, amount, label, cash, bank} = entry;
  const row = document.createElement('div');
  row.className = 'hb-op';
  const sign = kind === 'gift' ? 'dette réduite de ' :
    ['purchase', 'parcel', 'return', 'deposit'].includes(kind) ? '−' : '+';
  row.textContent = `${label} · ${sign}${euro(amount)}`;
  const note = document.createElement('small');
  const hour = Math.floor(minute / 60) + ' h ' + String(Math.floor(minute % 60)).padStart(2, '0');
  note.textContent = `J${day} · ${hour} · Poche ${euro(cash)} · Banque ${euro(bank)}`;
  row.append(note);
  return row;
}

// Même compte au téléphone et au comptoir. Le montant saisi est un brouillon
// local à cette vue. Seul un geste validé écrit dans la sauvegarde de la partie.
export function mountBank(element, state, {save, close, changed, appoint, sound} = {}) {
  const panel = document.createElement('section');
  panel.className = 'hs-bank';
  panel.setAttribute('aria-label', 'Portefeuille');
  panel.innerHTML = `<style>${styles}</style>
    <div class="hb-row"><strong>Portefeuille</strong><button type="button" class="hb-back">Retour</button></div>
    <div class="hb-row hb-pair hb-balances">
      <div>En poche<strong class="hb-cash"></strong></div>
      <div>En banque<strong class="hb-bank"></strong></div>
      <span class="hb-slot" aria-hidden="true"></span>
    </div>
    <button class="hb-topup" type="button" hidden></button>
    <div class="hb-row hb-pair">
      <button type="button" data-kind="deposit" aria-pressed="false">Déposer</button>
      <button type="button" data-kind="withdraw" aria-pressed="false">Retirer</button>
    </div>
    <form hidden>
      <div class="hb-row">
        <input aria-label="Montant en euros" placeholder="0,00 €" inputmode="decimal" autocomplete="off">
        <button class="hb-all" type="button">Tout</button>
      </div>
      <div class="hb-preview" aria-live="polite"></div>
      <div class="hb-row hb-pair">
        <button class="hb-cancel" type="button">Annuler</button>
        <button class="hb-validate" type="submit" disabled>Valider</button>
      </div>
    </form>
    <div class="hb-message" role="status"></div>
    <div class="hb-slip hb-jo" hidden><b></b><span></span></div>
    <div class="hb-slip hb-contract" hidden><b>Mon contrat</b><span style="white-space:pre-line"></span></div>
    <details><summary>Opérations</summary><div class="hb-ops"></div></details>`;
  element.replaceChildren(panel);
  const get = selector => panel.querySelector(selector);
  const form = get('form'), input = get('input'), validate = get('.hb-validate');
  const message = get('.hb-message'), preview = get('.hb-preview'), topup = get('.hb-topup');
  const keys = panel.querySelectorAll('[data-kind]');
  const target = Number.isSafeInteger(appoint) && appoint > 0 ? state.wallet.cash + appoint : 0;
  const events = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal: events.signal});
  let kind, id;

  function refresh() {
    const {cash, bank, entries} = state.wallet;
    get('.hb-cash').textContent = euro(cash);
    get('.hb-bank').textContent = euro(bank);
    const missing = target - cash;
    topup.hidden = missing <= 0 || missing > bank;
    if (!topup.hidden) topup.textContent = `Retirer les ${euro(missing)} manquants`;
    const jo = joRecord(state), contract = contractRecord(state);
    get('.hb-jo').hidden = !jo;
    get('.hb-jo b').textContent = `À rendre à Jo · ${euro(dueJo(state))}`;
    get('.hb-jo span').textContent = jo;
    get('.hb-contract').hidden = !contract;
    get('.hb-contract span').textContent = contract;
    get('.hb-ops').replaceChildren(...entries.slice().reverse().map(receipt));
    if (!entries.length) get('.hb-ops').textContent = 'Aucune opération.';
  }

  function available() {
    return kind === 'deposit' ? state.wallet.cash : state.wallet.bank;
  }

  function previewTransfer() {
    const amount = parseCents(input.value);
    const {cash, bank} = state.wallet;
    validate.disabled = !amount || amount > available();
    if (!available()) preview.textContent = kind === 'deposit' ? 'Rien en poche.' : 'Compte vide.';
    else if (!amount) preview.textContent = input.value ? 'Somme positive, deux décimales au maximum.' : '';
    else if (amount > available()) preview.textContent = `Solde insuffisant · ${euro(available())} disponibles.`;
    else {
      const delta = kind === 'deposit' ? -amount : amount;
      preview.textContent = `Après · En poche ${euro(cash + delta)} · En banque ${euro(bank - delta)}`;
    }
  }

  function choose(action) {
    kind = action;
    id = 'bank-' + state.wallet.entries.length;
    for (const key of keys) key.setAttribute('aria-pressed', String(kind === key.dataset.kind));
    form.hidden = !kind;
    message.textContent = input.value = '';
    message.classList.remove('hb-slip');
    if (kind) {
      previewTransfer();
      input.focus({preventScroll: true});
    }
  }

  function transfer(action, amount, key) {
    const {wallet} = state;
    const draft = {...state, wallet: {...wallet, entries: wallet.entries.slice()}};
    const deposit = action === 'deposit';
    const first = deposit && !wallet.entries.some(e => e.kind === 'deposit');
    const label = deposit ? 'Dépôt en banque' : 'Retrait en espèces';
    if (!post(draft, {kind: action, id: key, amount, label})) {
      message.textContent = 'Opération refusée. Vérifie le montant et les soldes.';
      return;
    }
    state.wallet = draft.wallet;
    let saved;
    try { saved = save() !== false; } catch { saved = false; }
    if (!saved) {
      state.wallet = wallet;
      message.textContent = 'Sauvegarde impossible. Transfert annulé, soldes inchangés.';
      return;
    }
    choose(null);
    refresh();
    message.classList.add('hb-slip');
    message.textContent = first ? 'Votre dépôt a été avalé avec succès.' : `${label} · ${euro(amount)}`;
    const bill = document.createElement('i');
    bill.textContent = '€';
    if (!deposit) bill.className = 'hb-out';
    get('.hb-slot').replaceChildren(bill);
    changed?.();
    sound?.(action);
  }

  for (const key of keys) on(key, 'click', () => choose(key.dataset.kind));
  on(input, 'input', previewTransfer);
  on(input, 'keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
  on(get('.hb-all'), 'click', () => {
    input.value = euro(available()).replace(' €', '');
    previewTransfer();
  });
  on(get('.hb-cancel'), 'click', () => choose(null));
  on(form, 'submit', e => {
    e.preventDefault();
    if (kind && !validate.disabled) transfer(kind, parseCents(input.value), id);
  });
  on(topup, 'click', () => {
    if (!topup.hidden) transfer('withdraw', target - state.wallet.cash, 'bank-' + state.wallet.entries.length);
  });
  on(get('.hb-back'), 'click', () => close?.());
  refresh();
  return () => {
    events.abort();
    panel.remove();
  };
}
