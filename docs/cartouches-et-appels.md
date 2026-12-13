# Cartouches et appels dans les Ateliers

Dans **Jeu libre**, choisir **Elle ne repart plus**. Un numéro permet de recommencer un appel. **Surprends-moi** tire l’un des trois incidents simples. Le message de Jo est commun à toutes les variantes. Reprendre en jeu libre conserve aussi l’incident et les objets déjà déplacés.

Dans le jeu, la poignée de Q2 ouvre les deux logements. Tirer une cartouche la place dans la barre. Une pièce saine, une pièce défectueuse et une pièce de résultat inconnu peuvent toutes sortir. Si la barre est pleine, le support et les piles restent intacts. Pour la repose, prendre la pièce voulue en main puis la glisser jusqu’au logement vide. Les pièces de rechange du magasin se prennent directement sur l’étagère, près du café. La couleur et l’étiquette identifient le rayon. Une étagère vide reste vide à la reprise.

Jo attend le passage du support témoin. Une remise sous tension ou le réarmement seul ne démontre aucun transfert. Le bilan distingue passage du témoin, mesures recueillies et conformité de Q2 au folio. Les choix sont propres à ce jeu et à cette machine pédagogique.

## Contrat pour une nouvelle usine

- Chaque objet porte un identifiant stable. Le jeu place l’objet monté en `poste/A/Q2/0` ou, pour une usine du Canal, en `<site>/A/Q2/0`. L’indice 0 correspond au premier logement. L’identifiant d’une pièce d’origine commence par `origine/`. Il ne change jamais, y compris si l’on remonte la pièce sur B.
- Le modèle électrique conserve le calibre et le bit de fusion de chaque voie installée. `syncFuses` dans `hs-fuse-shift.js` rattache les anciennes sauvegardes aux objets et répercute une fusion sur la pièce concernée. La dépose transfère l’objet réel vers la barre. La repose projette le calibre et le défaut de la pièce en main sur la voie visée. Une pièce coupée et reposée reste coupée.
- `rating`, `type` et `format` décrivent le modèle. `used` distingue les pièces neuves et déposées. `blown` est l’état physique. `checked` et `lastCheck` ne décrivent que ce que le personnage a appris. La connaissance d’une panne ne conditionne aucun geste mécanique. Le contrôle de place et les protections du poste restent actifs.
- `hs-calls.js` installe l’incident une seule fois. `hs-trial.js` observe la ligne et son capteur de fin de cycle. L’appel enregistre le résultat dans `line.call.result` et les mouvements de Q2 dans `line.partHistory`. Un nouveau défaut invalide la réussite. Pour ajouter un incident, choisir son état initial, les mesures discriminantes et le transfert qui prouve la reprise.
- L’encombrement accepte les trois cartouches 10 × 38 aM disponibles dans les Ateliers. Le calibre attendu de Q2 est celui du folio SCAC6000001G 1/13. Un autre calibre peut laisser repartir la ligne et rester signalé dans le bilan. Les courbes temps-courant, l’échauffement cumulatif et le vieillissement ne sont pas simulés.

## Vérification

Les tests `tests/hs-live-fuses.test.mjs` suivent deux postes, l’échange d’une pièce grillée, une barre pleine, une incompatibilité, les appels et la reprise. Après construction, `node scripts/verify-magasin.mjs` ouvre un appel depuis le menu et reprend devant le magasin pour répéter la prise des six pièces à la souris puis au tactile émulé. Le script change seulement la position lors de la reprise, sans ajouter de matériel.
