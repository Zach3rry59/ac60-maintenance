# Maintenance AC60 · feuille de route publique

**Révision 19 · 14 décembre 2026** · [Direction du jeu](../PROMPT.md) · [Méthode de travail](../AGENTS.md) · [Jeu](https://zach3rry59.github.io/ac60-maintenance/) · [Révision en ligne](https://zach3rry59.github.io/ac60-maintenance/revision.json)

## R19 · Les usines du Canal

Travail issu de R18 `3b52b2c`, avec un accès indépendant au deuxième monde et un passage par le guichet des ateliers existants. [Accéder au Monde 2](https://zach3rry59.github.io/ac60-maintenance/?parcours=canal). [Premier dépannage](recette-monde2.md) · [Dossier des 27 PDF](folios-monde2.md)

Le premier obstacle était visible dans un atelier sain. Le joueur pouvait suivre une palette mais ne pouvait pas dire quel produit en sortait. Les quais AC60 assurent maintenant la logistique de six fabrications en quatre étapes. Le suivi garde le numéro de la pièce quand elle attend, se transforme, rejoint un autre flacon, part au rebut ou atteint le quai. Un poste en défaut ralentit ses voisins selon la place restante. Les sites hors visite restent en veille. Le carnet suspend la fabrication. L’observation et l’intervention au pupitre laissent les autres postes travailler.

Le modèle comprend 239 appareils de 16 familles, 803 extrémités électriques et pneumatiques et 84 dépendances amont. Le contrôle automatique distingue 2 266 couples d’appareil et de défaillance. En détaillant les bagues et chaque paire permutable, il vérifie 5 050 scénarios isolés avec reprise sous consignation et essai au quai. Il relève 4 831 blocages, 159 défauts de qualité et 60 marches hors conformité. Les défauts simultanés sont couverts par des cas choisis. Le contrôle par navigateur inclut une double panne par ligne, le changement de quai, le retour après rechargement et une intervention sur la siroperie avec deux lectures distinctes au même endroit.

Mesures sur le PC de développement sous Brave, moteur Chromium 159, sans vidéo pendant chaque relevé de 12 secondes. Le profil tactile 390 × 844 avec densité 2 est émulé. Sur les deux profils, avant et après masquage des bornes derrière les capots, l’allée et le suivi de la siroperie donnent 60 images de jeu par seconde. Sur la dernière passe, le quai de référence donne 60 sur PC 1280 × 800 et 59,9 en émulation. Les rappels du navigateur sont de 239,5 à 240 par seconde. Le 95e centile des intervalles entre images de jeu reste entre 17 et 18 ms, sans intervalle supérieur à 100 ms pendant ces fenêtres. Aucun gain mesurable de fréquence sur ce poste déjà plafonné.

À éprouver sur téléphone physique et en séance avec des étudiants. Les commandes historiques d’Inès portent toujours sur les équipements AC60. Les circuits locaux restent des équivalents de jeu, avec des départs amont disponibles ou coupés. Le rechange passe du casier à la main, à la ceinture ou au plateau puis à l’appareil avec le même numéro. Les réserves de bouchons, de film, d’étuis et de boîtes sont décomptées au poste. La rupture et la livraison sont jouables. Les modes de panne hors catalogue, les mesures analogiques détaillées et les variantes constructeur non équipées restent à approfondir.

## Intégration R17 et R18

La branche `integration/r17-r18` part de la R16 locale. Le jalon `sauvegarde/r17-integree` conserve le Canal avant l’évolution de l’inventaire. La [PR n° 2](https://github.com/Zach3rry59/ac60-maintenance/pull/2) rassemble les versions R14 à R18. La révision en ligne indique le dernier commit déployé par GitHub Pages.

| Lot | État vérifiable |
| --- | --- |
| R17 · La treizième nuit | Aide graduée, reprise d’essai, casier 42, rapprochement des preuves, deux lendemains, vacation facultative. |
| R18 · Objets | Huit cases, poches, trousse mobile, plateaux et rangement, transfert partiel, état connu et identité sauvegardés. |
| R18 · Armoires | [Registre](../public/registre-postes.html) de 27 repères par platine. Les gestes, mesures, rechanges et limites dépendent de la fiche. Les renvois B1 à B3 couvrent le quai fictif. |
| R18 · Diagnostic | Dix bornes sur le contacteur K du banc, porte-fusibles 1P et 2P, essais commutables. Trois causes simples et un appel à défauts cumulés. |

La [recette détaillée](recette-r18.md) distingue les contrôles du modèle, les parties rejouées et les essais manquants.

## Historique R13 à R16

La [PR n° 1](https://github.com/Zach3rry59/ac60-maintenance/pull/1) a livré la R13. La R16 relie le prologue **Les Ateliers** au chapitre **Le Canal** sur `feat/ateliers-r14`. La carrière mène du réveil au bilan, puis au pointage du lendemain. Les [décisions](decisions.md) précisent le temps, les objets, la paie et les conditions du prochain essai.

| État | Périmètre et preuves |
| --- | --- |
| Carrière | Quatre petites palettes, deux lots, report du travail, premier dépannage accompagné, incidents des jours suivants, échanges de bureau, missions, besoins, inventaire et aménagement du 0 bis. |
| R16 · Carnet 004 | Neuf fiches, avancement pratique, dialogues de Jo et de Sylvie. Exercice sur B à partir du troisième jour avec le 106, les outils du prêt et l’essai sur S5. Le ticket gagné dans les anciennes parties reste acquis. |
| R16 · Le Canal | Le trajet de la ligne 4 débouche sur les deux quais. Trois halls avec leurs propres machines, deux commerces et le 17 accessible à pied. Trois bons, trois pièces du registre et deux dénouements. La production industrielle spécifique à chaque décor reste hors simulation. |
| R16 · Essais | Sur PC, reprise d’une nouvelle partie et du carnet, exercice du 106 et validation des neuf fiches, dernier matin, bus, bons de la verrerie, de la brasserie et de Froid des Docks puis épilogue presse. Achat du mobilier, radio, nuit au 17 et carton de provisions. Tests de comportement des trois interventions avec interruption, reprise, refus du double paiement et conservation du choix. Tactile et parcours spécialisés complets à revoir. |
| R15 · Distribution | Une fiche et un Q1 à quatre pôles par poste. Commande sur le flanc gauche, huit bornes au-dessus de Q2, vis, fils, lecture des deux alimentations dans le dossier. Le compresseur porte les commandes pneumatiques de A. Les anciennes reprises où B était débranchée conservent sa fiche retirée. |
| R15 · Essais sur PC | Premier dépannage et panne du lendemain repris en carrière, avec restitution à 100/100. En libre, rotation des deux Q1, condamnation et rebranchement de B, mesure sur les deux rangées de Q1, puis retour des outils et manœuvre de A sans trousse. |
| R14 · Premier quart | Demande de Jo après le camion, magasin près du café, avance de 20 €, retrait du colis de 12 € au relais. Deux fusibles à ranger au rayon Q2. Le reste et la monnaie reviennent à Jo. Le dépannage reprend au casier 004. Les anciennes courses déjà entamées gardent leurs conditions. |
| R14 · Quart suivant | Défaut de Q2 sur A, priorité au chantier en cours. Chaque pièce suit son trajet depuis le carton. Le diagnostic et la prise du rechange sont nécessaires à l’échange. |
| R14 · Gestes | Souris sur les plots, la pancarte, les portes du magasin, le sectionneur latéral et le raccord A. Jo peut retirer la prise hors intervention, une occasion sur deux après le premier service ou lors des réapprovisionnements en libre. Lui seul prend cette initiative. |
| Essais R14 sur PC | Parcours avec reprises du réveil au rangement, remise du colis et trousse 004. Les deux dépannages ont obtenu 100/100. Au second quart, une cartouche est montée dans Q2 et l’autre reste dans le magasin. Retrait et remise du raccord avec et sans trousse en libre. Sabotage de Jo vérifié au niveau du modèle. |
| R13 · PC | Clic sur les pièces des deux armoires, gestes en vue normale au VAT, multimètre, tournevis et à la pince. Sectionneur, vanne, purge, retenue, anses, cadenas, clés et étiquette indépendants. Les fils et les vis gardent leur état à la reprise. Jo avertit puis va au café à la récidive en carrière. |
| Essais R13 | 238 tests de comportement. Sur PC, reprise au prêt et restitution à 100/100. Décharge, fiche forcée, retour de puissance, diagnostic au multimètre, échange de la cartouche puis restitution à 45/100. En libre, coupe du fil 106 sous tension, alerte et réparation à la souris. Les paires sans modèle ne donnent aucune valeur exploitable. Les 26 appareils de chaque armoire partagent les gestes sur le câblage. Seul Q2 a un tiroir de cartouches jouable. |
| R12 · PC | Introduction au 0 bis, inventaire et huit raccourcis configurables. VAT dans l’armoire, cartouche, vis et fils de Q2, retenue et chute des palettes. Pupitres A et B indépendants, flux continu, réserve de quatre petites, chargement de neuf grandes. |
| Essais R12 | Dans Chromium, reprise au prêt, chantier à 100/100, deux paires sur un seul départ puis reprise au quai, expédition et paiement de 9 €. Le test de flux suit dix-huit petites sur neuf supports, bloque un galet en route et contrôle les positions jusqu’au départ. Le camion à neuf places reste le seul modèle. |
| R11 · PC | Histoire et jeu libre partagent le même atelier, la trousse, les gros plans et les commandes. Le dernier matin mène à l’accueil, au départ de Bernard et à la ligne 4. La ville suivante reste hors du prologue. |
| Carrière R10 | Trousse 004 et sélection en main, portes mobiles des deux postes, mesures sur les bornes modélisées, purge et manomètre, geste de pose des cadenas, clés conservées et échange de cartouche sur A. Commerces avec panier, paiement et déballage article par article. |
| Essais R10 | Reprise d’une partie de la révision 9, ouverture de A, mesure sur Q2 et reprise avec le multimètre. Glissement de la porte B au toucher émulé. Décharge puis raccord forcé, retour à la platine, cartouche remplacée et bilan de 45/100. |
| Parcours R9 dans Chromium | Contrat signé, déchargement partagé, plots, chaîne, contrôles et restitution. Les quatre petites sont parties en deux paires. L’enveloppe de 9 € et le bilan de 100/100 ont été vérifiés sur la reprise du même jour. Le dossier B, la pancarte et la servante ont également été rejoués. |
| Reproduire | Après construction, `node scripts/verify-prologue.mjs` joue le premier service dans un profil neuf. Puis `node scripts/verify-prologue.mjs --from=trousse --accident --repair-only` explore les deux erreurs. Ajouter `--record` pour enregistrer image et son. `node scripts/verify-r9-controls.mjs --all` compare le clavier et l’émulation tactile. |
| Limites | Les folios 18 à 20 décrivent l’installation fictive du quai. Les folios constructeur communs ne représentent pas une deuxième machine relevée sur site. L’intervention spécialisée sur B regroupe les gestes de remplacement. Les achats et les réparations du toit utilisent des vues rapprochées. |
| Essais ouverts | Téléphone réel, retour d’un nouveau joueur, performances à 30 images/s et relecture pédagogique. Le dossier distant dépend de la disponibilité de son hébergeur. |

## Repères antérieurs · jeu libre

## Avancement du cahier des charges · 12 décembre 2026

[Prise des outils](https://github.com/Zach3rry59/ac60-maintenance/commit/6e1a2daac0de7c1fdb9a66fce5aa552d3ed4f855) · [Pupitre et mains](https://github.com/Zach3rry59/ac60-maintenance/commit/662061ef28908df046c4fbb0ff2aa14c5e711469) · [Jouer au premier quart](https://zach3rry59.github.io/ac60-maintenance/?parcours=initiation) · [Voir les parties filmées](https://zach3rry59.github.io/ac60-maintenance/demonstration.html)

| Axe | Ce que le joueur peut faire | Limite actuelle |
| --- | --- | --- |
| Tutoriel | Rencontrer Jo, régler S8, appuyer sur S5, produire une palette puis traiter la panne Q2 au même poste. Le bilan ouvre la suite. | Le guidage donne encore une part importante de la réponse. Il reste à observer un débutant et sa décision de poursuivre. |
| A1 et A4 · Quart et commandes | Rencontrer les deux opérateurs, essayer une commande, faire une erreur, reprendre, vérifier le retour de production et le rapport. | La diversité des diagnostics est concentrée sur quelques circuits. |
| A2 et A3 · Matériel partagé | Explorer une machine avant une panne. Les deux postes partagent les définitions et gardent leurs propres montages. | La mission bonus historique conserve ses propres interfaces. L’ensemble du catalogue ne possède pas encore une simulation détaillée. |
| A5 et A6 · Navigation et contrôle | Regarder librement, rejoindre la servante, se rapprocher des rails et revenir. Les essais couvrent ordinateur et écran tactile émulé. | Les mesures sur téléphone physique et les essais en classe restent ouverts. |
| B · Servante et gestes | Pousser la servante, prendre deux cadenas, en déposer un, le récupérer, le poser sur un organe, prendre le VAT et placer ses deux pointes. Les gants et les outils suivent ces gestes en WebGL. | Quatre emplacements de dépose, poussée simplifiée, poses de mains prédéfinies. Les prises sur les vis et les fils en inspection restent à affiner. |
| B · Modèles | Manipuler le VAT, le multimètre, le tournevis, la pince et les cadenas numérotés. La vanne, le manomètre, les commandes et les fixations du pupitre ont reçu une passe de détail. | Les autres familles et les pièces de stock ont encore des formes génériques. La pression possède deux états dans ce scénario. |
| C · Folios et conséquences | Consulter 17 pages, rapprocher une borne du schéma et de la platine, conserver certains défauts de montage et dommages après un essai. | Sur 67 repères montés par poste KE50, 12 exposent directement un état dynamique via le registre. Les 19 défauts programmables ont chacun un propriétaire parmi 13 repères. Le détail des comportements varie. Les autres repères ont des fonctions documentaires ou des liaisons. Une seconde famille de machine jouable reste à produire. |
| V4 à V6 et diffusion | Jouer en solo dans le navigateur, reprendre ses quarts et consulter son classement local. | Ligne de machines différentes, construction, économie, carrière d’entreprise, robotique, coopération et distribution installable restent au stade de la feuille de route. |

Un cadenas n’est fourni ni par la machine ni par le guide. C01 et C02 se trouvent dans le premier tiroir. Leur clé reste associée à leur identité. Le stock réapprovisionne le tiroir avec d’autres exemplaires numérotés disponibles si nécessaire. Sur la barre du hall, les quatre premiers choix restent personnalisables. La touche 5 donne accès au VAT et la touche 6 aux cadenas portés. Le VAT posé sur le plateau doit être repris. La prise de contrôle fixée au bâti reste un raccourci vers le geste en main. Le joueur peut aussi réunir ses pointes loin du poste.

### Atelier et pause de quart

| Lieu | Séquence jouable | Étape suivante |
| --- | --- | --- |
| Hall, hors tutoriel | Dix identités possibles aux postes selon la taille de l’équipe, plus le magasinier René, la cheffe de quart Fatou et le cariste Pascal. Les fonctions sont visibles dans les bulles. Inès conduit le poste 01 du quart à deux machines. | Relier la compétence du salarié aux tâches confiées. Les rôles indiquent le métier. Ils ne distribuent pas encore les ordres. |
| Pause et cour | René et Fatou discutent devant le distributeur. Après 90 secondes sur une panne non résolue, un opérateur non rappelé se dirige vers le café, prend un gobelet et peut intervenir dans la conversation. Pascal fait sa pause dehors. Les messages du travail ont priorité. | Utiliser l’horloge de l’usine et les horaires individuels pour remplacer le délai d’attente. Organiser la relève, les pauses et la file au distributeur. |
| Magasin et servante | Récupérer une cartouche, la ranger, la poser et la reprendre en conservant son état. Les casiers indiquent le stock disponible. | Étendre la manipulation libre aux contacteurs et aux autres consommables. Les chutes se limitent à douze emplacements d’objets au sol. Le réassort reste simplifié. |
| Armoire | La porte entraîne la façade. Les caches des six goulottes se retirent. Le bornier X2 présente 73 repères sur trois rangées. Les pointes et les instruments restent en vue subjective. Le disjoncteur Q6 possède un levier, une languette et un cadenas numéroté. | Le tracé est reconstruit à partir des liaisons du dossier. Les départs extérieurs rejoignent la goulotte. Le recâblage détaillé reste concentré sur Q2, KM3 et KM4. Les variantes pneumatique et hydraulique restent des options à examiner. |
| Mesures | Ω, continuité sonore, V continu et alternatif. L’afficheur passe à OL pour une coupure en ohmmètre. L’autotest du VAT déclenche le bip. La paire de travail guidée est contrôlée séparément. | Le nombre de points sélectionnables dépend du modèle électrique. Les tests de la zone sont simplifiés. Le mégohmmètre reste à développer. |

### Suite envisagée

- **V4** suivra les palettes vides de l’AC60 au palettiseur, puis les lots de produits finis au quai. Prévoir des files, un camion chargé qui repart, des délais et des arrêts en amont et en aval. Le camion dans la cour est pour le moment un élément du décor.
- **V5** ajoutera les journées, les salaires, les contrats, les encaissements à la livraison, le recrutement et la formation. L’achat de terrain et l’agrandissement de l’usine devront répondre à un besoin de capacité visible.
- **V6** étendra l’automatisation et le travail en équipe. La coopération demandera une gestion partagée des outils et des consignations.

### Contrôles de cette itération

Une partie interrompue en inspection perdait des extrémités de fils après le détour par le schéma. Les points sont reconstruits à chaque entrée. Après l’intervention, la poignée de la porte ouverte pouvait sortir du champ à la fin de la réparation. L’arrivée devant la plaque laisse désormais voir la course de la porte. Les vérifications en écran vertical et horizontal ont aussi révélé des bras croisés sur deux bornes voisines. La main suit maintenant la position de la pointe.

Les régressions supplémentaires de cette itération sont dans [workshop-live.test.mjs](../tests/workshop-live.test.mjs). Les parcours filmés et les contrôles du déploiement sont produits par [la chaîne de vérification](https://github.com/Zach3rry59/ac60-maintenance/actions). Les gestes de tous les modèles, les collisions de tous les objets et le plaisir d’un étudiant découvrant le jeu restent à vérifier séparément.

### Mesures avec l’équipe et les goulottes

Le relevé `node scripts/profile-workshop.mjs equipe` précède la correction du cumul du temps des animations entre deux images. Même navigateur et même profil PC que pour les gants, avec trois défauts actifs et un dossier de référence local. Chaque situation dure trente secondes. Aucun autre parcours de jeu automatisé ne tournait pendant ce relevé.

| Postes | Hall, images/s | Détail Q2, images/s | Intervalle p95 hall / détail | Première ouverture de l’armoire |
| --- | --- | --- | --- | --- |
| 1 | 59,9 | 124,8 | 17,7 / 9,5 ms | 1,413 s |
| 5 | 60,0 | 124,9 | 17,6 / 10,1 ms | 1,351 s |
| 10 | 60,0 | 124,9 | 17,6 / 9,9 ms | 1,388 s |

[Résultats bruts](../public/mesures-equipe.json) · Les valeurs comptent les rendus soumis par le jeu, indépendamment du taux de rafraîchissement physique. Le temps d’ouverture comprend le déplacement de la caméra et la sélection de Q2. La première ouverture à un poste a pris 63 ms de plus que lors du relevé précédent. Il faut répéter la mesure pour déterminer la part attribuable aux nouvelles géométries.

Le [test de la pause](../tests/crew.test.mjs) suit le plan de l’atelier, attend deux prises de parole distinctes, rejoint la cour et va chercher une cartouche au magasin. Le temps entre deux images du hall inclut les mises à jour des commandes où aucune nouvelle image n’était demandée. Ce cumul évite de ralentir les répliques et les gestes sur un écran à fréquence élevée.

### Essais avec les gants

Un essai à la souris a montré le cadran du multimètre en double et l’index derrière l’écran de démarrage. Le cadran est désormais projeté sur le boîtier. Le pupitre du tutoriel est rendu avant les gants dans le même canevas. Un essai manuel a également vérifié la prise et la dépose à la servante. Les parcours de régression couvrent les prises, le plateau, la reprise, les deux postes et le retour au bilan.

Le relevé `node scripts/profile-workshop.mjs gants` a été effectué sur la première passe des mains WebGL avant les derniers ajustements de l’index et des étiquettes du pupitre. Il emploie le même profil PC que le relevé précédent, sur 30 secondes par situation avec trois défauts actifs. Des tests de jeu tournaient en parallèle. Le dossier PDF est servi par une copie locale de test.

| Postes | Hall, images/s | Détail Q2, images/s | Intervalle p95 hall / détail | Première ouverture de l’armoire |
| --- | --- | --- | --- | --- |
| 1 | 59,9 | 124,8 | 16,9 / 9,3 ms | 1,350 s |
| 5 | 60,0 | 124,9 | 17,5 / 9,3 ms | 1,354 s |
| 10 | 60,0 | 124,9 | 17,3 / 9,2 ms | 1,331 s |

[Résultats bruts](../public/mesures-gants.json) · Le compteur concerne les images soumises par le jeu sur cette machine. Le résultat ne prédit pas la fluidité sur un téléphone. Le rendu de secours Canvas 2D conserve les prises de commande sans les gants 3D.

### 12 décembre 2026 · Première palette

[Code du parcours d2c5a80](https://github.com/Zach3rry59/ac60-maintenance/commit/d2c5a808cd8a29b543186ee5d01a2946be74cdd0) · [Jouer](https://zach3rry59.github.io/ac60-maintenance/?parcours=initiation) · [Partie filmée](https://zach3rry59.github.io/ac60-maintenance/demonstration.html#tutoriel) · [Exécutions des tests et publications](https://github.com/Zach3rry59/ac60-maintenance/actions/workflows/pages.yml)

- Le premier quart couvre S8, le démarrage, la première palette, la panne de commande sur le même poste, la mesure du circuit ouvert, le remplacement et le cycle de contrôle. Jo revient au bilan. L’aide figure dans le compte rendu.
- Les essais sur ordinateur portent sur une partie neuve, le clic droit pendant le geste, deux interruptions, la rotation du multimètre, le changement de cartouche et le passage au quart suivant. La seconde configuration émule un écran tactile de 390 × 844. Les parcours Q2 et KM3 vérifient également la reprise depuis le titre après une erreur.
- Chaque poste possède son propre jeu de composants KE50. Les bornes de référence peuvent être partagées. Le modèle dynamique détaillé reste partiel. Les variantes documentaires et la simulation d’un organe sont distinguées dans le [guide des appareils](../public/guide-appareils.md).
- Une observation en classe reste nécessaire pour juger la compréhension et le plaisir de poursuivre. Les mesures de la phase B ci-dessous appartiennent à cette ancienne version.

### Contrôle de jeu et de fluidité

[Correction 691d559](https://github.com/Zach3rry59/ac60-maintenance/commit/691d5592513b2d672127f08cbe3c8aee4497df35) · Après un essai à la souris, le sélecteur conserve aussi le cran I. Revenir au pupitre montre le réglage choisi. Le refus explique pourquoi la machine attend le cran 0. Une réplique d’ambiance reste dans la tablette si le joueur attend le résultat de son geste.

Une version antérieure plaçait Jo devant les accessoires du poste. La position de repos laisse les commandes accessibles. Les cadenas ont depuis rejoint la servante et le contrôle du VAT est fixé au bâti. Le test du hall vérifie le dégagement sur dix postes.

Le protocole `node scripts/profile-workshop.mjs hors-service` compte les images WebGL soumises pendant 30 secondes par situation sur le quart personnalisé en 1 280 × 800. Même navigateur Chromium 159 et trois défauts actifs pour les deux séries. L’intervalle p95 est celui entre les images du jeu. Le test du hall alterne marche avant et arrière. Le test du détail fait tourner la vue de Q2. Les relevés décrivent ce PC et ne mesurent ni un téléphone ni une classe entière.

| Postes | Hall B → nouveau, i/s | Détail B → nouveau, i/s | P95 du nouveau rendu, hall / détail |
| --- | --- | --- | --- |
| 1 | 59,7 → 59,9 | 124,7 → 124,6 | 17,4 / 9,4 ms |
| 5 | 60,0 → 60,0 | 124,9 → 124,9 | 17,1 / 9,4 ms |
| 10 | 60,0 → 60,0 | 124,8 → 124,9 | 17,0 / 9,2 ms |

[Mesures de B](../public/mesures-phase-b.json) · [Mesures du rendu de Première palette](../public/mesures-premiere-palette.json). Les mesures portent sur le rendu de 563b5fe. Les ajustements suivants concernent le pupitre et les notifications. La cadence moyenne est stable, avec une légère hausse des intervalles p95. D’autres tests ont tourné en parallèle sur une partie des relevés.

### Publication des versions jouables

Le 12 décembre, deux séries de tests ont fini dans un ordre différent de celui des commits. Après la publication de [7302229](https://github.com/Zach3rry59/ac60-maintenance/commit/73022296931b77c40d9764023d3b441e7ac677df), la série plus lente a redéployé la version précédente. Le workflow vérifie désormais la tête de la branche publique une fois le verrou de publication acquis. Une version dépassée conserve ses résultats de tests et laisse le site en place. La recette publique exige ensuite le bon identifiant de révision et rejoue les parcours.

## Périmètres techniques

A et B restent des références de non-régression. Les principes de C qui concernent les appareils et la persistance s’appliquent aux travaux en cours. L’achèvement exhaustif de C et les versions suivantes restent à planifier.

| Étape | Intervention jouable et recette |
|---|---|
| A · Quart à deux postes | Deux postes indépendants, une panne Q2 au second, des commandes utilisables en production, une consignation, un essai observé et un bilan dans la GMAO. La même intervention doit fonctionner en usine libre. |
| B · Servante et gestes | Prendre, déplacer, déposer et récupérer un objet unique, pousser la servante, monter une pièce sur son empreinte et reprendre le geste après sauvegarde. Tester sur deux machines. |
| C · Ensemble de l’atelier | Documenter les 17 pages, les renvois et les variantes installées. Relier les appareils aux deux extrémités des conducteurs, aux instruments et à la conformité. Prouver la réutilisation sur un équipement différent. Approfondir les droits des ressources. |
| V4 · Ligne de production | Deux machines différentes, un convoyeur et un tampon limité. Suivre chaque produit fini et tester blocage, attente, reprise et rattrapage. Estimer l’écart à une ligne saine comparable au niveau des produits finis. |
| V5 · Carrière et construction | Contrats de maintenance, stock, coûts et ventes fictifs. Placer et raccorder les machines, vérifier les accès avant mise en service. Les profils Arcade et Réaliste partagent les mêmes protections. Le score pédagogique reste indépendant du temps et de l’économie. |
| V6 · Réseaux et coopération | Échanges d’autorisation, robotique puis sessions privées par code. Préserver le jeu solo et le classement local. |

Les figurines, répliques, outils et modèles du jeu sont originaux. Les références ludiques sont *Schedule I* pour les gestes et les personnages et *Satisfactory* pour les futurs ateliers construits.

## Régressions à surveiller en plus du tutoriel

- Produire sur deux postes. Prendre les cadenas sur la servante, lire le manomètre du premier et transporter les cadenas au second.
- Actionner S4, S6 et S7 séparément. Observer l’autre poste, déverrouiller, réarmer, reprendre la sauvegarde et donner une marche explicite.
- Examiner Q1 et les folios sans déclencher un indice. Vérifier la condamnation, le contrôle du VAT et la remise en service dans les deux parcours et en usine libre.
- Manipuler Q2 et KM3/KM4 sur un poste sain et sur un poste en défaut. Recharger après déconnexion, fusion et erreur de référence. Observer le cycle puis contrôler la conformité.
- Approcher les opérateurs à 10, 6, 5 et 2 m. Vérifier les silhouettes, la visibilité, les bulles, le pupitre, l’armoire et le retour au folio. Sur écran tactile, sélectionner séparément 21 et A1.
- Mesurer sur 1, 5 et 10 postes, dont trois incidents simultanés. Distinguer dessins du hall et de l’inspection sur 30 secondes continues, latence, p95 et temps d’ouverture. Identifier les appareils physiques et les écrans émulés.
- Sortir, reprendre et contrôler l’unicité du bilan et du classement. Conserver les tests historiques et les parcours Q2 et KM3 dans le workflow Pages.

## Historique · révision 4 du 10 décembre 2026

Les constats et chiffres suivants concernent les versions citées. Les décisions actives sont indiquées en tête de document.

Point de départ [97360aa](https://github.com/Zach3rry59/ac60-maintenance/commit/97360aa), [build de référence](https://github.com/Zach3rry59/ac60-maintenance/actions/runs/48488406271). Le hall décide de certaines actions à partir de l’OT. La simulation, les gestes de bornes, le VAT et le moteur de cycle sont réutilisables. Les deux interfaces d’inspection et la représentation des variantes seront à réexaminer en B/C. Le dossier constructeur provient d’un autre domaine. Les sauvegardes sont locales à chaque origine. Le raccordement au journal de formation passe par les fonctions explicites de lecture et d’écriture de l’OT.

[Guide des appareils](../public/guide-appareils.md) · [Provenance](provenance.md) · [Brochure Multitec](https://www.erm-automatismes.com/d0007E2-multitec.pdf) · [Ressources Éduscol](https://sti.eduscol.education.fr/ressources_techniques/systeme-multitec) · [INRS ED 6109](https://www.inrs.fr/media.html?refINRS=ED+6109) · [Mesures Chrome](https://developer.chrome.com/docs/devtools/performance/reference)

### Checkpoint commandes et interventions

Base du [lot commandes](https://github.com/Zach3rry59/ac60-maintenance/commit/b38a161e8c63f1c582f7410c0901d6a1d5614024). Recette locale sur navigateur de bureau avec les 43 tests, puis les deux parcours Q2 et KM3. Les commandes de sécurité persistent après déverrouillage, réarmement et reprise. Les gestes de Q2 et des contacteurs utilisent le matériel installé sur chaque poste. Les essais physiques sur téléphone et PC de formation restent ouverts.

[Build intermédiaire 815b68b](https://github.com/Zach3rry59/ac60-maintenance/actions/runs/48657902680).

### Quart de phase A

[Quart à deux postes](https://zach3rry59.github.io/ac60-maintenance/?parcours=voisine) · [recette, captures et protocole terrain](https://zach3rry59.github.io/ac60-maintenance/essais.html#phase-a) · [SHA du build servi](https://zach3rry59.github.io/ac60-maintenance/revision.json).

Le catalogue, les commandes de simulation, les bornes, le cadrage et la bulle sont partagés. Les répliques contextuelles résident dans ac60-dialogue.js. Les interventions du quart passent par l’usine normale. Les aides volontaires et la consignation contribuent au bilan. Les sauvegardes des parcours restent indépendantes.

L’audit des imports depuis les pages et le point d’entrée ne trouve aucun appel à ac60-factory-scene.js. Vérifier les éventuels usages externes avant retrait. En B/C, examiner les deux surfaces de réparation (ac60-repair-board.js et ac60-hardware-view.js), les définitions de folios et la séparation des responsabilités de ac60-factory-view.js. Les entrées « Jouer » et « Usine virtuelle » réutilisent déjà le moteur de simulation et les contrôles de consignation. La validation pédagogique et les essais sur appareils de formation restent à effectuer.

La recette chronométrée compare 97360aa au [quart avec la caméra du hall](https://github.com/Zach3rry59/ac60-maintenance/commit/77745d1c61cf82c3619f9d2b7668beb2f81d6b47). Les mesures brutes indiquent aussi les premières ouvertures et réouvertures du classeur, de l’armoire et de la tablette. La phase A ajoute un constat d’essai interrompu dans le HUD et un guidage de cinq secondes. Le workflow enregistre une partie neuve et le passage du rail à la pièce, déploie le répertoire testé, compare son SHA public puis rejoue le quart depuis Pages.

### Suivi du 12 décembre 2026 · fin de A, itération B

- [Correctif de caméra 75991b9](https://github.com/Zach3rry59/ac60-maintenance/commit/75991b91f70c460dfa9665c9adfa01412366a028) et [validation publique](https://github.com/Zach3rry59/ac60-maintenance/actions/runs/48906528707). Déplacement libre du cadrage et mesure depuis le rail. La sélection détaillée reste utile quand les bornes se recouvrent.
- [Code B c663625](https://github.com/Zach3rry59/ac60-maintenance/commit/c663625f28278d1d7a8105c48ad294810ea2fd9f) · [quart en ligne](https://zach3rry59.github.io/ac60-maintenance/?parcours=voisine) · [révision effectivement servie](https://zach3rry59.github.io/ac60-maintenance/revision.json) · [recette, performances et essai tactile](https://zach3rry59.github.io/ac60-maintenance/essais.html#phase-b). Le workflow de publication inclut la documentation du point de contrôle. Vérifier la révision Pages et le rejeu dans le dernier [workflow de main](https://github.com/Zach3rry59/ac60-maintenance/actions/workflows/pages.yml).
- Essais locaux sur deux postes avec déplacement de la servante, prise, dépose et récupération, verrouillage, reprise à mi-course de Q1, mesures, cartouche, bobine de tension incorrecte, nouvelle intervention, redémarrage et bilan. Le film du quart privilégie le trajet Q2. Les erreurs KM3 et la reprise à mi-course ont leurs propres tests.
- Limites du modèle B. Le déplacement de la servante suit la marche, les roulettes sont décoratives et le plateau propose quatre emplacements. Le magasin réapprovisionne automatiquement les références. Les pièces et les mains en cours de geste utilisent des représentations stylisées. La reprise conserve les crans intermédiaires de Q1 et de la vanne et les contacts posés du VAT. Les glissements sans engagement, dont les fils et les vis, reprennent au dernier état stable. Le manomètre suit deux niveaux idéalisés, sans dynamique des fluides. Les protections sont manipulables et leur adéquation reste à examiner avec le formateur dans la [fiche de relecture](fiche-risques.md). Le tactile est testé par émulation sur ordinateur.
- À cette étape, la couverture exhaustive des appareils restait à entreprendre.

Le [build B initial](https://github.com/Zach3rry59/ac60-maintenance/actions/runs/48909553345) est complété par un essai à 390 × 844 par trajectoires tactiles. Il vérifie le cadrage de la poignée de la servante, la reprise d’un objet posé, les deux sens de rotation de Q1, le retour de S8 au cran central et le changement de calibre. La taille de la prise de S8 suit désormais celle du collier projeté. Le dernier workflow de main fait foi pour la publication.
