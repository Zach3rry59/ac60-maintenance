import {contents, isParcel, unpack} from './hs-parcel-state.js';
import {articleArt} from './hs-parcel-art.js';
import {atelierIcon} from './ac60-icons.js';

const perLayer = 6;
export function openParcel(host, {s, inv, box = inv.at('main'), done, save, sound}) {
  if (!isParcel(box) || !inv.carried(box) || s.line.hands?.length) {
    done(s.line.hands?.length ? 'Pose les palettes avant d’ouvrir un carton.' : 'Reprends le carton.');
    return;
  }
  const jo = box.kind === 'parcel';
  const root = document.createElement('section');
  root.className = 'hp-parcel';
  root.setAttribute('aria-label', box.ref);
  root.innerHTML = `
    <header>
      <span><strong></strong><small></small></span>
      <nav hidden><button aria-label="Couche précédente">‹</button><b></b><button aria-label="Couche suivante">›</button></nav>
      <button data-close-parcel>Refermer</button>
    </header>
    <div class="hp-space">
      <div class="hp-box">
        <div class="hp-lining"></div>
        <div class="hp-goods"></div>
        <div class="hp-front"></div>
        <div class="hp-wing hp-left"></div><div class="hp-wing hp-right"></div>
        <div class="hp-wing hp-up"></div><div class="hp-wing hp-down"></div>
      </div>
    </div>
    <footer>
      <div aria-live="polite"><strong></strong><small></small></div>
      <div class="hp-where">
        <button data-unpack="main">${atelierIcon('hand')}En main</button>
        <button data-unpack="ceinture">${atelierIcon('inventory')}Ranger</button>
      </div>
    </footer>`;
  host.append(root);
  const el = selector => root.querySelector(selector);
  el('header strong').textContent = box.ref;
  el('.hp-front').textContent = jo ? 'JO' : box.store === 'momo' ? 'MOMO' : 'DÉDÉ';
  if (jo) el('.hp-where').remove();
  const goods = el('.hp-goods'), nav = el('nav'), hint = el('footer small');
  const prev = nav.firstElementChild, next = nav.lastElementChild;
  let index = 0, selected, drag, timer, closed = false, skipClick = false;
  function cancelDrag() {
    drag?.ghost?.remove();
    drag = null;
    root.querySelector('.hp-drop')?.classList.remove('hp-drop');
  }
  function destroy() {
    closed = true;
    clearTimeout(timer);
    cancelDrag();
    root.remove();
  }
  function close(note) {
    if (closed) return;
    closed = true;
    cancelDrag();
    sound?.('paper');
    root.classList.add('hp-closing');
    timer = setTimeout(() => {
      destroy();
      done(note);
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  }
  const back = () => close(jo ? 'Colis de Jo refermé.' : 'Commande refermée.');
  function select(o, node) {
    selected = o;
    for (const b of goods.children) b.setAttribute('aria-pressed', String(node === b));
    el('footer strong').textContent = o.ref;
    hint.textContent = jo ? 'À remettre à Jo avec le carton.' : 'Glisse l’article ou choisis où le mettre.';
  }
  function take(place) {
    if (closed || !selected || jo) return;
    const o = selected;
    if (!unpack(s, inv, box, o, place)) {
      hint.textContent = 'Reprends le carton avec les mains libres.';
      return;
    }
    const note = save() === false ? 'Sauvegarde impossible. Garde cette partie ouverte.' :
      o.ref + (place === 'main' ? ' en main.' : ' dans le sac.') +
      (box.kind === 'board' ? ' Retour complet avec carton intact.' : '');
    if (place === 'main' || box.kind === 'board') {
      goods.querySelector('[aria-pressed=true]')?.remove();
      close(note);
    } else {
      sound?.('paper');
      render();
      hint.textContent = note;
    }
  }

  // La capture reste sur la pièce touchée jusqu’au relâchement. Aucun article
  // ne quitte le carton au simple survol de la main ou du sac.
  function draggable(b, o) {
    b.onpointerdown = e => {
      if (e.button !== 0 || drag || closed) return;
      skipClick = false;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY};
      b.setPointerCapture(e.pointerId);
      select(o, b);
    };
    b.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
        drag.ghost = b.firstElementChild.cloneNode(true);
        drag.ghost.classList.add('hp-floating');
        root.append(drag.ghost);
        skipClick = true;
      }
      Object.assign(drag.ghost.style, {left:e.clientX+'px', top:e.clientY+'px'});
      const over = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-unpack]');
      for (const target of root.querySelectorAll('[data-unpack]')) target.classList.toggle('hp-drop', target === over);
    };
    b.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      const place = drag.ghost && document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-unpack]')?.dataset.unpack;
      cancelDrag();
      if (place) take(place);
    };
    b.onlostpointercapture = e => { if (drag?.id === e.pointerId) cancelDrag(); };
  }
  function render() {
    const all = contents(inv, box), count = all.length, layers = Math.ceil(count / perLayer);
    index = Math.max(0, Math.min(index, layers - 1));
    const visible = all.slice(index * perLayer, (index + 1) * perLayer);
    nav.hidden = layers <= 1;
    prev.disabled = !index;
    next.disabled = index + 1 >= layers;
    el('nav b').textContent = (index + 1) + '/' + layers;
    el('header small').textContent = count + (count > 1 ? ' articles' : ' article') + (layers > 1 ? ' · ' + layers + ' couches' : '');
    goods.replaceChildren();
    goods.style.setProperty('--across', Math.min(3, visible.length === 4 ? 2 : visible.length));
    for (const o of visible) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.article = o.kind;
      b.title = o.ref;
      b.setAttribute('aria-label', o.ref);
      b.innerHTML = articleArt(o.kind);
      b.onclick = () => {
        if (!skipClick) select(o, b);
        skipClick = false;
      };
      if (!jo) draggable(b, o);
      goods.append(b);
    }
    if (visible.length) select(visible[0], goods.firstElementChild);
    else close('Carton vide.');
  }
  for (const b of root.querySelectorAll('[data-unpack]')) {
    b.onclick = e => { if (e.detail < 2) take(b.dataset.unpack); };
  }
  prev.onclick = () => { index--; render(); };
  next.onclick = () => { index++; render(); };
  el('[data-close-parcel]').onclick = back;
  sound?.('paper');
  render();
  return {back, destroy, key(e) {
    if (closed || e.repeat || !['ArrowLeft','ArrowRight'].includes(e.code)) return false;
    e.preventDefault();
    (e.code === 'ArrowLeft' ? prev : next).click();
    return true;
  }};
}
