// The task title, briefing and station labels are visible before investigation.
// The injected fault and acceptance criteria are internal to the experiment.
export const missionDefinition={
  id:'ac60-palette',title:'La palette refuse d’entrer',
  variant:'Multitec AC60 à automate M340 et pupitre tactile, élévateur électrique et taquets pneumatiques',
  zone:'Entrée du convoyeur M1, points de mesure 24 V CC de la commande et armoire du variateur U3. L’ordre prévoit également le remplacement du contacteur de montée KM3',
  fault:'feed-wire',wire:'908',folio:10,
  order:'OT-AC60-01',probeIds:['P24','M0','FEED_OUT','EJECT_OUT','LI1','LI2','LI_COM','U_A1','U_A2'],
  intro:'J’ai appuyé sur Amener. Elle est au courant, la palette ?',
  success:'Ah bah voilà. Elle attendait le technicien.',
  conversation:[
    {question:'Qu’as-tu observé ?',reply:'Au premier essai, la palette est restée à l’entrée. Je n’ai vu ni départ du tapis ni arrivée sous le poste.'},
    {question:'Quelle commande as-tu utilisée ?',reply:'J’ai sélectionné Amener au pupitre. Je peux te montrer le geste.'}
  ],
  preparation:[
    ['ordre','Identifier le poste et le périmètre sur l’ordre de travail'],
    ['materiel','Réunir le multimètre, le VAT et son unité de vérification'],
    ['zone','Prévenir Jo et délimiter le poste de travail']
  ],
  interruption:'Jo suspend l’essai. Un chariot occupe l’allée devant le convoyeur. Depuis la tablette, demande à Jo de confirmer que l’allée est de nouveau libre.',
  hints:[
    'Observe ce que font la palette et le moteur pendant la demande d’amenée.',
    'Dans le classeur, compare la sortie « Amener » de l’automate et l’entrée logique du variateur. Prends le même commun pour les deux mesures.',
    'Suis le renvoi entre les folios électriques 9/13 et 2/13. À quelle extrémité l’ordre disparaît-il ?'
  ]
};
