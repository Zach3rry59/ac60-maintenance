// Intervention et bilan de la platine pédagogique. Le temps de diagnostic est
// le temps écoulé de la séance, indépendant de l'horloge de simulation.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reasons = {
  'primary-overvoltage': 'surtension au primaire',
  'secondary-short': 'court-circuit du secondaire en amont de sa protection',
  'load-overvoltage': 'surtension sur le récepteur 24 V'
};

export function validTrafficDamage(type, damage) {
  if (type === 'tpTransformer230' || type === 'tpTransformer400')
    return damage === 'primary-overvoltage' || damage === 'secondary-short';
  return ['tpRelayAC','tpLampRed','tpLampAmber','tpLampGreen'].includes(type) && damage === 'load-overvoltage';
}

export function newIntervention(now = Date.now()) {
  return {startedAt: now, endedAt: null, attempts: 0, wrongChoices: 0, resolved: false,
    unsafeAttempts: 0, lastUnsafe: '', vat: false, beforeMeasure: null, afterMeasure: null};
}

export function refuseManeuver(session, message) {
  session.unsafeAttempts++;
  session.lastUnsafe = message;
  return message;
}

export function replaceTrafficPart(session, state, id) {
  if (state.power || !session.locked || !session.vat)
    throw Error('Ouvre Q0, pose le cadenas et effectue la VAT simulée avant le remplacement.');
  const component = state.components.find(c => c.id === id);
  if (!component?.damage) throw Error('Cet appareil est en état dans le modèle.');
  delete component.damage;
  delete state.runtime[id];
}

export function resetTrafficBreaker(state,id) {
  if(state.power)throw Error('Ouvre Q0 avant de réarmer cette protection dans le TP.');
  if(!state.runtime[id]?.localTrip)throw Error('Cette protection n’a pas déclenché.');
  delete state.runtime[id].localTrip;
  state.controls[id]=false;
}

const samePair = (a,b,red,black) => (a === red && b === black) || (a === black && b === red);
export function finishDiagnosis(session, state, measurement, now = Date.now()) {
  if (session.resolved) return;
  session.resolved = true;
  session.endedAt = now;
  session.beforeMeasure = measurement;
  // Lever uniquement le défaut injecté. Les appareils, la position des pointes,
  // les contacts et les temporisations restent ceux de l'essai de l'élève.
  state.projectId = state.projectId.split('/fault/')[0];
}

export function captureRemeasure(session, reading) {
  const before = session.beforeMeasure;
  if (session.resolved && before && samePair(before.red, before.black, reading.red, reading.black) &&
      reading.mode === before.mode && reading.power === before.power && ['ok','open'].includes(reading.status)) session.afterMeasure = reading;
}

function displayReading(m) {
  return m.status === 'open' ? 'OL' : Number(m.value).toLocaleString('fr-FR',{maximumFractionDigits:2})+' '+esc(m.unit);
}

export function interventionPanel(session,state) {
  const damaged = state.components.filter(c => c.damage);
  const controls = '<button data-tp-lock aria-pressed="'+session.locked+'">'+
    (session.locked?'Retirer le cadenas Q0':'Verrouiller Q0 hors tension')+'</button>'+
    '<button data-tp-vat>Effectuer la VAT simulée</button>';
  const stage = state.power?'Ouvrir Q0 pour préparer une intervention.':!session.locked?'Q0 ouvert. La condamnation reste à réaliser.':
    session.vat?'Q0 condamné. Absence de tension vérifiée dans la simulation.':'Q0 condamné. Identifier le circuit du feu et contrôler l’absence de tension.';
  const parts = damaged.map(c => '<p class="b-warning">'+esc(c.id)+' · appareil endommagé ('+reasons[c.damage]+'). '+
    '<button data-tp-replace="'+esc(c.id)+'">Remplacer '+esc(c.id)+'</button></p>').join('');
  const protections=state.components.filter(c=>c.type==='tpBreaker2'&&state.runtime[c.id]?.localTrip).map(c=>
    '<p class="b-warning">'+esc(c.id)+' a déclenché. Contrôle le circuit avant de refermer. <button data-tp-reset="'+esc(c.id)+'">Réarmer '+esc(c.id)+'</button></p>').join('');
  return '<div class="tp-intervention" data-tp-intervention><strong>Intervention sur le feu</strong><p>'+stage+'</p><div class="b-row">'+controls+'</div>'+
    '<details><summary>Repères de consignation</summary><p>Le cadenas matérialise la condamnation de Q0 en position ouverte. Le bouton de VAT représente ici le contrôle avec un vérificateur dédié sur le circuit identifié. Le multimètre de mesure est un outil distinct.</p>'+
    '<p>Avant remise en service, vérifier la fin des travaux, le remontage des protections et la libération de la zone. La levée de consignation sur équipement relève des personnes habilitées selon la procédure du site.</p>'+
    '<a href="https://www.inrs.fr/media.html?refINRS=ED%206109" target="_blank" rel="noopener noreferrer">INRS · Consignations et déconsignations, ED 6109</a></details>'+
    parts+protections+'<p data-tp-unsafe>Fausses manœuvres refusées · '+session.unsafeAttempts+(session.lastUnsafe?' · '+esc(session.lastUnsafe):'')+'</p></div>';
}

export function diagnosisSummary(session) {
  if (!session.attempts) return '';
  let summary='<p data-tp-attempts>Désignations · '+session.attempts+' · erronées · '+session.wrongChoices+'</p>';
  if (!session.resolved) return summary;
  const elapsed=Math.max(0,Math.floor((session.endedAt-session.startedAt)/1000));
  summary+='<section data-tp-diagnosis-summary><strong>Bilan du dépannage</strong><p>Durée · '+Math.floor(elapsed/60)+' min '+elapsed%60+
    ' s. '+(session.revealed?'Solution consultée. ':'')+'Le simulateur a retiré le défaut pour la contre-mesure. Le journal conserve tes mesures.</p>';
  const before=session.beforeMeasure, after=session.afterMeasure;
  if (before) summary+='<p>Avant remise en état · '+esc(before.red)+' / '+esc(before.black)+' · '+displayReading(before)+'</p>'+
    (after?'<p data-tp-after>Après remise en état · '+displayReading(after)+'</p>':
      '<p>Reprends une mesure entre ces deux bornes, dans le même mode et le même état d’alimentation, puis utilise « Consigner cette mesure ».</p>');
  return summary+'</section>';
}
