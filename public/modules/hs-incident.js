// L'incident appartient au poste et survit à la fermeture du jeu.
const scenes={
  shock:[
    ['jo','Décharge sur A ! J’ai coupé au général. Personne ne touche au poste !'],
    ['sylvie','Les secours sont prévenus. Je les attends à l’entrée. La ligne restera arrêtée.'],
    ['bernard','Arrêtez de me parler du délai. Comment va le collègue ? Le reste attendra.']
  ],
  fuse:[
    ['jo','Clac. Le pupitre est noir. Regarde la fiche, on dirait mon nez après le tournoi de foot.'],
    ['bernard','On avait un raccord de travers. On a maintenant un raccord ET une cartouche à remplacer ! Qui me signe ça ?'],
    ['sylvie','Je note l’arrêt sur le bon. Jo, garde la zone fermée. Il faut retrouver la cause avant de repartir.']
  ]
};
export function openAlert(host,{s,speak,save,sound,close,opt}){
  const alert=s.safety.alert,shock=alert.kind==='shock',beats=scenes[alert.kind];
  host.classList.add('les-incident');
  host.innerHTML='<section role="alertdialog" aria-labelledby="incident-title"><small></small><strong id="incident-title"></strong><p aria-live="polite"></p><button type="button" data-continue></button></section>';
  const card=host.firstElementChild,[type,name,line,next]=card.children;
  type.textContent=shock?'Accident · Décharge sur A':'Incident · Arrêt du poste A';
  if(!alert.step){
    sound(alert.kind);
    if(!opt.reducedMotion&&!opt.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      if(shock)host.parentElement.querySelector('.les-view')?.animate([
        {transform:'scale(1.015)'},{transform:'scale(1.035) translateY(1.2%)',offset:.17},{transform:'scale(1)'}
      ],{duration:420,easing:'ease-out'});
      host.animate([{backgroundColor:shock?'#84251470':'#11182788'},{backgroundColor:'transparent'}],{duration:540});
    }
  }
  function show(){
    const [who,text]=beats[alert.step];
    name.textContent={jo:'Jo',bernard:'Bernard',sylvie:'Sylvie'}[who];
    line.textContent=text;
    speak(who,text);save();
    next.textContent=alert.step<beats.length-1?'Suite':shock?'Rejouer depuis la mise en sécurité':'Reprendre le diagnostic';
  }
  next.onclick=()=>{
    if(alert.step<beats.length-1){alert.step++;show();return;}
    s.safety.alert=null;
    close(shock?'Reprise pédagogique · La coupure d’urgence est maintenue.':'La cause et la cartouche restent à traiter.');
  };
  show();
  return {back(){},next(){next.click();}};
}
