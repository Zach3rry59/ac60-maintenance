// The finale is part of the ordinary save. A shift only counts once, even
// when its pay is collected on another day.
export function shiftsWorked(s){
  return new Set((s.envelopes||[]).filter(e=>e.amount>0).map(e=>e.day)).size;
}
export function readyForFinale(s){
  return s.mode!=='free'&&!s.finale&&s.contract&&s.safety?.complete&&!s.safety.loan&&shiftsWorked(s)>=3;
}
export function nextScene(s,stage){
  s.finale={stage,elapsed:0};
  s.pinned='work';
  if(['exit','bus','aboard','end'].includes(stage))s.facts.bernardJailed=true;
}
export function finalTask(s){
  switch(s.finale?.stage){
    case 'summons':return s.zone==='street'?['door','Le dernier matin','Sylvie t’attend à l’accueil.']:['sylvie','Le dernier matin','Parle à Sylvie au comptoir.'];
    case 'exit':return ['exit','La pluie s’est arrêtée','Sors de l’usine. Jo t’a laissé un ticket.'];
    case 'bus':return ['bus','Ligne 4 · Le Canal','Rejoins la porte du bus puis monte avec E.'];
  }
}
const scenes={
  escort:[
    [0,'sylvie','Sylvie','Bernard, les deux messieurs de ce matin. Ils ont trouvé le deuxième registre.','paper'],
    [3,'agent1','Police','Bernard, le jugement est tombé. On vous emmène en prison.'],
    [6.8,'bernard','Bernard','Sylvie, vous me pointez en déplacement ?'],
    [9.25,'sylvie','Sylvie','J’ai mis « absence prolongée ».','stamp']
  ],
  aboard:[
    [0,'jo','Jo','Le ticket, c’est pour toi. J’ai eu le retour en cadeau.','stamp'],
    [2.85,'jo','Jo','Tiens… Il pleut plus. C’était donc lui.','rollers']
  ]
};
export function playScene(host,{s,voices,sound,save,done}){
  const f=s.finale,atOffice=f.stage==='escort',cues=scenes[f.stage],length=atOffice?12:6.7;
  let index=-1,checkpoint=f.elapsed;
  host.innerHTML='<div class="hs-letterbox"><div class="hs-dialogue" aria-live="polite"><b></b><span></span></div></div>';
  const [name,line]=host.querySelectorAll('b,span');
  function tick(dt){
    f.elapsed+=dt;
    const i=cues.findLastIndex(([at])=>f.elapsed>=at);
    if(i!==index){
      index=i;
      const [,id,speaker,words,fx]=cues[i];
      name.textContent=speaker;line.textContent=words;
      voices.speak(id,words);
      if(fx)sound(fx);
    }
    if(f.elapsed>=length){done(atOffice?'exit':'end');return;}
    if(f.elapsed-checkpoint>1){save();checkpoint=f.elapsed;}
  }
  tick(0);
  return {tick,back(){},key:()=>true};
}
export function endScreen(host,s,leave){
  host.innerHTML='<section class="hs-ending"><article><div><b>4</b> LES ATELIERS <i>→</i> LE CANAL</div><small>HORS SERVICE &nbsp; / &nbsp; FIN DU PROLOGUE</small><h1>La suite<br>prochainement</h1><p></p><button type="button" data-finish>Retour au menu</button></article></section>';
  host.querySelector('p').textContent=shiftsWorked(s)+' services · '+s.contract.name+' · Badge 004';
  const button=host.querySelector('button');button.onclick=leave;
  return {back:leave,key:e=>{if(e.code==='Enter'||e.code==='KeyE'){leave();return true;}return false;}};
}
