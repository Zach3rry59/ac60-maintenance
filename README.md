# Hors Service · Maintenance AC60

[Jouer dans le navigateur](https://zach3rry59.github.io/ac60-maintenance/) · [Voir le tutoriel en vidéo](https://zach3rry59.github.io/ac60-maintenance/demonstration.html#tutoriel) · [Direction du jeu](PROMPT.md) · [Méthode de travail](AGENTS.md)

## Les usines du Canal · Monde 2

[Ouvrir les six usines](https://zach3rry59.github.io/ac60-maintenance/?parcours=canal) ou choisir **Monde 2 · Les usines** à l’accueil. Cette entrée possède sa propre sauvegarde par origine dans le navigateur. En carrière, les mêmes fabrications se trouvent dans les trois ateliers du Canal. Choisir **V · Lieux → Fabrication**, puis agir au guichet. La carrière conserve ses commandes AC60, ses personnages et sa progression.

- **Suivre le produit** suit une pièce numérotée. Quand deux flacons sont emballés ensemble, leurs numéros suivent la même caisse. **Revenir au poste** rend la main dans l’allée.
- **J · Ligne et incidents** montre le stock, les files et les expéditions. Pour observer une accumulation, suspendre les départs, fermer le carnet et laisser le quai se remplir. Reprendre les départs depuis le carnet. Pour renouveler la matière, choisir **Livraison** puis agir au magasin.
- **Incidents** permet de choisir un appareil et une défaillance. Pour un raccord, choisir la bague ou la paire à permuter. Les incidents se cumulent. Les boutons de trajet rapprochent du pupitre, du casier et de la sortie. Cliquer ou toucher ensuite l’objet. Le clic droit remonte d’un niveau.
- **Rupture d’emballage** vide la réserve du poste concerné. Les pièces engagées peuvent finir. Suivre la file puis se rendre à **Livraison** pour réapprovisionner.
- Pour remplacer une pièce après les contrôles du poste, choisir **Prendre un rechange**, **Poser sur le plateau** puis **Pince** et **Remplacer la pièce**. Si la pièce a été laissée ailleurs, la récupérer d’abord.
- **Rapport** conserve les gestes, les mesures et la preuve d’essai. Un produit déjà défectueux peut partir au rebut après la réparation. Un nouveau départ après arrêt permet alors un autre essai.
- Pour changer de quai, récupérer le cadenas et restituer la trousse. **Sortie** ramène dans l’atelier du site. La position des lots est conservée pendant l’absence.

Le [premier dépannage dans le jeu](docs/recette-monde2.md) détaille les commandes. Le [dossier technique des 27 PDF](docs/folios-monde2.md) explique les variantes, les hypothèses et la portée des schémas.

## R18 · La trousse et l’armoire

Dans **Jeu libre**, choisis **Explorer la ligne en état de marche**. Appuie sur **I**. La trousse du dos contient ses outils, les huit cases sont vides. En ouvrant **O**, prends le multimètre. Avec **V**, rejoins le contacteur K du banc 004 au fond de l’atelier. Clique sur K, tourne le sélecteur jusqu’à Ω et pose les deux pointes. Pour changer d’essai, reviens d’un geste, libère la main et tourne la molette **ESSAI** du banc. **ALÉA** donne un défaut à chercher. Lis la fiche de Jo si tu veux connaître le montage.

Avec **X**, pose une unité devant toi ou à l’emplacement visé de la servante. **E** la reprend. Dans **I**, glisse ou touche successivement deux cases pour déplacer ou répartir tes affaires. Ouvre un tiroir et vise-le avant **I** pour en voir le contenu. Les touches de **1 à 8**, la molette et la barre tactile sélectionnent une case. Une deuxième sélection laisse l’exemplaire dans sa case et libère la main. Le prêt vérifie ce que tu as rapporté. « J’ai compté les outils. Y en a. »

Pour une recherche libre sur les deux postes, démarre un des appels **Elle ne repart plus**. Un symptôme peut recouvrir deux défauts. La remise en marche, les observations et la conformité figurent séparément au bilan. Depuis le menu principal ou le dossier **C** d’un poste, ouvre le **[registre des postes](https://zach3rry59.github.io/ac60-maintenance/registre-postes.html)**. Chaque fiche détaille les pièces, les bornes, les gestes et les limites de mesure. Le [guide de variante](public/ajouter-une-variante.md) décrit le partage des définitions et des états.

- [Inventaire et migration](docs/inventaire.md) · [Cartouches et appels](docs/cartouches-et-appels.md) · [Goulottes et fils](docs/goulottes.md) · [Réseau et mesures](docs/mesures-r18.md)
- [Recette et limites de l’essai](docs/recette-r18.md) · [Références et provenance](docs/provenance.md)

En carrière, les trois contrats du Canal gardent leur ordre libre. Le carnet **J** propose trois niveaux d’aide. Après réarmement, un essai se demande volontairement. Compare toi-même tes pièces du dossier 004. Les conséquences se découvrent le lendemain.

Pour produire les deux pages autonomes après la construction, exécute `node scripts/preview.mjs`. Elles se trouvent dans `artifacts/preview`. Ouvre la page du jeu avec un navigateur récent compatible WebGL. Pour rejouer le diagnostic sur le fichier ainsi créé, lance `node scripts/verify-banc.mjs` en tactile émulé puis `node scripts/verify-banc.mjs --mouse` à la souris. L’origine et le navigateur déterminent la sauvegarde locale.

**Les Ateliers et Le Canal.** Le lien public ci-dessus correspond à la dernière version publiée. Une nouvelle partie commence au 0 bis, sous la pluie. Prends le téléphone puis l’affiche, ou passe le réveil. L’accueil, le contrat, le badge, la pointeuse et le vestiaire ouvrent l’accès au premier service. Tu peux expédier la commande en une journée ou la reprendre le lendemain. Les enveloppes correspondent aux journées travaillées.

## Essayer la carrière

Avec Node 24, exécute `npm ci`, puis `npm start` et ouvre l’adresse affichée. Dans le dossier d’essai déjà construit, lance directement `Lancer-Hors-Service.cmd` sous Windows ou `node scripts/serve.mjs` depuis le dossier extrait. Garde le même navigateur et la même adresse pour retrouver la partie.

| Action | Commande initiale |
| --- | --- |
| Marcher, regarder, courir | ZQSD ou WASD, souris, Maj |
| Interagir avec la cible | E ou clic, bouton jaune au toucher |
| Rejoindre une cible et choisir un trajet | G pour le prochain objectif, V pour les lieux, V · Lieux et G · Suivre au toucher |
| Basculer entre le curseur et la vue libre | Tab |
| Ouvrir le carnet 004 | J, puis Missions pour retrouver la progression ou demander un trajet |
| Consulter le téléphone, organiser les poches | T, I. Le téléphone et le badge restent sur la tenue. |
| Porter une ou deux petites palettes | E, puis E ou maintien. X pose la pile, Maj + X en pose une. |
| Ouvrir la trousse ou le carton tenu | O ou bouton dédié. Clic droit pour ranger l’outil. |
| Ouvrir et fermer une armoire de la ligne à l’arrêt | Vise la poignée et appuie sur E, ou entraîne-la vers la droite puis vers la gauche. |
| Autotest du VAT tenu en main | Clic gauche dans le vide, F ou bouton TEST. Sur un appareil, le clic sélectionne ses bornes. |
| Lire le dossier, utiliser l’objet, le poser ou le lancer | C, U, X, F |
| Revenir d’un niveau ou ouvrir la pause | Clic droit, Échap |

**Premier service.** Au quai d’entrée, aide Jo à amener les quatre petites au stock. Jo t’envoie vérifier le stock de fusibles. G te guide vers le magasin central, près du café. Écarte les poignées, écoute Jo et va chercher son colis chez Dédé. Reviens au magasin avec le carton, glisse les deux fusibles sur « Rayon Q2 » et rapporte le reste à Jo. Il te prête la trousse du casier 004.

**Premier dépannage.** G te conduit jusqu’au prochain objet. Vise le sol de chaque côté, puis la chaîne qui vient de se tendre. La pancarte de chantier et l’étiquette des cadenas ont deux rôles distincts. Rends la trousse au support orange du casier 004 avant de partir.

**Dans la trousse.** Appuie sur O pour prendre un outil. Ouvre la porte de A ou B et clique directement sur un appareil. La caméra reste dans l’atelier. Laisse les pointes se poser sur les deux bornes choisies. Dans la mission de la prise, le jeu utilise la paire 1 et 3 de Q2. Pour l’autotest avant et après le relevé, appuie sur F avec le VAT en main. Si la souris est capturée, Tab libère le curseur. Une paire sans mesure simulée reste indéterminée.

**Les deux Q1.** Chaque armoire porte son sectionneur général sur sa tôle de gauche. Avec V, choisis « Q1 · flanc gauche A » ou « Q1 · flanc gauche B ». Tourne la poignée rouge. La position reste visible même quand la fiche est retirée. À l’intérieur, le bloc Q1 est juste au-dessus de Q2. Chaque poste a ses propres contacts et huit bornes. Avec un dossier en main, C puis « Distribution A / B » compare les deux circuits du jeu, du raccord au voyant du pupitre.

**Compresseur et condamnation.** La cuve bleue, près du casier, porte la vanne et le manomètre du circuit de A. Maintiens la purge pour voir l’aiguille descendre. La retenue coulisse. Pour le mini-jeu, tire une anse vers le bas et clique dessus avec le cadenas correspondant en main. La trousse 004 contient un seul cadenas électrique pour les deux postes. Les clés se récupèrent sur le crochet du Q1 indiqué. La clé libère le cadenas sans tourner la poignée. Remonte l’anse pour dégager la poignée.

**Dans l’armoire.** Avec le tournevis, glisse latéralement sur la vis. Avec la pince, glisse vers le bas pour couper ou vers le haut pour réparer. Sur Q2, déplace latéralement un fil desserré pour le garer. Clique sur Q2 avec le multimètre et choisis Ω pour comparer les deux cartouches du jeu. Le tiroir accepte la dépose d’une cartouche inconnue ou saine lorsque la simulation autorise l’intervention. La dépose ne valide aucune mesure. À main vide, tire le tiroir vers le bas, extrais la cartouche, glisse la neuve dans le logement puis remonte la poignée. Le clic droit remonte d’un geste. La trousse reste disponible au casier 004 pendant le service.

**À la souris.** En vue libre, clique sur le sectionneur pour retrouver le curseur. Attrape la poignée et tourne-la. Sur le pupitre A, tire la fiche vers le bas pour la retirer, puis glisse-la dans le cercle de l’embase pour la remettre. Le sectionneur et la prise du jeu sont indépendants. Après une coupure, la reprise reste volontaire. E conserve les gestes au clavier.

**Au service suivant.** Si tu as rangé les fusibles et terminé le premier dépannage, examine le pupitre noir de A. La panne touche la deuxième cartouche du jeu. Après le diagnostic au multimètre, reviens au magasin et prends un fusible dans ta trousse 004. La deuxième reste en rayon. Un chantier déjà en cours a priorité. Entre deux lots, surveille Jo près de la prise, surtout quand il parle de passer au sans-fil.

**Si ça tourne mal.** Le pupitre noir ne renseigne pas sur le cordon qui arrive au poste. Un accident déclenche l’alerte et une reprise pédagogique. Si une pièce s’abîme, regarde-la avant de valider le remontage. Après un incident, le défaut reste présent en reprenant la partie. Le bilan explique la note du jour. Ce scénario fictif ne donne aucune habilitation.

**Faire ses courses.** Au comptoir, ajuste les quantités, vérifie le total et paie. Ouvre le carton numéroté avec O ou depuis l’inventaire. Prends un article en main ou range-le dans le sac. Le reste attend dans le même carton. Tu peux récupérer le carton vide pour le toit.

**Ceinture.** Appuie sur I. Glisse un objet de la trousse dans une case ou touche-le puis tape le chiffre de 1 à 8. La case se libère dès que tu poses le dernier exemplaire. Un outil laissé ailleurs reste à son emplacement.

**Production.** Pour essayer directement, choisis Jeu libre → Explorer la ligne en état de marche. V → Poste A, puis E ouvre les commandes. Marche auto entraîne A et B. La commande Poste A ou Poste B lance seulement ce poste et laisse l’autre dans son état. Pause, Fin de palette et Fin de lot permettent de s’arrêter à différents moments. Les menus suspendent le temps. Jo amène les petites à ENT-1 et une grande sur B. Quand B est occupé, A constitue une pile de quatre maximum. Les grandes complètes attendent sur neuf niveaux de sortie. Pendant la pause de Jo, utilise la réserve de grandes palettes à droite de B. Le bouton Livrer 4 petites du pupitre A permet de rappeler le fournisseur en jeu libre.

**Incidents.** Le bouton Exercice du pupitre programme un blocage au passage de la prochaine charge. A concerne l’entrée et B le quai. Vise le galet bloqué, tire la languette orange et demande la reprise. Dans le scénario, une coupure de A sans retenue peut faire tomber une pile levée. Vise les palettes tombées pour les reprendre et les rapporter au stock. Cette règle de jeu dépend de l’état du poste.

**Expédition.** Appelle Sylvie dans T → Contacts. Valide le bon, observe QUA-1 et utilise Charger le camion sur B. Le transporteur accepte un à neuf supports complets, du fond vers le hayon.

**Paie et logement.** Le salaire d’un nouveau contrat est de 5 € par jour travaillé, plus 1 € par petite effectivement partie. Le premier envoi de quatre petites rapporte 9 € avec le salaire. Les sommes en attente restent disponibles à l’accueil. Récupère le carton du quai, maintiens la commande de la pointeuse pour sortir, puis choisis Bricoler au 0 bis avant de dormir.

Le son démarre après un geste. Les voix stylisées et les sous-titres se règlent dans Options. Au poste A, si Jo attend devant le pupitre, recule un peu et garde le bouton rouge en vue. Le trajet d’aide te laisse effectuer le geste. Pour interrompre le service, rejoins la pointeuse et retrouve ton enveloppe à l’accueil. Le bilan s’ouvre au coucher.

**Dernier exercice de Jo.** Le carnet 004 réunit neuf fiches et le suivi des missions. Dès le troisième jour, après une expédition et la panne de cartouche, suis G dans l’atelier. Consulte le téléphone, l’inventaire et la vue Distribution A / B dans un dossier. Sur B, manipule Q1, le cadenas et les clés. Retrouve le fil 106 sur Q2. Dans le mini-jeu à la pince, glisse vers le bas pour couper puis vers le haut pour remplacer. Le tournevis agit par glissement latéral. Réarme sur S5, demande un essai au pupitre et attends l’arrivée du témoin avant de rapporter la trousse. Le carnet enregistre les gestes réalisés. Une ancienne partie ayant déjà gagné son ticket le conserve.

**Ligne 4.** Après trois services rémunérés et la validation du carnet, retrouve Sylvie à l’accueil le lendemain. Quand Bernard est emmené, sors, suis le bus et monte. Les enveloppes restantes sont versées à l’arrivée au Canal.

**Le deuxième registre.** Inès t’attend au pont. Choisis l’un des trois bons et traverse le canal. Chaque usine garde ses deux postes, même si tu sors avant la fin d’un chantier. Répare, réarme avec S5 et demande l’essai de transfert. Rends les outils puis remets ton rapport à Inès. Une seule prime par bon, diminuée de 2 € par incident électrique avec un minimum de 5 €. Les trois preuves réunies, rapproche les passages des trois pièces au 17 puis choisis à qui les transmettre. Le dénouement t’attend au réveil. Après la scène, Inès peut proposer une première vacation payée.

**Chez toi au 17.** Nina vend les provisions en carton. Luc livre une lampe, une radio et un canapé à la maison. Le lit passe au jour suivant et la radio suit l’enquête. G suit l’objectif, V propose les adresses. L’atelier du Canal reprend les AC60 du prologue et la trousse 004. Les procédés de fabrication propres aux trois industries servent de décor.

**Jeu libre** ouvre les mêmes postes et la même trousse. Choisis la panne du raccord ou la ligne en état de marche. Les sauvegardes sont indépendantes. Les anciens parcours restent dans **Entraînements**. Une nouvelle carrière demande confirmation si elle va remplacer une carrière existante. Les liens directs vers les exercices restent disponibles.

**Dernier matin.** Termine la première intervention, rends la trousse et cumule trois services rémunérés. Au bilan, choisis Dernier matin. Rejoins Sylvie à l’accueil avec G, puis E pour lui parler. Après le départ de Bernard, sors, rejoins la ligne 4 et monte par la porte ouverte.

## Entraînements techniques

**Première palette** commence sur une machine avec Jo. Appuie sur E pour le rejoindre et lui parler. Tourne S8 en faisant glisser le trait blanc vers le haut, réarme avec S5 et lance le cycle. Au clavier, la flèche ↑ amène S8 au centre. Au toucher, utilise le stick ou le trajet proposé.

Après la première palette, l’écran s’éteint. Sur le même poste, suis les repères pour la mise en sécurité simulée, la mesure, la réparation, le remontage et l’essai. Rentre par la sortie pour retrouver le bilan de ton premier dépannage. La reprise reste disponible dans le même navigateur.

| Parcours | Situation |
| --- | --- |
| [01 · Première palette](https://zach3rry59.github.io/ac60-maintenance/?parcours=initiation) | Prendre en main puis dépanner l’installation avec le guidage de Jo. |
| [02 · C’est celle d’à côté](https://zach3rry59.github.io/ac60-maintenance/?parcours=voisine) | Identifier le poste en défaut parmi deux machines en activité. |
| [03 · Ça ne monte plus](https://zach3rry59.github.io/ac60-maintenance/?parcours=km3) | Dépanner le levage et vérifier le remontage. |
| [TP · Le coup de la panne](https://zach3rry59.github.io/ac60-maintenance/?parcours=distribution&guide=1) | Refaire la distribution sur un poste, avec ou sans assistance. |

Les flèches du titre donnent accès aux missions. **Mission bonus** ouvre La palette refuse d’entrer. **Quart personnalisé** permet de configurer de 1 à 10 postes. Les sauvegardes des différents parcours restent séparées. Le titre propose de continuer le dernier chapitre en cours. Le lien du tutoriel sélectionne toujours la première mission.

[Direction du jeu](PROMPT.md) · [Méthode de travail](AGENTS.md) · [Jalons et résultats](docs/feuille-de-route.md) · [Guide des appareils](public/guide-appareils.md)

### Commandes des quarts de dépannage

| Geste | Effet |
| --- | --- |
| Souris, ZQSD ou WASD, Maj | Regarder librement, marcher, accélérer |
| Clic gauche ou E | Agir sur l’objet visé |
| Tab | Libérer la souris ou reprendre le regard |
| Clic droit | Revenir d’un niveau, quitter un dialogue ou interrompre le trajet |
| T, C, M | Tablette, classeur, multimètre |
| V, G | Plan des postes, guidage pédagogique à la demande |
| 1 à 4 dans le hall | Main, multimètre, tournevis et pince par défaut. Personnalisables dans Tablette → Réglages |
| 5 et 6 dans le hall | Sortir le VAT, puis sélectionner un cadenas déjà pris. Répéter 6 pour changer de cadenas |
| Molette ou appui sur la barre du bas | Choisir un outil disponible dans le hall |
| 1, 2, 3, 4 sur Q2 et KM3/KM4 | Mesure, main, tournevis, pince |
| R, N en mesure | Choisir la pointe rouge ou noire |

Sur le rail, vise directement une borne avec l’outil choisi si les cibles sont assez espacées. La molette agrandit la zone pointée. Déplace la vue avec ZQSD ou WASD, un glissement en gros plan ou le bouton central. Les flèches changent l’angle. F recentre la vue. Au tactile, pince et fais glisser. Le clic droit remonte dans les vues et conserve le montage réalisé.

Dans le plan V, rejoins la servante. Saisis la poignée jaune puis marche pour la pousser ou la tirer. Clic droit ou nouvelle prise de la poignée pour la stationner. Ouvre le tiroir haut et prends C01 puis C02. Chaque prise se fait en un appui sur téléphone. Une prise supplémentaire range le précédent à la ceinture. Utilise les emplacements du plateau pour la dépose. Le plan permet de rappeler une servante bloquée. Le deuxième tiroir contient les protections, le troisième les rechanges.

En jeu, sors le VAT avec **5**, puis appuie sur **F** ou touche une seconde fois son emplacement. Rapproche les pointes pour entendre l’autotest. À l’armoire, sélectionne les deux bornes de travail sur le matériel. L’exercice distingue l’autotest de l’appareil et le contrôle de zone. La procédure est simplifiée et réservée à cette simulation.

Avec le multimètre, tourne le sélecteur. En **Ω** et **CONT**, **F** permet aussi de toucher les pointes entre elles. Le circuit ouvert s’affiche **OL**. Seul CONT émet un bip en dessous du seuil de jeu. Le carnet garde l’explication de la mesure.

Dans le quart à deux postes, ouvre **V → Pause café** pour écouter les collègues ou **V → Cour extérieure** pour trouver Pascal. Les opérateurs des machines reviennent à leur poste sur demande. Le **Magasin de pièces** se trouve par la seconde porte, près de la sortie. Sur Q2, dépose la cartouche dans la poche avant d’en choisir une autre. Dans le hall, **P** range ou reprend une cartouche, **X** la lâche. Reprends-la au sol ou pose-la sur la servante. La pièce conserve son identité et son état.

Sur l’armoire en sécurité, les flèches des goulottes permettent de tirer les caches et de les reclipser. Sur le disjoncteur Q6 de cette simulation, le levier, la languette et le cadenas sont indépendants. Récupère le cadenas correspondant avant de refermer l’appareil.

Sur Q1 et 0V11, saisis la poignée, décris un quart de tour vers le repère et relâche. E ou le repère donne accès au cran sans rotation précise. Sur Q1, tire la languette jaune avant de présenter l’anse du cadenas. Vise la serrure puis clique pour tourner la clé. Le clic droit annule une prise avant engagement. Sur S8 et le multimètre, tourne la manette ou utilise les crans. Sur Q2, tire le tiroir puis la cartouche vers le bas. Repousse en sens inverse. Les touches de la rangée numérique utilisent la position physique du clavier.

[Fiche pédagogique à relire](docs/fiche-risques.md) · [Mesures et protocole de terrain](https://zach3rry59.github.io/ac60-maintenance/essais.html#phase-b)

Fais glisser une pointe depuis le multimètre sur une borne ou sélectionne successivement les deux. Au tournevis, clique ou dessine un demi-tour autour d’une vis. Avec la pince, déplace un fil garé sur une borne libre et desserrée. Au tactile, confirme le geste sur la borne choisie.

Le classeur s’ouvre sur le schéma de l’installation. Son index accepte un repère comme KM3, une borne comme KM3:A1 ou un numéro de fil comme 120. Le document constructeur est disponible dans le même lecteur. Utilise Page précédente et Page suivante pour feuilleter le dossier. Le bouton du composant localisé rejoint la pièce si le poste est accessible.

## C’est celle d’à côté

[Jouer le quart à deux postes](https://zach3rry59.github.io/ac60-maintenance/?parcours=voisine) · [Voir la partie filmée](https://zach3rry59.github.io/ac60-maintenance/media/quart-voisine.webm) · [Recette et comparaison visuelle](https://zach3rry59.github.io/ac60-maintenance/essais.html#phase-a)

Depuis le plan, **RDV au pupitre** indique à l’opérateur où te rejoindre. S’il est au café, il revient à pied. Tu peux aussi aller le voir toi-même.

Les deux Multitec démarrent en production. À la fin du premier cycle du poste 02, la tablette reçoit un ordre. Tu peux examiner les deux installations, parler aux opérateurs, prendre les cadenas dans la servante et demander à Jo de refaire le geste. Après la consignation, la réparation et la remise en service, observe le cycle et ouvre la GMAO avant de rejoindre la sortie. Sur téléphone, touche une surface pour la reconnaître puis touche-la de nouveau pour agir. Le champignon d’arrêt d’urgence répond au premier appui.

Dans l’armoire ouverte, touche un appareil pour approcher la caméra. Son voisin reste sur le même rail. La molette, le pincement à deux doigts ou **Agrandir** rapprochent les bornes. **Retour** remonte d’un niveau. [Voir le mouvement de caméra](https://zach3rry59.github.io/ac60-maintenance/media/focus-armoire.webm)

## Parcours de distribution Q2

[Rejouer le parcours](https://zach3rry59.github.io/ac60-maintenance/?parcours=distribution) · [Vidéo et mesures de fluidité](https://zach3rry59.github.io/ac60-maintenance/demonstration.html) · [Registre du matériel](https://zach3rry59.github.io/ac60-maintenance/registre-ac60.html)

Sur le folio électrique 1/13, compare le dossier constructeur et le câblage de la machine. Travaille sur Q2 avec la main, la pince et le tournevis. Les deux cartouches, le clip du support et les fils 106, 107, 119 et 120 ont un état sauvegardé. Une erreur peut couper l’alimentation U1 ou faire fondre une cartouche à l’essai. Le bilan enregistre les mesures, gestes, écarts et essais dans la GMAO de la tablette. La durée d’arrêt et la perte de production estimée sont comptées à part. Le lien du parcours utilise une sauvegarde locale dédiée et permet de reprendre son quart.

Pour rejouer les contrôles d’interface après le build, lance `node scripts/verify-distribution.mjs`. L’option `--record` enregistre le parcours continu. Pour reproduire les mesures de rendu, lance `node scripts/benchmark-factory.mjs`. Les résultats bruts sont écrits dans `artifacts/fluidite.json`.

## Usine virtuelle

Depuis **Usine virtuelle**, choisis ton pseudo, 1 à 10 palettiseurs et un plafond de 1 à 10 défauts. En **Mission**, choisis le nombre d’ordres à valider. En **Endless**, le service continue jusqu’à ta sortie. Un défaut arrive au départ, puis un autre peut se déclarer après 28 à 46 secondes de jeu. Les postes déjà consignés sont protégés des nouveaux incidents.

- Marche avec ZQSD ou WASD et regarde autour de toi avec la souris, sans maintenir de bouton. Sur téléphone, utilise le stick à gauche et glisse à droite. La tablette permet aussi de suivre l’allée jusqu’à un OT.
- Touche la plaque du poste, manipule ses organes dans le hall, prends les cadenas dans le tiroir haut de la servante et ouvre l’armoire par sa poignée. Les points cliquables suivent les objets. **Me guider** permet d’approcher du point d’intervention.
- Sur le pupitre, touche **S8** pour tourner le sélecteur. Sur le folio électrique 7/13, la position **II pneumatique** ferme le contact du fil 701 vers I0.1.16, la position **I hydraulique** ferme celui du fil 702 vers I0.1.17. Au centre, les deux contacts sont ouverts et le KE50 peut lever. La position et les relevés sont propres au poste.
- Ouvre la porte puis touche un repère de la platine. Tu peux tourner la vue, choisir une borne, suivre son conducteur ou son tube, et ouvrir le folio correspondant. Dans **Air comprimé et taquets**, suis l’arrivée P2 jusqu’au filtre-régulateur et aux distributeurs. Les vues des options KP50 et KH50 servent à étudier les organes représentés dans le dossier. L’implantation et le routage 3D sont pédagogiques.
- Ouvre **Schémas** pour lire les 17 pages du dossier constructeur et y placer les pointes. Les mesures proviennent du poste sélectionné. Les circuits de cette version reproduisent l’option KE50 à élévateur électrique et taquets pneumatiques. Le dossier contient également les options KP50 et KH50. [Fiche constructeur](https://www.erm-automatismes.com/d0007E2-multitec.pdf#page=2)
- Après réparation, réarme S5 et lance le cycle de validation depuis le pupitre. Regagne la porte **SORTIE** pour enregistrer le score du quart. Le classement se trouve à l’accueil de l’usine. Les scores et la reprise de partie sont locaux au navigateur. L’atelier de formation reçoit également le bilan dans son journal lorsqu’il fournit la connexion GMAO.

Le modèle mécanique utilise des dimensions relatives. Le PDF montre le câblage et les repères constructeur. Le chronomètre avance quand le hall est ouvert et visible.

## Évolution du jeu

La [feuille de route publique](docs/feuille-de-route.md) précise les étapes, la recette et le suivi. Lire le [registre de provenance](docs/provenance.md) avant tout apport de code ou de ressources. Les conditions de contribution restent à valider.

## Lancer le jeu

Avec Node.js 24 et npm, exécute `npm ci`, puis `npm start`. Ouvre l’adresse locale affichée. Pour vérifier le build, exécute `npx playwright install chromium`, `npm run build` puis `npm test`. Sur Linux, la commande `npx playwright install --with-deps chromium` installe également les bibliothèques nécessaires au navigateur.

## Parcours libres dans l’usine

- [Lever une palette · parcours KM3](https://zach3rry59.github.io/ac60-maintenance/?parcours=km3)
- [Distribuer le 24 V · parcours Q2](https://zach3rry59.github.io/ac60-maintenance/?parcours=distribution)
- [Vidéos et hypothèses des modèles](https://zach3rry59.github.io/ac60-maintenance/demonstration.html)
- [Mesures et protocole sur téléphone ou PC](https://zach3rry59.github.io/ac60-maintenance/essais.html)
- [Ajouter un appareil et vérifier sa reprise](public/guide-appareils.md)

### Vérifier le prologue

Après le build, lance `node scripts/verify-prologue.mjs --night` pour terminer une commande sur deux jours ou `node scripts/verify-prologue.mjs --touch` pour le service continu en émulation tactile. L’option `--record` conserve le parcours sous `artifacts/hs-recordings`. Lance `npm test` pour les comportements, Q2, KM3 et le quart à deux postes. Les parcours du prologue sont complémentaires.

## Repères dans le code

- `public/modules/ac60-inventory.js` garde l’identité et le lieu des objets. `ac60-cart.js` gère les tiroirs et le plateau. `ac60-hands.js` anime les gants et les objets au premier plan avec les formes de `ac60-tool-models.js`. Les mains 3D nécessitent WebGL. Le rendu de secours Canvas 2D conserve les commandes.
- `public/modules/ac60-career.js` organise les parcours et la reprise. `ac60-induction.js` et `ac60-lesson-console.js` présentent le premier cycle. `ac60-mentor.js` oriente les gestes de distribution.
- `ac60-factory.js` crée les postes et gère leurs incidents. `ac60-installation.js` compose les appareils par poste. `ac60-simulation.js` et `ac60-mission-safety.js` décident des commandes acceptées.
- `ac60-hall.js`, `ac60-hardware-view.js` et `ac60-binder.js` présentent l’atelier, le matériel et le classeur. La mission bonus conserve son moteur historique.
- `tests/induction.test.mjs` joue le tutoriel, y compris la reprise et le passage au quart suivant. `tests/installation.test.mjs` contrôle les instances. Les commandes de test sont dans [AGENTS.md](AGENTS.md).

L’implantation mécanique de l’armoire est une représentation pédagogique de l’AC60. Les documents constructeur s’ouvrent depuis le site de formation.
