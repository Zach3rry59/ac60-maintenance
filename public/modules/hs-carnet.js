import {advanceHint,diagnosisHints} from './hs-canal.js';
import {contracts} from './hs-canal-board.js';

// Le carnet explique les conventions de jeu. Sa lecture ne déplace ni le
// joueur ni son matériel et ne donne aucun crédit pour un geste en atelier.
export const lessons=[
  {id:'arrivee',title:'Trouver son chemin',name:'Jo',
    tips:[
      ['ZQSD','Marche avec ZQSD ou WASD. Maj pour courir. Tab libère le curseur.'],
      ['V / G','V liste les lieux. G suit l’objectif. Sur place, vise puis utilise E ou le clic.'],
      ['T','Dans Missions, épingle une course et note tes indices. Contacts sert à appeler. Messages conserve les tickets.']
    ],
    question:'« Je t’attends au stock. Tu veux y aller alors que G te conduit au bureau. Tu fais quoi ? »',
    answers:['Je rappuie sur G','Je choisis Stock avec V','J’ouvre les messages'],correct:1,
    why:'V te laisse choisir ta destination. G suit la mission en cours. Tu gardes la main pour agir à l’arrivée.'},
  {id:'badge',title:'Le premier salaire',name:'Sylvie',
    tips:[
      ['7 h','Sonne à l’accueil, signe chez Bernard et récupère ton badge sur le bureau. Pointe et passe au vestiaire.'],
      ['17 h','Rends la trousse au casier 004. Pour finir plus tôt, maintiens E à la pointeuse. Ton enveloppe reste à l’accueil.'],
      ['Prime','Ton contrat prévoit 5 € par service travaillé, plus 1 € par petite palette partie en camion. Les courses se comptent à part.']
    ],
    question:'« Quatre petites produites. Deux partent ce soir, deux restent au quai. Tu vérifies ma paie ? »',
    answers:['5 €','9 €','7 €'],correct:2,
    why:'Le bulletin du jour compte le fixe et les deux petites expédiées. Celles restées au quai compteront le jour de leur départ.'},
  {id:'magasin',title:'Le colis de Jo',name:'Jo',
    tips:[
      ['Stock','Après la livraison, regarde le rayon Q2 dans le magasin près du café. Passe chez Dédé avec l’avance de Jo.'],
      ['O','O ouvre le carton en main. Au magasin, glisse les deux fusibles sur le rayon Q2. Rapporte le reste du colis à Jo.'],
      ['I','Dans l’inventaire, glisse un objet sur 1 à 8. O ouvre aussi la trousse empruntée. Le clic droit remonte d’un geste puis range l’outil.']
    ],
    question:'« Mon raccourci de cadenas est gris. Tu m’en as fait un double avec le chiffre 6 ? »',
    answers:['Je retrouve le cadenas posé','Je change de case','J’en prends un autre avec 6'],correct:0,
    why:'La ceinture pointe vers un seul exemplaire. Un cadenas resté sur une machine y reste aussi après une sauvegarde.'},
  {id:'balisage',title:'La pile en équilibre',name:'Jo',
    tips:[
      ['Zone','Vise les deux repères au sol. La chaîne relie les plots. Pose la pancarte sur la chaîne pour garder tes points.'],
      ['Pile','Au compresseur bleu, la tirette jaune commande la retenue de A. Dans le jeu, une pile levée sans retenue peut tomber à la coupure.'],
      ['Air','Tourne la vanne bleue avec la souris. Maintiens la purge et observe l’aiguille du manomètre.']
    ],
    question:'« La vanne est fermée, l’aiguille indique encore 4 bar. Pourquoi ? »',
    answers:['Le manomètre affiche la pile','La pression reste dans le circuit','Q1 indique 4 bar'],correct:1,
    why:'Le jeu conserve la pression restante. Relâcher la purge interrompt la baisse. La retenue a son propre geste.'},
  {id:'q1',title:'Deux machines, deux Q1',name:'Sylvie',
    tips:[
      ['Flanc','À gauche de chaque armoire, la poignée rouge commande son propre Q1. La fiche de la machine reste indépendante.'],
      ['Clés','Tire une anse vers le bas. Clique avec le cadenas associé. Récupère les clés au crochet indiqué et pose l’étiquette.'],
      ['C','Prends le dossier dans la pochette du poste. Ouvre Distribution A / B avec C pour comparer les contacts et les voyants.']
    ],
    question:'« Q1 de A est ouvert. Que sais-tu de la fiche de A et du poste B ? »',
    answers:['B est forcément coupé','La fiche de A est retirée','Il faut les vérifier séparément'],correct:2,
    why:'Dans la simulation, la fiche alimente l’entrée de Q1. Même sur 0, l’amont peut rester alimenté. B a son propre circuit.'},
  {id:'appareils',title:'Le pupitre noir',name:'Jo',
    tips:[
      ['VAT','VAT en main, clique dans le vide ou appuie sur F pour l’autotest. Sur un appareil, le clic donne accès aux bornes.'],
      ['Armoire','Sur le poste arrêté, tire la poignée vers la droite. Dans la mission de A, vise Q2 puis 1 et 3 entre les deux autotests du VAT.'],
      ['Q2','Dans le diagnostic du jeu, le multimètre sur Ω compare les paires 1–2 et 3–4. À main vide, tire le tiroir pour échanger la cartouche identifiée.']
    ],
    question:'« J’ai un résultat indéterminé sur la cartouche. Je peux la déclarer grillée ? »',
    answers:['Je vérifie les contacts','Je valide la panne','Je teste seulement le VAT'],correct:0,
    why:'Un contact manquant empêche la lecture. Le jeu exige un relevé valide sur la cartouche concernée avant son échange.'},
  {id:'fils',title:'Le fil qui manque',name:'Jo',
    tips:[
      ['Vis','Avec le tournevis en main, clique sur le composant puis glisse de côté sur une vis. Une vis desserrée peut interrompre le circuit.'],
      ['Pince','Sur un fil du jeu, glisse vers le bas pour couper ou vers le haut pour réparer. Un geste dangereux peut déclencher une alerte.'],
      ['Repère','Sur Q2, déplace de côté un fil desserré pour le garer. Regarde son numéro et celui de sa borne sur le schéma.']
    ],
    question:'« Je quitte après avoir coupé un fil sur B. Au retour, qu’est-ce que je retrouve ? »',
    answers:['Deux armoires en panne','Le même fil coupé sur B','Un fil réparé tout seul'],correct:1,
    why:'La partie conserve le poste, la borne et le défaut. La remise en état se joue sur ce même conducteur.'},
  {id:'ligne',title:'Du stock au camion',name:'Sylvie',
    tips:[
      ['E / X','Maintiens E pour porter deux petites au stock. X pose la pile, Maj + X en pose une. Jo alimente A et place un grand support sur B.'],
      ['Pupitre','Marche auto entraîne A et B. Pause ne touche que le poste choisi. Pour un galet coincé, tire la cale orange du mini-jeu puis demande la reprise.'],
      ['Quai','Appelle Sylvie via T puis Contacts. Sur B, vérifie le bon et le détecteur QUA-1 avant de choisir Charger le camion.']
    ],
    question:'« Le quai est vide, mais QUA-1 détecte une charge. Tu as vu la pancarte devant le capteur ? »',
    answers:['Je commande un autre camion','Je relance A','Je range la pancarte au support'],correct:2,
    why:'La pancarte peut masquer le faisceau. Compare le voyant et l’entrée de B. Le camion accueille neuf grandes palettes au maximum.'},
  {id:'quartier',title:'Après le service',name:'Jo',
    tips:[
      ['Quartier','Surveille faim, soif, énergie, hygiène et toilettes. Achète au comptoir, ouvre le carton, prends un article en main puis utilise U hors cible.'],
      ['Argent','Recycle canettes et bouteilles vides. Sur T, le Portefeuille permet de déposer ou de retirer des espèces.'],
      ['0 bis','Récupère le carton du quai pour bricoler le toit. Dors pour lire le bilan. Au menu, Jeu libre garde sa propre partie et Entraînements propose des exercices.']
    ],
    question:'« J’ai appuyé sur Encaisser au recycleur. Mes pièces sont où ? »',
    answers:['Dans la trappe à vider','Déjà sur mon compte','Dans la paie de demain'],correct:0,
    why:'Prends les pièces dans la trappe pour les mettre en poche. Le dépôt en banque est un geste distinct.'}
];

const known=(s,id)=>s?.training?.lessons?.[id]===true;
export const lessonProgress=s=>({done:lessons.filter(l=>known(s,l.id)).length,total:lessons.length});
export function answerLesson(s,id,index){
  const lesson=lessons.find(l=>l.id===id);
  if(!lesson||index!==lesson.correct)return false;
  const training=s.training??={};
  (training.lessons??={})[id]=true;
  return true;
}


// Illustrations originales, sans valeur lue sur les machines ni schéma de câblage.
const drawings={
  arrivee:'<path fill="#fffdf3" d="M12 23 54 11l51 13 43-12v65l-43 12-51-13-42 12Z"/><path d="M54 11v65m51-52v65" opacity=".5"/><path d="M26 70q40-58 69-22l22 4" stroke-dasharray="4 6" stroke-width="4"/><circle cx="26" cy="70" r="6" fill="#ffc652"/><path d="M119 60q-16-18-16-30a16 16 0 1 1 32 0q0 12-16 30" fill="#eb6944"/><circle cx="119" cy="30" r="6" fill="#fffdf3"/>',
  badge:'<rect x="22" y="23" width="116" height="66" rx="8" fill="#fffdf3"/><path d="M23 41h114V30q0-6-6-6H29q-6 0-6 6Z" fill="#ffc652"/><rect x="70" y="8" width="20" height="23" rx="4" fill="#4a948d"/><circle cx="51" cy="57" r="8" fill="#93bcb1"/><path d="M36 78q15-24 30 0Z" fill="#93bcb1"/><path d="M79 76h45"/><text x="79" y="67">004</text>',
  magasin:'<path d="m31 35 46-19 51 18v41L81 91 31 73Z" fill="#d78a3b"/><path d="m31 35 50 17v39L31 73Z" fill="#f3b35d"/><path d="m31 35 46-19 51 18-47 18Z" fill="#ffdb8d"/><path d="m52 26 52 17v17l11-3V40L63 21Z" fill="#fff2bb"/><g transform="skewY(17)"><rect x="40" y="32" width="31" height="24" fill="#fffdf3"/><text x="43" y="50">JO</text></g>',
  balisage:'<path d="M30 28q48 32 101 0" stroke-dasharray="5 4" stroke-width="5"/><g fill="#e66f3a"><path d="M10 80h40L34 16h-9Z"/><path d="M110 80h40l-16-64h-9Z"/></g><path d="M22 40h16l4 15H18Zm100 0h16l4 15h-24Z" fill="#fffdf3"/><path d="M7 84h45m55 0h45" stroke-width="6"/><rect x="61" y="39" width="38" height="29" rx="4" fill="#ffc652"/><text x="75" y="61">!</text>',
  q1:'<rect x="33" y="6" width="94" height="90" rx="8" fill="#ffc652"/><circle cx="81" cy="54" r="26" fill="#16424c"/><text x="41" y="60">0</text><text x="77" y="23">I</text><g transform="rotate(-44 81 54)"><rect x="70" y="22" width="22" height="64" rx="5" fill="#e7643d"/><path d="M81 31v10" stroke="#fffdf3" stroke-width="6"/></g>',
  appareils:'<path d="M43 32v43q0 20 24 11l7-9M117 32v43q0 20-24 11l-7-9"/><rect x="58" y="9" width="44" height="75" rx="6" fill="#ffc652"/><rect x="63" y="18" width="34" height="21" fill="#dde7d8"/><text x="72" y="35">Ω</text><circle cx="80" cy="58" r="12" fill="#153e48"/><path d="m80 58 6-7" stroke="#fffdf3"/><path d="M43 11v19m74-19v19"/><path d="M43 30v29" stroke="#dc4f3b" stroke-width="10"/><path d="M117 30v29" stroke-width="10"/>',
  fils:'<path d="M21 25h46l9 6m14 1 11-7h38" stroke-width="7" stroke="#ca7431"/><path d="M21 25h39m48 0h31" stroke-width="13"/><path d="m64 16 31 40H66l29-40-7 29H71Z" fill="#a2c3bd"/><path d="m73 53-18 33m33-33 18 33" stroke-width="15"/><path d="m73 53-18 33m33-33 18 33" stroke="#e7643d" stroke-width="10"/><circle cx="80" cy="47" r="8" fill="#fffdf3"/>',
  ligne:'<rect x="8" y="26" width="89" height="46" rx="4" fill="#8fb9b4"/><path d="M97 72v-35h27l21 23v12Z" fill="#ffc652"/><path d="M106 45h15l14 15h-29Z" fill="#fffdf3"/><circle cx="32" cy="75" r="11" fill="#183c48"/><circle cx="120" cy="75" r="11" fill="#183c48"/><path d="M21 37h34v20H21Zm35 0h28v20H56Z" fill="#ffcd88"/><path d="M18 60h69v5H18Z" fill="#d2773f"/>',
  quartier:'<path d="M29 43 79 9l51 34v44H29Z" fill="#f1ca83"/><path d="M14 47 79 5l66 42" stroke-width="7"/><path d="M44 87V52h30v35" fill="#498982"/><rect x="87" y="49" width="29" height="22" fill="#fffdf3"/><path d="M102 49v22m-15-11h29M16 87h127"/>'
};
const art=id=>'<svg viewBox="0 0 160 102" aria-hidden="true" fill="none" stroke="#163f48" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+drawings[id]+'</svg>';

const style=`
.hc004{--ink:#143e45;--line:#c8caba;--teal:#086762;--gold:#ffca58;display:grid;grid-template-columns:235px minmax(0,1fr);position:relative;width:min(965px,96vw);height:min(640px,94dvh);text-shadow:none;text-align:left;background:#fff9e9;box-shadow:0 6px #cabfa6,0 12px #164750,0 24px 58px #05182490;border-radius:12px;overflow:hidden;font:500 15px/1.35 "Segoe UI",system-ui,sans-serif;color:var(--ink)}
.hc004 *{box-sizing:border-box}
.hc004 :is(h2,h3,p,dl,dd){margin:0}
.hc004 button{border:0;border-radius:6px;min-height:40px;padding:8px 11px;background:transparent;color:inherit;font:inherit;font-weight:700;line-height:1.2;text-align:left;cursor:pointer}
.hc004 button:focus-visible{outline:3px solid #e9802d;outline-offset:-3px}
.hc004 aside{display:flex;flex-direction:column;background:#113f45;color:#fff8e9;min-height:0;padding:20px 12px 12px;gap:12px}
.hc004 aside h2{padding:0 9px;font-size:25px;letter-spacing:-.4px}
.hc004 aside h2 strong,.hc004 aside small{color:var(--gold)}
.hc004 nav{overflow-y:auto;overscroll-behavior:contain;display:grid;gap:4px;scrollbar-width:thin}
.hc004 nav button{display:flex;align-items:center;gap:9px;padding:7px 8px;font-size:14px;min-height:44px}
.hc004 nav button span{width:26px;height:26px;border-radius:5px;background:#ffffff16;color:#b9ddd7;display:grid;place-items:center;flex:none;font:700 13px monospace}
.hc004 nav button[data-complete=true] span{background:#a5e1c4;color:#0e4138}
.hc004 nav button[aria-current=page]{background:var(--gold);color:var(--ink)}
.hc004 nav button[aria-current=page] span{color:inherit;background:#ffe4a8}
.hc004 nav button:hover:not([aria-current=page]){background:#20555b}
.hc004 nav button[data-lesson=practice]{border:1px solid #72afa5;margin-top:8px}
.hc004 aside small{font-weight:700;display:block;padding:0 9px 5px}
.hc004 progress{display:block;width:calc(100% - 18px);height:6px;margin:0 9px;appearance:none;border:0;border-radius:5px;overflow:hidden;background:#316166}
.hc004 progress::-webkit-progress-bar{background:#316166}
.hc004 progress::-webkit-progress-value{background:var(--gold)}
.hc004 progress::-moz-progress-bar{background:var(--gold)}
.hc004 article{display:flex;flex-direction:column;min-width:0;min-height:0;background:linear-gradient(90deg,#c7bda95c,transparent 12px)}
.hc004 header,.hc004 footer{display:flex;justify-content:space-between;align-items:center;gap:9px;color:#416064;font-size:13px;font-weight:650;padding:9px 24px;flex-shrink:0}
.hc004 header{border-bottom:1px solid var(--line);letter-spacing:.08em;text-transform:uppercase}
.hc004 footer{border-top:1px solid var(--line)}
.hc004 header button,.hc004 .hc-retry{border:1px solid var(--line);min-height:34px}
.hc004 header button:hover,.hc004 .hc-retry:hover{background:#f5e9c9}
.hc004 main{overflow-y:auto;min-width:0;overscroll-behavior:contain;padding:16px 26px;flex:1}
.hc004 h3{font-size:clamp(23px,3vw,31px);letter-spacing:-.7px;line-height:1.15;color:var(--ink)}
.hc004 .hc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.hc004 svg{width:135px;height:80px;flex:none;background:linear-gradient(#2c635713 1px,transparent 1px),linear-gradient(90deg,#2c635713 1px,transparent 1px);background-size:12px 12px}
.hc004 svg text{font:900 18px monospace;fill:var(--ink);stroke:none}
.hc004 .hc-row,.hc004 .hc-mission{display:flex;align-items:baseline;gap:14px;border-top:1px solid var(--line);padding:10px 0}
.hc004 dt{flex:none;min-width:84px;font:800 14px/1.5 monospace;padding:2px 6px;text-align:center;border-radius:4px;background:#d6e8df;color:#0c5650}
.hc004 .hc-quiz{margin-top:12px;background:#f2ecd8;padding:13px 15px 15px;border-radius:7px;border-left:5px solid #e9aa31}
.hc004 .hc-quiz b{color:#7b4900;text-transform:uppercase;letter-spacing:.09em;font-size:12px}
.hc004 .hc-quiz p{font-weight:700;margin:5px 0 12px}
.hc004 .hc-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.hc004 .hc-options button{background:#fffdfa;border:1px solid #b8bdaa;font-size:14px;min-height:54px}
.hc004 .hc-options button:hover{border-color:var(--teal);background:#e2f1e8}
.hc004 .hc-options button.hc-no{background:#ffdfcd;color:#7a3116;border-color:#bd5e32}
.hc004 .hc-feedback:not(:empty){display:block;font-weight:650;margin-top:10px}
.hc004 .hc-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
.hc004 .hc-go{background:var(--teal);color:white;min-height:41px}
.hc004 .hc-go:hover{background:#11504c}
.hc004 .hc-mission{align-items:center}
.hc004 .hc-mission div{flex:1}
.hc004 .hc-mission b{color:var(--teal)}
.hc004 .hc-mission p{margin-top:3px;font-size:14px}
.hc004 .hc-summary{padding:10px 0 15px}
@media(max-width:820px),(max-height:510px){
 .hc004{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);width:min(96vw,740px);font-size:14px}
 .hc004 aside{padding:9px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px}
 .hc004 aside h2{font-size:18px}
 .hc004 aside small{padding:0 8px}
 .hc004 progress,.hc004 footer{display:none}
 .hc004 nav{display:flex;overflow-x:auto;grid-column:1/-1;touch-action:pan-x}
 .hc004 nav button{flex:none;min-height:39px}
 .hc004 nav button[data-lesson=practice]{order:-1;margin:0}
 .hc004 main,.hc004 header{padding:8px 14px}
 .hc004 svg{width:82px;height:60px}
 .hc004 .hc-row,.hc004 .hc-mission{gap:9px;padding:8px 0}
 .hc004 dt{min-width:72px;font-size:13px}
}
@media(max-width:600px){
 .hc004 .hc-options{grid-template-columns:1fr}
 .hc004 .hc-options button{min-height:42px}
 .hc004 .hc-quiz{padding:12px}
 .hc004 .hc-mission{flex-wrap:wrap}
 .hc004 .hc-mission div{min-width:65%}
}
`;

const num=i=>String(i+1).padStart(2,'0');
export function openCarnet(host,{s,save,sound,close,guide,practice=[],page}){
  const diagnostic=s.canal?.site===s.canal?.active&&contracts[s.canal?.site];
  let active=diagnostic?'practice':lessons.find(l=>l.id===page)?.id??(page==='practice'?page:lessons.find(l=>!known(s,l.id))?.id??'practice');
  host.innerHTML='<style>'+style+'</style><section class="hc004" role="dialog" aria-modal="true" aria-label="Carnet 004">'+
    '<aside><h2>Carnet <strong>004</strong></h2><div><small></small><progress aria-label="Fiches comprises"></progress></div><nav aria-label="Fiches et missions"></nav></aside>'+
    '<article><header><span></span><button type="button" data-close-carnet>Fermer ×</button></header>'+
    '<main></main><footer><span>Simulation de jeu · Aucune habilitation</span><span>Les Ateliers</span></footer></article></section>';
  const q=selector=>host.querySelector(selector);
  const nav=q('nav'),main=q('main'),bar=q('progress'),exit=()=>close();
  const element=(parent,tag,text,cls='')=>{
    const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
  };
  const button=(parent,text,action,cls)=>{
    const b=element(parent,'button',text,cls);
    b.type='button';b.onclick=action;return b;
  };
  q('[data-close-carnet]').onclick=exit;
  const completed=practice.filter(m=>m.done).length;
  const tabs=[...lessons,{id:'practice',title:diagnostic?'Diagnostic':'Missions'}].map(({id,title},i)=>{
    const b=button(nav,'',()=>{active=id;sound('paper');render();});
    b.dataset.lesson=id;
    const mark=element(b,'span','');
    b.append(title);
    return {b,id,i,mark};
  });
  function progress(){
    const {done,total}=lessonProgress(s);
    bar.max=total;bar.value=done;
    q('small').textContent=done+' / '+total+' fiches comprises';
    for(const {b,id,i,mark} of tabs){
      const book=id==='practice',checked=book?practice.length>0&&completed===practice.length:known(s,id);
      b.dataset.complete=String(checked);
      mark.textContent=checked?'✓':book?'→':num(i);
      if(id===active)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
  }
  function missions(){
    if(diagnostic){
      element(main,'h3',diagnostic.title+' · '+diagnostic.order);
      element(main,'p',diagnostic.symptom,'hc-summary');
      const hints=diagnosisHints(s),labels=['Principe','Comparaison','Geste guidé'];
      element(main,'b',hints.length?'Aide demandée · '+hints.length+' / 3':'En autonomie · aucune aide demandée');
      for(const [index,text] of hints.entries()){
        const row=element(main,'div','','hc-mission');
        element(row,'b',labels[index]);element(row,'p',text);
      }
      const actions=element(main,'div','','hc-actions');
      if(hints.length<3){
        const b=button(actions,'Demander · '+labels[hints.length],()=>{
          advanceHint(s);sound('paper');save();render();
        },'hc-retry');
        b.dataset.hintLevel=hints.length+1;
      }
      button(actions,'Revenir au poste',exit,'hc-go');
      element(main,'p','Le troisième indice active le guidage du geste avec G. Les avertissements de sécurité restent visibles sans demander d’aide.','hc-summary');
      return;
    }
    element(main,'h3','À toi de jouer');
    element(main,'p',practice.length?completed+' / '+practice.length+' missions terminées. Le guidage te mène sur place. À toi de faire le geste.':'Suis les objectifs du quartier avec G.','hc-summary');
    for(const row of practice){
      const entry=element(main,'div','','hc-mission');
      element(entry,'b',row.done?'✓':'○');
      const info=element(entry,'div','');
      element(info,'strong',row.title);
      element(info,'p',row.text);
      if(row.id&&!row.done&&guide){
        const b=button(entry,'Me guider',()=>guide(row.id),'hc-go');
        b.dataset.guide=row.id;b.setAttribute('aria-label','Me guider · '+row.title);
      }
    }
    const next=lessons.find(l=>!known(s,l.id));
    if(next)button(main,'Reprendre les fiches',()=>{active=next.id;render();},'hc-go');
  }
  function quiz(card,lesson,index,replay=false){
    card.replaceChildren();
    element(card,'b',lesson.name+' te demande');
    element(card,'p',lesson.question);
    if(known(s,lesson.id)&&!replay){
      element(card,'strong','✓ '+lesson.answers[lesson.correct]);
      element(card,'div',lesson.why,'hc-feedback');
      const actions=element(card,'div','','hc-actions');
      button(actions,'Rejouer',()=>quiz(card,lesson,index,true),'hc-retry');
      const next=lessons.slice(index+1).find(l=>!known(s,l.id))??lessons.find(l=>!known(s,l.id));
      const b=button(actions,next?'Fiche suivante →':'Voir les missions →',()=>{
        active=next?.id??'practice';sound('paper');render();
      },'hc-go');
      b.dataset.nextLesson=next?.id??'practice';
      return;
    }
    const options=element(card,'div','','hc-options');
    const note=element(card,'output','','hc-feedback');
    note.setAttribute('aria-live','polite');
    lesson.answers.forEach((text,i)=>{
      const b=button(options,text,()=>{
        if(answerLesson(s,lesson.id,i)){
          sound('stamp');save();progress();quiz(card,lesson,index);
          card.querySelector('[data-next-lesson]').focus({preventScroll:true});
        }else{
          sound('click');b.classList.add('hc-no');note.textContent='Réessaie. '+lesson.why;
        }
        if(card.getBoundingClientRect().bottom>main.getBoundingClientRect().bottom)main.scrollTop=main.scrollHeight;
      });
      b.dataset.answer=i;
    });
  }
  function render(){
    progress();
    const tab=nav.querySelector('[aria-current=page]');
    tab.scrollIntoView({block:'nearest',inline:'nearest'});
    main.replaceChildren();main.scrollTop=0;
    const index=lessons.findIndex(l=>l.id===active),lesson=lessons[index];
    q('header span').textContent=lesson?'Fiche '+num(index)+'  /  Les Ateliers':'Parcours pratique';
    if(!lesson)return missions();
    const top=element(main,'div','','hc-top');
    element(top,'h3',lesson.title);
    top.insertAdjacentHTML('beforeend',art(lesson.id));
    const list=element(main,'dl','');
    for(const [key,tip] of lesson.tips){
      const row=element(list,'div','','hc-row');
      element(row,'dt',key);element(row,'dd',tip);
    }
    quiz(element(main,'section','','hc-quiz'),lesson,index);
  }
  render();
  return {back:exit,key:e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.code))return false;
    e.preventDefault();
    const next=tabs[tabs.findIndex(t=>t.id===active)+(e.code==='ArrowRight'?1:-1)];
    if(next){next.b.click();next.b.focus({preventScroll:true});}
    return true;
  }};
}
