// Le Canal. Les plans portent les repères, jamais l'état d'une machine.
// « Jeu » signale une extension ou une liaison imaginée pour le quartier.
// Voir docs/folios-monde2.md pour les variantes, les sources et les écarts.
const part=(ref,family,label,source,link,effect,variant)=>({ref,family,label,source,link,effect,...variant});
const drive230={inputVolts:230,outputVolts:230};
const load230={volts:230};
const stage=(name,machine,input,output,seconds,devices)=>({name,machine,input,output,seconds,devices});
const line=(id,name,site,material,product,...stages)=>({id,name,site,material,product,stages});

function conveyor(model){
  const source=model+' · f.04';
  return [
    part('04Q1','breaker','Protection convoyeur',source,'04Q1 → 04VAR1','Le variateur du convoyeur reste éteint.',load230),
    part('04VAR1','drive','Variateur de bande',source,'ATV12 → 07KM1','La bande ne prend plus sa vitesse.',drive230),
    part('07KM1','contactor','Contacteur de bande',source,'04VAR1 → XP1 1–3','Le convoyeur ne reçoit plus la puissance.',load230),
    part('04M1','motor','Moteur de bande',source,'XP1 1–3 → U V W','Les flacons restent sur la bande.',load230)
  ];
}

const liquid=stage('Doser le sirop','MLP315','Flacon vide','Sirop dosé',3.6,[
  ...conveyor('MLP315'),
  part('03AL1','supply','Alimentation 24 V','MLP315 · f.03','03Q3 → 03Q4, 03Q5, 03Q6','Le doseur perd sa commande.'),
  part('03Q6','fuse','Cartouche des entrées','MLP315 · f.03','03AL1 → 0311 et 0312','Les capteurs du poste ne répondent plus.',{dc:true,volts:24}),
  part('RRNA','pump','Transfert du sirop','Jeu · T1456FR p.11–12, 75','Jeu · cuve → réserve de dosage','La réserve n’est plus alimentée.'),
  part('27B7','sensor','Niveau de liquide','MLP315 · f.27','X2 56–58 → I2.7','Le niveau disponible reste incertain.'),
  part('27B1','sensor','Doseur plein','MLP315 · f.27','X2 39–41 → I2.0','Le remplissage du doseur reste sans confirmation.'),
  part('5S1','switch','Doseur vide','MLP315 · f.27','X2 42–43 → I2.1','La fin de vidange reste sans confirmation.'),
  part('5YV1-A','valve','Remplissage du doseur','MLP315 · f.28','Q3.0 → X3 11–12','Le piston ne prend plus sa dose.'),
  part('5YV1-B','valve','Vidange du doseur','MLP315 · f.28','Q3.1 → X3 17–18','Le piston ne refoule plus le sirop.'),
  part('5A1','cylinder','Vérin doseur','MLP315 · pneu p.1','5V1 → 5A1','La course de dosage reste incomplète.'),
  part('28Y1','valve','Vanne de remplissage','MLP315 · f.28 et 52','Q3.2 → X3 19–20','Le sirop ne rejoint plus le doseur.'),
  part('28Y2','valve','Vanne de vidange','MLP315 · f.28 et 52','Q3.3 → X3 21–22','Le sirop reste dans le doseur.')
]);

const solids=stage('Peser les granulés','MLP325','Flacon vide','Granulés pesés',3.9,[
  ...conveyor('MLP325'),
  part('06Q1','breaker','Protection du plateau','MLP325 · f.06','06Q1 → 06VAR1','Le plateau perd son alimentation.',load230),
  part('06VAR1','drive','Variateur du plateau','MLP325 · f.06','ATV12 → 07KM3','Le plateau ne rejoint plus son index.',drive230),
  part('07KM3','contactor','Contacteur du plateau','MLP325 · f.06','06VAR1 → XP1 8–10','Le moteur du plateau reste à l’arrêt.',load230),
  part('06M1','motor','Plateau à encoches','MLP325 · f.06 et 40','XP1 8–10 → U V W','Le flacon ne se présente plus sous la trémie.',load230),
  part('06.BQ1','breaker','Protection de vis','MLP325 · f.06.B','06.BQ1 → 06.BVAR1','La vis perd sa puissance.',load230),
  part('06.BVAR1','drive','Variateur de vis','MLP325 · f.06.B','ATV12 → 07KM4','Le débit de granulés devient irrégulier.',drive230),
  part('07KM4','contactor','Contacteur de vis','MLP325 · f.06.B','06.BVAR1 → XP1 11–13','Le moteur de vis reste à l’arrêt.',load230),
  part('06.BM1','motor','Vis à granulés','MLP325 · f.06.B et 40','XP1 11–13 → XB 1–3','Les granulés restent dans la trémie.',load230),
  part('25B4','sensor','Présence au dosage','MLP325 · f.25','X2 23–25 → I2.6','Le poste attend un flacon déjà présent.'),
  part('AG C3','sensor','Cellule de pesage','MLP325 · f.20','SIG+ et SIG− → eNod4-T','La masse de la dose reste incertaine.'),
  part('4YV1-B','valve','Ordre de dosage','MLP325 · f.22, granulés','Q0.3 → X3 10 et 5','La trappe de dosage ne répond plus.'),
  part('4A1','cylinder','Trappe à granulés','MLP325 · pneu p.1','4V1 → 4A1','La trappe finit mal sa course.')
]);

// Un même modèle sert à deux lignes. Chaque appel crée sa propre liste.
function finishMLP(contents){
  return [
    stage('Visser le bouchon','MLP335',contents,'Flacon fermé',3.2,[
      part('04AL1','supply','Alimentation AS-i','MLP335 · f.04','04Q1 → X4 1–2','L’îlot ne transmet plus les ordres.'),
      part('07Q1','breaker','Protection du barillet','MLP335 · f.07','07Q1 → 07VAR1 CN1','Le barillet perd son alimentation.'),
      part('07VAR1','drive','Variateur du barillet','MLP335 · f.07','Lexium 32 · CN10 → 07M1','Le barillet ne rejoint plus sa position.'),
      part('07M1','motor','Moteur de barillet','MLP335 · f.07','07VAR1 CN10 · codeur CN3','Le flacon ne tourne plus vers la tête.'),
      part('11S1','sensor','Pile de bouchons vide','MLP335 · f.15','AS-i I1.5.2','Le dépileur réclame des bouchons.'),
      part('11S2','sensor','Bouchon au dépileur','MLP335 · f.15','AS-i I1.5.3','Le manipulateur attend son bouchon.'),
      part('5YV1-B','valve','Descente de tête','MLP335 · f.16, pneu p.1','AS-i Q1.11.1 → 5V1','La tête reste en haut.'),
      part('6YV1-B','valve','Rotation vers vissage','MLP335 · f.16, pneu p.1','AS-i Q1.11.3 → 6V1','Le bouchon reste côté dépileur.'),
      part('7YV1-A','valve','Dépilage','MLP335 · f.17','AS-i Q1.12.0','Le premier bouchon reste dans la pile.'),
      part('9YV1','vacuum','Aspiration ventouse','MLP335 · f.17','AS-i Q1.12.2','La tête ne retient plus le bouchon.'),
      part('9B1','sensor','Détection du vide','MLP335 · f.15','AS-i I1.5.0','La prise du bouchon reste incertaine.'),
      part('10YV1','valve','Commande de vissage','MLP335 · f.17','AS-i Q1.12.3','La visseuse laisse le bouchon libre.'),
      part('10S1','sensor','Impulsions de vissage','MLP335 · f.15','AS-i I1.5.1','Le nombre de tours reste incertain.')
    ]),
    stage('Contrôler le flacon','MLP345','Flacon fermé','Flacon contrôlé',2.4,[
      ...conveyor('MLP345'),
      part('DUALIS','camera','Contrôle par vision','MLP345 · f.26, 28, 31','Q2.2 → X4 2 · X4 6 → I1.15','Le contrôle optique ne valide plus le flacon.'),
      part('P1','switch','Pressostat d’air','MLP345 · f.26','X2 36–37 → I1.11','La pression de service reste sans confirmation.'),
      part('3S1','switch','Bridage sorti','MLP345 · f.25','X2 26–27 → I1.6','Le flacon reste en attente de maintien.'),
      part('5YV1-A','valve','Commande de rejet','MLP345 · f.28','Q2.0 → X3 11–12','Le poussoir ne revient plus au repos.'),
      part('5A1','cylinder','Vérin de rebut','MLP345 · pneu p.1','5V1 → 5A1','Le poussoir bloque le passage.'),
      part('5S2','switch','Rebut rentré','MLP345 · f.26','X2 32–33 → I1.9','Le passage libre reste sans confirmation.'),
      part('25B1','sensor','Saturation de sortie','MLP345 · f.25','X2 13–15 → I1.0','La sortie paraît encombrée.')
    ]),
    stage('Mettre en caisse','MLP550','Flacon contrôlé','Caisse de deux flacons',4.8,[
      part('VAR1','drive','Variateur des flacons','MLP550 · f.04','Q6 → VAR1 → XP 1–3','Les flacons n’arrivent plus à la pince.',drive230),
      part('M1','motor','Convoyeur de flacons','MLP550 · f.04','XP 1–3 → U V W','La file se forme avant le robot.',load230),
      part('VAR2','drive','Variateur des caisses','MLP550 · f.05','Q7 → VAR2 → XP 4–6','La caisse ne rejoint plus le poste.',drive230),
      part('M2','motor','Convoyeur de caisses','MLP550 · f.05','XP 4–6 → U V W','La caisse reste sur les rouleaux.',load230),
      part('12S3','sensor','Premier flacon','MLP550 · f.12','X1 24–26','La première prise reste en attente.'),
      part('13S1','sensor','Deuxième flacon','MLP550 · f.13','X1 30–32','La paire reste incomplète pour le robot.'),
      part('13S2','sensor','Présence couvercle','MLP550 · f.13','X1 41–43','Le robot attend un couvercle.'),
      part('13S4','sensor','Caisse au remplissage','MLP550 · f.13','X1 47–49','Le robot attend une caisse.'),
      part('4YV1-A','valve','Libération de caisse','MLP550 · f.16','Q4.15 → X2 9–10 (f.16)','La caisse reste bloquée dans le guide.'),
      part('4B1','sensor','Pressostat de bridage','MLP550 · f.14 et fiche 4B1','X1 61–63 → I2.29','Le maintien de la caisse reste incertain.'),
      part('ROBOT','robot','Robot d’encaissage','MLP550 · baie F f.05–06','XS12 ↔ baie ↔ XS14','La paire reste au poste de prise.'),
      part('5YV1-B','valve','Fermeture de pince','MLP550 · baie F f.06','XS14 3 → 5V1','La pince reste ouverte.'),
      part('5B1','sensor','Pressostat de pince','MLP550 · baie F f.05 et fiche 5B1','5B1 → XS12 4','La prise des flacons reste incertaine.'),
      part('6YV1','vacuum','Aspiration couvercle','MLP550 · baie F f.06, pneu p.1','XS14 1 → 6V1 → 6A1–4','Le couvercle reste au magasin.'),
      part('6B1','sensor','Vacuostat couvercle','MLP550 · baie F f.05 et fiche 6B1','6B1 → XS12 5','La prise du couvercle reste incertaine.'),
      part('14S1','sensor','Saturation de sortie','MLP550 · f.14','X1 50–52','La voie de sortie paraît occupée.')
    ])
  ];
}

const beads=line('billes','Perlerie du Canal','verrerie','Flacon, bouchon et billes','Coffret de deux flacons',
  stage('Compter les blanches','PRODUCTIS P5 + P1','Flacon vide','Billes blanches',3.2,[
    part('KM3','contactor','Commande de chaîne','PRODUCTIS · f.04, 22','%Q0.2.10 → KM3','Les palettes cessent de circuler.',{coil:'AC'}),
    part('QM3','breaker','Protection moteur','PRODUCTIS · f.04','QM3 → KM3 → X1 1–3','La chaîne ne reçoit plus de puissance.'),
    part('M1','motor','Chaîne à palettes','PRODUCTIS · f.04','X1 1–3 → U1 V1 W1','Le flacon ne rejoint plus le doseur.'),
    part('B12','switch','Air des postes 1 et 2','PRODUCTIS · f.14 et 31','X5 11–12 → %I0.1.22','La première moitié de la boucle attend l’air.'),
    part('5V1+','valve','Butée de chargement','PRODUCTIS · f.24 et 32','%Q0.2.28 → 5A','La palette ne quitte plus le chargement.'),
    part('6V1+','valve','Butée d’entrée','PRODUCTIS · f.24 et 32','%Q0.2.29 → 6A','La file se forme avant le poste blanc.'),
    part('B123','sensor','Présence du flacon','PRODUCTIS · f.16','RP1 → %I0.1.39','La dose attend un flacon.'),
    part('101V+','valve','Séparateur blanc','PRODUCTIS · f.23 et 33','%Q0.2.18 → 101A','Le disque ne délivre plus de bille.'),
    part('101A','cylinder','Actionneur rotatif','PRODUCTIS · f.33','101V+ et 101V− → 101A','Le disque ne finit plus son mouvement.'),
    part('B119','sensor','Comptage blanc','PRODUCTIS · f.16','RP1 → %I0.1.35','Le compte de billes blanches reste incertain.'),
    part('B122','sensor','Trémie blanche vide','PRODUCTIS · f.16','RP1 → %I0.1.38','La trémie blanche paraît vide.')
  ]),
  stage('Ajouter les vertes','PRODUCTIS P2 + P3','Billes blanches','Mélange bicolore',3.1,[
    part('2V1+','valve','Passage en P2','PRODUCTIS · f.23 et 32','%Q0.2.17 → 2A','Le petit flacon reste en P2.'),
    part('B125','sensor','Stock après P2','PRODUCTIS · f.17','RP2 → %I0.1.41','Le passage vers P3 paraît encombré.'),
    part('B34','switch','Air des postes 3 et 4','PRODUCTIS · f.15 et 31','X5 13–14 → %I0.1.24','La seconde moitié de la boucle attend l’air.'),
    part('B132','sensor','Palette au poste vert','PRODUCTIS · f.18','RP5 → %I0.1.48','Le doseur vert attend sa palette.'),
    part('3V1+','valve','Butée de dosage','PRODUCTIS · f.24 et 32','%Q0.2.26 → 3A','La palette ne se cale plus sous le disque.'),
    part('301V+','valve','Séparateur vert','PRODUCTIS · f.25 et 35','%Q0.2.34 → 301A','La seconde dose ne tombe plus.'),
    part('301A','cylinder','Actionneur rotatif','PRODUCTIS · f.35','301V+ et 301V− → 301A','Le disque vert ne finit plus sa course.'),
    part('B135','sensor','Comptage vert','PRODUCTIS · f.19','RP3 → %I0.1.55','Le compte de billes vertes reste incertain.'),
    part('B138','sensor','Trémie verte vide','PRODUCTIS · f.19','RP3 → %I0.1.58','La trémie verte paraît vide.')
  ]),
  stage('Poser le bouchon','PRODUCTIS P4','Mélange bicolore','Flacon bouché',3.3,[
    part('B140','sensor','Palette en P4','PRODUCTIS · f.18','RP5 → %I0.1.51','La tête attend sa palette.'),
    part('401V+','valve','Levée de tête','PRODUCTIS · f.25','%Q0.2.36 → 401A','La tête ne remonte plus.'),
    part('401A','cylinder','Vérin vertical','PRODUCTIS · f.25, 36','401V+ et 401V− → 401A','Le bouchon reste au-dessus du col.'),
    part('402A','cylinder','Avance de tête','PRODUCTIS · f.25, 36','402V+ et 402V− → 402A','La tête ne rejoint plus le col.'),
    part('403V+','vacuum','Ventouse de bouchon','PRODUCTIS · f.26 et 37','%Q0.2.40 → 403A','Le bouchon reste sur la palette.'),
    part('403S1','sensor','Vacuostat de tête','PRODUCTIS · f.20 et 37','RP4 → %I0.1.61','La prise du bouchon reste incertaine.'),
    part('404V+','valve','Soufflage de dépose','PRODUCTIS · f.26 et 37','%Q0.2.41 → 403A','Le bouchon reste sur la ventouse.')
  ]),
  stage('Former le coffret','PRODUCTIS P5 + boîte','Flacon bouché','Coffret de deux flacons',4.2,[
    part('B141','sensor','Stock après P4','PRODUCTIS · f.18','RP5 → %I0.1.52','La voie vers le déchargement paraît pleine.'),
    part('B00','sensor','Palette au retour','PRODUCTIS · f.17','RP2 → %I0.1.44','Le poste de reprise attend une palette.'),
    part('J1','sensor','Présence coffret','Jeu · coffret','Jeu · coffret → automate local','Le poste attend un coffret.'),
    part('J2','cylinder','Poussoir de fermeture','Jeu · coffret','Jeu · distributeur → poussoir','Le coffret reste ouvert.')
  ])
);

const paper=line('papier','Papier du Bief','verrerie','Feuilles A4','Briquette sous film',
  stage('Déchiqueter les feuilles','ECOLPAP 4.0','Feuilles A4','Lanières',2.8,[
    part('B14','sensor','Papier au chargeur','ZDTO0221 · p.37','OID250 → chargeur','Le bac paraît vide.'),
    part('K11','contactor','Commande du chargeur','SEOO0390 · f.04 et 08','A20 %Q0.2 → K11','Le chargeur ne tourne plus.'),
    part('M11','motor','Roues du chargeur','SEOO0390 · f.04','XPC 11–12 → M11','La feuille reste sur la pile.',{motor:'dc'}),
    part('B12','sensor','Position des roues','ZDTO0221 · p.37','IE5456 → chargeur','Le chargeur perd son repère.'),
    part('B13','sensor','Détection de feuille','ZDTO0221 · p.37','KG6000 → seuil automate','La feuille engagée passe inaperçue.'),
    part('Q4','breaker','Départ déchiqueteuse','SEOO0390 · f.04','Q4 → XP 1–2','La déchiqueteuse perd sa puissance.'),
    part('K4','contactor','Commande des couteaux','SEOO0390 · f.04 et 08','A20 %Q0.3 → K4','Le moteur de coupe ne démarre plus.'),
    part('M4','motor','Déchiqueteuse','SEOO0390 · f.04','K4 → XPC 4 → XG 4','La feuille reste entière.',{motor:'single'})
  ]),
  stage('Compacter la matière','ECOLPAP 4.0','Lanières','Briquette',4.7,[
    part('EVSO','valve','Soufflage des lanières','SEOO0390 · f.10','Îlot → soufflage','Les lanières restent dans la goulotte.'),
    part('Q5','breaker','Protection de pompe','SEOO0390 · f.04 et 07','Q5 → K5 · retour 53–54','Le groupe hydraulique perd sa puissance.'),
    part('K5','contactor','Commande de pompe','SEOO0390 · f.04 et 08','A20 %Q0.4 → K5','La pompe ne démarre plus.'),
    part('M5','motor','Moteur de pompe','SEOO0390 · f.04','XP 5–7 → XPC → XG','La presse ne prend plus de pression.'),
    part('Y71','valve','Descente de presse','SEOO0390 · f.08','A20 %Q0.8 → XC2 6','Les lanières restent en vrac.'),
    part('Y72','valve','Remontée de presse','SEOO0390 · f.08','A20 %Q0.9 → XC2 8','La briquette reste sous presse.'),
    part('B10','sensor','Pression hydraulique','ZDTO0221 · p.38–39','PN3592 → mesure de compression','La compression reste sans confirmation.'),
    part('B11','sensor','Course de la presse','ZDTO0221 · p.39','OGD580 → calcul de hauteur','La hauteur de briquette reste incertaine.'),
    part('SOVP','valve','Éjection de briquette','SEOO0390 · f.09–10','Îlot → poussoir 2','La briquette reste au compacteur.')
  ]),
  stage('Enrober et souder','ECOLPAP 4.0','Briquette','Film soudé',3.4,[
    part('K6','contactor','Commande du tapis','SEOO0390 · f.04 et 08','A20 %Q0.5 → K6','La briquette ne quitte plus le tapis.'),
    part('M6','motor','Tapis de transfert','SEOO0390 · f.04','XP 8–10 → XPC → XG','La soudeuse attend sa briquette.'),
    part('B1','sensor','Présence sur tapis','ZDTO0221 · p.40','FT25 → tapis 1','Le transfert reste sans confirmation.'),
    part('B4','sensor','Barrière sous film','ZDTO0221 · p.41, 63','FE25 → IO-Link','La soudeuse ne localise plus la briquette.'),
    part('SOVPR','valve','Presseur de maintien','SEOO0390 · f.09–10','Îlot → presseur 4','La briquette reste libre.'),
    part('SOVS','valve','Vérin de soudure','SEOO0390 · f.09–10','Îlot → soudeuse 3','Les lèvres du film restent séparées.'),
    part('K7','contactor','Commande de soudure','SEOO0390 · f.05 et 08','A20 %Q0.6 → K7','La carte de soudure reste éteinte.'),
    part('A7','controller','Carte de soudure','SEOO0390 · f.05','K7 → A7 → XP 11–13','Le film reste ouvert.'),
    ...[1,2,3].map(n=>part('R7'+n,'heater','Fil de soudure '+n,'SEOO0390 · f.05','A7 → XS 1–3','La soudure reste incomplète.'))
  ]),
  stage('Rétracter le film','ECOLPAP 4.0','Film soudé','Briquette sous film',4.1,[
    part('Q8','breaker','Protection du four','SEOO0390 · f.05','Q8 → U8','La chauffe perd son alimentation.'),
    part('K9','contactor','Commande ventilateur','SEOO0390 · f.05 et 08','A20 %Q0.7 → K9 · retour 13–14','La chauffe attend la ventilation.'),
    part('M9','motor','Ventilateur du tunnel','SEOO0390 · f.05','XP 23–25 → XF1 1–3','L’air chaud circule mal.'),
    part('S13','switch','Thermostat de sécurité','SEOO0390 · f.08','XC1 12 et 11 → K9 13–14','La chauffe reste bloquée.'),
    ...[1,2,3].map(n=>part('R'+n,'heater','Résistance du four '+n,'SEOO0390 · f.05','U8 → XF1 4–9','La rétraction du film reste incomplète.',{volts:400})),
    part('B5','sensor','Température du tunnel','ZDTO0221 · p.41, 63','TR2439 → IO-Link','Le tunnel ne confirme plus sa température.'),
    part('A4','drive','Variateur de tapis','SEOO0390 · f.05','Q10 → ATV320 → XP 26–28','Le tapis ne tient plus sa vitesse.',drive230),
    part('M10','motor','Tapis du four','SEOO0390 · f.05','XPS 13–15 → XF 13–15','La briquette reste dans le tunnel.',load230),
    part('B3','sensor','Codeur du tapis','ZDTO0221 · p.40, 63','RMO300 → IO-Link','La position de la briquette reste incertaine.')
  ])
);

const soap=line('savon','Savonnerie des Docks','froid','Bondillons de savon','Savonnette en étui',
  stage('Extruder la barre','EXTRUDICC','Bondillons de savon','Barre de savon',3.3,[
    part('Q3','fuse','Cartouches du variateur','EXTRUDICC · f.02','Q3 → K2 → K2X','Le variateur reste privé de puissance.'),
    part('K2','contactor','Alimentation du variateur','EXTRUDICC · f.02–03','U2 14 → K2 A1','La vis ne démarre plus.',{coil:'AC'}),
    part('K2X','contactor','Second contacteur de vis','EXTRUDICC · f.02–03','U2 24 → K2X A1','Le variateur ne reçoit plus la puissance.',{coil:'AC'}),
    part('U1','drive','Variation de vitesse','EXTRUDICC · f.02','ATV31 → Q5 → BN1 1–3','L’avance du savon devient irrégulière.'),
    part('M1','motor','Moteur de vis','EXTRUDICC · f.02','BN1 1–3 → J2 → U V W','La barre ne sort plus de la filière.'),
    part('F2','fuse','Protection de commande','EXTRUDICC · f.03 et 06','T1 → F2 → fils 104 et 105','La commande reste éteinte.',{volts:24}),
    part('Q4','fuse','Cartouches de chauffe','EXTRUDICC · f.02 et 04','Q4 → K3 → BN1 4–5','La filière reste froide.'),
    part('B1','controller','Régulateur de chauffe','EXTRUDICC · f.04','Pt100 BN1 14–15 → B1 → K3','La température de filière dérive.'),
    part('B2','controller','Relais à seuil','EXTRUDICC · f.04','Pt100 BN1 16–17 → B2','Le seuil de chauffe reste incertain.'),
    part('K3','contactor','Contacteur de chauffe','EXTRUDICC · f.02 et 04','B1 2 → K3 A1','La tête ne chauffe plus.',{coil:'AC'}),
    part('R2','heater','Chauffe de filière','EXTRUDICC · f.02','BN1 4–5 → R2','La barre est mal formée.',{volts:400})
  ]),
  stage('Couper à longueur','COUPALICC','Barre de savon','Bondon',2.4,[
    part('JC1','sensor','Codeur de longueur','Jeu · PRODUCTICC p.1','Jeu · codeur → compteur','La longueur du bondon varie.'),
    part('JC2','valve','Commande de coupe','Jeu · PRODUCTICC p.1','Jeu · automate → distributeur','L’ordre de coupe reste sans effet.'),
    part('JC3','cylinder','Vérin double effet','Jeu · PRODUCTICC p.1','Jeu · distributeur → vérin','La barre reste d’un seul tenant.')
  ]),
  stage('Estamper le savon','PRESSICC','Bondon','Savonnette',3.1,[
    part('JP1','motor','Convoyeur de presse','Jeu · PRODUCTICC p.1','Jeu · départ → bande','Le bondon ne rejoint plus la presse.'),
    part('JP2','cylinder','Présentation du bondon','Jeu · PRODUCTICC p.1','Jeu · îlot → poussoir','Le bondon reste à côté du moule.'),
    part('JP3','valve','Commande de presse','Jeu · PRODUCTICC p.1','Jeu · îlot → vérin de presse','Le poinçon reste en haut.'),
    part('JP4','cylinder','Presse pneumatique','Jeu · PRODUCTICC p.1','Jeu · vérin → poinçon','Le relief du savon reste incomplet.'),
    part('JP5','cylinder','Éjection du savon','Jeu · PRODUCTICC p.1','Jeu · îlot → éjecteur','Le savon reste dans le moule.')
  ]),
  stage('Fermer l’étui','Étuyeuse + CRA542','Savonnette','Savonnette en étui',3.5,[
    part('JE1','vacuum','Ouverture de l’étui','Jeu · étuyeuse','Jeu · magasin → ventouse','L’étui reste à plat.'),
    part('JE2','cylinder','Insertion du savon','Jeu · étuyeuse','Jeu · distributeur → poussoir','Le savon reste devant l’étui.'),
    part('JE3','sensor','Présence du savon','Jeu · étuyeuse','Jeu · cellule → automate','L’étui rempli reste sans confirmation.'),
    part('VAR1','drive','Soufflage du local','CRA542 · f.04','Q3 → VAR1 → M1','Le débit d’air du local diminue.'),
    part('M1','motor','Ventilateur de soufflage','CRA542 · f.04','VAR1 → M1 U V W','Le soufflage du local cesse.'),
    part('P2','switch','Débit d’air du local','CRA542 · f.09 et 14','X1 20–22 → KA-DEB','Le local perd son autorisation de conditionner.')
  ])
);

const wood=line('bois','Menuiserie des Écluses','froid','Plaque de bois','Panneaux banderolés',
  stage('Débiter les panneaux','Scie à panneaux','Plaque de bois','Panneaux au format',3.8,[
    part('JD1','drive','Avance du pousseur','Jeu · débit','Jeu · commande → pousseur','La plaque avance par à-coups.'),
    part('JD2','sensor','Position de coupe','Jeu · débit','Jeu · repère → commande','Le format de coupe devient incertain.'),
    part('JD3','cylinder','Maintien de la plaque','Jeu · débit','Jeu · distributeur → presseur','La coupe attend le maintien de la plaque.'),
    part('JD4','motor','Entraînement de scie','Jeu · débit','Jeu · départ → scie','La plaque reste entière.')
  ]),
  stage('Empiler sur palette','EcolPalette','Panneaux au format','Pile sur palette',4.4,[
    part('JE1','motor','Transport des panneaux','Jeu · EcolPalette p.2','Jeu · chaîne 1','Les panneaux ne rejoignent plus le portique.'),
    part('JE2','cylinder','Translation du portique','Jeu · EcolPalette p.2','Jeu · axe horizontal','Le panneau ne rejoint plus la palette.'),
    part('JE3','cylinder','Levée de la ventouse','Jeu · EcolPalette p.2','Jeu · axe vertical','Le panneau reste sur le tapis.'),
    part('JE4','vacuum','Préhension du panneau','Jeu · EcolPalette p.2','Jeu · venturi → ventouse','Le portique ne saisit plus le panneau.'),
    part('JE5','sensor','Vacuostat de prise','Jeu · EcolPalette p.2','Jeu · vide → autorisation','La prise du panneau reste incertaine.'),
    part('JE6','motor','Transport des palettes','Jeu · EcolPalette p.2','Jeu · chaîne 2','La pile reste sous le portique.')
  ]),
  stage('Banderoler la pile','ECOLBANDROL','Pile sur palette','Pile filmée',4.9,[
    part('K6','contactor','Commande d’entrée','ZDTO00061 · p.36, 72, 78','%Q2.18 → K6','La palette attend devant la machine.',{coil:'AC'}),
    part('M6','motor','Tapis d’entrée','ZDTO00061 · p.36, 72','K6 → XB 1–3 → XG 1–3','La pile reste sur le tapis 1.',{motor:'single'}),
    part('6B2','sensor','Sortie du tapis 1','ZDTO00061 · p.36, 114','6B2 → %I1.26','La palette reste en attente de transfert.'),
    part('12P','switch','Présence d’air','ZDTO00061 · p.81, 160','XH 53–54 → %I1.14','La machine signale un défaut d’air.'),
    part('18C','cylinder','Presseur de maintien','ZDTO00061 · p.43','18D → 18R → 18C','Le haut de la pile reste libre.'),
    part('18B1','switch','Presseur bas','ZDTO00061 · p.43, 114','18B1 → %I3.15','Le maintien de la pile reste incertain.'),
    part('K100','contactor','Départ de levage','ZDTO00061 · p.38, 74, 78','%Q2.16 → K100','Le variateur de levage reste éteint.',{coil:'AC'}),
    part('U100','drive','Variateur de levage','ZDTO00061 · p.38, 74','K100 → ATV58 → M10','La hauteur de dépose ne varie plus.',drive230),
    part('M10','motor','Axe vertical','ZDTO00061 · p.38, 74','U100 → XB 13–15','Le film reste à la même hauteur.',load230),
    part('10B1','sensor','Détection du haut de pile','ZDTO00061 · p.38, 114','10B1 → %I3.12','La couronne ne repère plus le haut de pile.'),
    part('K11','contactor','Commande de couronne','ZDTO00061 · p.40, 75, 78','%Q2.21 → K11','La couronne reste immobile.',{coil:'AC'}),
    part('U11','drive','Variateur de couronne','ZDTO00061 · p.40, 75','Parvex → XB 16–17','La vitesse de banderolage devient irrégulière.',{inputVolts:48,outputDC:39}),
    part('M11','motor','Rotation de couronne','ZDTO00061 · p.40, 75','XB 16–17 → M11','La bobine ne tourne plus autour de la pile.',{motor:'dc',volts:39}),
    part('11B1','sensor','Origine de couronne','ZDTO00061 · p.40, 114','11B1 → %I3.10','La couronne ne retrouve plus son origine.')
  ]),
  stage('Souder et couper','ECOLBANDROL','Pile filmée','Panneaux banderolés',3.3,[
    part('K9','contactor','Commande de soudure','ZDTO00061 · p.42, 73, 78','%Q2.17 → K9','Le bloc de chauffe reste éteint.',{coil:'AC'}),
    part('R9','heater','Résistance de soudure','ZDTO00061 · p.42, 73','K9 → U9 → XQ 3–4','La soudure ne tient plus.'),
    part('9B0','sensor','Température de soudure','ZDTO00061 · p.42, 114','Pt100 → %IW5.3','La température de soudure reste incertaine.'),
    part('K8','contactor','Commande de coupe','ZDTO00061 · p.41, 72, 78','%Q2.20 → K8','Le fil de coupe reste froid.',{coil:'AC'}),
    part('R8','heater','Fil de coupe','ZDTO00061 · p.41, 72, 162','T8 → F82 → K8 → XQ 1–2','La pile reste reliée à la bobine.',{volts:12}),
    part('A8','sensor','Contrôle du courant','ZDTO00061 · p.41, 81, 162','A8 → %I1.15','La machine signale une rupture du fil.'),
    part('K7','contactor','Commande du tapis 2','ZDTO00061 · p.37, 78, 161','%Q2.19 → K7 → %I1.7','Le tapis ne confirme pas sa marche.',{coil:'AC'}),
    part('M7','motor','Tapis d’évacuation','ZDTO00061 · p.37, 72','K7 → XB 4–6 → XG 4–6','La pile reste sous la couronne.',{motor:'single'}),
    part('7B3','sensor','Palette évacuée','ZDTO00061 · p.37, 114','7B3 → %I1.31','La machine attend la sortie de la palette.')
  ])
);

export const recipes=[
  line('sirop','Siroperie du Pont','brasserie','Sirop ambré et flacon','Caisse de sirop',liquid,...finishMLP(liquid.output)),
  line('grain','Granulés des Forges','brasserie','Granulés dorés et flacon','Caisse de granulés',solids,...finishMLP(solids.output)),
  beads,paper,soap,wood
];

// Liaisons locales de puissance et d’alimentation retenues dans le jeu.
// Seuls des repères équipés sont reliés. Un tronçon sans appareil jouable
// (par exemple U8 entre Q8 et R1) est réduit à un renvoi, sans défaut propre.
function branch(stage,source,...loads){
  const at=ref=>stage.devices.find(d=>d.ref===ref);
  for(const ref of loads){
    const d=at(ref);
    if(!d||!at(source)||d.upstream||source===ref)throw Error('Renvoi de ligne incohérent · '+source+' / '+ref);
    d.upstream=source;
  }
}
function series(stage,...path){
  path.slice(1).forEach((ref,i)=>branch(stage,path[i],ref));
}

for(const {stages:[dose,cap,check,pack]} of recipes.filter(r=>r.id==='sirop'||r.id==='grain')){
  for(const station of [dose,check])series(station,'04Q1','04VAR1','07KM1','04M1');
  series(cap,'07Q1','07VAR1','07M1');
  branch(cap,'04AL1','11S1','11S2','5YV1-B','6YV1-B','7YV1-A','9YV1','9B1','10YV1','10S1');
  branch(pack,'VAR1','M1');
  branch(pack,'VAR2','M2');
}
branch(liquid,'03AL1','03Q6','5YV1-A','5YV1-B','28Y1','28Y2');
branch(liquid,'03Q6','27B7','27B1','5S1');
series(solids,'06Q1','06VAR1','07KM3','06M1');
series(solids,'06.BQ1','06.BVAR1','07KM4','06.BM1');
series(beads.stages[0],'QM3','KM3','M1');
branch(paper.stages[0],'K11','M11');
series(paper.stages[0],'Q4','K4','M4');
series(paper.stages[1],'Q5','K5','M5');
branch(paper.stages[2],'K6','M6');
branch(paper.stages[2],'K7','A7');
branch(paper.stages[2],'A7','R71','R72','R73');
branch(paper.stages[3],'Q8','R1','R2','R3');
branch(paper.stages[3],'K9','M9');
branch(paper.stages[3],'A4','M10');
series(soap.stages[0],'Q3','K2','K2X','U1','M1');
series(soap.stages[0],'Q4','K3','R2');
branch(soap.stages[3],'VAR1','M1');
branch(wood.stages[2],'K6','M6');
series(wood.stages[2],'K100','U100','M10');
series(wood.stages[2],'K11','U11','M11');
branch(wood.stages[3],'K9','R9');
branch(wood.stages[3],'K8','R8');
branch(wood.stages[3],'K7','M7');
