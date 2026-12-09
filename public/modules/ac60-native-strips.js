// SCAC6000001G, PDF pages 12–14 (printed electrical folios 11–13).
// Columns: strip position, cabinet-side conductor, field device, device pin,
// cable, core marking. An empty field side means that this strip drawing
// shows no outgoing conductor at that position.
const power=[
  [1,211,'M2','U','W3','GY'],[2,213,'M2','V','W3','BK'],[3,215,'M2','W','W3','BN'],
  [4,220,'M3','U','W4','GY'],[5,221,'M3','V','W4','BK'],[6,206,'M3','W','W4','BN'],
  [7,201,'Q8','2'],[8,204,'Q8','4'],[9,207,'Q8','6']
];
const safety=[
  [1,302,'S2','1','W22','BN'],[2,301,'S2','2','W22','WH'],
  [3,308,'S2','1 (canal 2)','W22','YE'],[4,307,'S2','2 (canal 2)','W22','GN'],
  [5,303,'S3','1','W25','BN'],[6,302,'S3','2','W25','WH'],
  [7,309,'S3','1 (canal 2)','W25','YE'],[8,308,'S3','2 (canal 2)','W25','GN'],
  [9,304,'S6','21','W27','BN'],[10,305,'S6','22','W27','WH'],
  [11,311,'S6','LIA2','W27','YE'],[12,310,'S6','LIA1','W27','GN'],
  [13,305,'S7','21','W28','BN'],[14,306,'S7','22','W28','WH'],
  [15,312,'S7','LIA2','W28','YE'],[16,311,'S7','LIA1','W28','GN']
];
// S2/S3 channel 2 pin numbers are read on printed folio 3, where they
// appear as 1/2. Folio 12 shows the CAD placeholders $Borne_1/$Borne_2.
const positionSensors=[
  [17,501,'B1','WS3'],[19,502,'B2','WS4'],[21,503,'B3','WS5'],[23,504,'B4','WS6'],
  [25,505,'B7','WS8'],[27,506,'B8','WS9'],[29,507,'B9','WS10'],[31,508,'B10','WS11']
].flatMap(([pin,net,device,cable])=>[
  [pin,111,device,'1',cable,'BN'],[pin+1,net,device,'2',cable,'BK']
]);
const liftHigh=[
  [33,1002,'S9','22','W13','4'],[34,1001,'S9','21','W13','3'],
  [35,111,'S9','13','W13','1'],[36,604,'S9','14','W13','2']
];
const travel=[
  [37,111,'S10','13','W14','1'],[38,607,'S10','14','W14','2'],
  [39,111,'S11','13','W15','1'],[40,608,'S11','14','W15','2'],
  [41,1004,'S11','21','W15','3'],[42,1005,'S11','22','W15','4']
];
const optical=[
  [43,111,'B5','+','WS2','BN'],[44,112,'B5','−','WS2','BU'],[45,601,'B5','S','WS2','BK'],
  [46,111,'B6','+','WS7','BN'],[47,112,'B6','−','WS7','BU'],[48,602,'B6','S','WS7','BK']
];
const actuators=[
  [49,1007,'YV8','1','W23','1'],[50,112,'YV8','2','W23','2'],
  [51,1008,'YV9','1','W24','1'],[52,112,'YV9','2','W24','2'],
  [53,313,'YV10','1','W6','BN'],[54,112,'YV10','2','W6','BU']
];
const tower=[
  [55,111,'H1','X1','W29','1'],[56,121,'H2','X1','W29','2'],
  [57,1012,'H3','X1','W29','3'],[58,112,'H2','X2','W29','4']
];
const spares=[[59,805],[60,806],[61,807],[62,808]];
const manifold=[
  [63,112,'MOD3','COM','WS1','WH/GN'],[64,901,'MOD3','Y0','WS1','WH'],
  [65,902,'MOD3','Y1','WS1','BN/GN'],['66b',903,'MOD3','Y2','WS1','BN'],
  ['66h',907],['67b',904,'MOD3','Y3','WS1','WH/YE'],['67h',907],
  ['68b',905,'MOD3','Y4','WS1','GN'],['68h',907],
  ['69b',906,'MOD3','Y5','WS1','YE/BN'],['69h',907,'MOD3','Y6','WS1','YE']
];

// Reference pages below are physical PDF pages, not the folio numbers printed
// in the title block. The core specifications are entered only where printed.
const cables={
  W3:'H07 RN-F 4G1,5² · lot 90',
  W22:'lot 03',W27:'lot 03',W28:'lot 03',
  ...Object.fromEntries(['WS3','WS4','WS5','WS6','WS8','WS9','WS10','WS11'].map(id=>[id,'LiY-Y 3 × 0,25²'])),
  WS2:'LiY-Y 4 × 0,25²',WS7:'LiY-Y 4 × 0,25²',
  W23:'2 × 0,75² · lot 90',W24:'3G0,75² · KH50'
};

const cabinetCores=new Map([
  ...positionSensors.filter((_,i)=>i%2===1).map(([pin],i)=>[String(pin),['WS15','I0.1.'+i]]),
  ['34',['WS17','Q0.2.8']],['36',['WS15','I0.1.11']],
  ['38',['WS15','I0.1.12']],['40',['WS15','I0.1.13']],
  ['41',['WS17','Q0.2.9']],['45',['WS15','I0.1.8']],['48',['WS15','I0.1.9']],
  ['49',['WS17','Q0.2.10']],['51',['WS17','Q0.2.11']],['57',['WS17','Q0.2.15']],
  ...[59,60,61,62].map((pin,i)=>[String(pin),['WS16','I0.1.'+(28+i)]]),
  ...['64','65','66b','67b','68b','69b'].map((pin,i)=>[pin,['WS17','Q0.2.'+i]])
]);
function correspondingPage(strip,number){
  if(strip==='X1')return 3;
  const n=parseInt(number,10);
  if(n<=16||n===53||n===54)return 4;
  if(n<=32)return 6;
  if([33,34,41,42,49,50,51,52].includes(n))return 11;
  if(n<=48)return 7;
  if(n<=58)return 2;
  if(n<=62)return 9;
  return 10;
}
export const stripAnnotations={
  12:[],
  13:[
    'S2 et S3, deuxième canal : le bornier imprime « $Borne_1 » et « $Borne_2 ». Le folio électrique 3 identifie ces contacts 1–2.',
    'S6 et S7, deuxième canal : le bornier emploie LIA1 et LIA2 ; le folio électrique 3 représente les contacts correspondants en 21–22.'
  ],
  14:[
    'Sur les sorties S de B5 et B6, le bornier imprime BK pour les brins WS2 et WS7. Le folio électrique 6 indique WH sur ces mêmes départs.',
    'Les suffixes b et h distinguent les deux étages des positions 66 à 69. Le folio électrique 9 détaille leurs diodes.'
  ]
};

function stripSections(strip,groups){
  return groups.map(([title,pins])=>({title,rows:pins.map(([number,net,device,pin,cable,core])=>{
    const position=String(number),[loom,address]=strip==='X2'&&cabinetCores.get(position)||[];
    const points=[['',String(net),'Repère du fil côté armoire'],[strip,position,'Borne de raccordement']];
    const wires=[String(net)];
    let label=strip+' · '+number;
    if(device){
      points.push([device,pin,cable ? cable+' · '+core : 'Renvoi du folio de puissance']);
      wires.push(cable ? cable+' · '+core : String(net));
      label+=' · '+device+' / '+pin;
    }else{
      label+=' · sans départ sur ce bornier';
    }
    return {label,points,wires,terminal:{strip,position,net:String(net),device,pin,cable,core,
      specification:cables[cable]||'',loom,address,page:correspondingPage(strip,number)}};
  })}));
}
export const stripFolios={
  12:stripSections('X1',[
    ['Groupe hydraulique · câble W3',power.slice(0,3)],
    ['Moteur de levage · câble W4',power.slice(3,6)],
    ['Option table de transfert · protection Q8',power.slice(6)]
  ]),
  13:stripSections('X2',[
    ['Portes gauche et droite',safety.slice(0,8)],['Arrêts d’urgence latéraux',safety.slice(8)],
    ['Taquets · B1 à B4',positionSensors.slice(0,8)],['Option pneumatique · B7 à B10',positionSensors.slice(8)],
    ['Fin de course haute · W13',liftHigh]
  ]),
  14:stripSections('X2',[
    ['Fins de course S10 et S11',travel],
    ['B5 et B6 · sortie S indiquée BK ici et WH sur le folio 6',optical],
    ['Électrodistributeurs',actuators],['Colonne lumineuse',tower],
    ['Réserves de la carte d’entrées',spares],['Îlot pneumatique MOD3',manifold]
  ])
};
