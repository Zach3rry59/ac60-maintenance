import {dock,dockSignal} from './hs-quai.js';

const description={
  beam:'Deux attaches, un seul panneau. Le faisceau passe sous l’ancienne attache et traverse la voie du lot. Le crochet SUPPORT se trouve à droite du voyant.',
  cell:'Observe le voyant ambre sur le boîtier. Si le faisceau est libre et le voyant reste allumé, vérifie la cellule dans la simulation.',
  input:'Sur le pupitre B, ouvre Entrées. Une valeur différente de celle du voyant indique un écart sur la liaison locale.',
  order:'La présence interdit un nouveau départ. Une fois la voie libérée, il faut encore un lot complet, un camion à quai, un bon validé et un ordre sur B.',
  buffer:'A dépose une petite palette au tampon. Tant que B ne la prend pas, elle reste au même endroit et conserve son identifiant.',
  stack:'La seconde simulation KE50 reçoit la palette en mode empilage. La séquence locale prend le relais à la fin de ce cycle.',
  fork:'La fourche monte, avance, dépose et revient. La simulation déduit sa position du temps écoulé. Elle ne modélise aucun contact de fin de course supplémentaire.',
  slots:'Place 1 à gauche, place 2 à droite. Après le retour de la fourche, la paire rejoint la sortie. Les occupations proviennent des palettes du jeu.',
  ticket:'Le bon se trouve sous l’écran de B. Sa validation enregistre un accord dans le jeu. Elle ne démarre aucun moteur.',
  truck:'Sylvie organise l’enlèvement. La position du véhicule est calculée selon le temps de trajet. Aucun détecteur de camion distinct n’est câblé.',
  transfer:'L’ordre du pupitre B lance le transfert. Le lot coupe brièvement le faisceau en passant. Le chargement et le départ du camion sont temporisés.'
};
const phases=['Au repos','Levée','Avance','Dépose','Retour'];
const forkStep=t=>!t?0:t<.13?1:t<.53?2:t<.68?3:4;
const presence=value=>value?'1 · Présence':'0 · Libre';

// Read the current world, without ticking the line or issuing commands.
export function readInstallation(s,inv,site=dock()){
  const l=s.line,sig=dockSignal(l,inv,site),m=s.machines?.[site.id]?.state;
  const pair=l.load||[],ready=l.output?.length??Number(pair.length===2);
  const sending=l.stage==='loading'||l.stage==='truck';
  return {
    beam:!sig.physical?'Libre':sig.source==='lot'?'Lot':sig.source===site.target('sign')?'Pancarte':
      sig.source.startsWith('loose-slip/')?'Étiquette':'Objet',
    cell:sig.detected?'1 · Allumé':'0 · Éteint',
    input:presence(sig.input),
    order:m&&!m.controlPowered?'Hors tension':m?.estop?'Arrêt d’urgence':m&&!m.armed?'À réarmer':
      sending?(l.running?'En cours':'Interrompu'):l.pausedB?'Reprise requise':l.running?'Regroupement':
      !ready?'Attente du lot':!(l.dock>=1)?'Attente camion':sig.input?'Voie bloquée':!l.ticket?'Bon à valider':'Ordre requis',
    buffer:l.buffer?'Occupé':'Libre',stack:l.inB&&!l.fork?'En cycle':'En attente',
    fork:phases[forkStep(l.fork)],slots:pair.length+' / 2',
    ticket:l.ticket?'Validé':'À valider',
    truck:l.stage==='truck'?'Départ':l.dock>=1?'À quai':l.pickup||l.dock?'En approche':'Absent',
    transfer:l.stage==='loading'?'Chargement':l.stage==='truck'?'Chargé':ready+' lot'+(ready>1?'s':'')+' en sortie'
  };
}

const plan=`<svg viewBox="0 0 450 140" role="img" aria-label="Vue de dessus. QUA-1 traverse la voie du lot entre le poste B et le camion. Le support est à droite de la cellule.">
  <g fill="#e1e9e9" stroke="#274559" stroke-width="2">
    <rect x="14" y="24" width="100" height="62" rx="4"/>
    <rect x="321" y="24" width="90" height="62" rx="3"/>
    <path d="M413 32h17l10 14v32h-27Z"/>
    <path d="M117 55h193m-14-10 14 10-14 10" fill="none"/>
  </g>
  <path d="M219 12v89" stroke="#b25618" stroke-width="4" stroke-dasharray="6 4"/>
  <rect x="202" y="98" width="34" height="12" rx="3" fill="#b25618"/>
  <rect x="303" y="98" width="67" height="12" rx="3" fill="#21645e"/>
  <g fill="#1e3d4d" text-anchor="middle" font-size="16" font-family="system-ui">
    <text x="64" y="61">Poste B</text><text x="366" y="61">Camion</text>
    <text x="219" y="130" font-weight="bold">QUA-1</text><text x="336" y="130">SUPPORT</text>
  </g>
</svg>`;

export function localFolio(area,{s,inv,folio,here,save,locate,site=dock()}){
  const {path,links,page,title}=folio;
  const component=key=>site.components.find(c=>c.key===key);
  const button=(key,i)=>`<button data-component="${key}"><strong>${component(key).name}</strong><span></span></button>`+
    (links[i]?`<button data-wire="${i}" aria-label="Suivre la liaison ${component(key).name} vers ${component(path[i+1]).name}"><span>${links[i]}</span><b>➜</b></button>`:'');
  area.innerHTML=`<section class="hr-dock">
    <strong>Installation réelle du jeu · B · Adaptation Les Ateliers</strong>
    <h2>B${page-17} · ${title}</h2>
    <p>En direct · Choisis un repère ou suis une flèche.</p>
    <div class="hr-path">${path.map(button).join('')}</div>
    <aside><b data-current></b><p data-description></p><button data-locate>Repérer en 3D</button></aside>
    ${page===18?plan:''}
    ${page===19?'<p data-places></p>':''}
    <p><b>Extension fictive.</b> Les 17 pages de référence AC60 décrivent le socle constructeur. Ces liaisons locales représentent la logique du jeu. Aucune borne de mesure supplémentaire n’est simulée.</p>
  </section>`;
  const q=selector=>area.querySelector(selector);
  const nodes=[...area.querySelectorAll('[data-component]')],wires=[...area.querySelectorAll('[data-wire]')];
  const locateButton=q('[data-locate]');
  function update(){
    const values=readInstallation(s,inv,site);
    for(const node of nodes){
      const el=node.querySelector('span'),value=values[node.dataset.component];
      if(el.textContent!==value)el.textContent=value;
    }
    if(page===19){
      const [a,b]=s.line.load,places='Place 1 · '+(a||'libre')+'   /   Place 2 · '+(b||'libre');
      if(q('[data-places]').textContent!==places)q('[data-places]').textContent=places;
    }
  }
  function focus(key,wire){
    for(const n of nodes)n.setAttribute('aria-pressed',String(n.dataset.component===key));
    for(const w of wires)w.setAttribute('aria-pressed',String(Number(w.dataset.wire)===wire));
    const point=component(key);
    q('[data-current]').textContent=(wire>=0?component(path[wire]).name+' → ':'')+point.name;
    q('[data-description]').textContent=description[key];
    locateButton.dataset.locate=point.target;
    here.component=key;here.localWire=wire;
  }
  for(const node of nodes)node.onclick=()=>{focus(node.dataset.component,-1);save();};
  for(const [i,w] of wires.entries())w.onclick=()=>{focus(path[i+1],i);save();};
  locateButton.onclick=()=>locate(locateButton.dataset.locate);
  focus(path.includes(here.component)?here.component:page===18?'cell':path[0],here.localWire??-1);
  update();
  const timer=setInterval(update,250);
  return ()=>clearInterval(timer);
}
