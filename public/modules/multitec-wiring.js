// SCAC6000001G : folios imprimés 2, 9 et 10 ; détails du bornier X2 aux folios 12 et 13.
export const ac60Links = [
  {wire:'908', a:'FEED_OUT', b:'LI1', left:'Q0.2.6', right:'U3 · LI1', action:'feed', label:'Amenée du convoyeur'},
  {wire:'909', a:'EJECT_OUT', b:'LI2', left:'Q0.2.7', right:'U3 · LI2', action:'eject', label:'Évacuation du convoyeur'},
  {wire:'1002', a:'X2_33', b:'KM4_21', left:'X2 · 33', right:'KM4 · 21', action:'up', label:'Montée de l’élévateur'},
  {wire:'1005', a:'X2_42', b:'KM3_21', left:'X2 · 42', right:'KM3 · 21', action:'down', label:'Descente de l’élévateur'}
];
const labels = new Map(ac60Links.flatMap(l => [[l.a,l.left],[l.b,l.right]]));
export function ac60EditableLinks(page) {
  return ac60Links.filter(link=>Number(page)===(['feed','eject'].includes(link.action)?10:11));
}
export function ac60Pin(id) {
  const link=ac60Links.find(l=>l.a===id||l.b===id);
  if(!link)return null;
  if(id==='FEED_OUT'||id==='EJECT_OUT')return [link.left,link.left.split('.').at(-1),'Sortie automate'];
  return (id===link.a?link.left:link.right).split(' · ').concat('Borne de la platine');
}
const rowY = i => 22 + i * 44;
const reference = () => ac60Links.map(({a,b}) => [a,b]);
const same = ([a,b],[c,d]) => (a === c && b === d) || (a === d && b === c);

export function readAc60Wires(snapshot) {
  if (!Array.isArray(snapshot?.wires)) return reference();
  const taken = new Set(), result = [];
  for (const pair of snapshot.wires) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    const [a,b] = pair;
    if (!labels.has(a) || !labels.has(b) || a === b || taken.has(a) || taken.has(b)) continue;
    result.push([a,b]);
    taken.add(a); taken.add(b);
  }
  return result;
}

export function inspectAc60Wires(wires) {
  const connected = ac60Links.filter(l => wires.some(pair => same(pair,[l.a,l.b])));
  const missing = ac60Links.filter(l => !connected.includes(l));
  const extra = wires.filter(pair => !ac60Links.some(l => same(pair,[l.a,l.b])));
  return {connected,missing,extra};
}

export function mountMultitecWiring(container, controller, options = {}) {
  let wires = readAc60Wires(options.savedState);
  const page=Number(options.page)||10;
  const links=ac60EditableLinks(page);
  if(!links.length){
    container.textContent='Schéma de référence · ce circuit ne comporte aucun raccordement modifiable.';
    const cleanup=()=>container.replaceChildren();
    cleanup.getState=()=>({wires});cleanup.render=()=>{};return cleanup;
  }
  const pins=new Set(links.flatMap(link=>[link.a,link.b]));
  const belongs=pair=>pair.some(id=>pins.has(id));
  const fixed=()=>wires.filter(pair=>!belongs(pair));
  const undo=[],redo=[];
  let partner = '', lastState = '';
  let machine = controller.getState();
  const snapshot = () => ({wires:wires.map(pair=>pair.slice())});
  const q = selector => container.querySelector(selector);
  const tell = message => { q('[data-ac60-message]').textContent = message; };
  const pin = (id,name) => `<button type="button" class="ac60-pin" data-ac60-pin="${id}" aria-pressed="false"><span aria-hidden="true"></span>${name}</button>`;
  container.innerHTML = `<section class="ac60-plate" aria-label="Platine de câblage du Multitec">
    <header class="ac60-w-head"><div><h3>${page===10?'Entrées logiques du variateur de convoyage':'Verrouillage de la montée et de la descente'}</h3><p>Ouvre Q1 pour raccorder deux bornes. Ferme Q1 puis réarme avec S5 pour essayer le mouvement.</p></div><strong data-ac60-state aria-live="polite"></strong></header>
    <div class="ac60-w-tools"><button type="button" data-ac60-power>Ouvrir Q1</button><button type="button" data-ac60-arm>Réarmer S5</button><button type="button" data-ac60-new>Repartir à vide</button><button type="button" data-ac60-undo>Annuler</button><button type="button" data-ac60-redo>Rétablir</button><button type="button" data-ac60-restore aria-expanded="false">Voir le corrigé</button></div>
    <section data-ac60-answer hidden><h4>Corrigé du circuit</h4>${links.map(l=>`<p>Fil ${l.wire} · ${l.left} ↔ ${l.right}</p>`).join('')}<button type="button" data-ac60-apply>Poser ces deux fils sur ma platine</button></section>
    <div class="ac60-terminals" style="--ac60-pin-rows:2"><div class="ac60-pin-column">${links.map(l=>pin(l.a,l.left)).join('')}</div>
      <svg class="ac60-w-traces" viewBox="0 0 160 88" preserveAspectRatio="none" aria-hidden="true"></svg>
      <div class="ac60-pin-column ac60-pin-right">${links.map(l=>pin(l.b,l.right)).join('')}</div></div>
    <div class="ac60-wires-list" aria-label="Liaisons posées" data-ac60-list></div>
    <div class="ac60-w-tools"><button type="button" data-ac60-verify>Vérifier le câblage</button><span data-ac60-count></span></div>
    <p class="ac60-notice" role="status" data-ac60-message></p>
    <div class="ac60-w-tools ac60-tests" aria-label="Essais sur la machine 3D">
      ${links.map(l=>`<button type="button" data-ac60-test="${l.action}">${l.label}</button>`).join('')}
      <button type="button" data-ac60-test="stop">Arrêter le mouvement</button></div>
    <p class="ac60-live" data-ac60-live aria-live="polite"></p></section>`;
  function apply(isolate) {
    const {missing,extra} = inspectAc60Wires(wires);
    controller.setWiring(missing.map(link => link.action + '-wire'), {isolate, forbidden:extra.length > 0,patches:extra});
  }
  function redraw() {
    const {connected} = inspectAc60Wires(wires);
    const route = id => {
      const i = links.findIndex(l=>l.a===id || l.b===id);
      return i<0?null:{x:links[i].a===id?0:160,y:rowY(i)};
    };
    const paths = [], rows = [];
    for (const [index,pair] of wires.entries()) {
      if(!belongs(pair))continue;
      const [a,b] = pair, begin=route(a), end=route(b);
      const link = connected.find(l=>same(pair,[l.a,l.b]));
      const title = link ? 'Fil '+link.wire : 'Hors schéma';
      const active = Boolean(link && machine.power && machine.armed && !machine.blockedCommand && (machine.commandedConveyor || machine.commandedLift)===link.action);
      const mid = begin?.x === end?.x ? (begin?.x ? 105 : 55) : 80;
      const selectedClass = active ? ' is-active' : '';
      if(begin&&end)paths.push(`<g class="${link?'':'is-wrong'}${selectedClass}"><path d="M${begin.x} ${begin.y} C${mid} ${begin.y} ${mid} ${end.y} ${end.x} ${end.y}"/>${link?`<text x="80" y="${begin.y-5}">${link.wire}</text>`:''}</g>`);
      rows.push(`<div class="ac60-wire-row${selectedClass}"><span><b>${title}</b> · ${labels.get(a)} ↔ ${labels.get(b)}</span><button type="button" data-ac60-remove="${index}" aria-label="Retirer ${title}, ${labels.get(a)} vers ${labels.get(b)}">Retirer</button></div>`);
    }
    q('.ac60-w-traces').innerHTML = paths.join('');
    q('[data-ac60-list]').innerHTML = rows.join('');
    q('[data-ac60-count]').textContent = connected.filter(l=>links.includes(l)).length+' / '+links.length+' liaisons conformes';
    q('[data-ac60-undo]').disabled=!undo.length;q('[data-ac60-redo]').disabled=!redo.length;
    for (const el of container.querySelectorAll('[data-ac60-pin]')) {
      el.classList.toggle('is-wired',wires.some(pair=>pair.includes(el.dataset.ac60Pin)));
      el.setAttribute('aria-pressed',String(partner===el.dataset.ac60Pin));
      el.disabled = machine.power;
    }
    for (const el of container.querySelectorAll('[data-ac60-remove]')) el.disabled = machine.power;
  }
  function showState() {
    const powered = machine.power;
    q('[data-ac60-state]').textContent = powered?(machine.estop?'Arrêt d’urgence':machine.armed?'Q1 fermé · S5 réarmé':'Q1 fermé · S5 à réarmer'):'Q1 ouvert · hors tension';
    const powerButton = q('[data-ac60-power]');
    powerButton.textContent = powered?'Ouvrir Q1':'Fermer Q1';
    powerButton.disabled = (!powered && inspectAc60Wires(wires).extra.length > 0);
    q('[data-ac60-arm]').disabled = !powered || machine.estop || machine.armed;
    for (const el of container.querySelectorAll('[data-ac60-test]')) {
      el.disabled = !powered || !machine.armed || (el.dataset.ac60Test==='stop'?!machine.running:machine.running);
    }
    const phase = machine.blockedCommand ? 'Ordre présent, mouvement bloqué · '+(ac60Links.find(l=>l.action===machine.blockedCommand)?.label||'') :
      machine.phaseLabel || '';
    if (q('[data-ac60-live]').textContent!==phase) q('[data-ac60-live]').textContent=phase;
  }
  function change(next, message, record=true) {
    if(record){undo.push(wires);redo.length=0;}
    wires = next; partner = '';
    apply(true); render(true); tell(message);
    options.onChange?.(snapshot());
  }
  function render(force=false) {
    machine = controller.getState();
    const signature = [machine.power,machine.armed,machine.estop,machine.running,machine.blockedCommand,
      machine.phaseLabel,machine.commandedLift,machine.commandedConveyor].join('|');
    if (!force && signature === lastState) return;
    if (machine.power) partner = '';
    lastState = signature;
    showState(); redraw();
  }
  function onClick(event) {
    const button=event.target.closest('button');
    if (!button || !container.contains(button) || button.disabled) return;
    const d=button.dataset;
    if ('ac60New' in d) return change(fixed(), 'Q1 ouvert. Choisis les deux extrémités du premier fil.');
    if ('ac60Restore' in d) {
      const answer=q('[data-ac60-answer]');answer.hidden=!answer.hidden;
      button.setAttribute('aria-expanded',String(!answer.hidden));button.textContent=answer.hidden?'Voir le corrigé':'Masquer le corrigé';return;
    }
    if ('ac60Apply' in d) return change([...fixed(),...links.map(l=>[l.a,l.b])],'Les deux fils sont posés. Ferme Q1 puis réarme avec S5.');
    if ('ac60Undo' in d&&undo.length){redo.push(wires);return change(undo.pop(),'Dernière modification annulée.',false);}
    if ('ac60Redo' in d&&redo.length){undo.push(wires);return change(redo.pop(),'Modification rétablie.',false);}
    if ('ac60Verify' in d) {
      const assessment=inspectAc60Wires(wires),missing=assessment.missing.filter(l=>links.includes(l)),extra=assessment.extra.filter(belongs);
      const omitted = missing.map(l=>l.wire+' ('+l.left+' ↔ '+l.right+')').join(', ');
      tell([extra.length?extra.length+' liaison(s) hors schéma à retirer.':'',omitted?'Fils manquants : '+omitted+'.':'',!extra.length&&!omitted?'Les deux liaisons correspondent au schéma.':''].filter(Boolean).join(' '));
    } else if ('ac60Power' in d) { controller.dispatch('power'); }
    else if ('ac60Arm' in d) { controller.dispatch('reset'); }
    else if (d.ac60Test) { if (controller.dispatch(d.ac60Test) && d.ac60Test!=='stop') controller.showMotion(); }
    else if (d.ac60Folio) { controller.selectPage(Number(d.ac60Folio)); }
    else if (!machine.power && 'ac60Remove' in d) {
      change(wires.filter((_,i)=>i!==Number(d.ac60Remove)),'Liaison retirée.');
    } else if (!machine.power && d.ac60Pin) {
      const selected=d.ac60Pin;
      if (wires.some(pair=>pair.includes(selected))) { tell('Cette borne est déjà raccordée. Retire sa liaison pour la réutiliser.'); return; }
      if (partner && partner!==selected) return change([...wires,[partner,selected]],'Liaison posée. Tu peux vérifier son repère avec le schéma.');
      partner=partner===selected?'':selected;
      tell(partner?labels.get(partner)+' sélectionnée. Choisis la seconde borne.':'Sélection annulée.');
      redraw();
    }
  }
  container.addEventListener('click',onClick);
  const assessment = inspectAc60Wires(wires);
  apply(!options.resuming && (assessment.missing.length > 0 || assessment.extra.length > 0));
  render(true);
  const cleanup = () => container.removeEventListener('click',onClick);
  cleanup.getState = snapshot;
  cleanup.render = render;
  return cleanup;
}
