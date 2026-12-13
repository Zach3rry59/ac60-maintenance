import {solved} from './hs-evidence.js';
import {euro} from './hs-wallet.js';

export const contracts={
  verrerie:{
    title:'Verrerie du Canal',station:'B',fee:1800,order:'V–61',color:'#974327',
    symptom:'Le pupitre B reste noir. Sur A, les petites palettes attendent leur tour.',
    proof:'Une feuille de pointage pleine de tampons violets. Mon contrat est dans le portefeuille.',
    exhibit:'Pointage'
  },
  brasserie:{
    title:'Brasserie du Pont',station:'A',fee:2200,order:'B–28',color:'#805316',
    symptom:'L’écran de A s’est éteint au changement de lot. Le poste B répond toujours.',
    proof:'Un ticket replié dans une feuille de paie. Ça sent encore le houblon.',
    exhibit:'Reçu de caisse'
  },
  froid:{
    title:'Froid des Docks',station:'B',fee:2600,order:'F–09',color:'#1d566f',
    symptom:'Le poste B ne répond plus. Le quai se remplit et le chauffeur a fini ses mots croisés.',
    proof:'Une photo cornée dans le carnet de relève. Quelqu’un a appuyé fort avec son stylo.',
    exhibit:'Photo d’équipe'
  }
};
const sites=Object.keys(contracts);
const endings={
  public:{
    label:'Prévenir la presse',
    intent:'Le journal publiera les deux registres sans les noms de l’équipe. Les trois directions devront s’expliquer devant la ville.',
    title:'La une du Canal',
    text:'« Douze nuits, un seul badge ». Le journal a tout vendu avant neuf heures. Les trois usines ouvrent leurs comptes à une enquête publique. Le patron de la brasserie en a déjà acheté soixante exemplaires.',
    reply:'Il paraît que le patron veut toutes les copies. Il vient de découvrir les photocopieuses. Ça va lui faire un choc.'
  },
  union:{
    label:'Saisir les élus du personnel',
    intent:'Les élus recevront les pièces originales. Les collègues décideront ensemble de la suite, autour de la table des négociations.',
    title:'Les douze enveloppes',
    text:'Les élus retrouvent les douze salariés. À la fin des négociations, chacun récupère sa paie. À la place du vieux registre, un tableau des heures signé par l’équipe est installé dans les trois ateliers.',
    reply:'On a compté deux fois. Douze enveloppes, douze collègues. Et pour la première fois, le badge 004 n’a rien touché.'
  }
};

// Les scellés suivent l’ordre des retours chez Inès, quel que soit le site choisi en premier.
export function boardState(canal){
  const done=Object.keys(canal.finished||{}).filter(id=>sites.includes(id)&&canal.finished[id]);
  const active=sites.includes(canal.active)&&!done.includes(canal.active)?canal.active:null;
  const left=sites.filter(id=>!done.includes(id)&&id!==active);
  const choice=!left.length&&!active&&Object.hasOwn(endings,canal.choice)?canal.choice:null;
  const stage=choice?'epilogue':active?(canal.ready?'report':'route'):left.length?'pick':solved(canal)?'decision':'investigation';
  return {stage,done,active,choice,order:[...done,...(active?[active]:[]),...left]};
}

function welcome({stage,done,active,choice},c){
  if(stage==='investigation'){
    const n=done.filter(id=>c.evidence?.[id]?.pair).length;
    return 'À quelle date t’as signé, déjà ? '+(n?'Tu as déjà fait '+n+' rapprochement'+(n>1?'s':'')+'. ':'')+'Ouvre les pièces ici, sur la table du 17 ou dans Missions sur ton téléphone.';
  }
  if(stage==='epilogue')return endings[choice].reply;
  if(stage==='decision')return 'Tes trois rapprochements concordent. Bernard avait inventé le 004 pour encaisser les nuits de douze collègues. Il t’a donné le numéro pour avoir un visage à montrer en cas de contrôle. Sylvie a gardé les noms. À qui confie-t-on les preuves ?';
  if(stage==='report')return 'Le poste '+contracts[active].station+' répond de nouveau. Je joins la pièce au dossier. La prime tient compte des incidents, 2 € en moins par incident.';
  if(stage==='route')return 'Ton bon est toujours ouvert. Va voir le poste '+contracts[active].station+' et reviens me faire ton rapport. Tu peux reprendre là où tu en étais.';
  if(!done.length)return 'Bienvenue au Canal ! Ta maison, c’est le 17. Jo dit que tu sais lire un schéma. Lui, il lit surtout le menu. Tu commences par quel atelier ?';
  if(done.length===1)return 'J’ai classé ta première pièce. Bernard est en prison, mais ses comptes continuent de me donner du boulot. Tu prends quel atelier ?';
  return 'Deux pièces. Encore un bon à vérifier et on saura pourquoi Sylvie gardait toujours du papier carbone dans son tiroir.';
}

const portrait=`<svg viewBox="0 0 100 100" aria-hidden="true">
  <circle cx="50" cy="50" r="48" fill="#87c4b8"/>
  <path fill="#332124" d="M22 48Q24 14 53 14Q80 13 80 46L86 93H15Z"/>
  <path fill="#11656e" d="M4 100Q8 79 42 74H58Q91 79 96 100"/>
  <path stroke="#f7cd5d" stroke-width="8" d="M24 80L34 100M74 80L64 100"/>
  <path fill="#934327" d="M42 61H59V80L50 90L42 80"/>
  <path fill="#b9744c" d="M28 34H73V53Q73 67 52 76Q30 72 28 54Q19 54 22 43H28Z"/>
  <path d="M46 51L48 60H55L53 51M63 37H74V54Q71 72 52 76L57 69L66 59L67 45" fill="#9a543b"/>
  <path stroke="#332124" stroke-width="2.6" stroke-linecap="round" fill="none" d="M32 46L42 44M59 44L68 45"/>
  <g fill="#f2dcbc"><ellipse cx="39" cy="50" rx="5" ry="3"/><ellipse cx="62" cy="50" rx="5" ry="3"/></g>
  <g fill="#332124"><circle cx="40" cy="50" r="2.8"/><circle cx="63" cy="50" r="2.8"/></g>
  <path d="M42 63Q49 65 61 61Q53 74 42 63" fill="#fff1d2"/>
  <path d="M21 33Q24 8 50 8Q78 8 80 32H89V39H18V33Z" fill="#df8e21"/>
  <path d="M44 9H55L57 31H45ZM28 29Q31 18 42 14L37 29Z" fill="#f7cd5d"/>
  <path d="M20 39H88" stroke="#98512d" stroke-width="3"/><circle cx="27" cy="56" r="3.3" fill="#f7cd5d"/>
</svg>`;

const illustrations={
  verrerie:`<path fill="#fece6b" d="M24 56V39a16 16 0 0 1 32 0v17Z"/><path fill="#ed673c" d="M32 56Q24 46 37 40L38 48L46 32Q57 54 44 56"/>
    <path d="M13 57V34Q13 13 40 13Q67 13 67 34V57M17 37H23M57 37H63M35 14V22M47 14V22M9 57H71" fill="none" stroke="#fff1ca" stroke-width="4"/>`,
  brasserie:`<path fill="#fdc560" d="M16 20Q25 4 34 20V43L26 51L16 43ZM45 20Q54 4 63 20V43L54 51L45 43Z"/>
    <path d="M14 24H36M43 24H65M14 38H36M43 38H65M16 44V58M34 44V58M45 44V58M63 44V58M25 14V7H54V14" fill="none" stroke="#fff1ca" stroke-width="3"/>`,
  froid:`<g stroke="#c6f5f8" stroke-width="4" stroke-linejoin="round" fill="none">${[0,60,120].map(a=>`<path transform="rotate(${a} 40 34)" d="M40 6V62M31 12L40 21L49 12M31 56L40 47L49 56"/>`).join('')}</g><circle cx="40" cy="34" fill="#fff1ca" r="6"/>`
};

const css=`
.hcb{--navy:#172e36;--paper:#fff8e4;--accent:#ffcb54;--green:#99e5bf;width:min(960px,100%);box-sizing:border-box;max-height:calc(100dvh - 24px);font:500 16px/1.35 "Segoe UI",system-ui,sans-serif;color:var(--paper);background:var(--navy);box-shadow:0 20px 60px #03131880;border:1px solid #79908e;border-radius:12px;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;text-align:left}
.hcb *{box-sizing:border-box}
.hcb :is(h1,h2,p){margin:0}
.hcb button{font:700 .94em/1.2 "Segoe UI",system-ui,sans-serif;color:inherit;background:#27434a;border:1px solid #789194;border-radius:6px;min-height:44px;padding:8px 14px;cursor:pointer;touch-action:manipulation}
.hcb button:hover{filter:brightness(1.13)}
.hcb button:focus-visible{outline:3px solid #ed6f39;outline-offset:3px}
.hcb button:active{transform:translateY(1px)}
.hcb button.primary{background:var(--accent);border-color:#e2af3e;color:#13262e;box-shadow:0 2px #ad7924}
.hcb [hidden]{display:none}
.hcb header,.hcb footer,.hcb .brief,.hcb .questions,.hcb .badge,.hcb .ticket,.hcb .decision{display:flex;align-items:center;gap:14px}
.hcb header,.hcb footer{padding:14px 20px}
.hcb header{border-bottom:1px solid #527077;background:#10252d}
.hcb header button{margin-left:auto}
.hcb .badge{color:#1d3439;background:var(--accent);font:900 1.65em/1 system-ui;padding:.33em .42em;border-radius:5px}
.hcb small{display:block;font:800 .76em/1.25 "Segoe UI",system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase}
.hcb header small,.hcb .brief b{color:var(--accent)}
.hcb h1{font-size:clamp(21px,3vw,27px);letter-spacing:-.02em}
.hcb .brief{padding:14px 22px}
.hcb .brief svg{width:82px;flex-shrink:0}
.hcb .brief p{margin:4px 0 0;max-width:76ch}
.hcb .questions{padding:0 20px 16px;flex-wrap:wrap;gap:8px}
.hcb .questions button{font-size:.875em}
.hcb .questions button[aria-pressed=true]{border-color:#82dccb;color:#b1fae8;background:#15514c}
.hcb .orders{background:#30494d;padding:16px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;border-block:1px solid #567478}
.hcb article{background:var(--paper);color:#163039;display:flex;flex-direction:column;border-radius:6px;overflow:hidden;box-shadow:0 2px 6px #091a1b50}
.hcb .ticket{background:var(--site);color:#fff7e2;gap:6px;padding:8px 12px}
.hcb .ticket svg{flex:none;width:59px}
.hcb .ticket h2{font-size:1.13em;margin-top:3px;line-height:1.18}
.hcb .ticket small{font-size:.74em;color:#ffefcf}
.hcb .detail{padding:13px 15px 16px;flex:1;display:flex;flex-direction:column}
.hcb .detail p{margin:7px 0 14px;flex:1}
.hcb .detail b{display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:space-between}
.hcb .detail button{min-width:100%}
.hcb .detail small{letter-spacing:.035em;border-top:1px dashed #9eac9d;padding-top:9px}
.hcb .done .detail b{color:#0a6654}
.hcb .open .detail small{color:#655f4c}
.hcb .detail :is([data-guide],[data-open-proof]){color:#fff6dd}
.hcb .detail [data-open-proof]{margin-top:8px}
.hcb .decision{flex-wrap:wrap}
.hcb footer{flex-wrap:wrap;justify-content:space-between}
.hcb footer strong{color:var(--green)}
.hcb .story{padding:14px 20px;margin:0 16px;background:#fff2c9;color:var(--navy);border-left:6px solid var(--accent)}
.hcb .story p{margin:5px 0 10px}
.hcb .story button:not(.primary){color:var(--paper)}
.hcb .story h2{font:800 1.35em/1.2 Georgia,serif}
@media(min-width:751px){.les.large .hcb{font-size:18px}}
@media(max-width:750px){
 .hcb{font-size:15px}
 .hcb .orders{grid-template-columns:1fr;padding:9px;gap:10px}
 .hcb header,.hcb footer,.hcb .brief,.hcb .questions{padding:12px;gap:9px}
 .hcb .brief svg{width:62px}
 .hcb .ticket svg{width:46px}
 .hcb header button{padding-inline:10px}
 .hcb .story{margin:0 9px;padding:12px}
}
`;
export const orderFee=(id,errors=0)=>Math.max(500,contracts[id].fee-200*errors);
function orderCard(id,canal,state){
  const job=contracts[id],paid=canal.finished?.[id],active=state.active===id;
  const evidence=paid||active&&state.stage==='report';
  const position=state.order.indexOf(id)+1;
  const fee=euro(paid?.fee??orderFee(id,active?canal.errors:0));
  const number=Number.isInteger(paid?.day)?' · J'+paid.day:'';
  const action=paid?`<small>Rapport remis${number}</small>`:
    active&&evidence?'<button class="primary" data-report>Remettre le rapport</button>':
    active?`<button data-guide="${id}">Me guider vers le site</button>`:
    state.active?'<small>En attente</small>':`<button class="primary" data-contract="${id}" aria-label="Accepter · ${job.title}">Prendre le bon</button>`;
  return `<article class="${paid?'done':'open'}">
    <div class="ticket" style="--site:${job.color}">
      <svg viewBox="0 0 80 68" aria-hidden="true">${illustrations[id]}</svg>
      <div><small>OT ${job.order} · Poste ${job.station}</small><h2>${job.title}</h2></div>
    </div>
    <div class="detail">
      <b><span>${evidence?'Pièce '+position+' · '+job.exhibit:active?'Bon en cours':'Appel de l’atelier'}</span><span>${fee}</span></b>
      <p>${evidence?job.proof:job.symptom}</p>${action}
      ${evidence?`<button data-open-proof="${id}">${canal.evidence?.[id]?.pair?'✓ Revoir':'Examiner'} · ${job.exhibit}</button>`:''}
    </div>
  </article>`;
}

function story(host,state,decide,sound){
  const publicChoice=endings.public,unionChoice=endings.union;
  function show(option){
    if(state.stage==='epilogue'){
      const ending=endings[state.choice];
      host.innerHTML=`<small>Chapitre 2 · Épilogue</small><h2>${ending.title}</h2><p>${ending.text}</p>
        <button data-evidence aria-expanded="false">Voir les preuves</button>`;
      return;
    }
    const preview=option?endings[option]:null;
    host.innerHTML=preview?
      `<h2>${preview.label}</h2><p>${preview.intent} Cette décision sera définitive.</p>
       <div class="decision"><button class="primary" data-confirm>Confirmer mon choix</button><button data-rethink>Revenir aux deux pistes</button></div>`:
      `<div class="decision"><strong>À toi de décider</strong>
        <button data-decision="public">${publicChoice.label}</button>
        <button data-decision="union">${unionChoice.label}</button></div>`;
    if(preview){
      host.querySelector('[data-confirm]').onclick=()=>decide(option);
      host.querySelector('[data-rethink]').onclick=()=>show();
    }else{
      for(const b of host.querySelectorAll('[data-decision]'))b.onclick=()=>{
        sound('paper');show(b.dataset.decision);host.querySelector('[data-rethink]').focus();
      };
    }
  }
  show();
  return ()=>{if(!host.querySelector('[data-rethink]'))return false;show();return true;};
}

export function openCanalBoard(host,{s,close,select,report,decide,guide,inspect,sound=()=>{}}){
  const c=s.canal,state=boardState(c),final=state.stage==='epilogue',resolution=state.stage==='decision';
  const pending=final&&c.morning&&!c.morning.woke;
  const prompt=pending?'C’est envoyé. Va dormir au 17. Les gens qui ont ton dossier se lèvent plus tôt que Jo.':welcome(state,c);
  const answers=[
    ['Et mon logement ?','Les clés du 17 sont à toi. Pose ton sac à la maison. Luc livre les meubles et Nina prépare des cartons de provisions.'],
    ['Pourquoi le 004 ?','Sylvie m’a laissé trois bouts de papier dans trois usines. Pour quelqu’un qui déteste les classeurs, elle a le sens du rangement.'],
    ['Comment je me repère ?','V pour les lieux, G pour suivre le bon. Prends la trousse au casier 004 de l’atelier. Quand le poste répond, rapporte-moi le bon au quai.']
  ];
  const total=state.done.reduce((sum,id)=>sum+(c.finished[id].fee??contracts[id].fee),0);
  host.innerHTML=`<style>${css}</style><section class="hcb" role="dialog" aria-labelledby="hcb-name">
    <header><span class="badge">04</span><div><small>Le Canal · Chapitre 2</small><h1 id="hcb-name">Le deuxième registre</h1></div>
    <button data-close-board>Fermer</button></header>
    <div class="brief">${portrait}<div><b>Inès · Cheffe de secteur</b><p aria-live="polite"></p></div></div>
    ${pending?'<div class="story">Accusé de réception · Dossier transmis</div>':final||resolution?'<div class="story"></div>':`<div class="questions">${answers.map(([text],i)=>`<button data-ask="${i}" aria-pressed="false">${text}</button>`).join('')}</div>`}
    <div class="orders" ${final?'hidden':''}>${state.order.map(id=>orderCard(id,c,state)).join('')}</div>
    <footer><small>Dossier n° 004 · ${state.done.length} / 3 rapports</small><strong>Primes reçues · ${euro(total)}</strong></footer>
  </section>`;
  const q=selector=>host.querySelector(selector);
  q('[data-close-board]').onclick=()=>close();
  const reply=q('.brief p');
  reply.textContent=prompt;
  const questions=host.querySelectorAll('[data-ask]');
  for(const button of questions)button.onclick=()=>{
    const active=button.getAttribute('aria-pressed')!=='true';
    for(const b of questions)b.setAttribute('aria-pressed',String(b===button&&active));
    reply.textContent=active?answers[button.dataset.ask][1]:prompt;
    sound('paper');
  };
  for(const b of host.querySelectorAll('[data-contract]'))b.onclick=()=>select(b.dataset.contract);
  const route=q('[data-guide]');
  if(route)route.onclick=()=>guide(route.dataset.guide);
  if(q('[data-report]'))q('[data-report]').onclick=()=>report();
  for(const b of host.querySelectorAll('[data-open-proof]'))b.onclick=()=>inspect(b.dataset.openProof);
  const backStory=!pending&&(final||resolution)?story(q('.story'),state,decide,sound):null;
  const proof=q('[data-evidence]'),orders=q('.orders');
  if(proof)proof.onclick=()=>{
    orders.hidden=!orders.hidden;
    proof.setAttribute('aria-expanded',String(!orders.hidden));
    proof.textContent=orders.hidden?'Voir les preuves':'Ranger les preuves';
    sound('paper');
  };
  return {back(){
    if(backStory?.())return;
    if(proof&&!orders.hidden){proof.click();return;}
    if(q('[data-ask][aria-pressed=true]')){q('[data-ask][aria-pressed=true]').click();return;}
    close();
  }};
}
