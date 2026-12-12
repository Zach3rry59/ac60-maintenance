# Décisions de conception

Les montants et horaires décrivent le monde fictif du jeu. Les essais navigateur complètent les tests du modèle.

| Date | Choix et raison | Repère |
| --- | --- | --- |
| 12 décembre 2026 | Une minute simulée dure deux secondes de jeu libre. Une interface ouverte, une pause ou un onglet masqué arrêtent le temps pour laisser lire et choisir. À 17 h, le lot s’immobilise sans disparaître. | `tests/hs-shift.test.mjs` |
| 12 décembre 2026 | Le bulletin du jour et la commande ont des identifiants distincts. La première étape de travail reconnue ouvre un droit unique de 30 € pour le jour. Un lot peut traverser deux services. | `scripts/verify-prologue.mjs --night` |
| 12 décembre 2026 | Le pointage suivant crée un nouveau bon uniquement après expédition. Les arrêts des deux machines, les articles déjà remis et le solde de Jo persistent. Cette séparation évite de réparer l’installation pendant la nuit. | `ff07a31`, `tests/hs-plant.test.mjs` |
| 12 décembre 2026 | Une seule instance suit chaque objet dans la main, la ceinture ou son lieu de dépôt. Le rangement et les raccourcis ne créent aucun matériel. Un prêt et un tirage ont chacun leurs propres annotations. | `tests/cargo.test.mjs`, `tests/hs-errands.test.mjs` |
| 12 décembre 2026 | Le portefeuille enregistre en centimes chaque mouvement identifié. Un dépôt déplace des espèces vers le compte et conserve le montant dû à Jo. Le téléphone et les caisses lisent le même registre. | `tests/wallet.test.mjs` |
| 12 décembre 2026 | Sylvie réserve gratuitement un exemplaire à retirer au comptoir. Chez Dédé, le joueur peut acheter un duplicata pour 2 € après affichage du tarif. L’original oublié reste récupérable. | Test « Dossiers » dans `tests/hs-errands.test.mjs` |
| 12 décembre 2026 | La carrière et les quarts de dépannage ont des sauvegardes séparées. Dans la carrière, les deux instances AC60 alimentent le convoyeur et le quai fictif. La première livraison va jusqu’au bilan et au service suivant. Les extensions de carrière restent à concevoir. | `ace9be1`, `scripts/verify-prologue.mjs` |

## Essai de découverte à réaliser

Proposer une demi-heure à une personne qui ne connaît pas le jeu. La laisser choisir ses commandes et noter l’instant de sa première hésitation sans la guider. Après la première palette, relever si elle sait donner l’heure du jeu, expliquer sa rémunération, retrouver la commande et choisir la suite. Lui demander ce qui lui donnerait envie de reprendre un quart. Distinguer le téléphone utilisé d’une fenêtre de navigateur redimensionnée.
