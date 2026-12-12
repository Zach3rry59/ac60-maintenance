// Failure modes describe possible physical causes, not guessed probabilities.
// Only faults with a driver are eligible for random playable work orders.
const profiles=[
  [/^Q[24]$/,['cartouche fondue','borne desserrée','porte-cartouche endommagé']],
  [/^Q/,['contact ouvert','mécanisme bloqué','déclenchement']],
  [/^K/,['bobine coupée','auxiliaire ouvert','connexion desserrée']],
  [/^X/,['fil débranché','mauvaise borne','serrage insuffisant']],
  [/^M\d/,['enroulement ouvert','roulement grippé','perte de phase']],
  [/^YV/,['bobine coupée','tiroir bloqué','connecteur desserré']],
  [/^S/,['contact ouvert','ressort cassé','actionneur coincé']],
  [/^B/,['capteur déréglé','sortie coupée','câble arraché']],
  [/^\dA/,['fuite interne','tige grippée','joint usé']],
  [/^\d[ZV]|^P2|^D1/,['fuite','obstruction','organe bloqué']],
  [/^H/,['voyant défaillant','fil coupé']],
  [/^MOD|^U/,['alimentation absente','voie coupée','liaison interrompue']]
];
const mapping={
  Q2:['q2-fuse'],Q4:['q4-fuse'],KM3:['up-coil','down-interlock'],KM4:['down-coil','up-interlock'],
  YV0:['extend-coil'],YV1:['retract-coil'],S4:['s4-contact'],S6:['s6-contact'],S7:['s7-contact'],
  S9:['up-limit'],S11:['down-limit'],U3:['feed-wire','eject-wire'],
  X2:['up-wire','down-wire','up-supply-wire','down-supply-wire']
};
export function conditionFor(id,sim){
  const cases=profiles.find(([pattern])=>pattern.test(id))?.[1]||['rupture de liaison','mauvais contact'];
  const drivers=mapping[id]||[];
  function defects(){
    const state=sim.state,pair=state.reverser;
    const observed=new Set(drivers.filter(f=>sim.hiddenFaults().includes(f)));
    const part=id==='Q2'?state.q2:pair?.[id];
    if(id==='Q2'&&state.q2){
      if(state.q2.blown.some(Boolean))observed.add('q2-fuse');
      if(!state.q2.fuses.every(Boolean))observed.add('cartouche absente');
    }
    if(id==='Q6'&&pair?.tripped)observed.add('déclenchement');
    if(part?.damaged)observed.add(id==='KM3'?'up-coil':'down-coil');
    if(part?.positions){
      if(!part.mounted)observed.add('appareil déposé');
      if(Object.values(part.positions).some(p=>!p))observed.add('fil débranché');
      if(Object.values(part.tight).some(t=>!t))observed.add('serrage insuffisant');
    }
    return [...observed];
  }
  return {
    causes:Object.freeze([...cases]),drivers:Object.freeze([...drivers]),
    get faults(){return defects();},
    get healthy(){return defects().length===0;},
    inject(fault){
      if(!drivers.includes(fault))return false;
      const s=sim.state;
      if(fault==='q2-fuse')s.q2.blown[1]=true;
      if(fault==='up-coil'||fault==='down-coil')s.reverser[id].damaged=true;
      return sim.setHiddenFaults([...sim.hiddenFaults(),fault]);
    }
  };
}
export function equipmentForFault(code){
  return Object.keys(mapping).find(id=>mapping[id].includes(code));
}
