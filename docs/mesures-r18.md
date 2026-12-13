# Du contact au relevé dans Hors Service

Ces essais concernent les appareils virtuels du jeu. Le banc 004 reste hors tension et séparé des AC60. Il ne valide aucun acte sur une installation réelle.

## Utilisation

Prends le multimètre et vise un appareil. Choisis le mode, puis touche deux vis. Pour contrôler le 106, pose une pointe sur T1 de Q1, vise le corps de Q2 et pose l’autre pointe sur 3. La première reste sur sa vis. Un autre appui sur la même borne décolle la pointe. Les flèches d’un bornier dense changent le groupe de repères visible. Sur le banc, le trajet X → K permet de comparer un raccord extérieur et une bobine. Les deux plots du plateau mesurent la cartouche qui y est réellement déposée.

L’écran attend la fin du geste des deux poignets. Une paire sans repérage électrique, une pointe hors champ ou des références de tension incompatibles ne donnent aucune valeur. Un chemin résistif ouvert ou un dépassement de la plage de l’appareil donnent OL. Les fonctions Ω et continuité sont bloquées si le modèle constate une alimentation. Le VAT a son propre autotest et son propre contrôle de zone. Une mesure entre deux appareils ne valide jamais le point de contrôle réservé au scénario.

## Construction du réseau

- `ac60-network.js` réunit les conducteurs idéaux en nœuds, additionne les conductances en parallèle et résout chaque composante connexe par analyse nodale. En résistance, la résolution utilise 1 V mathématique entre les deux nœuds pour calculer le courant équivalent. Ce choix numérique ne décrit pas la tension réelle d’un multimètre.
- `ac60-electrical.js` fournit les sources et les circuits du jeu. `ac60-branches.js` sépare les pôles de Q3 à Q8, les auxiliaires et les deux canaux de KA1. Les repères proviennent des folios électriques 1 à 3, 7 et 9 à 13 du SCAC6000001G déjà transcrits dans le projet. Le poste B adapte le procédé côté quai. Le réseau de son armoire reprend les repères du même dossier et un état propre. Il n’existe pas ici de relevé constructeur distinct du câblage de B.
- `hs-meter-model.js` résout séparément les deux références physiques du même poste. Les bornes qui partagent un potentiel restent des vis différentes. Le circuit interne d’un contacteur reste mesurable quand un fil est déposé. Un câble interrompu sous gaine cesse de conduire, même si sa bague reste sur la vis.
- `hs-passive.js` accepte une définition avec `pins`, `coil` et `contacts`. Le repère passé à `createBench` appartient à l’instance. Deux montages peuvent utiliser la même définition sans partager les défauts. `bench.paths` ajoute des liaisons de test en parallèle. Le solveur et les lois de contact sont communs avec l’armoire.

## Hypothèses et limites

| Élément | Simulation |
| --- | --- |
| Cordons et afficheur | 0,2 Ω pour la paire en vue subjective, sauf valeur portée par l’instrument. Les lectures brutes du réseau peuvent être demandées sans cordons. Arrondi à 0,01 Ω, son de continuité sous 50 Ω et dépassement à 60 MΩ dans ce modèle. |
| MécaTélé K | Modèle fictif à trois NO et un NF. Avec les cordons, la bobine seule donne 240,2 Ω et la dérivation de 120 Ω donne 80,2 Ω. Le shunt idéal donne 0,2 Ω. La dégradation à 60 Ω et le contact résistant à 18 Ω sont des cas d’école. Une mesure basse peut avoir plusieurs causes. |
| Entraînement KM3 et KM4 | Trois contacts de puissance et un auxiliaire NF suivant le dossier. Le modèle historique de bobine utilise une résistance pédagogique par variante. Un collage ne ferme que le pôle concerné. Dans la logique de mouvement, une résistance de contact anormale suffit à refuser la continuité fonctionnelle. Le couple et l’échauffement ne sont pas calculés. |
| KM1, KM2, alimentation et variateur | Les impédances équivalentes aident au calcul de tension. Si les retirer modifie la résistance calculée, l’écran indique que l’électronique est hors modèle. Les bobines de KM1 et KM2 ne reçoivent donc pas de valeur ohmique inventée. Les sorties PWM du variateur, le réseau Ethernet, les terres et plusieurs voies de réserve restent hors mesure. |
| R1 | Potentiomètre linéaire fictif de 10 kΩ, entrée analogique idéale et référence de 5 V sur le circuit du jeu. La valeur de piste n’est pas donnée dans le dessin. |
| KA1 | Deux chaînes de contacts et la boucle de réarmement suivent le folio 3. La logique reste simplifiée. Les impulsions d’essai, les temps de réaction et la couverture de défauts du relais réel ne sont pas simulés. |

## Vérifications et sources

`node --test tests/hs-cross-probes.test.mjs tests/hs-passive.test.mjs` couvre les dix bornes, la dérivation, les défauts cumulés, la reprise et les mesures sur les deux postes.

- [Fluke, mesure de résistance](https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-measure-resistance) pour les cordons et les chemins parallèles.
- [Omron, FAQ 02207](https://www.ia.omron.com/support/faq/answer/36/faq02207/index.html) pour les défauts de contact et d’armature.
- [Schneider Electric, CA3KN31BD](https://iportal.se.com/Contents/docs/SQD-CA3KN31BD_DATASHEET.PDF) pour l’exemple de composition 3 NO et 1 NF. Le repérage du K et les résistances d’essai sont propres au banc fictif.
- [INRS, prévention du risque électrique](https://www.inrs.fr/risques/electriques/prevention-risque-electrique.html) et [fiche de relecture du jeu](fiche-risques.md).
