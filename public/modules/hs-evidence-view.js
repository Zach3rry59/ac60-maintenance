import {euro} from './hs-wallet.js';
import {exhibits,evidenceList,evidenceRows,payroll,movePaper,selectPassage} from './hs-evidence.js';

const css=`
.hs-ledger{--paper:#fff7e2;--ink:#193741;--gold:#ffca53;width:min(840px,100%);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;color:var(--paper);background:#193741;border-radius:12px;border:1px solid #6c9296;box-shadow:0 12px 40px #102e3680;font:500 16px/1.35 "Segoe UI",system-ui,sans-serif;text-align:left}
.hs-ledger *{box-sizing:border-box}
.hs-ledger :is(h1,h2,p){margin:0}
.hs-ledger h1{font-size:20px;letter-spacing:-.4px}
.hs-ledger h2{font:bold 23px/1 Georgia,serif;margin:4px 0 11px}
.hs-ledger :is(header,nav,footer){display:flex;align-items:center;gap:8px;padding:12px 16px}
.hs-ledger header{justify-content:space-between;background:#0e272f}
.hs-ledger nav{padding-block:9px}
.hs-ledger button{background:#304f57;color:#fffbef;border:1px solid #729093;border-radius:6px;min-height:44px;padding:6px 12px;font:700 15px/1.2 "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.hs-ledger button:focus-visible{outline:3px solid #ff7955;outline-offset:1px}
.hs-ledger button:hover{filter:brightness(1.13)}
.hs-ledger [aria-current=true],.hs-ledger [data-turn-proof]{background:var(--gold);color:#14282e;border-color:var(--gold)}
.hs-ledger .spread{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;padding:16px;background:repeating-linear-gradient(5deg,#6e4733 0px,#80543d 2px,#79503c 6px,#77503d 12px);box-shadow:inset 0 1px 9px #0e272faa;align-items:start}
.hs-ledger article{display:block;color:var(--ink);padding:16px;background:var(--paper);box-shadow:0 3px 4px #28160e75;min-width:0}
.hs-ledger article:nth-child(2){background:#fffaf0}
.hs-ledger article hr{border:0;border-top:1px dashed #7e887b;margin:12px 0}
.hs-ledger article svg{display:block;width:100%;margin-bottom:8px}
.hs-ledger article small,.hs-ledger header small{display:block;text-transform:uppercase;letter-spacing:.07em;font-size:12px;font-weight:800}
.hs-ledger header small{color:var(--gold)}
.hs-ledger article small{color:#7b3824}
.hs-ledger .handwritten{font:italic 600 18px/1.3 Georgia,serif;color:#254583;overflow-wrap:anywhere}
.hs-ledger .stamp{margin:16px auto 10px;padding:6px;transform:rotate(-5deg);border:3px double #94452e;color:#94452e;width:max-content;max-width:95%;font-weight:900;text-align:center;text-transform:uppercase}
.hs-ledger article [data-passage]{width:100%;display:flex;align-items:center;justify-content:space-between;gap:5px;margin:2px 0;background:#f0e7ce;color:#122f38;border:1px solid #d5c9ab;font-size:15px;min-height:42px;font-variant-numeric:tabular-nums}
.hs-ledger [data-passage] i{font:500 12px/1.2 system-ui}
.hs-ledger article [data-passage].matched{background:#d2f3d9;border-color:#457060;color:#163f35}
.hs-ledger article [data-passage][aria-pressed=true]{background:#ffcf67;color:#182f36;box-shadow:inset 0 0 0 2px #c3691a}
.hs-ledger footer{justify-content:space-between}
.hs-ledger .caption{position:sticky;bottom:0;background:#193741;border-top:1px solid #9aab9e;box-shadow:0 -4px 8px #2c20182e;padding:10px 16px;z-index:1}
.hs-ledger .caption b{color:var(--gold)}
.hs-ledger .fold{padding:18px 0;border-bottom:1px dashed #af9a83;box-shadow:0 6px 6px -6px #9f865f}
.hs-ledger .slide{transform-origin:0 50%;animation:hs-unfold .3s ease-out}
.hs-ledger .slide.froid{transform-origin:center}
@keyframes hs-unfold{from{transform:perspective(780px) rotateY(76deg);opacity:.2}}
@media(prefers-reduced-motion:reduce){.hs-ledger .slide{animation:none}}
@media(max-width:600px){
 .hs-ledger{font-size:14px}
 .hs-ledger :is(header,nav,footer),.hs-ledger .caption{padding:9px}
 .hs-ledger h1,.hs-ledger h2{font-size:17px}
 .hs-ledger nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:5px}
 .hs-ledger button{font-size:13px;padding:5px}
 .hs-ledger .spread{padding:8px;gap:6px}
 .hs-ledger article{padding:8px}
 .hs-ledger article [data-passage]{font-size:13px;gap:2px;flex-wrap:wrap}
 .hs-ledger article small{font-size:10px}
 .hs-ledger .handwritten{font-size:15px}
}
`;

const num=i=>String(i+1).padStart(2,'0');
function portrait(){
  const uniforms=['#17485a','#dd9342','#6f9084','#904f42'],skin=['#a8674e','#db9f79','#864731','#f2bd99'];
  const faces=evidenceRows({}).map((_,i)=>{
    const x=22+(i%6)*46,y=44+Math.floor(i/6)*55,hat=i%3?'#ffc448':'#ebe2c6';
    return `<g transform="translate(${x},${y})"><path d="M-23 42v-9q0-12 12-15h22q12 3 12 15v9" fill="${uniforms[i%4]}"/>
      <path d="M-12 20l5 22m19-22L7 42" stroke="#fdf1af" stroke-width="4"/>
      <rect x="-13" width="26" y="-13" height="32" rx="10" fill="${skin[(i*3)%4]}"/>
      <path d="M-16-5Q-16-22 0-22Q16-22 16-5h3v3h-38v-3" fill="${hat}"/>
      <path d="M-5-1v5M5-1v5" stroke="#352a25" stroke-width="2"/><path d="M-5 10q5 5 10 0" fill="#fff3cd"/></g>`;
  }).join('');
  return `<svg role="img" aria-label="Douze collègues devant le quai" viewBox="0 0 276 140"><rect width="276" height="140" fill="#637886"/><path d="M0 10h276M32 0v75M248 0v75" stroke="#a8b2a1" stroke-width="8"/>${faces}</svg>`;
}

function pages(s,id,p){
  const rows=evidenceRows(s),pay=payroll(s);
  function mark(code,text,caption=''){
    return `<button data-passage="${code}" aria-pressed="${p.selected===code}" class="${p.pair?.includes(code)?'matched':''}">${caption?'<i>'+caption+'</i>':''}${text}</button>`;
  }
  const dates=prefix=>rows.map((r,i)=>mark(prefix+i,r.date,num(i))).join('');
  if(id==='verrerie')return [
    `<small>Verrerie · 004</small><h2>Pointage</h2>22 h – 6 h · 8 h<br>${dates('nuit')}`,
    p.opened?`<small>Les Ateliers · 004</small><h2>Mon contrat</h2><p class="handwritten" data-name></p><hr>Embauche · J${Number(s.contract?.day)||1}
      ${mark('embauche',pay.signed)}<p class="handwritten">Bernard, PDG</p><div class="stamp">Copie</div>Tirage n° 1${mark('copie','004')}`:
      '<small>Les Ateliers</small><h2>Mon portefeuille</h2><div class="stamp">004</div>J’ai gardé le double du contrat. Même le café de Bernard a laissé sa signature.'
  ];
  if(id==='brasserie')return [
    `<small>Service de nuit · 004</small><h2>Vacations</h2>${rows.length} nuits de 8 h<br>22 h – 6 h<br>${euro(pay.hourly)} / h<hr>Une vacation${mark('unite',euro(rows[0].amount))}
      <hr>Total · 96 h${mark('total',euro(pay.total))}<p>Émargements reçus<br>0 sur 12</p>`,
    `<small>Brasserie · 004</small><h2>Caisse</h2><div class="fold">REÇU N° 126<br>Règlement des nuits</div>`+(p.opened?
      `Date de retrait${mark('jour',pay.withdrawn)}Retiré en espèces${mark('retrait',euro(pay.total))}<div class="stamp">Acquitté</div><p class="handwritten">Bernard, PDG</p>`:
      '<p class="fold">Le bas est replié sous le ticket.</p>')
  ];
  return [
    `<small>Docks · 004</small><h2>Relève</h2>Début · 22 h${dates('date')}`,
    p.opened?`<small>Dos de la photo</small><h2>Sylvie</h2><span class="handwritten">Mes nuits</span>${rows.map((r,i)=>mark('nom'+i,'<span class="handwritten">'+r.name+'</span>',num(i))).join('')}`:
      `${portrait()}<p class="handwritten">L’équipe du quai</p><hr>Une trace de stylo traverse le papier.`
  ];
}

export function openEvidence(host,{s,id,close,save,sound=()=>{}}){
  const ids=evidenceList(s);
  if(!ids.includes(id))id=ids[0];
  if(!id){close('Aucun relevé au dossier. Termine un essai pour le récupérer.');return;}
  function render(status,animation=false){
    const ref=exhibits[id],p=s.canal.evidence?.[id]||{};
    const pairing=p.pair?ref.finding:'Touche deux passages pour les rapprocher.';
    const text=status==='wrong'?ref.question:status==='hint'?p.hint>1?ref.help:ref.clue:
      p.selected?'Un passage retenu. Choisis le second ou retouche le premier pour annuler.':pairing;
    const top=host.querySelector('.hs-ledger')?.scrollTop||0;
    host.innerHTML=`<style>${css}</style><section class="hs-ledger" role="dialog" aria-label="Dossier du 004">
      <header><div><small>Quai des Fondeurs · 004</small><h1>Le deuxième registre</h1></div><button data-close-proof>Ranger</button></header>
      <nav>${ids.map(k=>`<button data-page="${k}" aria-current="${id===k}">${exhibits[k].title}${s.canal.evidence?.[k]?.pair?' ✓':''}</button>`).join('')}</nav>
      <footer><button data-turn-proof>${p.opened?ref.undo:ref.action}</button><button data-proof-hint>${p.hint?'Aide complète':'Indice d’Inès'}</button></footer>
      <div class="spread">${pages(s,id,p).map((html,i)=>`<article class="${animation&&i?'slide '+id:''}">${html}</article>`).join('')}</div>
      <div class="caption" aria-live="polite"><b>${p.pair&&status!=='wrong'?'Mes notes · ':''}</b>${text}</div>
    </section>`;
    const q=sel=>host.querySelector(sel);
    if(q('[data-name]'))q('[data-name]').textContent=s.contract?.name||'004';
    q('.hs-ledger').scrollTop=top;
    q('[data-close-proof]').onclick=()=>close();
    for(const b of host.querySelectorAll('[data-page]'))b.onclick=()=>{id=b.dataset.page;sound('paper');render();};
    function perform(action,code){
      const status=action==='select'?selectPassage(s,id,code):movePaper(s,id,action)&&action;
      save();sound(status==='matched'?'stamp':'paper');render(status,action==='turn');
      const focus=code?'[data-passage="'+code+'"]':action==='turn'?'[data-turn-proof]':'[data-proof-hint]';
      q(focus)?.focus({preventScroll:true});
    }
    q('[data-turn-proof]').onclick=()=>perform('turn');
    q('[data-proof-hint]').onclick=()=>perform('hint');
    for(const b of host.querySelectorAll('[data-passage]'))b.onclick=()=>perform('select',b.dataset.passage);
  }
  render();
  return {back(){
    if(!s.canal.evidence?.[id]?.selected)return close();
    movePaper(s,id,'clear');save();render();
  }};
}
