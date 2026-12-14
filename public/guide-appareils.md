# Ajouter un appareil au Multitec

Pour les usines du Canal, rattacher l’instance à une étape dans `modules/hs-process-catalog.js`. Préciser le repère, le folio, la liaison, la famille, l’effet et les éventuels renvois amont. Définir les bornes, défaillances, instruments et gestes communs dans `modules/hs-process-devices.js`. La platine, le schéma et le rapport lisent l’appareil stocké dans la partie. Rejouer le contrôle de catalogue et une intervention interrompue avant de livrer.

Pour Hors Service, commencer par [ajouter une variante](./ajouter-une-variante.md) et consulter le [registre des deux postes](./registre-postes.html).

Le folio constructeur fixe les bornes, le sens des contacts au repos et les numéros de conducteur. Dans le code, la page PDF 3 correspond au folio électrique 2/13. La page PDF 11 correspond au folio électrique 10/13.

Commencer par le fonctionnement sain. Définir les usages attendus de la pièce et le résultat observable de chaque geste. Un nouvel incident reste facultatif. Le guide de direction public se trouve dans [PROMPT.md](https://github.com/Zach3rry59/ac60-maintenance/blob/main/PROMPT.md).

1. Décrire le repère et ses liaisons dans les données du folio natif. Vérifier `devices`, `sections` et les bornes issues de `ac60-hardware.js`. Plusieurs symboles peuvent désigner le même appareil. La clé physique est le couple poste–repère.
2. Composer le poste avec `assembleStation` dans `ac60-installation.js`. Les définitions et les repères de bornes sont partagés. Chaque instance a une clé propre et interroge le circuit du poste. Déclarer le comportement dans le modèle de la machine. Une référence documentaire ne doit pas prétendre posséder un état physique. Sur le KE50, les composants des dossiers d’options KP50 et KH50 restent séparés de l’équipement monté.
3. Déclarer les extrémités mobiles comme les entrées de `kmLeads` dans `ac60-contactors.js`. `terminals(leads)` crée pour **chaque instance** le rangement des fils, leur destination, les serrages et la fixation. Un fil garé a une destination vide. Le fil reste identifiable par son numéro dans le plateau.
4. Décrire les pièces de stock par caractéristiques. `fitTerminal` traite les vis, la pince et le clip. L’appareil traite son corps et ses particularités, comme le tiroir de Q2. Une incompatibilité de fixation bloque la pose. Une différence de tension de bobine peut apparaître seulement à l’essai.
5. Relier les bornes au modèle de mesure dans `ac60-electrical.js`. Pour l’inverseur, `contacts(pair,active,join)` relie les conducteurs serrés et les contacts fermés. Une bobine saine est une résistance dans ce réseau. Déclarer le point de touche, son domaine et son lien au folio. Les auxiliaires utilisent le même état que les pôles de puissance.
6. Brancher la vue matérielle sur l’instance de la machine sélectionnée dans `ac60-hardware-view.js`. Dans le schéma, `actualTerminal` résout la destination actuelle pour le chemin et son renvoi. Tester un fil garé et un fil déplacé dans les deux vues.
7. Si la situation de jeu le demande, ajouter le défaut initial au scénario dans `ac60-factory.js`. Pour une conséquence, vérifier la condition d’alimentation et le chemin fermé dans `ac60-simulation.js`. Écrire le dommage dans la pièce installée et émettre un événement à la transition. Le journal de l’ordre consomme cet événement une fois.
8. Étendre `snapshot`, `restore` et le redémarrage d’essai si un nouveau type d’état est ajouté. Tester une reprise au milieu du démontage et après un dommage, une autre machine intacte, puis une mesure entre les mêmes points avant et après correction. Ajouter les capacités réelles au registre.

### Rejouer les vérifications

`npm ci`, `npx playwright install chromium`, `npm run build`, puis `npm test`. La chaîne GitHub publie le build après ces vérifications sur main. Le fichier `tests/material.test.mjs` vérifie les états et les mesures. Les parcours navigateur traversent l’atelier par ses commandes visibles. Pour refaire la vidéo, lancer `node scripts/verify-distribution.mjs --km3 --record` avec le moteur vidéo Playwright installé.

Sur un poste d’usine, créer l’appareil sain pendant l’initialisation. Le générateur d’incidents modifie l’instance existante. Conserver les conducteurs, le serrage et les dommages des autres appareils. Toute commande physique passe par la simulation et son contrôle de consignation. Rejouer les tests de production, la reprise et le quart voisin depuis les commandes visibles.

## Cadrer un appareil monté

Dans l’usine, le hall et les gros plans utilisent le même canevas. Les coordonnées de montage de la platine sont définies par `cabinetLocations` dans `ac60-hardware.js`. Les autres organes identifiés reprennent les points d’intervention du poste. Les implantations complémentaires sont pédagogiques. Les variantes KP50 et KH50 consultées dans le dossier portent la mention « Dossier d’option ».

`ac60-hardware-camera.js` projette les repères et les vis dans le monde et interpole la caméra depuis le regard courant. La géométrie détaillée est chargée à la première inspection de chaque sous-ensemble. Les postes partagent son maillage et conservent leurs propres états de montage et de câblage. Les boutons d’outils gardent les commandes métier de l’usine.

Après le build, `node scripts/verify-focus.mjs --record` vérifie le passage rail → KM3 → Q2, le retour au hall et l’identité du canevas. La vidéo est produite dans `dist/media/focus-armoire.webm`.

## Carrière des Ateliers

Les portes de `hs-cabinet.js` exposent les cibles de la platine de chaque poste. `hs-workbench.js` associe la cible à l’instance tenue dans `hs-toolkit.js`. Les emplacements du prêt A004 sont distincts des articles personnels. La tige d’un cadenas posé et sa clé peuvent se trouver à deux endroits différents. Vérifier le retour au casier, la reprise et la levée de condamnation dans cet ordre sur une intervention interrompue.

Pour ajouter une mesure, vérifier le repère et les nœuds de ses bornes dans `hs-meter-model.js`. Une borne absente du réseau reste indisponible. Le sélecteur en main ne doit jamais provoquer de lecture à distance. L’autotest dans `hs-meter-motion.js` ne devient valide qu’en fin de geste. Le contrôle sur X-A et la décision d’accepter la séquence appartiennent à `hs-intervention.js`. La cartouche remplacée par `hs-plant-line.js` est celle du modèle Q2 du poste A.

## Montrer un outil portable en jeu libre

`ac60-inventory.js` attribue un emplacement unique à chaque objet. Utiliser `transfer` pour une prise et `lockOperation` pour un changement sur la machine. Une copie de sauvegarde avec quatre raccourcis conserve ses quatre choix et reçoit les deux emplacements permanents du VAT et des cadenas.

`ac60-tool-models.js` contient les formes communes de la servante et de la vue subjective. `ac60-hands.js` adapte la prise au cadrage. Dans le hall WebGL, le rendu des mains partage le même canevas avec une profondeur séparée du reste de l’atelier. L’état d’un outil et les mesures restent la responsabilité de la simulation. Les témoins visuels de contact indiquent la pose des pointes. Le contrôle de mission décide si la manœuvre est recevable.

Pour tester un nouvel outil, le sortir, le déposer sur le plateau, tenter inutilement de le sélectionner à distance, reprendre la partie, le récupérer, puis l’utiliser au second poste. Observer le résultat en paysage, en portrait et avec les mouvements réduits.

## Montage et état individuel

Le registre `installKE50` instancie les appareils avant la panne. La propriété `condition.causes` décrit des hypothèses par famille. Seules les entrées de `condition.drivers` disposent d’un incident programmable. La propriété `condition.faults` relit les dommages du montage et les défauts de simulation. Une prise manuelle de Q6 ne se confond pas avec son déclenchement. Son cadenas possède une identité dans l’inventaire.

Les nouveaux appareils utilisent les liaisons des folios pour les conducteurs et la fonction `terminalPosition` pour les prises. Contrôler le repère et les deux extrémités, le trajet et la reprise avec une goulotte ouverte. Lorsqu’une borne n’a pas de nœud électrique, l’outil ne doit inventer aucune mesure. Les exemples de régression sont dans `tests/workshop-live.test.mjs`.
