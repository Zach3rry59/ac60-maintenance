# Maintenance AC60

[Jouer dans le navigateur](https://zach3rry59.github.io/ac60-maintenance/)

Dans cette mission de maintenance industrielle, Jo t’accueille devant un dépileur de palettes. Tu peux examiner la machine, consulter les folios avec **C**, poser les pointes de mesure et intervenir après consignation. La main équipée, ouvre l’armoire avec **E**. Sélectionne un appareil sur le rail puis manipule ses vis, ses fils et son loquet. La progression reste dans le navigateur utilisé.

## Usine virtuelle

Depuis l’accueil du jeu, choisis **Usine virtuelle** puis un effectif de 1 à 10. Les palettiseurs tournent en parallèle. La tablette reçoit les nouveaux ordres de travail, les relances des opérateurs et les clôtures. Sélectionne une machine pour accéder à sa vue 3D, à son multimètre et à sa consignation. La simulation et les délais avancent quand l’usine est ouverte et visible.

## Proposer une amélioration

1. Crée un fork de ce dépôt sur GitHub puis ouvre-le dans ton éditeur ou ton assistant IA.
2. Sur une branche, décris un problème observable dans la mission, modifie le jeu et vérifie le résultat.
3. Ouvre une pull request vers `main` avec les gestes à reproduire dans le jeu. Les tests s’exécutent sur la proposition. Une fois la proposition fusionnée, GitHub Actions reconstruit le site, rejoue les tests et publie le build validé sur GitHub Pages.

## Lancer le jeu

Avec Node.js 24 et npm, exécute `npm ci`, puis `npm start`. Ouvre l’adresse locale affichée. Pour vérifier le build, exécute `npx playwright install chromium`, `npm run build` puis `npm test`. Sur Linux, la commande `npx playwright install --with-deps chromium` installe également les bibliothèques nécessaires au navigateur.

## Repères dans le code

- `public/modules/ac60-cabinet-surface.js` dessine les appareils, les bornes, les vis et les fils dans l’armoire.
- `public/modules/ac60-repair-board.js` gère les gestes sur le matériel et le contrôle du raccordement.
- `public/modules/ac60-mission-engine.js` conserve l’état de l’intervention. `ac60-mission-safety.js` gère la consignation.
- `tests/mission.test.mjs` joue le démontage, le remplacement et le remontage sur ordinateur et en affichage tactile. Le workflow publie le contenu testé de `dist/`.

L’implantation mécanique de l’armoire est une représentation pédagogique de l’AC60. Les documents constructeur s’ouvrent depuis le site de formation.
