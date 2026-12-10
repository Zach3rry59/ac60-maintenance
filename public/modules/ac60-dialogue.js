const voices={
  Jo:{
    operating:['Écoute ça. Elle travaille, et moi je supervise très fort.','J’ai compté les rouleaux. Maintenant je compte les pauses.'],
    witness:['La dernière fois que j’ai appuyé, ça a fait exactement ce que tu vois.','Regarde le pupitre. Je refais le geste si tu veux.'],
    question:['J’étais au pupitre. La palette s’est arrêtée là. Je n’ai rien ouvert.'],
    dark:['Voilà.','Toujours aucun voyant. Mon doigt, lui, fonctionne.'],
    stopped:['La palette est toujours au même endroit. Tu veux que je reste pour l’essai ?'],
    moving:['Elle bouge. Je regarde si elle va jusqu’au bout.'],
    complete:['Bon. Je vais devoir annuler mon deuxième petit-déjeuner.']
  },
  Inès:{
    operating:['Celle-ci marche encore. Tu viens pour un devis ou pour changer ça ?','Je te rassure, j’ai surveillé la palette. Elle n’a pris aucun raccourci.'],
    witness:['Tout allait très bien. Jusqu’au moment très précis où ça allait moins bien.'],
    question:['Je peux te montrer le geste au pupitre. Pour le diagnostic, je te laisse le classeur.'],
    complete:['Je préviens le quai. Cette fois je peux leur promettre une palette.']
  },
  Malik:{
    operating:['Troisième passage du rouleau devant ma chaussure. Enfin, du même rouleau. Je le note.'],
    witness:['Je peux dater le silence. Pour sa cause, ma colonne est encore vide.'],
    question:['J’ai noté le dernier mouvement. Je peux recommencer devant toi.'],
    complete:['Une palette sortie. Je souligne deux fois.']
  }
};
const common={
  operating:['Le cycle tourne. Tu veux voir le pupitre ?'],witness:['J’étais ici quand le poste s’est arrêté.'],
  question:['Je peux montrer ce que j’ai vu.'],dark:['Le pupitre reste éteint.'],stopped:['La palette reste immobile.'],
  moving:['Le mouvement a repris. On regarde la sortie.'],complete:['Le cycle est terminé. Je reprends le poste.'],
  coffee:['Je suis au café. Je peux retourner au pupitre pour te montrer.'],
  isolated:['Le chantier est en intervention. J’attends la remise en service.']
};

export function operatorLine(m,situation){
  const pool=voices[m.operator]?.[situation]||common[situation];
  const history=m.dialogue??={};
  const turn=history[situation]||0;
  history[situation]=turn+1;
  return pool[turn%pool.length];
}

export function visibleSymptom(m){
  if(!m.sim.state.controlPowered)return 'dark';
  return m.sim.state.running&&!m.sim.state.blockedCommand?'moving':'stopped';
}
