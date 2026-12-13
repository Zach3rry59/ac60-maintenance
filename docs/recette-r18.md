# Hors Service · Essai privé R17 et R18

**13 décembre 2026** · Branche locale `integration/r17-r18` · Dernière révision du jeu `ec73d19`.

## Une partie en cinq minutes

1. Ouvre **Hors-Service-R18.html** dans un navigateur récent. Si une partie libre existe, reprends-la ou choisis un nouveau départ libre. La carrière a sa propre sauvegarde.
2. Choisis **Jeu libre → Explorer la ligne en état de marche**. Appuie sur **I**. La barre est vide. Le coffret A-004 est porté au dos. Prends le multimètre par **O**. Sur la servante, vise un emplacement et pose-le avec **X**. Reprends-le avec **E** ou joue avec les trois tiroirs. Vise un tiroir ouvert et appuie sur **I** pour déplacer ses objets.
3. Avec **V → Banc 004 · MécaTélé**, vise le contacteur **K**. La molette du multimètre sélectionne la gamme. Les vis du haut et du bas sont distinctes. Sur ce banc fictif isolé, le premier essai entre A1 et A2 donne 240,2 Ω, cordons compris. Le bouton noir change la fiche, le jaune donne un défaut surprise. La fiche de Jo révèle le montage quand tu le demandes.
4. Le tiroir **F2** donne accès aux deux pièces. Une cartouche sortie rejoint une case réelle. L’emplacement **Établi · Contrôle** reçoit un exemplaire entre les pinces. Sa mesure le suit après rangement. Le test et la pièce restent indépendants de la position du tiroir.
5. Pour une panne sans cause affichée, reviens au menu et choisis **Jeu libre → Elle ne repart plus**. Les trois numéros simples rejouent chacun le même incident. L’appel avancé en cumule deux. Le retour des commandes ne suffit pas à valider le transfert.
6. Dans **Registre des postes**, choisis A ou B. Cherche un repère, une fonction ou un numéro de fil. Ouvre la ligne pour voir la source, la variante, les points de mesure, les gestes et les limites. Le registre décrit le montage de référence. Il ne révèle pas la panne de ta sauvegarde.

La simulation ne constitue ni une consigne d’intervention ni une habilitation. Les folios constructeur sont consultés sur leur hôte d’origine et nécessitent une connexion. Le dossier privé et les sauvegardes de test restent exclus de l’essai. Conserve la même adresse dans le même navigateur pour retrouver ta progression.

## Ce qui a changé

Le premier problème observé sur la base R16 était une barre indiquant des outils qui restaient dans le coffret. La prise, la main et le déplacement utilisent désormais l’identifiant d’un exemplaire. Un second écart concernait le 106 garé intact, qu’on pouvait confondre avec un fil rompu. La position de l’embout, la coupure de la liaison et son aspect sous la gaine sont désormais distincts. La dépose d’une cartouche saine ou inconnue ne demande plus de diagnostic préalable. Les blocages propres aux exercices et à la simulation restent en place.

| Jalon | Commits à consulter |
| --- | --- |
| Base R16 locale et R17 conservée séparément | `754e24b` → `65949c5` sur `sauvegarde/r17-integree` |
| Essais volontaires, carnet, enquête et lendemains | `27d66ac`, `129c0c8`, `d47b9f5`, `dfd1388` |
| Objets, prêt, sauvegardes et tiroirs | `c346507`, `156193f`, `5761ca9`, `208a407`, `2350c79`, `f75ad63` |
| Électricité et mesures indépendantes | `9763b3c`, `3d7d5a2`, `795b459`, `e45e4e1` |
| Banc, fils et caches | `81d7e2f`, `086110a`, `8e16ad2`, `6f01882`, `93ceb2f` |
| Variantes, appareils et registre | `65ff000`, `bd1ec40`, `129e888`, `4cbd034`, `052d2a2` |
| Appels et magasin | `9a0a222`, `1ef67f9`, `8216218` |
| Notifications du matériel et retour tactile | `ec73d19` |
| Prévisualisation et parcours automatisé | `6993158`, `052d2a2`, `cbcca87` |

## Recette par séquence

| Parcours | Contrôle effectué | Portée |
| --- | --- | --- |
| Canal | Six ordres des contrats et deux choix, montant des primes, interruptions, absence de double versement, comparaison des pièces et reprise | Modèle R17 puis régression R18 |
| Verrerie | Mesure sur B, remise en état, réarmement sans départ, commande volontaire, casier 42 à la sortie, restitution et premier rapprochement sans indice | Enregistrement continu R17 depuis une reprise à la Verrerie. L’ancienne ceinture y est encore visible. |
| Deux lendemains | Presse à la souris en 960 × 540 et enveloppes au toucher émulé en 390 × 844. Les deux parcours ont mené à la vacation payée | Reprises préparées après les trois rapports. Les douze parcours complets n’ont pas tous été filmés. |
| Trousse 004 | Premier prêt et dépannage de Jo, panne du lendemain, colis et échange réel. Les deux restitutions ont donné 100/100. Variante avec trois incidents et retour de la trousse à 45/100 | Navigateur, reprises de carrière sur les lots inventaire et cartouches |
| Inventaire | Barre pleine, empilement, échanges, secteur inaccessible, sauvegarde et nuit, inventaire de retour, migration, prêt avec clés | Tests de modèle et interactions souris et tactiles émulées |
| Servante et banc | Prise, sol, rechargement, reprise, plateau, poche, seconde reprise, mesures, dépose de F2 et contrôle sur pinces. Tiroir 2, emplacement 5, fermeture, refus d’accès et restitution du même multimètre | Chromium. Banc sur PC et écran émulé. Tiroir contrôlé à la souris et au clavier. |
| Appareils | Mesures entre Q1 et Q2, dix bornes de K, Q4 et Q3, magasin, ouverture de deux caches, repose d’un seul et contrôle de B | Souris et tactile émulé. Le geste X du contrôle de goulotte a été saisi au clavier. |
| Quatre appels | Logement vide, pièce fondue, liaison interrompue, puis incident cumulé. Essai après une réparation partielle, déclenchement de Q6 et reprise du même témoin. KM3 déposé et reposé par ses dix fils | Tests de bout en bout dans le moteur. Ces quatre parcours ne constituent pas quatre parties complètes au doigt. |
| Mesures fictives | K sain et liaison extérieure coupée, enroulement ouvert, court-circuit, contact soudé, retour extérieur et défauts cumulés. Branche parallèle de 120 Ω donnant 80,2 Ω avec les cordons | Solveur et tests. La vidéo R18 montre 240,2 Ω puis OL sur les pinces. |

## Rendu

Chromium 153.0.8010.12, SwiftShader, qualité automatique, rapport de pixels 1. Deux passages en sens opposés, quatre cadrages, seize fenêtres. Même position et même outil sur chaque reprise. Échauffement de 1,4 s, mesure demandée de 3,6 s et durée constatée de 3,60 à 4,40 s. Le hall est celui de la Verrerie. Sur A, la R16 affiche son état d’origine, la R18 a G1 et G2 déposés par les gestes du jeu. R16 construite sur `721ee29`, R18 intermédiaire sur `c1ccd0e`, avant les derniers ajustements de tiroirs et de registre.

| Profil et vue | Images du jeu/s R16 | Images du jeu/s R18 | Rappels navigateur/s R16 | Rappels navigateur/s R18 |
| --- | ---: | ---: | ---: | ---: |
| PC 1280 × 720 · hall | 6,81 | 9,31 | 6,81 | 9,31 |
| PC 1280 × 720 · armoire A | 2,55 | 5,24 | 2,55 | 5,24 |
| Portrait émulé 390 × 844 · hall | 22,75 | 23,64 | 22,75 | 23,64 |
| Portrait émulé 390 × 844 · armoire A | 8,98 | 9,21 | 8,98 | 9,21 |

Les moyennes pondèrent par la durée réelle. Le premier compteur suit les effacements couleur WebGL du tampon principal. Le deuxième compte les rappels de rafraîchissement du navigateur. Les deux ont coïncidé ici. Le rendu logiciel sous charge, la résolution adaptative et les écarts entre deux passages interdisent de conclure à un gain. L’armoire reste lente sur cet hôte. Aucun essai sur téléphone physique ni mesure sur la carte graphique du joueur.

## Niveau de simulation

Les 27 repères de chaque armoire figurent dans le registre. Chacune comporte 324 cibles de face, dont 236 avec un nœud électrique. Certaines cibles représentent une adresse. Un nœud ne prouve pas que toutes les combinaisons de pointes et toutes les gammes sont calculées.

- **12 repères avec un geste mécanique** incluent les porte-fusibles, les leviers, les fixations, la molette et le bouchon. XF1 et XM1 décrivent les deux côtés du même geste.
- **5 repères avec rechange** comprennent les cartouches de Q2, Q4, Q8 et les corps de KM3 et KM4. Les essais spécialisés conservent leurs gestes propres.
- **3 repères avec permutation individuelle des fils** couvrent Q2, KM3 et KM4. Les 382 liaisons sont tracées. La longueur externe et la flexion du cuivre restent approximatives. L’écartement générique superpose une boucle au faisceau fixe.
- Les points partiels concernent U1, U2, U3, MOD0, MOD1, MOD3, MOD5, XF1 et X2. Les fonctions de commande, les LED, les défauts et les tests dépendent du modèle indiqué. Les départs d’option ne créent pas de nouvelles machines. Le brassage, le froid et le procédé verrier restent des décors autour du transfert AC60. Le registre classe séparément les 61 repères hors platine et les trois renvois B1 à B3.
- Les temporisations de protection, les défauts thermiques, les arcs et l’exécution du programme automate réel dépassent le modèle. Les proportions sont reconstituées. Le banc MécaTélé est fictif et distinct de KA1.

## Contrôles de construction

Node 24.23.0, installation reproductible avec le cache npm local et Chromium déjà présent. Le téléchargement de Chromium était indisponible. Les différentes séries couvrent en partie les mêmes parcours et ne s’additionnent pas.

| Révision | Essai | Résultat |
| --- | --- | --- |
| R17 `65949c5` | Tests ciblés du Canal | 47 réussites avant l’intégration des lots R18 |
| R18 intermédiaire `3a293db` | Construction puis `npm test` sur un arbre isolé | 428 comportements validés. Parcours spécialisés Q2, KM3 et voisine rejoués. |
| R18 `fb8f9f8` | Contrôles de logique et fichiers contenant les parcours navigateur | 411/411 en logique. 34/35 dans le second groupe. Une annonce de Jo pouvait écraser le message indiquant où retrouver le VAT. |
| R18 `052d2a2` | Catalogue, dossiers A et B et filtres du registre | 33/33. Le registre autonome et son ouverture par le menu ont été vérifiés. |
| R18 `ec73d19` | Correction du conflit de notification | 412/412 en logique. Le parcours tactile en échec, la régression sur le message et le retour depuis le registre passent tous les trois. |
| Fichier autonome | Nouvelle partie libre, huit cases, dépose, deux reprises, servante, poche, K et F2 | 240,2 Ω puis OL à la souris et sur écran 390 × 844 émulé. Même identifiant du multimètre et de la cartouche. |

Le contrôle tactile du fichier livré utilise exclusivement les boutons à l’écran. Il vérifie l’identité de la cartouche de F2 sur les pinces au moment de la mesure et suit le multimètre 004 de la trousse au sol, à la servante, dans une poche puis jusqu’à la deuxième case.

La commande complète a été exécutée sur la première intégration. Les vérifications suivantes ont porté sur les modules modifiés et les enchaînements touchés. Les scores de versions différentes ne se cumulent pas. La maquette HTML a servi à contrôler les comportements attendus. Elle n’est pas embarquée dans le jeu.

### Reproduire le contrôle du fichier livré

Depuis le dépôt avec Node 24, installer les dépendances avec `npm ci` et le navigateur avec `npx playwright install chromium`. Définir `GITHUB_SHA` avec le résultat de `git rev-parse HEAD` pour identifier la révision du build. Après `npm run build`, exécuter `node scripts/preview.mjs`. Le parcours `node scripts/verify-banc.mjs` emploie les boutons tactiles du jeu. L’option `--mouse` utilise le clavier et la souris. Aucune sauvegarde de départ n’est injectée.

Le lien local temporaire n’a pas répondu depuis un autre navigateur. Le fichier HTML vérifié s’ouvre directement et constitue la prévisualisation fournie. Aucune mise en production ni modification du site de cours.
