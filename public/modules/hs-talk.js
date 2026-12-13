import {showContract} from './hs-talk-paper.js';

const names={jo:'Jo',sylvie:'Sylvie',bernard:'Bernard',player:'Moi'};
const replies={
  quick:['J’apprends vite.','Parfait. Jo vous explique jusqu’à sa pause.','Tu apprends vite ? Ça tombe bien, ma pause approche.'],
  pressure:['J’ai déjà travaillé sous pression.','Vous avez fait de l’hydraulique ?','Ça fuit aussi chez toi ?'],
  shop:['Je croyais que c’était l’épicerie.','Vous commencez à quelle heure ?','L’épicerie, c’est chez Momo. Ici on fait les palettes.']
};
export function joGreeting(s){
  // Le calendrier peut avancer sans que la première commande soit terminée.
  if(s.line?.issues?.some(e=>e.kind==='fuseA'&&e.phase==='done'))
    return 'J pour ton carnet 004. Qu’est-ce qu’il nous reste à voir avant le bus ?';
  if(s.safety?.complete&&s.facts.fusesStored)
    return 'Compare les deux pupitres. A et B ont chacun leur Q1, sur le côté.';
  if(s.facts.joFuses||s.contract?.day<s.day)
    return 'On reprend où on en était ? G te montre le chemin. Moi, j’ai perdu le fil.';
  const first=replies[s.facts.answer]?.[2];
  return (first?first+' ':'')+'Casier 004 au vestiaire. Moi, visiteur 003 depuis onze ans.';
}

// Only the caller records progress, signs and moves the original paper and badge.
// The scene advances on the same clock as its actors. No timer survives a pause.
export function openTalk(host,{s,inv,id,options={},rate,voices,sound,done,onAnswer,save,wine=false}){
  let closed=false,advance,elapsed=0,delay=0,speaker,pose={},paper;
  let answer=s.facts.answer;
  const root=document.createElement('section');
  root.className='hs-talk'+(options.large?' hs-talk-large':'')+(options.reduced?' hs-talk-still':'');
  root.dataset.scene=id;
  root.setAttribute('aria-label',id==='invitation'?'Une table pour deux':'Conversation');
  host.append(root);
  function finish(action='finish',name){
    if(closed)return;
    closed=true;voices?.stop();root.remove();
    if(id==='invitation'&&action==='finish')delete s.facts.dinnerLine;
    if(id==='jo'&&action==='finish')s.facts.joMet=true;
    done({id,action,answer,name});
  }
  function speak(actor,text,mood,gesture,prop){
    voices?.stop();
    speaker=actor;
    elapsed=0;
    pose={gesture,prop};
    const duration=actor&&actor!=='player'&&voices?.speak(actor,text,{mood});
    delay=Math.max(2.5,(duration||0)+.85,1.05+text.length*.052);
  }
  function show(actor,text,gesture,choices,mood,prop){
    advance=null;
    speak(actor,text,mood,gesture,prop);
    if(prop==='bottle'&&mood!=='surprised')sound?.('glass');
    if(prop==='receiver')sound?.('phone');
    root.innerHTML=`<article class="hs-bubble" data-who="${actor}">
      <div aria-live="polite"><b>${names[actor]}</b><p></p></div>
      <div class="hs-options"></div></article>`;
    root.querySelector('p').textContent=text;
    const actions=root.querySelector('.hs-options');
    if(typeof choices==='function'){
      advance=choices;
      choices=[[id==='invitation'?'Suite':'Continuer',advance]];
    }
    for(const [label,run] of choices){
      const button=document.createElement('button');
      button.type='button';button.textContent=label;
      button.onclick=()=>{if(!closed&&root.contains(button))run();};
      actions.append(button);
    }
    const leave=document.createElement('button');
    leave.type='button';leave.className='hs-leave';
    leave.textContent=id==='invitation'?'Passer':'Partir';
    leave.onclick=id==='invitation'?()=>finish():close;
    actions.append(leave);
  }
  function lines(list,after=finish){
    let i=id==='invitation'?Math.min(s.facts.dinnerLine||0,list.length-1):0;
    function play(){
      if(i===list.length){after();return;}
      const [actor,line,gesture,mood,prop]=list[i++];
      if(id==='invitation'){s.facts.dinnerLine=i-1;save?.();}
      show(actor,line,gesture,play,mood,prop);
    }
    play();
  }
  function street(){
    lines([
      ['jo','T’habites loin ?','glance'],
      ['player','Tu vois le carton ?'],
      ['jo','Lequel ?','shrug'],
      ['player','Celui avec le paillasson.']
    ],()=>show('jo','Ah oui. Le pavillon.','sip',[
      ['C’est par où ?',()=>show('jo','Traverse le parking. À l’accueil, vise la sonnette et appuie sur E. Sylvie adore ça.','point',finish)],
      ['Et si je me perds ?',()=>show('jo','G pour suivre ton objectif, V pour choisir un lieu. Moi je suis l’odeur du café.','point',finish)],
      ['À tout à l’heure.',finish]
    ],'laugh'));
  }
  function welcome(){
    const stamp=()=>show('sylvie','Ah, mauvais tampon. Voilà, c’est corrigé. Appuyez sur G, Bernard vous attend au bureau.','stamp',
      [['Prendre la préinscription',finish]]);
    const accept=()=>{
      sound?.('stamp');
      stamp();
      const slip=document.createElement('aside');
      slip.className='hs-slip';
      slip.innerHTML='Préinscription <s>Refusé</s> <strong>Embauché</strong>';
      root.querySelector('.hs-bubble').prepend(slip);
    };
    const choices=[
      ['Prendre le combiné',()=>show('player','Elle vous rappelle, Inès. Deux registres pour le même camion ? Oui, je lui dis.',null,[['Rendre le combiné',accept]])],
      ['Lui rendre le combiné',accept],
      ['Sonner encore',()=>show('sylvie','Je vais la mettre dans le tiroir. On l’entend très bien de là.','inspect',accept,'angry')]
    ];
    const poster=inv?.object('poster');
    if(poster&&inv.carried(poster))choices.splice(2,0,['Présenter l’annonce',accept]);
    show('sylvie','Inès ? Oui, j’ai le bon du Canal sous les yeux. Une seconde…','phone',()=>
      show('sylvie','Bonjour, moi c’est Sylvie. Vous pouvez dire à Inès que je la rappelle ? Je suis avec quelqu’un.','offer',choices,'','receiver'));
  }
  function documentView(){
    advance=null;
    paper=showContract(root,{contract:s.contract,day:s.day,rate,options,speak,sound,finish});
  }
  function interview(){
    if(answer||s.contract){documentView();return;}
    function reply(key){
      answer=key;onAnswer?.(key);
      const exchange=[['bernard',replies[key][1],'nod']];
      if(key==='pressure')exchange.push(['player','J’ai dormi sous une gouttière.']);
      lines(exchange,()=>show('sylvie','Signez ici, puis prenez le badge 004 sur le bureau. À la pointeuse, appuyez sur E.','offer',
        [['Prendre le contrat',documentView]]));
    }
    lines([
      ['bernard','Vous cherchez un emploi à proximité de votre domicile ?','tie'],
      ['player','Je peux voir mon salon depuis votre bureau.'],
      ['bernard','Alors vous voyez aussi mon bureau depuis chez vous ? Sylvie, rangez le deuxième registre.','nod']
    ],()=>show('bernard','Vous avez de l’expérience ?','glance',
      Object.entries(replies).map(([key,[label]])=>[label,()=>reply(key)])));
  }
  function invitation(){
    const start=['bernard','Sylvie. Ça vous dirait qu’on dîne tous les deux ce soir ? J’ai réservé une table.','tie'];
    if(wine)lines([
      start,
      ['bernard','J’ai même prévu le vin.','offer','','bottle'],
      ['sylvie','Oh, c’est gentil, Bernard. J’ai déjà confirmé la réservation.','nod'],
      ['bernard','Ah oui ?','offer','surprised','bottle'],
      ['sylvie','Oui. Votre femme vous rejoint là-bas à dix-neuf heures.','offer','','drink']
    ]);
    else lines([
      start,
      ['bernard','J’avais aussi prévu une bouteille.','hide','nervous'],
      ['sylvie','Dans ce cas, dépêchez-vous. Votre femme vous attend déjà au restaurant.','offer','','card']
    ]);
  }
  function close(){
    if(closed)return;
    if(paper){paper.close();return;}
    finish('cancel');
  }
  if(id==='jo')street();
  else if(id==='sylvie')welcome();
  else if(id==='bernard')interview();
  else if(id==='copy'&&s.contract)documentView();
  else if(id==='invitation')invitation();
  else throw new Error('Conversation inconnue ou indisponible');
  return {
    close,
    next(){if(!closed)advance?.();},
    scene:id,
    get speaker(){return speaker;},
    tick(dt){
      if(closed||dt<=0)return;
      elapsed+=dt;
      paper?.tick(dt);
      if(id==='invitation'&&elapsed>=delay)advance?.();
    },
    pose(actor){
      if(closed)return {};
      const current=speaker===actor;
      const progress=options.reduced?1:Math.min(1,elapsed*3.2);
      if(id==='invitation'){
        if(actor==='sylvie')return {receiver:false,...(current?{...pose,progress}:{gesture:'idle'})};
        if(actor==='bernard'&&!current)return wine?{gesture:'offer',prop:'bottle'}:{gesture:'hide'};
      }
      if(id==='sylvie'&&actor==='sylvie')return {receiver:pose.gesture==='phone',...(current?{...pose,progress}:{gesture:'idle'})};
      if(!current||!pose.gesture)return {};
      return {...pose,progress};
    }
  };
}
