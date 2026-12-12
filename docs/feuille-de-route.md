# Maintenance AC60 · feuille de route publique

Révision 4 du 10 décembre 2026. Les phases A et B sont autorisées. La phase C et les étapes suivantes attendent une validation distincte.

| Étape | Intervention jouable et recette |
|---|---|
| A · Le premier quart | Deux postes indépendants, une panne Q2 au second, des commandes utilisables en production, une consignation, un essai observé et un bilan dans la GMAO. La même intervention doit fonctionner en usine libre. |
| B · Servante et gestes | Prendre, déplacer, déposer et récupérer un objet unique, pousser la servante, monter une pièce sur son empreinte et reprendre le geste après sauvegarde. Tester sur deux machines. |
| C · Ensemble de l’atelier | Documenter les 17 pages, les renvois et les variantes installées. Relier les appareils aux deux extrémités des conducteurs, aux instruments et à la conformité. Prouver la réutilisation sur un équipement différent. Approfondir les droits des ressources. |
| V4 · Ligne de production | Deux machines différentes, un convoyeur et un tampon limité. Suivre chaque produit fini et tester blocage, attente, reprise et rattrapage. Estimer l’écart à une ligne saine comparable au niveau des produits finis. |
| V5 · Carrière et construction | Contrats de maintenance, stock, coûts et ventes fictifs. Placer et raccorder les machines, vérifier les accès avant mise en service. Les profils Arcade et Réaliste partagent les mêmes protections. Le score pédagogique reste indépendant du temps et de l’économie. |
| V6 · Réseaux et coopération | Échanges d’autorisation, robotique puis sessions privées par code. Préserver le jeu solo et le classement local. |

Les figurines, répliques, outils et modèles du jeu sont originaux. Les références ludiques sont *Schedule I* pour les gestes et les personnages et *Satisfactory* pour les futurs ateliers construits.

## Recette de phase A

- Produire sur deux postes. Prendre un cadenas sur le premier, lire son manomètre et transporter le cadenas au second.
- Actionner S4, S6 et S7 séparément. Observer l’autre poste, déverrouiller, réarmer, reprendre la sauvegarde et donner une marche explicite.
- Examiner Q1 et les folios sans déclencher un indice. Vérifier la condamnation, le contrôle du VAT et la remise en service dans les deux parcours et en usine libre.
- Manipuler Q2 et KM3/KM4 sur un poste sain et sur un poste en défaut. Recharger après déconnexion, fusion et erreur de référence. Observer le cycle puis contrôler la conformité.
- Approcher les opérateurs à 10, 6, 5 et 2 m. Vérifier les silhouettes, la visibilité, les bulles, le pupitre, l’armoire et le retour au folio. Sur écran tactile, sélectionner séparément 21 et A1.
- Mesurer sur 1, 5 et 10 postes, dont trois incidents simultanés. Distinguer dessins du hall et de l’inspection sur 30 secondes continues, latence, p95 et temps d’ouverture. Identifier les appareils physiques et les écrans émulés.
- Sortir, reprendre et contrôler l’unicité du bilan et du classement. Conserver les tests historiques et les parcours Q2 et KM3 dans le workflow Pages.

## Suivi et architecture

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
- La phase C reste en attente.

Le [build B initial](https://github.com/Zach3rry59/ac60-maintenance/actions/runs/48909553345) est complété par un essai à 390 × 844 par trajectoires tactiles. Il vérifie le cadrage de la poignée de la servante, la reprise d’un objet posé, les deux sens de rotation de Q1, le retour de S8 au cran central et le changement de calibre. La taille de la prise de S8 suit désormais celle du collier projeté. Le dernier workflow de main fait foi pour la publication.
