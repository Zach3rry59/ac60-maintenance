# Hors Service · Ajouter une variante

**Exemple de données pour un banc fictif.** Un même porte-fusible de jeu reçoit deux repères. Chacun a son tiroir, sa place et son historique. Depuis un module servi dans `public/` ou une console ouverte sur le jeu, exécuter ce bloc comme module ES.

```js
const {defineVariant,bindUnit}=await import('./modules/hs-catalog.js');

const model=defineVariant('banc-1p',{
  family:'fuse',mount:'Rail',joint:'Tiroir',poles:1,parts:['Cartouche pédagogique']
},['1','2']);
const placements=[
  {station:'Banc gauche',key:'F1',position:[0,1,0]},
  {station:'Banc droit',key:'F12',position:[2,1,0]}
];
const units=placements.map(place=>{
  const state={open:false,fuses:[null],history:[]};
  return bindUnit({...place,model,read:()=>state,trace:()=>[]});
});
console.assert(units[0].definition===units[1].definition);
console.assert(units[0].state!==units[1].state);
```

La fonction `trace` renvoie une liste vide pour ce banc sans fils. Dans une machine elle lit les liaisons de la borne demandée. La fonction `read` retrouve l’état courant de la machine, y compris après une reprise. La sauvegarde contient les identifiants et les états. Les définitions et les vues sont reconstruites.

## Raccorder une variante au jeu

1. **Relever la référence.** Vérifier folio, nomenclature et notice. Distinguer une borne libre, un renvoi, un pont et un contact. Un neutre traversant ne reçoit pas systématiquement une cartouche. Consigner les incertitudes dans `docs/provenance.md`.
2. **Définir une seule fois.** Ajouter une entrée à `models` puis le repère à `assignments` dans `hs-catalog.js`. La liste `faults` limite les défauts que le moteur peut appliquer. Les pôles standard sont numérotés par paires. Pour une numérotation spécifique, déclarer `contacts`, `auxiliary` et éventuellement `coil`. Les coordonnées de jeu sont en mètres, relatives à la face. Une nouvelle empreinte demande sa géométrie et ses cibles.
3. **Implanter sur le bon poste.** Vérifier le folio natif, les liaisons et `cabinetLocations` dans `ac60-hardware.js`. Conserver les renvois propres au quai dans `hs-quai.js`. Les cibles de `hs-cabinet.js` exposent leur instance par `unit`. `unit.mechanism` en lit la position mécanique et `unit.pins` donne les nœuds, positions et liaisons des bornes. Pour une autre usine, appeler `bindUnit` avec sa propre implantation et ses propres liaisons.
4. **Raccorder les gestes.** Vérifier l’initialisation et les actions de famille dans `hs-appliances.js`, les modèles dédiés et les nœuds de `hs-meter-model.js`. Une nouvelle fonction mécanique ou électrique demande son comportement. Le registre ne crée aucun geste. Décrire les limites réelles dans `hs-coverage.js`.
5. **Comparer.** Sous Node 24, exécuter `node --test tests/hs-catalog.test.mjs tests/hs-coverage.test.mjs`, puis `npm run build` et `npm test`. Justifier toute évolution du décompte. Contrôler une liaison indépendamment sur le folio, puis comparer en jeu les postes sain et en panne, la reprise et la fiche du [registre](./registre-postes.html).
