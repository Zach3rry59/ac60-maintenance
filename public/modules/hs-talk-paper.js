// The same sheet is opened on the desk, from inventory and from the phone.
const bus=[
  ['Les Ateliers','06 h 42','12 h 12','17 h 06','18 h 42'],
  ['Le Canal','06 h 47','12 h 17','17 h 11','18 h 47'],
  ['Ville voisine','06 h 58','12 h 28','17 h 22','18 h 58']
];
const euros=cents=>(cents/100).toLocaleString('fr-FR',{maximumFractionDigits:2})+' €';
const ink=`<svg viewBox="0 0 124 35" aria-label="Paraphe fictif" role="img">
  <path pathLength="1" d="M4 23 Q16 2 21 5 Q26 8 15 29 Q36 1 36 4 C42 3 26 29 32 25 Q49 9 44 19 Q40 31 54 17 C73 -1 41 36 65 21 Q87 8 74 25 Q77 28 101 17 L25 31 L117 18"/>
</svg>`;
function front(signed,day,amount,legacy){
  return `<header><span>Groupe International</span> Exemplaire unique n° 004</header>
    <h2>Contrat de travail</h2>
    <div class="hs-employer">Bernard, PDG <i>×</i> ${signed?'<b class="hs-alias"></b>':
    '<label>Pseudo <input type="text" name="pseudo" value="Alex" maxlength="18" autocomplete="off" spellcheck="false" aria-label="Pseudo fictif"></label>'}</div>
    <p><b>Opérateur de production · Lignes A et B</b></p>
    <p>À compter du jour ${day} · Service de <b>7 h à 17 h</b>.<br>Arrivée souple le jour de l’embauche.</p>
    <div class="hs-pay"><strong>${amount}</strong> <b>par journée travaillée<br>${legacy?'ancien tarif en cours':'+ 1 € par petite palette expédiée'}</b></div>
    <p>${legacy?'Dès le prochain service, 5 € de fixe et 1 € par petite palette expédiée.':'Fixe après un geste utile. Deux petites par grande, soit 2 € de prime au départ du camion.'} Courses à part. Retrait à l’accueil.</p>
    <p>Essai « Jusqu’à ce que ça marche »</p>
    <div class="hs-autographs"><div>Bernard${ink}</div><span class="hs-stamp">Vu par<br>moi-même</span>
      <div>${signed?'Signé · J'+day:'Paraphe fictif'}<div class="hs-autograph">${ink}</div></div></div>
    <footer>Hors Service · Accessoire de jeu</footer>`;
}
function back(){
  return `<header>Transports du quartier <b>Arrêt des Ateliers</b></header>
    <div class="hs-bus"><strong>4</strong> <h2>Les Ateliers<br>→ Ville voisine</h2></div>
    <p>Départs et correspondances · Jours de service</p>
    <table><thead><tr>${bus.map(([place])=>'<th>'+place+'</th>').join('')}</tr></thead>
      <tbody>${bus[0].slice(1).map((_,i)=>'<tr>'+bus.map(row=>'<td>'+row[i+1]+'</td>').join('')+'</tr>').join('')}</tbody></table>
    <p class="hs-margin">Pour Inès · garder les deux bons du Canal. — S.</p>
    <div class="hs-bleed"><span class="hs-stamp">Vu par<br>moi-même</span></div>
    <footer>Ligne 4 · Les Ateliers</footer>`;
}

export function showContract(root,{contract,day,rate,options,speak,sound,finish}){
  let verso=false,zoom=false,asked=false,signing=false,elapsed=0;
  let name=contract?.name||'Alex';
  const amount=euros(contract?.rate??rate);
  const readonly=!!contract;
  root.setAttribute('aria-label','Contrat 004');
  root.innerHTML=`<section class="hs-contract${readonly?' hs-signed':''}">
    <div class="hs-desk"><div class="hs-clip"><div class="hs-hold"><div class="hs-sheet" tabindex="0"></div>
      ${['left','right'].map(side=>`<svg class="hs-grip hs-grip-${side}" viewBox="0 0 174 200" aria-hidden="true">
        <path fill="#b26c48" d="M22 179 41 96Q42 55 74 40L140 12 141 87Q126 121 97 135L75 191Z"/>
        <path fill="#edaa73" d="M31 146 48 88Q58 54 95 43L131 35 128 90Q125 113 88 125L71 168Z"/>
        <path fill="#153442" d="M5 200 15 96 103 134 76 200Z"/>
        <path fill="#28737b" d="M11 92 110 129 100 149 7 114Z"/>
        <path fill="#f3bd56" d="M10 134 93 164 89 173 9 144Z"/>
        <path fill="#76442d" opacity=".27" d="M129 72Q133 18 153 15 181 6 169 39L148 93Z"/>
        <path fill="#f1ab76" stroke="#925031" stroke-width="2" d="M91 68Q97 48 122 42L146 10Q153 1 164 6 173 10 167 26L149 65Q137 86 110 93"/>
        <path fill="#ffd4a7" d="M142 24 151 11Q156 7 162 10T164 21L159 32Q149 31 142 24"/>
        <path fill="none" stroke="#bf744b" stroke-width="2" d="M133 41 147 50M131 46 141 52"/>
      </svg>`).join('')}</div></div></div>
    <div class="hs-paper-menu">
      <div class="hs-note" role="status"></div>
      <div class="hs-options">
        <button type="button" data-do="flip">Retourner</button>
        <button type="button" data-do="zoom">Agrandir</button>
        ${readonly?'<button type="button" data-do="leave">Ranger</button>':
        `<button type="button" data-do="pay">Demander pour la paie</button>
        <button type="button" data-do="leave">Je vais réfléchir</button>
        <button type="button" data-do="sign" class="hs-pen">Signer</button>`}
      </div>
    </div>
  </section>`;
  const panel=root.querySelector('.hs-contract'),sheet=panel.querySelector('.hs-sheet'),desk=panel.querySelector('.hs-desk');
  const menu=panel.querySelector('.hs-paper-menu'),note=panel.querySelector('.hs-note');
  const action=id=>menu.querySelector('[data-do="'+id+'"]');
  const defaultHint=readonly?'':"Choisis un pseudo fictif. Le stylo est attaché au comptoir.";
  function say(text='',actor='sylvie'){
    note.textContent=text?(actor==='sylvie'?'Sylvie · ':'Moi · ')+text:defaultHint;
    speak(text?actor:null,text,'',text&&actor==='sylvie'?'phone':null);
  }
  function draw(){
    sheet.innerHTML=verso?back():front(readonly,contract?.day??day,amount,!!contract&&contract.rate!==rate);
    panel.classList.toggle('hs-back',verso);
    sheet.setAttribute('aria-label',verso?'Verso · Ligne 4':'Recto · Contrat');
    if(!verso){
      if(readonly)sheet.querySelector('.hs-alias').textContent=name;
      else{
        const input=sheet.querySelector('input');
        input.value=name;
        input.oninput=()=>{name=input.value;};
      }
    }
    if(!readonly)action('sign').hidden=verso;
    sound?.('paper');
    desk.scrollTop=0;
  }
  function flip(){
    verso=!verso;
    draw();
    if(!options.reduced)sheet.animate([{transform:'perspective(900px) rotateY(-76deg)'},{transform:'none'}],{duration:245});
    if(!readonly&&verso&&!asked){
      asked=true;say('C’est normal que derrière y ait les horaires du bus ?','player');
      const reply=document.createElement('button');
      reply.type='button';reply.textContent='Écouter Sylvie';
      reply.onclick=()=>say('C’est votre plan de carrière. Gardez le verso, j’y ai noté un nom.');
      note.append(reply);
    }else say();
  }
  function magnify(){
    zoom=!zoom;
    panel.classList.toggle('hs-zoom',zoom);
    action('zoom').textContent=zoom?'Réduire':'Agrandir';
    desk.scrollTop=0;
  }
  function sign(){
    if(readonly||signing||verso)return;
    const input=sheet.querySelector('input');
    name=input.value.trim().slice(0,18)||'Alex';
    input.value=name;
    input.disabled=signing=true;
    for(const button of menu.querySelectorAll('button'))button.disabled=true;
    panel.classList.add('hs-signing');
    say('Le badge 004 est sur le bureau.');
    desk.scrollTop=desk.scrollHeight;
    if(options.reduced)finish('sign',name);
  }
  function close(){
    if(signing){finish('sign',name);return;}
    if(zoom){magnify();return;}
    finish(readonly?'finish':'defer');
  }
  action('flip').onclick=flip;
  action('zoom').onclick=magnify;
  action('leave').onclick=()=>finish(readonly?'finish':'defer');
  if(!readonly){
    action('pay').onclick=()=>say('Dès le premier geste utile, je vous garde '+amount+' à l’accueil. Pour finir le service, maintenez E à la pointeuse.');
    action('sign').onclick=sign;
  }
  draw();say();
  return {close,tick(dt){
    if(!signing)return;
    elapsed+=dt;
    sheet.style.setProperty('--hs-ink',Math.max(0,1-elapsed/.57));
    if(elapsed>=.85)finish('sign',name);
  }};
}
