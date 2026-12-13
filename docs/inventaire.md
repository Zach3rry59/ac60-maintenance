# Inventaire des Ateliers

Le joueur emprunte la trousse 004 et la porte au dos. **O** donne accès aux empreintes des outils. **I** réunit la barre, les poches et le rangement ouvert à portée. Les touches **1 à 8** sélectionnent une case de la barre. Une seconde pression libère la main et garde l'objet dans sa case. **X** pose l'exemplaire en main. Un outil posé reste sur place après une nuit et un rechargement. Sylvie indique les objets qui manquent au retour du prêt.

## Brancher un appareil

Une seule instance d'inventaire dessert la partie. Le point d'entrée est `equipment(s)` dans `hs-state.js`. L'adaptation au monde de Hors Service est dans `hs-pack.js`. Le geste 3D valide d'abord la proximité, les conditions de la machine, ses mouvements et l'espace libre. Il garde l'identifiant de la pièce et appelle les opérations synchrones avant une seule sauvegarde.

1. `inv.add(id, kind, place, ref)` enregistre une pièce. Si l'identifiant existe déjà, l'adresse de l'exemplaire existant est renvoyée sans déplacer la pièce. Choisir un identifiant unique dans tous les sites, y compris si deux appareils portent le même repère. Indiquer aussi le propriétaire, la provenance, les caractéristiques physiques et l'état connu.
2. `inv.object(id)` renvoie cet exemplaire. `inv.at('main')` renvoie la pièce tenue. Comparer les identifiants avant tout montage. `inv.at(place)` renvoie un seul occupant. Pour les piles d'un support utiliser `inv.grid(zone)[index]`.
3. Avant de retirer une pièce, contrôler `inv.canPickup(id)` et le mouvement mécanique. Pour une pièce protégée dans un emplacement `poste/…`, passer par `inv.move(o, 'dépose')` puis `inv.pickup(o.id)` et rétablir l'adresse de départ en cas de refus. Ne valider le changement du modèle mécanique et son historique qu'après succès. Voir `exchangeFuse` dans `hs-fuse-shift.js`.
4. Pour remonter l'exemplaire tenu, valider la compatibilité puis appeler `inv.move(o, place)`. Cette opération de modèle ne contrôle ni les collisions ni l'autorisation de la manœuvre. Elle ne sert pas au glisser-déposer. Le moteur doit réagir au résultat avant de modifier la scène ou la mission.
5. Les pièces `fuse` et `part` s'empilent par référence, calibre, type, format, usage, propriétaire, capacité et état connu. La limite par défaut vaut huit unités. Utiliser `stackLimit` pour une capacité différente. Les champs masqués `blown` et `damaged` n'interviennent pas dans le tri. Un contrôle par `inv.inspect(id, checked, detail)` conserve le résultat sur le numéro testé et sépare l'exemplaire du groupe si nécessaire. Si aucune case ne permet la séparation, le contrôle d'inventaire renvoie faux.

## Rangement et sauvegarde

| Opération | Convention |
| --- | --- |
| `inv.pickup(id, count)` | Complète une pile compatible puis remplit la première case libre de la barre. Accepte une prise partielle, renvoie faux si rien ne tient. Lire `inv.reason` pour le refus. |
| `inv.grid(zone)` | Renvoie des tableaux de références. Les indices commencent à zéro. `belt` contient huit cases, `pocket` seize au minimum, `back` une, `case` douze empreintes et quatre logements libres. |
| `inv.openStorage(zone)` | Signale le rangement en cours d'accès après contrôle de la portée. Le fermer avec `null` à la sortie. Les transferts vers un support fermé échouent. |
| `inv.transferCell({zone,index}, to, count)` | Vérifie les deux cellules avant la première écriture. Transfère la pile entière par défaut. Une quantité partielle sur une case incompatible est refusée. |
| `inv.equipSlot(n)` | Utilise le numéro de touche de 1 à 8. La main active est une sélection dans la barre. |
| `inv.put('plateau/2', angle)` | Dépose sur une place vide. `inv.drop(x, z, angle)` mémorise le sol, le lieu et l'orientation. |

Les objets du prêt appartiennent à `safety.kit` dans la sauvegarde. Le registre de jeu contient ces mêmes références en mémoire. La sérialisation JSON les écrit une seule fois. À la reprise, la migration conserve les objets portés des anciennes cases, oublie les raccourcis vers des empreintes pleines et laisse les cadenas montés sur leur appareil. Les anciens tickets peuvent étendre les poches. Le traitement des paiements vérifie la place nécessaire avant d'encaisser une commande à emporter.

Les contrôles ciblés se lancent avec `node --test tests/hs-belt.test.mjs tests/hs-intervention.test.mjs`. La séquence jouable du colis à la restitution est couverte par `node scripts/verify-prologue.mjs --repair-only` après reconstruction du jeu.

Pour rejouer la panne du quart suivant, placer une sauvegarde au début de l’appel de Jo dans `artifacts/r9-panne-j2.json` puis lancer `node scripts/verify-prologue.mjs --from=panne-j2 --repair-only`. Le parcours contrôle le retour des clés et du prêt, compare les deux cartouches de Q2, vérifie les identifiants de la pièce montée, de la pièce coupée et de celle qui reste au magasin. La reprise fonctionne aussi juste après le second contrôle du VAT (`--from=controle-q2` si le premier trajet a déjà créé cette sauvegarde).
