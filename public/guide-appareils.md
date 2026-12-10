# Ajouter un appareil au Multitec

Le folio constructeur fixe les bornes, le sens des contacts au repos et les numéros de conducteur. Dans le code, la page PDF 3 correspond au folio électrique 2/13. La page PDF 11 correspond au folio électrique 10/13.

1. Décrire le repère et ses liaisons dans les données du folio natif. Vérifier `devices`, `sections` et les bornes issues de `ac60-hardware.js`. Plusieurs symboles peuvent désigner le même appareil. La clé physique est le couple poste–repère.
2. Déclarer les extrémités mobiles comme les entrées de `kmLeads` dans `ac60-contactors.js`. `terminals(leads)` crée pour **chaque instance** le rangement des fils, leur destination, les serrages et la fixation. Un fil garé a une destination vide. Le fil reste identifiable par son numéro dans le plateau.
3. Décrire les pièces de stock par caractéristiques. `fitTerminal` traite les vis, la pince et le clip. L’appareil traite son corps et ses particularités, comme le tiroir de Q2. Une incompatibilité de fixation bloque la pose. Une différence de tension de bobine peut apparaître seulement à l’essai.
4. Relier les bornes au modèle de mesure dans `ac60-electrical.js`. Pour l’inverseur, `contacts(pair,active,join)` relie les conducteurs serrés et les contacts fermés. Une bobine saine est une résistance dans ce réseau. Déclarer le point de touche, son domaine et son lien au folio. Les auxiliaires utilisent le même état que les pôles de puissance.
5. Brancher la vue matérielle sur l’instance de la machine sélectionnée dans `ac60-hardware-view.js`. Dans le schéma, `actualTerminal` résout la destination actuelle pour le chemin et son renvoi. Tester un fil garé et un fil déplacé dans les deux vues.
6. Ajouter le défaut initial au scénario dans `ac60-factory.js`. Pour une conséquence, vérifier la condition d’alimentation et le chemin fermé dans `ac60-simulation.js`. Écrire le dommage dans la pièce installée et émettre un événement à la transition. Le journal de l’ordre consomme cet événement une fois.
7. Étendre `snapshot`, `restore` et le redémarrage d’essai si un nouveau type d’état est ajouté. Tester une reprise au milieu du démontage et après un dommage, une autre machine intacte, puis une mesure entre les mêmes points avant et après correction. Ajouter les capacités réelles au registre.

### Rejouer les vérifications

`npm ci`, `npx playwright install chromium`, `npm run build`, puis `npm test`. La chaîne GitHub publie le build après ces vérifications sur main. Le fichier `tests/material.test.mjs` vérifie les états et les mesures. Les parcours navigateur traversent l’atelier par ses commandes visibles. Pour refaire la vidéo, lancer `node scripts/verify-distribution.mjs --km3 --record` avec le moteur vidéo Playwright installé.

Sur un poste d’usine, créer l’appareil sain pendant l’initialisation. Le générateur d’incidents modifie l’instance existante. Conserver les conducteurs, le serrage et les dommages des autres appareils. Toute commande physique passe par la simulation et son contrôle de consignation. Rejouer les tests de production, la reprise et le quart voisin depuis les commandes visibles.

## Cadrer un appareil monté

Dans l’usine, le hall et les gros plans utilisent le même canevas. Les coordonnées de montage de la platine sont définies par `cabinetLocations` dans `ac60-hardware.js`. Les autres organes identifiés reprennent les points d’intervention du poste. Les implantations complémentaires sont pédagogiques. Les variantes KP50 et KH50 consultées dans le dossier portent la mention « Dossier d’option ».

`ac60-hardware-camera.js` projette les repères et les vis dans le monde et interpole la caméra depuis le regard courant. La géométrie détaillée est chargée à la première inspection de chaque sous-ensemble. Les postes partagent son maillage et conservent leurs propres états de montage et de câblage. Les boutons d’outils gardent les commandes métier de l’usine.

Après le build, `node scripts/verify-focus.mjs --record` vérifie le passage rail → KM3 → Q2, le retour au hall et l’identité du canevas. La vidéo est produite dans `dist/media/focus-armoire.webm`.
