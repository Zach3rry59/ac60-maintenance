# Goulottes, bagues et fils de la platine KE50

## Essayer dans le jeu

Avec le poste du jeu isolé et sa porte ouverte, vise les deux attaches aux extrémités d’un cache. Sur petit écran, si une attache est sous les commandes, touche le milieu pour actionner l’attache restante. La première pression libère une patte. La seconde met le cache en main si une case est disponible.

Pose-le avec **X** ou le bouton **Poser**. Le cache reste à cet endroit quand tu quittes. Touche le milieu de la goulotte ouverte pour écarter un fil et lire sa bague, ses deux destinations et la longueur indicative dans l’armoire. Touche à nouveau pour passer au fil suivant. Pour choisir une branche, touche d’abord une borne avec l’outil de câblage, puis le passage de cette branche. Les quatre numéros de Q2 se sélectionnent aussi sur la distribution du dossier. Les bagues du 106 et du 107 sont dans G1, celles du 119 et du 120 dans G2.

Si le cache est en main, une pression sur son logement l’engage. Termine la repose avec l’autre attache. Un cache de B reste un cache de B. La direction a bien tenté de les rendre interchangeables avec une étiquette au feutre.

## Contrat entre le jeu et les appareils

- `hs-ducts.js` lit le faisceau de `ac60-loom.js`. Les 382 liaisons retenues possèdent un numéro, deux références, une liste de segments et une longueur géométrique dans le modèle. Le numéro seul ne distingue pas deux départs du même potentiel. La clé `from/to/wire` sépare notamment Q1:T1 → Q2:3 et Q1:T1 → KM1:3. Une liaison qui quitte la platine s’arrête au bord du modèle. La longueur inclut les parcours reconstruits et ignore la longueur extérieure, les réserves et les variations de mou.
- `installDucts` crée trois cibles par passage et par poste. `syncDucts` suspend ces cibles quand la platine devient inaccessible. `useDuct(s, inv, target)` renvoie un résultat `{ok, text}`. L’appelant affiche le texte et sauvegarde si le geste aboutit. Aucun équipement n’est remis à disposition par cette interaction.
- `s.cabinets[poste].ducts[index]` mémorise les attaches libres, la dépose, la repose partielle et le fil écarté. L’absence de cet état dans une partie ancienne donne un cache en place. Chaque cache déposé a un identifiant `cover/site/poste/index`. Une dépose refusée garde la pièce sur la platine. `inv.pickup` et `inv.move` assurent le transfert de l’exemplaire.
- `hs-wiring.js` lit les positions physiques de Q2, KM3 et KM4 et les défauts de la machine. Une extrémité garée reste réutilisable. Une rupture en goulotte conserve les deux extrémités en place. Le scénario peut appeler `serviceAction(sim, poste, appareil, borne, 'break')` ou choisir `'hidden'` pour conserver une gaine visuellement intacte. La commande de remplacement du joueur exige que le passage correspondant soit ouvert.
- `hs-duct-view.js` est une projection de ces états. Les quatre parcours Q2 ont des extrémités mobiles, des étiquettes liées au raccordement et une géométrie distincte pour le 106 garé, la coupure près de la borne et celle dans le passage. Le cache et la gaine masquent chacun ce qu’ils recouvrent, y compris devant une panne.
- Les autres branches emploient les parcours communs du faisceau. L’écartement reprend la couleur et le milieu du segment de la branche choisie dans le passage. Il superpose une boucle simplifiée au faisceau fixe. Le modèle garde le défaut à la borne et dans le passage concerné. Il ne simule ni deux ruptures simultanées sur un même brin, ni un choix libre du point de coupe au millimètre, ni la flexion du cuivre. Les fonctions de débranchement et de permutation à l’unité concernent Q2 et les deux contacteurs réversibles. La résolution électrique d’une paire dépend du réseau effectivement documenté. Aucun résultat de mesure n’est déduit de la seule couleur d’une gaine.

## Contrôles de non-régression

`node --test tests/hs-ducts.test.mjs tests/hs-reperage.test.mjs tests/hs-icons.test.mjs` couvre les attaches, deux déposes puis une repose après sauvegarde, le refus quand la barre est pleine, le suivi des bagues et du 106, la distinction entre coupure et garage, la panne sous gaine et l’affichage des pièces en main. Pour la vue 3D, vérifier aussi les deux postes en jeu libre avec les caches ouverts et la trousse accessible sur le poste testé.

Ces gestes décrivent le fonctionnement du jeu. Ils ne constituent pas une procédure d’intervention réelle.
