import * as game from './hs-errands-state.js';
import {message} from './hs-state.js';
import {hasPhone, hasBadge} from './hs-personal.js';
import {illustration} from './hs-errands-art.js';
import {loadCounterStyle, shopCounter} from './hs-shop-counter.js';
import {mountBank} from './hs-bank.js';
import {dueJo, euro, parseCents} from './hs-wallet.js';

export {stockErrands, errandGoal, offerBernard} from './hs-errands-state.js';

const titles = {
  jo:'Jo', bernard:'Bernard', bernardSMS:'SMS · Bernard', cupboard:'Magasin central',
  momo:'Chez Momo', dede:'Brico Dédé', recycler:'Recyc’Thune', cashButton:'Recyc’Thune',
  coins:'Recyc’Thune', bin:'Poubelle', coffee:'Coin café', can:'Parking', board:'Panneau',
  use:'En main'
};
const consumables = ['sandwich','soap','soda'];
const element = (tag, cls, text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  return node;
};

export function openErrand(host, {s, inv, id, done, save, rain = false, speak, sound}) {
  game.stockErrands(s, inv);
  const {jobs, facts:f} = s;
  const items = inv.kit.items;
  const has = key => inv.carried(inv.object(key));
  const carried = kind => items.find(o => o.kind === kind && inv.carried(o));
  const store = id === 'parcel' ? 'dede' : id.replace(/(Shelf|Counter)$/, '');
  const shop = ['momo','dede'].includes(store);
  const vendor = store === 'momo' ? 'Momo' : 'Dédé';
  const base = id.endsWith('Shelf') ? 'shelf' : 'start';
  const panel = element('section', 'hs-errand he-' + store);
  if (id === 'parcel') panel.classList.add('he-relay');
  panel.setAttribute('aria-label', titles[store]);
  // Le bouton Interagir ouvre cette fenêtre dès l'appui. Son relâchement sur
  // un nouveau bouton ne doit ni valider une commande ni choisir une réponse.
  let pressed;
  panel.addEventListener('pointerdown', e => { pressed = e.target.closest('button'); }, true);
  panel.addEventListener('pointercancel', () => { pressed = null; }, true);
  panel.addEventListener('click', e => {
    const target = e.target.closest('button');
    if (e.detail && target && target !== pressed) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    pressed = null;
  }, true);
  const top = element('header','he-top');
  const body = element('div','he-body');
  const notice = element('div','he-notice');
  notice.setAttribute('role','status');
  let view = id === 'parcel' && game.errandStep(s, inv, 'jo')?.status === 'accepted' ? 'relay' : base, lastLabel, result = '', leaveBank, closed = false;
  const cart = () => game.cart(inv, store);
  const finish = () => {
    if (closed) return;
    closed = true;
    leaveBank?.();
    panel.remove();
    done(shop && cart().length ? vendor + ' garde tes articles en caisse.' : result);
  };
  let fromShelf = false;
  function bank(appoint) {
    panel.classList.remove('hs-shop');
    leaveBank = mountBank(panel, s, {appoint, save, close, sound});
  }
  if (shop) loadCounterStyle();
  const counter = shop && shopCounter({panel,s,inv,store,back:close,finish,changed,bank,sound,
    go:next => { fromShelf = next === 'pallets'; go(next); }});
  function close() {
    if (leaveBank) {
      leaveBank();
      leaveBank = null;
      draw();
    } else if (view === 'product' || view === 'sale' || (view === 'pallets' && fromShelf)) {
      fromShelf = false;
      go('shelf');
    } else if (view !== base) go(base);
    else finish();
  }
  function go(next) {
    view = next;
    draw();
  }
  function add(tag, cls, value, parent = body) {
    const node = element(tag, cls, value);
    parent.append(node);
    return node;
  }
  const note = value => add('p','he-note',value);
  function say(name, text) {
    const p = add('p','he-say');
    add('b','',name,p);
    p.append(text);
    speak?.(store, text);
  }
  function button(label, fn, cls = '', parent = body) {
    const b = add('button', cls, label, parent);
    b.type = 'button';
    b.onclick = event => {
      if (closed || !panel.contains(b) || (event.detail > 1 && lastLabel === label)) return;
      lastLabel = label;
      fn();
    };
    return b;
  }
  function changed(text, next = view, cue) {
    result = text;
    if (save() === false) result = 'Sauvegarde impossible. Garde cette partie ouverte.';
    if (cue) sound?.(cue === 'coins' ? 'coin' : cue);
    go(next);
  }
  function action(label, fn, text, next = view, cue, cls = 'he-primary') {
    button(label, () => {
      inv.reason='';
      if (fn()) changed(text, next, cue);
      else notice.textContent = inv.reason || 'Geste impossible. Vérifie l’objet, l’heure et ton argent.';
    }, cls);
  }
  function take(o, caption = 'Prendre') {
    action(caption + ' · ' + o.ref, () => inv.hold(o), o.ref + ' en main.', view, 'paper', '');
  }
  function topup(amount) {
    const missing = amount - s.wallet.cash;
    if (missing <= 0) return;
    note('Il manque ' + euro(missing) + ' en espèces.');
    if (s.wallet.bank < missing) {
      note('Tu peux rapporter un achat intact avec son ticket, recycler ou revenir après la paie.');
    } else if (!hasPhone(s)) note('Reprends ton téléphone pour retirer de l’argent.');
    else button('Faire l’appoint sur le téléphone', () => bank(missing), 'he-primary');
  }

  function draw() {
    panel.classList.remove('hs-shop');
    panel.replaceChildren();
    if (counter && counter(view)) {
      if (result.startsWith('Sauvegarde impossible')) panel.querySelector('.sc-note').textContent = result;
      return;
    }
    panel.append(top, body);
    top.replaceChildren();
    body.replaceChildren(notice);
    notice.textContent = result;
    add('strong','',titles[store],top);
    if (shop || ['jo','bernard','coins','cashButton','recycler'].includes(id)) {
      add('span','he-price',euro(s.wallet.cash),top);
    }
    button(view === base ? 'Fermer' : 'Retour', close, 'he-back', top);
    if (shop) shopView();
    else if (id === 'jo') jo();
    else if (id === 'bernard' || id === 'bernardSMS') bernard();
    else if (['recycler','cashButton','coins'].includes(id)) recycler();
    else if (id === 'board') board();
    else if (id === 'use') use();
    else containers();
    panel.scrollTop = 0;
  }
  function offer(key) {
    const accept = button(key === 'jo' ? 'Prendre le billet de 20 €' : 'J’y passe', () => {
      if (key === 'jo' && !game.acceptJo(s)) return draw();
      if (key === 'bernard' && !game.acceptBernard(s)) return draw();
      changed(key === 'jo' ? '20 € reçus · Message de Jo.' : 'Momo garde le sac pour toi.', base, 'paper');
    }, 'he-primary');
    if (key === 'jo') {
      accept.classList.add('he-bill');
      illustration(accept,'bill');
    }
    const choices = add('div','he-pair');
    for (const [label,status] of [['Plus tard','later'],['Décliner','declined']]) {
      button(label, () => {
        jobs[key] = status;
        result = status === 'later' ? 'Tu peux revenir plus tard.' : 'Course déclinée.';
        save();
        finish();
      }, '', choices);
    }
  }
  function bernard() {
    const sms = id === 'bernardSMS';
    if (!sms && !game.working(s)) return note('Bureau fermé. Reviens en service dès 7 h.');
    if (!sms) game.offerBernard(s, inv);
    const order = game.bernardOrder(s);
    if (jobs.bernard === 'done') return say('Bernard', order.reply);
    if (jobs.bernard === 'declined') return say('Bernard','Bon, je vais y aller moi-même. Dès que la pluie s’arrête.');
    if (['accepted','carried'].includes(jobs.bernard)) {
      if (sms) return note(game.errandGoal(s, inv, 'bernard')[1]);
      if (!has(order.id)) return say('Bernard', jobs.bernard === 'accepted' ?
        'C’est sous le comptoir de Momo. Il sait.' : 'Tu l’as laissé où, le sac ?');
      say('Bernard','Pas si haut, on va le voir depuis l’accueil.');
      return action('Donner le sac · +' + euro(order.tip), () => game.handBottle(s, inv),
        'Bernard range le sac. Pourboire · +' + euro(order.tip), base, 'coins');
    }
    if (sms) note(game.bernardText(s));
    else say('Bernard', game.bernardText(s));
    offer('bernard');
  }
  function jo() {
    if (!game.working(s)) return note('Jo revient au prochain service, dès 7 h.');
    game.tickErrands(s, inv);
    if (jobs.jo === 'off') return say('Jo','Finissons la première palette avant de faire les courses.');
    if (f.joFuses && jobs.jo === 'offered')
      return say('Jo','Il nous reste des fusibles ? Au magasin, près du café, écarte les poignées de l’armoire.');
    if (!f.closet) return say('Jo','Va voir au magasin, au fond à droite. Tu peux pas le rater, c’est écrit en énorme.');
    if (['offered','later','declined'].includes(jobs.jo)) {
      say('Jo','Ah, ils ont retrouvé le seau ? L’araignée, elle était déjà là quand j’ai signé.');
      note('Jo sort un ticket, un sucre et un vieux billet.');
      say('Jo','J’ai un colis chez Dédé. C’est pour la maintenance. Je te dirai de quoi quand tu seras en CDI.');
      return offer('jo');
    }
    if (jobs.jo === 'accepted') {
      say('Jo', game.joText);
      if (f.joFuses) note('V pour retrouver la boutique de Dédé. G pour suivre la course.');
      if (s.wallet.cash < 1200) button('J’ai plus les douze euros…', () => {
        f.joDelay = s.day;
        changed('Jo · Va à la paie. Dédé va pas déménager.');
      });
      return;
    }
    if (jobs.jo === 'paid') {
      if (!has('parcel')) return say('Jo','Le colis ? Tu l’as pas laissé sur l’établi, au moins ?');
      if (f.joFuses && !f.fusesStored)
        return say('Jo','Ramène le carton à l’armoire du magasin. Glisse les deux fusibles sur le rayon Q2. Le reste, c’est pour moi.');
      say('Jo',f.joFuses ? 'T’as bien laissé mes clopes et les deux bières dedans ?' : 'Pose-le là, tout doucement.');
      return action('Remettre le colis', () => game.handParcel(s, inv), f.joFuses ? 'Jo récupère ses bières et ses clopes.' : 'Jo récupère le carton fermé.', base, 'paper');
    }
    if (f.joOpened && view === 'opening') {
      const box = add('div','he-box');
      add('span','','Bières fermées · Cigarettes',box);
      note('Jo range le tout pour après le travail. « T’avais dit que c’était pour la maintenance. »');
      say('Jo','Bah ouais. La mienne.');
      button('Continuer', () => go(base), 'he-primary');
      return;
    }
    if (f.joFuses && !s.safety?.complete && !s.safety?.loan)
      note('Pour la panne de A, prends la trousse au casier 004. O pour l’ouvrir, clic droit pour ranger ton outil.');
    const due = dueJo(s);
    const conflict = f.joProof && f.joStory === 'fees';
    if (jobs.jo === 'done') say('Jo',f.joFuses ? 'Si je reparle de manger un fusible, file-moi un sandwich.' : 'Ah, nickel. J’ai de quoi manger.');
    else if (conflict) say('Jo',game.contradiction(s));
    else if (f.joStory === 'fees') say('Jo','À ' + euro(f.joPrice) + ', la prochaine fois je me dépanne tout seul.');
    else if (f.joStory === 'admit') say('Jo','T’aurais pu me demander. J’aurais dit non, mais t’aurais pu.');
    else if (f.joStory === 'insist') say('Jo','Je vais demander à Dédé, à l’occasion.');
    else say('Jo','Et la monnaie ?');
    if (view === 'change' && due) {
      const input = add('input','he-input');
      input.inputMode = 'decimal';
      input.placeholder = 'Montant en euros';
      input.setAttribute('aria-label',input.placeholder);
      input.value = euro(Math.min(s.wallet.cash, due)).replace(' €','');
      input.onkeydown = event => { if (event.key !== 'Escape') event.stopPropagation(); };
      action('Rendre en espèces', () => game.returnMoney(s, parseCents(input.value)), 'Monnaie remise à Jo.', base, 'coins');
      topup(due);
      return;
    }
    if (due) {
      note('Reste à rendre · ' + euro(due));
      if (s.wallet.cash >= due) action('Rendre ' + euro(due), () => game.returnMoney(s, due), 'Tout est rendu.', base, 'coins');
      if (due > 300 && s.wallet.cash >= 300) action('Rendre 3,00 €', () => game.returnMoney(s, 300), 'Trois euros rendus à Jo.', base, 'coins', '');
      button('Choisir la somme', () => go('change'));
      if (!f.joProof && has('receipt')) action('Montrer le vrai ticket', () => game.showReceipt(s, inv), 'Jo lit « Retrait colis · 12,00 € ».', base, 'paper', '');
      if (f.joStory !== 'admit') {
        const snack = s.wallet.entries.some(e => e.kind === 'purchase' && e.label.includes('Sandwich'));
        const admit = f.joStory ? 'Reconnaître le mensonge' : snack ? 'Avouer le sandwich' : 'Je te rembourse après la paie';
        button(admit, () => { if (game.tellJo(s, 'admit')) changed('Tu proposes de le rembourser plus tard.'); });
      }
      if (!f.joStory) button(due === 800 ? 'Mentir · Ils ont pris les vingt. Taxe sur les cartons.' :
        'Mentir · C’était ' + euro(1200 + due) + ' avec les frais.', () => {
        if (game.tellJo(s, 'fees')) changed('Tu inventes des frais de retrait.');
      });
      if (conflict) button('Maintenir ma version', () => {
        if (game.tellJo(s, 'insist')) changed('Tu maintiens ta version.');
      });
    }
    if (!f.joOpened && (f.joStory || !due)) {
      action('Regarder Jo ouvrir le colis', () => game.reveal(s, inv), 'Jo défait l’adhésif.', 'opening', 'paper');
    }
    if (inv.object('parcel').place === 'joBox') take(inv.object('parcel'));
  }
  function shopView() {
    const momo = store === 'momo', last = f[store + 'Last'];
    const basket = cart(), amount = game.total(basket);
    const key = momo ? 'bernard' : 'jo', stage = game.errandStep(s, inv, key);
    const shelf = () => {
      const entry = button('Voir le rayon', () => go('shelf'), 'sc-enter');
      const sample = add('span', 'sc-sample', '', entry);
      for (const kind of (momo ? ['sandwich','soda','soap'] : ['tarp','staple8','measure'])) illustration(sample,kind);
    };
    const refunds = game.returnable(inv, store);
    if (!momo && view === 'print') {
      note('Chaque duplicata coûte ' + euro(game.copyPrice) + '. Sylvie prête aussi les dossiers gratuitement à l’accueil.');
      for (const n of [1, 2]) {
        const letter = n === 1 ? 'A' : 'B';
        action('Imprimer le dossier ' + letter + ' · ' + euro(game.copyPrice),
          () => game.printBook(s, inv, n), 'Duplicata ' + letter + ' en main · C pour le consulter.', 'start', 'paper');
      }
      button('Annuler', () => go('start'));
      return;
    }
    if (view === 'tutorial') {
      if (momo) {
        say('Momo','T’es le nouveau propriétaire du numéro bis ?');
        note(game.tips);
        if (!f.momoTips) action('Garder la fiche en SMS', () => {
          message(s, vendor, game.tips);
          f.momoTips = true;
          return true;
        }, 'Fiche envoyée.', 'start', 'paper');
      } else {
        say('Dédé','Là, t’as la référence. Là, le prix. Si tu prends dans le rayon, c’est toi qui paies.');
        add('div','he-card he-flipped','D16 · 50 agrafes 6 mm · 1,00 €');
        note('Avec un bon de commande, Dédé facture à ta boîte. « Et Bernard, il fait comment ? »');
        say('Dédé','Il envoie Jo.');
      }
      shelf();
      return;
    }
    if (view === 'relay') {
      say('Dédé', game.errandReply(s, inv, store));
      illustration(add('div','he-card','RELAIS · Colis de Jo · 12,00 €'),'parcel');
      if (stage?.available) action('Payer 12 € et prendre le colis', () => game.collectParcel(s, inv),
        'Retrait colis · 12,00 € · Ticket rangé.', 'collected', 'coins');
      else topup(1200);
      button('Laisser le colis chez Dédé', () => go('start'));
      return;
    }
    if (view === 'collected') {
      say('Dédé',f.joFuses ? 'Deux fusibles, deux bières et ses clopes. Dis à Jo que les fusibles, ça se vend aussi sans le menu.' :
        'Ah, la commande de Jo. Tu la gardes droite, même si lui il y arrive pas.');
      note(stage.hint);
      button('Garder le ticket et sortir',finish,'he-primary');
      return;
    }
    if (view === 'pallets') {
      const left = game.leftAtMomo(s), reserved = s.line.momo?.length || 0;
      const card = add('div','he-card','Petite palette · 0,50 €');
      illustration(card,'pallet');
      note('Retrait dans la cour à droite de la vitrine. Deux par trajet, ticket automatique.');
      note('Déjà payées en attente · ' + reserved);
      if (!left) say('Momo','Tes quatre du jour sont parties. Si tu veux, demain je les recompte.');
      else {
        const choices = add('div','he-pair');
        for (let n=1;n<=left;n++) {
          const price = n * game.palletPrice;
          button('Acheter ×' + n + ' · ' + euro(price), () => {
            if (s.wallet.cash < price) {
              notice.textContent = 'Il manque ' + euro(price-s.wallet.cash) + ' en espèces.';
              return;
            }
            if (game.reserveMomo(s,n)) changed('Ticket enregistré · Retrait dans la cour.', 'pallets', 'coins');
          },price <= s.wallet.cash ? 'he-primary' : '',choices);
        }
        if (s.wallet.cash < game.palletPrice) topup(game.palletPrice);
      }
      button('Rejoindre la cour à pied',finish);
      return;
    }
    if (view === 'refund') {
      note('Sors les articles intacts du carton et apporte leur ticket. Pour un retour complet, rapporte aussi le carton vide et intact.');
      if (!refunds.length) note('Aucun article à reprendre pour le moment.');
      for (const o of refunds) {
        const same = refunds.some(other => other !== o && other.kind === o.kind);
        const ref = same ? ' · Article ' + o.id.split('/').at(-1) : '';
        action('Rendre ' + o.ref + ref + ' · +' + euro(game.refundPrice(o)),
          () => game.refund(s, inv, store, o), 'Article remboursé.', 'start', 'coins');
      }
      return;
    }
    if (view === 'paid') {
      const box = inv.at('main');
      const ticket = inv.object(box?.ticket);
      if (ticket) {
        const slip = add('div','he-receipt sc-packed',box.ref);
        illustration(slip,'parcel');
        add('p','',ticket.ref,slip);
        note('Carton en main · O pour l’ouvrir ou utilise la commande du sac.');
        note('Retour complet avec le carton vide et le ticket.');
        const kinds = ticket.lines.map(key => inv.object(key)?.kind);
        if (kinds.includes('soap')) say('Momo','Garde le ticket, ça fait une petite serviette.');
        else if (kinds.includes('board')) say('Momo','Celui-là, c’est du double épaisseur. Félicitations pour le déménagement.');
        else if (kinds.includes('beer')) say('Momo','Pour Jo ? Dis-lui de penser à rapporter les vides.');
        else if (!momo && !kinds.includes('tarp')) say('Dédé','T’as une carte de fidélité ? Dommage. Au dixième passage je te file un sac.');
        if (kinds.includes('tarp') && hasBadge(s)) {
          say('Dédé','C’est encore pour Bernard ?');
          const reply = button('Non, c’est pour chez moi.', () => {
            reply.remove();
            say('Dédé','Au moins chez toi ils font des travaux.');
          });
        }
      }
      button('Garder les achats et sortir',finish,'he-primary');
      return;
    }
    if (basket.length) button('Passer en caisse · ' + euro(amount), () => go('sale'), 'he-primary');
    if (!momo && stage?.status === 'accepted') button('Je viens de la part de Jo · 12 €', () => go('relay'), 'he-primary');
    if (stage?.recover) {
      note(stage.hint);
      action('Signaler ' + (momo ? 'le sac' : 'le colis') + ' inaccessible', () => game.recoverErrand(s, inv, key),
        'Objet retrouvé et remis en main · Aucun débit.', 'start', 'paper', '');
    }
    const early = !momo && inv.object('parcel')?.place === 'dede' && stage?.status !== 'accepted';
    if (early) say('Dédé', game.errandReply(s, inv, store));
    if (momo && stage?.available) action('Prendre le sac de Bernard · ' + game.bernardOrder(s).name + ' · Déjà payé',
      () => game.takeBottle(s, inv), 'Momo sort le sac de dessous le comptoir.', 'start','paper');
    if (momo) button('Petites palettes · 0,50 € pièce', () => go('pallets'));
    if (momo && stage?.status === 'accepted' && !stage.available) note(stage.phone);
    if (momo && f.momoVisit && f.momoVisit !== s.day) {
      f.momoVisit = s.day;
      say('Momo','Alors, le quartier ? Tu t’es fait des voisins ou des courants d’air ?');
      save();
    } else if (!early && !f[store + 'Visit']) {
      f[store + 'Visit'] = s.day;
      save();
      if (momo) say('Momo','Vérifie ton sac avec I. Après la porte, si t’as trois savons au lieu d’un, c’est ton problème.');
      else {
        say('Dédé','Regarde le dos de la boîte. En rayon, c’est toi qui paies.');
        add('div','he-card he-flipped','D16 · 6 mm · 1,00 €');
      }
    } else if (!early && last && !basket.length && !result) {
      const remark = f[store + 'Remark'];
      const next = remark === 1 ? 2 : 1;
      f[store + 'Remark'] = next;
      say(vendor, next === 1 ? 'Alors, cette histoire de ' + last + ' ?' : momo ? 'Le sac en papier, tu le veux sec ou gratuit ?' : 'Si c’est pour Bernard, montre-moi l’argent avant que je me lève.');
      save();
    }
    shelf();
    if (!momo) button('Duplicata de dossier · ' + euro(game.copyPrice), () => go('print'));
    button(momo ? 'Les astuces du 0 bis' : 'Comment lire une boîte ?', () => go('tutorial'));
    if (refunds.length || items.some(o => o.ticket && game.products[o.kind]?.[0] === store && inv.carried(o))) {
      button('Montrer un ticket · Retour', () => go('refund'));
    }
    if (basket.length) button('Laisser les articles au comptoir',finish);
  }

  function consumeButton(o) {
    const label = {soap:'Me savonner', sandwich:'Manger le sandwich', soda:'Boire la limonade'}[o.kind];
    if (o.kind === 'soap' && !rain) return note('Sors de l’abri pour te savonner sous la pluie.');
    if (o.kind === 'soap' && s.home.hygiene >= 100) return note('Tu es déjà propre.');
    action(label, () => game.consume(s, inv, o, rain), o.kind === 'soap' ? 'Hygiène au maximum.' :
      o.kind === 'soda' ? 'Canette vide en main.' : 'Un peu de sauce sur la manche.', base, 'paper');
  }

  function use() {
    const o = inv.at('main');
    if (!o) return note('Prends un objet en main.');
    add('div','he-receipt',o.ref);
    if (consumables.includes(o.kind)) return consumeButton(o);
    if (o.kind === 'measure') {
      if (o.open) add('div','he-rule','0       50       100       150       200 cm');
      action(o.open ? 'Replier le mètre' : 'Déplier le mètre', () => {
        o.open = !o.open;
        o.used = true;
        return true;
      }, o.open ? 'Mètre replié.' : 'Deux mètres tout rond.');
    } else if (o.kind === 'bucket') {
      for (const p of items.filter(p => p.place === 'bucket')) take(p,'Sortir');
      if (!inv.at('bucket')) note('Le seau est vide. Essaie au coin café.');
    } else if (o.kind === 'board' || o.kind === 'tarp') note('Rejoins le 0 bis pour le déplier.');
    else if (o.count) note(o.count + ' agrafes · ' + game.products[o.kind][3]);
    else if (o.kind === 'can' || o.kind === 'plastic') note('Recyc’Thune reprend cet emballage vide sur le parking.');
    else if (o.kind === 'parcel') note('À remettre à Jo en service.');
    else if (o.kind === 'beer') note('Garde-la en main et vise Jo pour la lui offrir.');
    else if (['bottle','bread','smokes'].includes(o.kind)) note('À remettre à Bernard en service.');
  }
  function board() {
    if (f.posterFixed) return note('L’affiche de recrutement tient bien.');
    if (!has('poster')) return note('Apporte l’affiche de recrutement.');
    const staples = carried('staple6');
    if (!staples) return note('Le panneau prend des agrafes de 6 mm.');
    action('Agrafer l’affiche · 6 mm', () => game.fasten(s, inv, staples), 'Affiche fixée.');
  }

  function containers() {
    const place = {cupboard:'closet',coffee:'coffee',can:'street',bin:'bin'}[id];
    if (place === 'closet' && !f.closet) {
      note(game.inspectCabinet(s));
      save();
    }
    const contents = items.filter(o => o.place === place);
    if (place === 'closet') {
      const n = contents.filter(o => o.kind === 'fuse').length;
      note(n ? 'Rayon Q2 · ' + n + (n === 1 ? ' fusible en réserve.' : ' fusibles en réserve.') :
        'Une araignée remonte le long de son fil. Le rayon Q2 est vide.');
    }
    if (place === 'bin' && inv.at('main')) {
      const o = inv.at('main');
      action('Déposer · ' + o.ref, () => inv.move(o, 'bin'), 'Tu peux encore le récupérer.', base, 'paper');
    }
    if (place === 'coffee' && has('bucket') && contents.length) {
      action('Mettre les emballages dans le seau', () => {
        for (const o of contents) inv.move(o, 'bucket');
        return true;
      }, contents.length + ' emballage(s) dans le seau.', base, 'metal');
    }
    for (const o of contents) {
      if (place === 'closet' && o.kind === 'fuse') continue;
      take(o, place === 'bin' ? 'Repêcher' : 'Prendre');
    }
    if (!contents.length) note('Il ne reste rien ici.');
  }

  function recycler() {
    const r = s.recycler;
    const screen = add('div','he-screen');
    add('span','','Crédit',screen);
    add('strong','',euro(r.pending),screen);
    add('span','','Trappe',screen);
    add('strong','',euro(r.coins),screen);
    if (r.coins) action('Prendre les pièces · ' + euro(r.coins), () => game.pocket(s),
      euro(r.coins) + ' en poche.', base, 'coins');
    if (r.pending) action('Encaisser · ' + euro(r.pending), () => game.eject(s),
      'Les pièces t’attendent dans la trappe.', base, 'coins');
    const chute = add('div','he-chute');
    if (result.startsWith('Écrasé')) add('span','','',chute);
    note('Canette vide 0,20 € · Bouteille PET vide 0,10 €');
    const choices = items.filter(o => game.canReach(inv, o) &&
      (o.place === 'main' || ['can','plastic'].includes(o.kind)));
    if (!choices.length) note('Apporte un emballage vide ou présente un objet en main.');
    for (const o of choices) {
      button('Insérer · ' + o.ref, () => {
        if (game.insert(s, inv, o)) changed('Écrasé · +' + euro(o.kind === 'can' ? 20 : 10),base,'metal');
        else {
          notice.textContent = 'Refusé · Format non repris. ' + o.ref + ' rendu intact.';
          sound?.('reject');
        }
      });
    }
  }

  host.replaceChildren(panel);
  draw();
  return {close};
}
