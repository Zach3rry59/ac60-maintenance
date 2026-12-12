# AC60 Maintenance · Hors Service

Ce dépôt est un jeu 3D de maintenance industrielle en français. Un étudiant doit avoir envie de prendre un deuxième quart de son plein gré. La précision technique donne une raison d’observer, de manipuler et de recommencer.

## Lire avant de modifier

- [Direction et arbitrages](PROMPT.md) donne l’expérience recherchée, le périmètre actuel et les critères de jeu.
- [État et jalons](docs/feuille-de-route.md) distingue les résultats constatés, les travaux en cours et les pistes futures. Les anciens jalons et les comptes rendus sont historiques. Ils ne donnent aucun ordre de démarrage ou d’arrêt.
- [README](README.md) explique le lancement et les commandes livrées. [Guide des appareils](public/guide-appareils.md), [risques](docs/fiche-risques.md) et [provenance](docs/provenance.md) documentent leurs sujets respectifs.
- Une demande actuelle du responsable du projet précise le périmètre. En cas d’évolution, mettre à jour le document concerné au même changement. Ne pas recopier une consigne périmée dans un nouveau plan.

## Travailler par séquences jouables

1. Vérifier la branche, les modifications locales et la révision effectivement servie. Rejouer le parcours concerné sur une sauvegarde neuve et, si pertinent, sur une reprise. Décrire le premier moment de confusion, la cause observée et l’effet attendu.
2. Corriger la séquence complète avec le plus petit ensemble cohérent de changements. Remplacer un module défaillant si nécessaire. Préserver les données de partie et les parcours utiles. Éviter les simulations parallèles, les écrans de démonstration et les branches réservées aux tests.
3. En vue normale, viser l’objet et agir sur lui. Une instruction courte, une cible lisible, une réaction visible. La caméra reste dans l’atelier. L’aide explique et oriente, le joueur exécute. Le clic droit remonte d’une interaction sans effacer le travail.
4. Traiter le composant comme une instance de la machine. Un incident modifie un état existant. Les mesures, la vue 3D, le schéma et le rapport lisent le même état. Comparer poste sain, poste en panne et intervention interrompue. Le rechargement ne répare rien.
5. Conserver les protections de la simulation. Une manœuvre dangereuse est bloquée avant effet. Une erreur de montage plausible produit sa conséquence au moment pertinent. Séparer aide, sécurité, fonctionnement et conformité. Toute pédagogie technique ajoutée s’appuie sur une référence vérifiée. Le jeu ne délivre aucune habilitation.

## Préserver la continuité d’un objet

Suivre le même identifiant du tiroir à la main, à la ceinture, au plateau et à l’appareil. Vérifier le retour après rechargement et le refus lorsque l’objet a été laissé ailleurs. Une aide ou une préparation de test ne fournit aucun équipement dans le moteur. En vue subjective, contrôler aussi le déplacement du poignet et la position des pointes pendant le geste.

## Vérifier et livrer

- Utiliser Node 24, `npm ci`, `npx playwright install chromium`, `npm run build`, puis `npm test`. Pour itérer, cibler les tests de comportement ou les parcours Q2, KM3 et voisine. Les tests navigateur utilisent le build, le reconstruire après une modification.
- Jouer en dehors des scripts. Inspecter le mouvement, les hésitations, les erreurs, les collisions et la lisibilité à la souris puis au tactile. Examiner les captures et une séquence continue. Un test vert confirme un comportement. Le plaisir demande un retour de joueur.
- Pour un changement de rendu, mesurer des parcours comparables avec les mêmes profils, durées et compteurs. Séparer appareil réel et émulation, images de jeu et rafraîchissement du navigateur.
- Faire des commits ciblés. Quand la publication est demandée, passer par le workflow Pages, vérifier que le commit testé est encore en tête de `main` au moment de publier, comparer `revision.json` à ce commit et vérifier le parcours public. Un ancien contrôle terminé après un plus récent ne doit jamais remettre une ancienne version en ligne. Indiquer les réserves, les régressions et les essais manquants.
- Garder les documents privés, secrets et ressources dépourvues de droits de publication hors du dépôt et des artefacts. Aucun changement de licence ou de visibilité implicite.
