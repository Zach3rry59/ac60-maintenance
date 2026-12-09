// SCAC6000001G, PDF p. 5, folio électrique imprimé 4/13.
import {box,label,line,part,pin,linkGroups,drawLinks,figure,jump} from './ac60-folios-links.js';

const devices={
  MOD5:'Hub Ethernet, cinq prises sans numéro imprimé',
  'MOD.2':'Pupitre opérateur',U2:'Automate programmable Modicon M340',
  MOD0:'Processeur BMXP342020',MOD1:'Module d’entrées BMXDDI3202K',MOD3:'Module de sorties BMXDRA1605'
};
// Positions are counted from the top of the original front panel. They
// identify a socket in this drawing, not a manufacturer's port number.
const cables=[
  ['MOD5:prise du haut','Vers supervision','','M389 162H112',null],
  ['MOD5:3e prise dessinée','Passe-cloison RJ45','WS12','M389 248H112',[236,240]],
  ['MOD5:4e prise dessinée','MOD0:Ethernet','WS14','M528 291H647V374H720',[628,283]],
  ['MOD5:prise du bas','MOD.2:Ethernet','WS13','M528 334H602V110H788',[694,102]]
];
const spares=['MOD5:2e prise dessinée','U2:','MOD1:','MOD3:'];
export const networkGroups=linkGroups('Réseau Ethernet',devices,cables,spares);

export function drawAc60Network(edges,endId,simple){
  const out=[label(36,43,'Réseau Ethernet','dp-section')];
  out.push(drawLinks(cables,edges,endId,simple));
  const positions=[
    ['prise du haut',389,162],['2e prise dessinée',389,205],['3e prise dessinée',389,248],
    ['4e prise dessinée',528,291],['prise du bas',528,334]
  ];
  out.push(part('MOD5',devices.MOD5,[373,121,172,251],box(389,131,139,227)+
    label(457,104,'MOD 5','dp-id','middle')+label(457,125,'Hub 5 ports','dp-note','middle')+
    positions.map(([p,x,y],i)=>pin('MOD5:'+p,x,y,'socket')+label(457,y+5,['Supervision','Libre','Passe-cloison','Automate','Pupitre'][i],'dp-note','middle')).join('')));
  out.push(line('M124 155l-13 7 13 7')+label(32,146,'Vers supervision','dp-subtitle')+
    line('M118 239l-9 9 9 9m-8 -18l-9 9 9 9')+label(32,228,'Passe-cloison RJ45','dp-subtitle'));
  out.push(part('MOD.2',devices['MOD.2'],[773,65,191,113],box(788,70,161,96)+box(807,83,114,52,'dp-outline')+
    pin('MOD.2:Ethernet',788,110,'socket')+label(869,155,'MOD 2 · pupitre','dp-id','middle')));
  out.push(part('U2',devices.U2,[667,288,337,32],label(672,310,'U2 · Modicon M340','dp-id')+box(672,321,312,157,'dp-outline')));
  const rackModules=[['MOD0','BMXP342020',756],['MOD1','BMXDDI3202K',848],['MOD3','BMXDRA1605',929]];
  rackModules.forEach(([id,reference,x],i)=>{
    out.push(part(id,devices[id],[x-41,329,82,135],box(x-36,337,74,120)+label(x,440,id,'dp-id','middle')+
      (simple?'':label(x,475,reference,'dp-pin','middle'))+
      (!i?pin('MOD0:Ethernet',720,374,'socket'):box(x-15,357,30,55,'dp-outline'))));
  });
  if(!simple)out.push(label(36,520,'Les prises du hub sont désignées par leur position sur le folio. Aucun numéro de port ni aucune adresse IP n’y sont imprimés.','dp-note'));
  out.push(jump(5,2,{part:'MOD5'},36,553,'Alimentation 24 V du hub · folio 1/13'));
  return figure(5,'Réseau Ethernet · folio électrique 4/13',1030,580,out.join(''));
}
