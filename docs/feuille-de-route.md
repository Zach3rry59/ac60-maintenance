# Maintenance AC60 · feuille de route publique

**Révision 5 · 12 décembre 2026** · [Direction du jeu](../PROMPT.md) · [Méthode de travail](../AGENTS.md) · [Jeu](https://zach3rry59.github.io/ac60-maintenance/) · [Révision en ligne](https://zach3rry59.github.io/ac60-maintenance/revision.json)

## Cap actuel

Le parcours d’entrée va de la rencontre avec Jo au premier dépannage réussi. Après le premier cycle, le joueur reste sur son poste pour constater le symptôme, préparer la zone, mesurer, intervenir, observer le nouvel essai et consulter le résultat. Le quart à deux postes sert ensuite à réutiliser ces gestes librement.

| État | Périmètre et preuves attendues |
| --- | --- |
| Acquis à préserver | Les livraisons A et B ont apporté le quart à deux postes, la servante, les gestes, la reprise, les deux parcours industriels et le guidage à la demande. Les limites techniques de chaque version sont consignées dans l’historique. |
| Itération en cours | Rendu, tutoriel, caméra, interaction physique, conséquences persistantes et instances des équipements. Vérifier la première partie complète, la reprise après une erreur et le passage au quart suivant. |
| Validation humaine ouverte | Observer un débutant sur PC et téléphone, sans manuel. Relever le premier blocage, sa compréhension du diagnostic et sa décision de reprendre un quart. Un parcours scripté ne répond pas à ces questions. |
| Extension envisagée | Compléter les appareils et leurs liaisons au fil des interventions. Distinguer une référence consultable d’une simulation électromécanique détaillée. Les jalons ultérieurs ne sont pas un ordre de générer une usine entière. |

### 12 décembre 2026 · Première palette

[Code du parcours d2c5a80](https://github.com/Zach3rry59/ac60-maintenance/commit/d2c5a808cd8a29b543186ee5d01a2946be74cdd0) · [Jouer](https://zach3rry59.github.io/ac60-maintenance/?parcours=initiation) · [Partie filmée](https://zach3rry59.github.io/ac60-maintenance/demonstration.html#tutoriel) · [Exécutions des tests et publications](https://github.com/Zach3rry59/ac60-maintenance/actions/workflows/pages.yml)

- Le premier quart couvre S8, le démarrage, la première palette, la panne de commande sur le même poste, la mesure du circuit ouvert, le remplacement et le cycle de contrôle. Jo revient au bilan. L’aide figure dans le compte rendu.
- Les essais sur ordinateur portent sur une partie neuve, le clic droit pendant le geste, deux interruptions, la rotation du multimètre, le changement de cartouche et le passage au quart suivant. La seconde configuration émule un écran tactile de 390 × 844. Les parcours Q2 et KM3 vérifient également la reprise depuis le titre après une erreur.
- Chaque poste possède son propre jeu de composants KE50. Les bornes de référence peuvent être partagées. Le modèle dynamique détaillé reste partiel. Les variantes documentaires et la simulation d’un organe sont distinguées dans le [guide des appareils](../public/guide-appareils.md).
- Une observation en classe reste nécessaire pour juger la compréhension et le plaisir de poursuivre. Les mesures de la phase B ci-dessous appartiennent à cette ancienne version.

### Contrôle de jeu et de fluidité

[Correction 691d559](https://github.com/Zach3rry59/ac60-maintenance/commit/691d5592513b2d672127f08cbe3c8aee4497df35) · Après un essai à la souris, le sélecteur conserve aussi le cran I. Revenir au pupitre montre le réglage choisi. Le refus explique pourquoi la machine attend le cran 0. Une réplique d’ambiance reste dans la tablette si le joueur attend le résultat de son geste.

La relecture du film a montré Jo entre la caméra et le râtelier. Sa position de repos laisse maintenant le cadenas et le testeur visibles. Le guidage conserve une seule étiquette sur la cible. Le test du hall vérifie le dégagement sur dix postes, et le parcours de la première mission produit une vue du râtelier sur PC et en format téléphone.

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

- Produire sur deux postes. Prendre un cadenas sur le premier, lire son manomètre et transporter le cadenas au second.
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
