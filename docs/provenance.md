# Provenance et contributions

| Contenu | Source et conditions |
|---|---|
| Usines du Canal | Maquettes et circuits de jeu réalisés pour Hors Service. Le [dossier des folios](folios-monde2.md) distingue les 27 documents techniques fournis avec autorisation d’utilisation, les sources publiques et les hypothèses. Les documents originaux et leurs images sont exclus des livraisons. |
| Code du jeu, géométrie procédurale, dialogues, CSS | Historique du dépôt. Aucune licence globale trouvée à la révision 97360aa. Les conditions des futures contributions restent à valider par le titulaire. |
| Les Ateliers, personnages, accessoires et interfaces | Géométrie, textures et dessins produits en code dans les modules du jeu. Les enseignes, fiches de quartier et la feuille fictive QUA-1 sont des éléments de la fiction. |
| Bruitages, pluie, moteur et cinq timbres | Synthèse Web Audio locale dans `hs-ambience.js` et `hs-actors-voices.js`. Timbres stylisés par oscillateurs, bruit et filtres. Aucun fichier vocal, enregistrement tiers ou service distant de synthèse. |
| Lecteur PDF.js | Paquet pdfjs-dist verrouillé dans package-lock.json. Le build inclut sa licence Apache-2.0 et les notices des polices Foxit et Liberation dans vendor. |
| Tests de navigateur | Playwright, dépendance de développement, licence Apache-2.0. |
| Dossier SCAC6000001G | Référence technique distante liée depuis le classeur. La redistribution d’une copie du PDF demande une autorisation spécifique. |
| Vues de composants | Géométrie créée en code. Documentation consultée pour la forme et la fonction. Aucun fichier CAD ni photographie de catalogue ajouté. |
| Vidéos et captures | Les parcours historiques sont identifiés dans l’historique Git. Le build exclut les deux anciens enregistrements et le lecteur renvoie à leur révision archivée. La nouvelle vidéo montre uniquement le rendu original du jeu. |

Le responsable du projet doit choisir les usages permis du code et les conditions des contributions. Les options comprennent une licence permissive, une licence avec réciprocité ou des autorisations au cas par cas. L’appel aux contributions et les fusions externes sont suspendus jusqu’à cette décision. L’attribution et les notices des dépendances restent applicables.

[Licences de dépôt GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) · [Catalogue Schneider Electric](https://iportal.se.com/Contents/docs/0100CT1501_SEC-18.PDF) · [Brochure ERM](https://www.erm-automatismes.com/d0007E2-multitec.pdf)

## Registre des postes · R18

Le [registre de la carrière](../public/registre-postes.html) reprend les repères du dossier SCAC6000001G et la disposition de jeu. Les folios électriques 1 à 4, 7 et 10 ont été recoupés avec les protections, les contacteurs, la boucle XF1/XM1 et les trois modules du rack. Aucun exemplaire du dossier n’est intégré au dépôt. La présence d’un symbole de départ optionnel ne prouve pas l’installation de son récepteur.

Les pages de Schneider Electric confirment les références du folio réseau pour le [processeur BMXP342020](https://www.se.com/fr/fr/product/BMXP342020/modicon-m340-processeur-1024-e-s-tor-256-e-s-ana-1modbus-1ethernet/), les [32 entrées BMXDDI3202K](https://www.se.com/fr/fr/product/BMXDDI3202K/modicon-x80-module-32-entr%C3%A9es-tor-24vcc/) et les [16 sorties à relais BMXDRA1605](https://www.se.com/fr/fr/product/BMXDRA1605/modicon-x80-module-16-sorties-tor-relais-24vcc-24240vca/). Les références de pièces internes absentes des dessins restent inconnues. Le [tableau DF, page 2](https://download.se.com/files?p_Doc_Ref=9400HO1601&p_File_Ext=.PDF#page=2) distingue les familles de logements et le lien de neutre de la variante 1P + N. Les caractéristiques du jeu ne remplacent pas la notice de chaque produit.

## Distribution des Ateliers · R15

Les deux flancs, leurs commandes, le compresseur, les blocs intérieurs et le schéma comparatif sont dessinés par le jeu. Le repérage reprend les données de l’installation KE50 déjà transcrites dans le projet. La forme de la poignée s’inspire du document Vario cité plus bas. Les quatre pôles viennent du dossier de la machine simulée. La signalisation, les dimensions et le relais de l’équipe pour le cordon relèvent du scénario. Voir la [fiche de relecture](fiche-risques.md) et le [cadrage de l’INRS](https://www.inrs.fr/risques/electriques/prevention-risque-electrique.html).

## Prologue R9

Les ajouts graphiques, les bulles de dialogue et les signaux sonores sont produits par le jeu. Les trois extensions d’installation de B, QUA-1, la platine d’intervention de A, la chaîne, les plots et le quartier sont des créations pour ce scénario. Les dossiers de base conservent leurs références d’origine. Les épisodes de la carrière et les montants sont fictifs. [Périmètre et limites de l’exercice](fiche-risques.md).

## Familles de la servante et des gestes · 12 décembre 2026

Les formes MécaTélé, les pièces mobiles et les sons sont générés par le jeu. Les documents suivants sont des références visuelles ou fonctionnelles. Les repères et le schéma du poste proviennent du dossier SCAC6000001G. Une ressemblance avec un appareil de catalogue ne prouve aucune équivalence de référence, de dimensions, de contacts ou de calibre. Aucun fichier de modèle, photo, extrait de plan ou symbole propriétaire de ces catalogues n’est distribué.

| Famille | Documentation consultée et portée |
|---|---|
| Q1 | [Schneider Electric, Vario VCF1](https://iportal.se.com/Contents/docs/SQD-VCF1.PDF). Contraste entre plastron, arbre et poignée. |
| Q2 | [Schneider Electric, TeSys DF102](https://www.se.com/fr/fr/product/DF102/). Forme d’un support bipolaire pour cartouches 10 × 38. La référence de silhouette ne détermine pas le calibre des fusibles de l’exercice. |
| KA1 | [Catalogue CA2-D et CA3-D](https://docs.rs-online.com/a29b/0900766b8009c33a.pdf). Ancienne étude de forme uniquement. KA1 est le relais de sécurité du folio 3. Le contacteur auxiliaire pédagogique est un autre appareil. |
| KM3 et KM4 | [Schneider Electric, LC1D09BD](https://iportal.se.com/Contents/docs/SQD-LC1D09BD.PDF). Famille de puissance, trois pôles. Le jeu conserve les auxiliaires et les bornes des folios de la variante KE50. |
| S8, poussoirs et arrêts | [Harmony XB4](https://download.se.com/files?p_Doc_Ref=DIA5ED2121212FR) et [XB4BD33](https://www.se.com/fr/fr/product/XB4BD33/). Trois positions maintenues, tête et blocs de contacts distincts. |
| Air | [Festo HE-D-MIDI](https://ftp.festo.com/Public/PNEUMATIC/SOFTWARE_SERVICE/DataSheet/FR_FR/170682.pdf). Famille de vannes, sans transposer les caractéristiques à l’installation. Cadran créé pour le jeu. |
| Contrôles | [CATU, famille de VAT](https://www.catuelec.com/pdf_catu_es/81354). Pointes et réponses simulées. [Fiche de relecture](fiche-risques.md). |

### Hors Service · 12 décembre 2026

Le lettrage du titre, les panneaux du dépôt, le pont roulant décoratif, la silhouette de Jo et les effets audio sont créés dans le code du jeu. Les instants de validation suivent le modèle de la machine. Le premier poste sert à apprendre les commandes sur une machine simulée en état de marche. Les repères graphiques du tutoriel et les dialogues sont fictifs. Ces scènes pédagogiques ne constituent pas une procédure d’intervention réelle.

### Matériel porté · 12 décembre 2026

Les gants, les vêtements, la servante et les instruments sont des volumes originaux assemblés dans le jeu. Les proportions, couleurs et commandes sont adaptées à la vue subjective. Deux documents ont servi à comparer les silhouettes et les points de prise.

- [Chauvin Arnoux, présentation du C.A 762 IP2X, page 6](https://www.chauvin-arnoux.com/sites/default/files/HLHBY9DW.PDF#page=6) pour la distinction du corps, des deux pointes, des gardes et du cordon.
- [Master Lock, fiche de présentation de la famille 410](https://cdn.masterlock.com/sheet/cn_eu/cn.masterlock.eu_410LTRED.pdf#page=1) pour l’anse métallique, le corps coloré, les reliefs latéraux et l’étiquette.

Les dessins, marques et photographies des fabricants restent dans leurs documents. L’unité de contrôle, ses voyants et les animations du jeu sont pédagogiques. Ces modèles ne certifient ni les dimensions ni les performances d’un appareil réel.

## Bornes, gestes et instruments

- [Chauvin Arnoux, C.A 762 IP2X, page 10](https://www.chauvin-arnoux.com/sites/default/files/HLHBY9DW.PDF#page=10). Le modèle réel possède une touche AUTO TEST. Le jeu réunit l’appui et le contact dans le même geste. Le bip de l’autotest n’atteste aucune absence de tension sur l’installation.
- [Fluke, manuel 15B et 17B](https://assets.fluke.com/manuals/15b17b__umeng0000.pdf#page=12). L’affichage OL et le seuil de continuité sous 50 Ω inspirent le comportement du multimètre dans le jeu. Les plages et l’arrondi de l’écran virtuel sont des choix de simulation.
- [Schneider Electric, commande rotative prolongée](https://productinfo.se.com/compactnsuserguide/viewer?docidentity=LockingTheExtendedRotaryHandle-B8A56B10&extension=xml&lang=fr&manualidentity=LowVoltageElectricalDistributionCom-C836D5A8). Référence de mouvement pour la languette du sectionneur. Les mécanismes de condamnation dépendent du modèle et de ses accessoires. Q6 présente une adaptation fictive.
- [Phoenix Contact, UK 5 N](https://www.phoenixcontact.com/fr-fr/produits/bloc-de-jonction-de-traversee-uk-5-n-3004362). Repères visuels pour la géométrie des bornes sur rail. Le regroupement des 73 repères X2 sur trois lignes répond à la lisibilité de l’écran.
- Festo, vérin normalisé DSBC, notice 8189606, édition 2023-11. Référence visuelle pour la tige et le profilé. Les silhouettes d’options restent indicatives.

L’implantation des câbles et des goulottes est une reconstruction originale. Les repères et les connexions proviennent des données de folios. La scène ne constitue ni une procédure d’intervention ni une validation d’habilitation.
