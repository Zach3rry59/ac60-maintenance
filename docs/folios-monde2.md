# Les usines du Canal · dossier technique

Le menu **Les usines du Canal** ouvre six fabrications. Les noms des entreprises, leurs clients et leur implantation près des trois quais sont fictifs. Chaque ligne a quatre étapes jouables. Une étape peut réunir plusieurs postes ou représenter une seule phase d’une machine. Les numéros P1 à P4 affichés dans l’atelier indiquent la position dans le jeu. Sur PRODUCTIS, le nom de la machine précise aussi les numéros constructeur.

## Suivre une panne

Sur la platine d’un poste, sélectionner un repère puis **Schéma**. La première ligne renvoie au document et à la liaison de référence. Les raccords en dessous montrent le montage de la partie. Les bagues F1, F2, etc. et les flexibles T1, T2 sont propres à ce circuit de jeu. Le repère seul ne suffit pas pour identifier une pièce. Ainsi, chaque convoyeur 04M1 a son câblage et ses incidents.

| Essai | Repère et renvoi | Effet attendu dans le jeu |
| --- | --- | --- |
| Siroperie, dosage | 03Q6, MLP315 f.03, sortie de 03AL1 | Une cartouche fondue bloque le dosage. Les flacons en aval peuvent finir leur trajet. |
| Granulés, dosage | 06.BM1, MLP325 f.06.B et 40, XP1 11–13 | Un arbre bloqué arrête l’alimentation. La vis de cette usine ne change rien au doseur de sirop. |
| Perlerie, deuxième dose | B135, PRODUCTIS f.19, entrée %I0.1.55 | Un signal absent empêche le comptage. Le poste blanc remplit la file qui le sépare du poste vert. |
| Papier, rétraction | R2, SEOO0390 f.05, circuit U8 | Un élément dégradé peut laisser passer une briquette défectueuse. Une coupure franche bloque le poste dans le modèle. |
| Savonnerie, extrusion | K3, EXTRUDICC f.02 et 04, sortie 2 de B1 | Une bobine coupée interdit la chauffe. Réparer la bobine laisse intact un défaut simultané du raccord. |
| Menuiserie, sortie | R8, ZDTO00061 p.41, 72 et 162, XQ 1–2 | Le fil de coupe ouvert bloque l’évacuation. Le poste de banderolage accumule les lots en attente. |

Le [catalogue](../public/modules/hs-process-catalog.js) donne pour chaque appareil son repère, sa famille, sa fonction, sa source, une liaison repérée et un effet possible. Les [modèles de panne](../public/modules/hs-process-devices.js) précisent les défauts de la famille et les gestes locaux. Le [flux de production](../public/modules/hs-process-flow.js) décide des attentes, rebuts, transferts et preuves d’essai. Une panne de qualité peut dégrader un lot sans bloquer la machine. Une éjection ultérieure garde la trace de l’étape qui a marqué le lot.

### Extraire la correspondance complète

Après construction, `node scripts/check-process-catalog.mjs` produit le fichier `artifacts/correspondance-monde2.csv` avec les symptômes, les effets constatés, les gestes et le lot d’essai. Voir le [parcours de contrôle](recette-monde2.md).

Pour une simple extraction depuis la racine du dépôt, envoyer ce bloc à `node --input-type=module -` sur l’entrée standard de Node 24. Ce tableau court regroupe toutes les bagues pour une même défaillance. Le fichier CSV les détaille. Le détail d’un défaut et l’effet typique d’une perte de fonction sont deux informations distinctes.

```js
import {recipes} from './public/modules/hs-process-catalog.js'
import {createDevice, faultsFor, pins} from './public/modules/hs-process-devices.js'

const rows = []
for (const recipe of recipes) {
  for (const [i, stage] of recipe.stages.entries()) {
    for (const [k, d] of stage.devices.entries()) {
      const device = createDevice(d, [recipe.id, i, k, 0].join('/'))
      for (const f of faultsFor(device)) {
        rows.push({
          usine: recipe.name, poste: i + 1, machine: stage.machine, id: device.id,
          repère: d.ref, famille: d.family, fonction: d.label, source: d.source,
          liaison: d.link, raccords: pins(device).map(p => p.id).join(' '),
          défaut: f.label, symptôme: f.symptom, effetPossible: d.effect,
          geste: f.repair
        })
      }
    }
  }
}
console.table(rows)
```

## Les six fabrications

| Usine et quai | Matière et transformations | Sortie et choix de jeu |
| --- | --- | --- |
| Siroperie du Pont · Brasserie | La MLP315 dose un liquide par volume. La MLP335 pose et visse le bouchon. La MLP345 contrôle le flacon par vision. La MLP550 saisit les flacons et pose le couvercle de la caisse. | Caisse de deux flacons. Le sirop ambré est déjà préparé. La pompe de transfert de la réserve est une hypothèse. |
| Granulés des Forges · Brasserie | La MLP325 présente le flacon sur un plateau, fait avancer les granulés par vis et contrôle la masse. Elle alimente ses propres MLP335, 345 et 550. | Caisse de deux flacons. La couleur et le contenu du lot sont fictifs. Aucune fusion des deux variantes de dosage. |
| Perlerie du Canal · Verrerie | Une petite palette porte un flacon et son bouchon séparé. Après P5 et la butée d’entrée, P1 compte les billes blanches. Le petit flacon passe P2 ouvert. P3 ajoute les vertes. P4 pose le bouchon. | Retour à P5 et coffret de deux. Le trajet bicolore, la reprise et la mise en boîte sont des choix de jeu. Le bouchonnage et l’évacuation des gros flacons par P2 appartiennent à une autre recette. |
| Papier du Bief · Verrerie | ECOLPAP déchiquette le papier A4 en lanières, les mélange par soufflage, les compacte par vérin hydraulique puis éjecte la briquette. Deux nappes de film sont soudées et coupées. Le tunnel ventilé rétracte le film. | Une briquette emballée. La documentation permet aussi une paire. L’atelier traite des déchets de papier, sans production de pâte ni combustion simulée. |
| Savonnerie des Docks · Froid | EXTRUDICC comprime des bondillons de savon dans une vis et une filière à température contrôlée. COUPALICC coupe la barre en bondons. PRESSICC forme chaque savonnette par poinçon et matrice. Une étuyeuse ferme le carton individuel. | Une savonnette en étui. La variante de presse choisie est pneumatique. Le conditionnement final et le lien avec la centrale d’air sont ajoutés pour le jeu. |
| Menuiserie des Écluses · Froid | Chaque lot représente quatre panneaux débités ensemble dans une plaque. EcolPalette les dépose un à un par ventouse. EcolBandrol maintient la charge sous un presseur. La bobine de film étirable tourne autour de la pile, puis la machine soude, coupe et évacue. | Une pile de panneaux banderolée. Le débit groupé et le lot de quatre sont des choix pédagogiques. La palette sert de support au produit. |

Un identifiant de matière représente la charge nécessaire à un lot, par exemple plusieurs feuilles pour une briquette ou une plaque pour une pile de panneaux. Les deux flacons d’une caisse gardent chacun leur numéro. Les durées de 2 à 5 secondes par opération, les deux places d’attente, les capacités de livraison et les vitesses de convoyage sont des réglages de jeu. La consommation est discrète. Un bouchon par flacon est réservé à la pose sur MLP et au chargement sur PRODUCTIS. Le film est décompté par paire de nappes sur ECOLPAP et par longueur pour une pile de panneaux. Une savonnette réserve un étui et deux flacons réservent une boîte. Ces unités sont des conventions de jeu. L’usure du film, la masse exacte, les températures et les pressions ne sont pas calculées en continu.

## Index des 27 documents techniques

Les 27 PDF représentent 886 pages. L’index ci-dessous pointe les passages utiles à la compréhension des installations. **f.** indique le numéro imprimé dans le cartouche du schéma, **p.** la position dans le PDF en comptant la première page. Les fichiers d’origine, les plans, les coordonnées privées et les paramètres d’accès restent hors distribution. Les identifiants techniques permettent de retrouver les passages dans les originaux autorisés.

| N° | Source | Localisation et usage |
| --- | --- | --- |
| 01 | DIDATEC CRA542 SP 9244-23, indice C | f.04, 06, 09, 12–14. Soufflage Q3, VAR1, M1, reprise Q6, VAR2, M4, débit P2 sur X1 20–22. Chauffage KM2 et humidification KM3 dépendent de la détection de débit. Le jeu retient le soufflage et P2 comme servitude de l’étuyeuse. |
| 02 | SIHIgearplus, pompe à engrenages internes, T1456FR V.9 | p.11–12, 75 fig.40. Circulation des liquides visqueux, problèmes d’amorçage, d’usure, de fuite ou de blocage. RRNA désigne un type. Aucun montage RRNA de série sur MLP315 n’est établi. |
| 03 | Schneider PRODUCTIS, 02 schémas pneumatiques, MD1AD901MR | f.31–37. Groupes d’air, butées 1A à 6A, séparateurs 101A et 301A, manipulateurs P2 et P4. Venturi et aspiration 403V+, dépose 404V+ en P4. |
| 04 | Schneider PRODUCTIS, 01 schémas électriques, MD1AD901MR | f.04, 11, 14–20, 22–26. M340, chaîne QM3 → KM3 → M1. Compteurs B119 et B135, vacuostat 403S1, palette B00. P2 possède sa propre pince 203A et le vacuostat 204S1. |
| 05 | Dossier ressources, schémas fonctionnels | p.2–7. Convoyeur M1, vibreur M2, sole M3, arrêt 3C et 6C, indexage 7C, transfert 4C, prise de capsule et vacuostat 8SP2. Identité industrielle non établie. Conservé en comparaison documentaire. |
| 06 | Ravoux, schéma pneumatique 303-010, 1040590 | f.02, 06–07. Introduction et transfert par 1A, 2A, 1V1, 2V1. Présences B1 et B2, fins de course B3 à B6. Sous-ensemble de convoyage documentaire. |
| 07 | Ravoux, schéma automate 750-012, 1040620 | f.00–07, notamment f.03. Cartes d’entrées et sorties, dont %Q2.0 à %Q2.11. Le rattachement au 303-010 ou au document 05 n’est pas établi. |
| 08 | ERM SCTM5000001C, table TM50 | f.1–4. Table réversible entre Multitec. Q1 et KM1/KM2 alimentent M1 sur X1 4–6. Entrée B1, sortie B2, appel PAL1 en option. Comparaison documentaire pour la logistique. |
| 09 | ERM SCAS6000001H, armoire AS60 Multitec 1200 | f.2, 8 et 10. U3 et M1 pour les rouleaux, options KE50 électrique, KH50 hydraulique et KP50 pneumatique. Liaison TM50 sur XF1. La variante AS60 reste distincte de l’AC60 du premier monde. |
| 10 | DIDATEC MLP550, pneumatique | p.1. Égrenage 1A1 et 2A1, butée 3A1, maintien 4A1, pince 5A1 et préhenseur de couvercle à quatre ventouses 6A1–4. |
| 11 | MLP550, fiche de vacuostat 6B1 | p.1. Contrôle du vide de prise du couvercle. Seuils et logique de commutation propres au vide. |
| 12 | MLP550, fiche de pressostat 5B1 | p.1. Surveillance du serrage de la pince. La pression de la pince est distincte de celle du bridage. |
| 13 | MLP550, fiche de pressostat 4B1 | p.1. Surveillance du maintien de la caisse. Les trois fiches concernent des exemplaires distincts du PQ7834. |
| 14 | MLP550, baie robot indice F | f.05–06. Retours de pince et de vide sur XS12 4–5. Commandes de vide, ouverture et fermeture de pince sur XS14 1–3. |
| 15 | MLP550, schéma électrique indice G | f.04–05, 12–16, bornier X2 p.23. Flacons sur XP 1–3, caisses sur XP 4–6. Présences 12S3 et 13S1, couvercle 13S2, caisse 13S4 et bridage 4B1. Le nombre de prises par caisse reste un paramètre du scénario. |
| 16 | MLP345, pneumatique | p.1. Égreneurs, maintien, butée et poussoir de rebut 5A1 sur 5V1. |
| 17 | MLP345, schéma électrique indice G | f.04, 25–26, 28, 31. DUALIS sur X4, ordre Q2.2, prêt I1.13, pot I1.14, flacon I1.15. Retour du vérin de rebut sur Q2.0, fins de course 5S1 et 5S2. |
| 18 | MLP325, pneumatique | p.1. Vérin 3A1 pour poids étalon et vérin 4A1 de fermeture du dosage. |
| 19 | MLP325, schéma électrique indice H | f.04, 06, 06.B, 20, 22, 25 et 40. Plateau sur XP1 8–10 et vis sur XP1 11–13. Cellule SCAIME AG C3 et conditionneur eNod4-T. Présence 25B4 en I2.6. |
| 20 | MLP315, pneumatique | p.1. Vérin de dosage 5A1, admission 6A1 et vidange 7A1. |
| 21 | MLP315, schéma pédagogique indice F | f.03–04, 26–28 et 52. Détection du niveau 27B7, doseur plein 27B1 et vide 5S1. Vannes 28Y1 et 28Y2 sur X3 19–22. Liaison X12 vers X10 en aval pour la saturation. |
| 22 | MLP335, pneumatique, feuille 1 sur 4 | p.1. Îlot EX250, commandes 5YV1 et 6YV1 des déplacements de tête. Seule cette feuille est fournie. |
| 23 | MLP335, schéma électrique indice I | f.04, 07, 15–17. AS-i, barillet Lexium 32 et 07M1. Dépilage 7YV1, aspiration 9YV1, vissage 10YV1. Contrôles 9B1 et 10S1. |
| 24 | ASTRIANE, fichier EXTRUDIC, plan EXTRUDICC Région Nord 6052227-SE-10-001-E | f.02–04 et 06. Variateur U1, vis M1 de 2,2 kW, Q5, K2 et K2X. Chauffe K3 et R2, régulateur B1 et relais B2 avec deux sondes Pt100 sur BN1 14–17. |
| 25 | BEMA ZDTO0221, ECOLPAP 4.0, 2063VA710 | p.6–9, 16–20, 37–41, 58–65. Flux papier, option de chargeur, dosage par compression, soudure et tunnel. Schéma embarqué SEOO0390 f.04–11, automate M241, entrées et sorties par A20 et îlots IO-Link. |
| 26 | BEMA SEOO0211C, ECOLPAP toutes options | f.05–07 et 09–12. Autre variante sur M340. Rouleau motorisé, R81 et R82 de 1 500 W et adresses spécifiques. Le modèle 4.0 du jeu suit le document 25 avec R1 à R3 de 1 000 W. |
| 27 | BEMA ZDTO00061, fichier ECOLBANROL, machine EcolBandrol TSX37 | p.5, 12–13, 17, 36–48, 72–75, 78, 81, 114, 160–162. Tapis M6 et M7, axe M10, couronne M11, presseur 18C, fil de coupe R8 et soudure R9. Les dysfonctionnements incluent un retour K7 incohérent et la rupture du fil. |

## Choix de variantes et points à vérifier

- **Flaconnage.** Le [catalogue DIDATEC](https://www.didatec-technologie.com/en/ranges/production-trades/) distingue le dosage volumétrique 315 du pesage 325 et identifie les fonctions des 335, 345 et 550. Le quartier utilise deux lignes séparées. La table d’entrée MLP205 est une option. Le sirop et les granulés sont des matières fictives. La liaison RRNA avec la réserve, les critères de vision et la capacité des caisses sont des hypothèses de jeu.
- **Écarts de repérage MLP.** Le pneumatique 315 désigne les commandes par 6YV1-A et 7YV1-A. Le jeu suit les sorties 28Y1 et 28Y2 du dossier électrique. Pour le 325 à granulés, le jeu retient 4YV1-B du f.22, alors que le dessin pneumatique indique 4YV1-A. Pour le 550, le f.16 affecte 4YV1-A au bridage sur X2 9–10. La page 23, numérotée 25/24, croise ces repères avec 3YV1-A. Les retours 3S et 4S du f.14 et la fiche 4B1 présentent aussi des écarts. La sélection du f.16 vaut uniquement pour cette partie.
- **PRODUCTIS.** La [thèse de R. Berghoute Bekrar, §4.2, p.116–120](https://theses.univ-reims.fr/exl-doc/GED00001123.pdf#page=118) décrit les deux formats de flacons, les couleurs des comprimés et les trajets. Les f.16 et 19 du dossier M340 fourni parlent de billes. Le jeu utilise des billes de démonstration. La thèse décrit des automates différents. Les adresses du jeu renvoient au dossier M340. Le sens de 401V suit le f.25 électrique, le f.36 pneumatique répétant un même suffixe.
- **Savonnerie.** La fiche [EXTRUDICC](https://www.astriane.fr/files/products/Fiche-EXTRUDICC%20OT34_V5-PRODUCTICC_NCV.pdf) décrit la vis et la filière. La fiche [PRODUCTICC, p.1](https://www.astriane.fr/files/products/Fiche-PRODUCTICC_A3_NCV.pdf#page=1) précise la coupe au codeur et le formage. Le moteur de 3 kW de cette brochure appartient à une autre version. La mise en étui reprend le [principe de l’étuyeuse décrit par le GEPPIA](https://www.geppia.com/solution/etuyeuse/). Les repères JC, JP et JE sont inventés pour ces trois extensions. PRODUCTIS et PRODUCTICC appartiennent à deux lignes différentes.
- **Air du local.** La CRA542 traite l’air ambiant. Le jeu fait dépendre le conditionnement d’une autorisation de débit. Le constructeur de l’étuyeuse et celui de la centrale ne documentent pas cette liaison. Le f.08 de la CRA mentionne aussi P2 pour le filtre. Le bornier f.14 distingue P1 sur X1 17–19 et P2 sur X1 20–22. L’air comprimé des actionneurs est une autre énergie.
- **Papier.** Le modèle suit les capteurs du chapitre 2 et du schéma SEOO0390. Le texte général p.7 évoque un thermocouple alors que les p.41 et 63 décrivent B5 comme un module TR2439. Le jeu n’attribue aucune courbe de sonde à ce signal. La rétraction s’effectue sur la briquette elle-même.
- **Bois.** La [documentation HOMAG SAWTEQ, p.10](https://www.homag.com/fileadmin/product/paneldividing/brochures/sawteq-s-500/scies-%C3%A0-panneaux-sawteq-s-500-fr.pdf#page=10) illustre la mise au format. La [fiche BEMA EcolPalette, p.2–3](https://bema.fr/files/products/EcolPalette%20_Ecolpalette%20PO.pdf#page=2) décrit le portique, la prise par ventouse et l’option de liaison avec EcolBandrol. Les repères JD et JE ainsi que le transfert depuis le débit sont pédagogiques. Le banderolage s’effectue à froid autour d’une charge de panneaux, avec une soudure locale en fin de cycle. Il s’agit d’un procédé distinct du tunnel ECOLPAP.

## Portée de la simulation

Le catalogue décrit une sélection de fonctions et de composants. Chaque instance peut cumuler des défauts internes et des raccordements défectueux. Une panne de bobine, d’entraînement ou de capteur utilise les règles de sa famille. L’index documente aussi des composants et options sans geste propre, par exemple la variante M340 d’ECOLPAP et les cartes Ravoux. Les modes proposés ne constituent pas une analyse exhaustive de toutes les défaillances physiques.

La maquette montre les carters en coupe pour laisser voir les transformations. Ces vues ne représentent pas une machine en service avec des protections retirées. Les organes et les lots sont animés à l’échelle de l’étape. Les échanges entre postes résultent des files, des autorisations, des refus de sécurité et de la capacité du quai. Les appareils d’une étape sont évalués ensemble. Les 84 dépendances amont propagent la disponibilité du départ. Pour les raccordements, le carnet expose chaque bague et chaque paire permutable, y compris les flexibles. Le jeu ne résout pas la totalité du réseau constructeur entre deux appareils, la mécanique interne d’un robot, les courbes des variateurs, les échanges de terrain, les régulations analogiques ou les transitoires thermiques.

Les bornes accessibles et les valeurs des instruments sont celles de circuits pédagogiques. Les contacts et protections emploient des modèles de pôles communs. Les capteurs analogiques, les cartes, la vision et la baie robot présentent une interface de signal simplifiée. Les vérins offrent des orifices de fluide, sans mesure électrique directe. Le contrôle au VAT dans le jeu utilise une paire désignée par poste. Il ne prouve aucune absence de tension sur une installation réelle. L’intervention simulée n’est ni une procédure d’exploitation ni une habilitation.
