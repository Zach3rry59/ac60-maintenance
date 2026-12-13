// L'incident appartient au poste et survit à la fermeture du jeu.
const scenes={
  shock:[
    ['jo','Décharge sur A ! L’équipe a pris le relais. Personne ne touche au poste !'],
    ['sylvie','Les secours sont prévenus. Je les attends à l’entrée. La ligne restera arrêtée.'],
    ['bernard','Arrêtez de me parler du délai. Comment va le collègue ? Le reste attendra.']
  ],
  wiring:[
    ['jo','Clac ! Les voyants se sont éteints quand tu as remis le courant.'],
    ['bernard','On avait quatre fils. Qui a joué au bonneteau dans mon armoire ?'],
    ['sylvie','Je note l’arrêt. Vérifie le câblage et compare les deux cartouches.']
  ],
  fuse:[
    ['jo','Clac. Le pupitre est noir. Regarde la fiche, on dirait mon nez après le tournoi de foot.'],
    ['bernard','On avait un raccord de travers. On a maintenant un raccord ET une cartouche à remplacer ! Qui me signe ça ?'],
    ['sylvie','Je note l’arrêt sur le bon. Jo, garde la zone fermée. Il faut retrouver la cause avant de repartir.']
  ]
};
export function openAlert(host,{s,speak,save,sound,close,opt}){
  const alert=s.safety.alert,shock=alert.kind==='shock';
  const beats=!s.canal?scenes[alert.kind]:shock?[
    ['atelier','Décharge sur A ! L’équipe a pris le relais. On arrête la ligne.'],
    ['ines','Les secours sont prévenus. Je les attends devant le portail.'],
    ['atelier','Le défaut est toujours là. On inscrit l’incident sur le bon.']
  ]:[
    ['atelier','Le poste vient de s’arrêter à l’essai.'],
    ['ines','Je garde ton bon ouvert. Le rapport peut attendre.'],
    ['atelier','Le défaut reste visible dans l’armoire.']
  ];
  const station=alert.station||'A';
  host.classList.add('les-incident');
  host.innerHTML='<section role="alertdialog" aria-labelledby="incident-title"><small></small><strong id="incident-title"></strong><p aria-live="polite"></p><button type="button" data-continue></button></section>';
  const card=host.firstElementChild,[type,name,line,next]=card.children;
  type.textContent=shock?'Accident · Décharge sur '+station:'Incident · Arrêt du poste A';
  if(!alert.step){
    sound(shock?'shock':'fuse');
    if(!opt.reducedMotion&&!opt.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      if(shock)host.parentElement.querySelector('.les-view')?.animate([
        {transform:'scale(1.015)'},{transform:'scale(1.035) translateY(1.2%)',offset:.17},{transform:'scale(1)'}
      ],{duration:420,easing:'ease-out'});
      host.animate([{backgroundColor:shock?'#84251470':'#11182788'},{backgroundColor:'transparent'}],{duration:540});
    }
  }
  function show(){
    const [who,text]=beats[alert.step];
    name.textContent={atelier:'Équipe du site',ines:'Inès',jo:'Jo',bernard:'Bernard',sylvie:'Sylvie'}[who];
    line.textContent=text.replace('Décharge sur A','Décharge sur '+station);
    if(!s.canal)speak(who,line.textContent);
    save();
    next.textContent=alert.step<beats.length-1?'Suite':shock?'Reprendre · poste coupé':'Reprendre le diagnostic';
  }
  next.onclick=()=>{
    if(alert.step<beats.length-1){alert.step++;show();return;}
    s.safety.alert=null;
    close(shock?'Reprise pédagogique · La coupure d’urgence est maintenue.':'Reprends le diagnostic sur le poste arrêté.');
  };
  show();
  return {back(){},next(){next.click();}};
}
