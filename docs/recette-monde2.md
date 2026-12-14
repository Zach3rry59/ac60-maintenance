# Les usines du Canal · premier quart

## Suivre une commande

Ouvrir **Monde 2 · Les usines → Siroperie du Pont**. Avec **Suivre le produit**, regarder le remplissage, la dépose du bouchon, le contrôle du flacon et l’encaissement par deux. Observer le n° du premier flacon. **Revenir au poste** puis **J → Rapport** permettent de retrouver les deux numéros ensemble au départ du quai.

## Retrouver la continuité d’un fil

Cette séquence décrit les commandes de la maquette virtuelle. Elle ne sert pas de procédure sur une machine réelle.

1. Choisir **J → Incidents → Première panne · vis**. Observer l’aval finir le travail déjà engagé et les flacons vides s’accumuler à l’entrée. La ligne est faite de quatre postes, du dosage P1 à la sortie P4.
2. Choisir **J → Casier 004**, puis prendre la trousse sur place. Rejoindre **P1** par le carnet et toucher le pupitre. Il est déjà arrêté par le défaut.
3. Dans ce scénario, choisir **Isoler → Cadenas → Condamner → Sécuriser**. Prendre le **VAT** et attendre l’**Autotest**. Sélectionner le premier repère **04Q1**, **Mesurer**, puis les bornes **1** et **3**. Revenir et terminer l’**Autotest**. Le jeu vérifie la paire et l’appareil.
4. Prendre le **Multimètre** puis **Mesurer → Ω**. Toucher la bague **F1** et la borne **1**. La lecture **OL** montre la discontinuité de ce trajet dans le jeu. Ouvrir **Schéma** pour comparer avec le montage attendu. Un rechargement à cette étape conserve la panne et le verrouillage.
5. Avec le **Tournevis**, agir sur le raccord **1 · F1**. Refaire la mesure sur les mêmes points. La lecture attendue dans le modèle est **0,2 Ω**. Le résultat comprend la résistance de mesure simulée.
6. Revenir au **Poste**, choisir **Libérer → Retirer le cadenas → Remettre sous tension → Réarmer**. Le poste attend toujours **Marche**. Après le départ, suivre la première nouvelle pièce d’essai et vérifier dans **Rapport** le numéro du lot conforme parvenu au quai.

## Deux essais supplémentaires

- Sur une siroperie disponible, provoquer un **Pôle ouvert** sur 04Q1 et une **Vis desserrée** sur F1. La vis resserrée rétablit le contact F1–1. Le pôle reste ouvert. Après les protections du jeu, choisir **Prendre un rechange**, puis **Poser sur le plateau**. Recharger la partie et retrouver la pièce au poste. Sélectionner la **Pince** et **Remplacer la pièce**, puis vérifier les deux numéros dans le rapport. La dépose ne corrige aucun autre défaut de raccordement.
- Sur la savonnerie en production, choisir **Incidents → Rupture d’emballage**. La savonnette déjà engagée termine son cycle. Les suivantes attendent à la mise en étui. Choisir **Livraison** et agir au magasin. Les pièces en attente reprennent dans le même ordre.

## Vérification reproductible

Avec Node 24, exécuter `npm ci`, `npx playwright install chromium`, `npm run build` et `npm test`. Après tout changement du jeu, reconstruire avant de lancer les parcours navigateur.

| Commande complémentaire | Vérification |
| --- | --- |
| `node --test tests/hs-process*.test.mjs` | Propagation, incidents simultanés, continuité, refus, progression et conservation des pièces |
| `node scripts/check-process-catalog.mjs` | Un essai par défaut interne, par extrémité de liaison et par paire permutable du catalogue, avec reprise en mémoire. Écrit `artifacts/correspondance-monde2.csv`. |
| `node scripts/verify-process.mjs --record` | Le double défaut de la siroperie par clic et toucher émulé, avec reprises après mesure et dépose du rechange, contrôle du rapport et des emplacements de sauvegarde |
| `node scripts/tour-process.mjs` | Entrée par le menu, retour au quai, guichet, changement de fabrication, visite des six lignes |
| `node scripts/tour-process.mjs --profile` | Relevés de 12 secondes par scène, sans enregistrement vidéo. Les images soumises par le moteur sont comptées séparément des appels du navigateur. |
| `node scripts/film-process.mjs` | Parcours continu des six usines par le titre. Chaque premier lot doit arriver au quai après quatre transformations. |
| `node scripts/tour-process.mjs --record` | Séquence vidéo du premier lot de sirop et du passage au quai |

Les captures et les mesures locales restent sous `artifacts/`. Les essais de défaillances isolées ne certifient pas les combinaisons possibles. Les variantes physiques et les réductions du modèle sont détaillées dans le [dossier technique](folios-monde2.md).
