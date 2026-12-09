// SCAC6000001G, PDF pages 6–11 = folios électriques imprimés 5–10.
// Each adjacent pair is one conductor. A point with an empty identifier is
// a potential or a cross-reference, not a component. Cable colours refer
// to the actual connector-side strand on the indicated folio.
const point=(device,pin,name)=>[device,String(pin),name];
const row=(label,points,wires)=>({label,points,wires:wires.map(String)});
const section=(title,rows)=>({title,rows});
const positive=point('','111','+24 V commande');
const zero=point('','112','Commun 0 V');
const switched=point('','113','+24 V après sécurité');
const x2=pin=>point('X2',pin,'Bornier de commande');
const xf1=pin=>point('XF1',pin,'Connecteur de la table en option');
const input=(n,core='')=>point('I0.1.'+n,core,'Entrée BMX DDI 3202K');
const output=n=>point('Q0.2.'+n,n,'Sortie BMX DRA 1605');
const cross=(ref,name)=>point('',ref,name);
function moduleSupply(cable,plusCore,zeroCore){
  return section('Alimentation de la carte d’entrées',[
    row('Alimentation du module',[positive,point('MOD1',cable+' · '+plusCore,'BMX DDI 3202K')],['111']),
    row('Commun des entrées',[zero,point('MOD1',cable+' · '+zeroCore,'BMX DDI 3202K')],['112'])
  ]);
}
function continuation(rail,from,to){
  return row('Renvoi du potentiel '+rail[1],[cross(from,'Folio et colonne amont'),cross(to,'Folio et colonne aval')],[rail[1]]);
}

// Taquets and optional pneumatic lift. Detectors on this sheet have two
// terminals, 1 (BN) and 2 (BK); sensed cylinders are not in the electrical path.
const detectorData=[
  ['B1','WS3','WH','Taquet gauche sorti · 1A2 rentré'],
  ['B2','WS4','BN','Taquet droit sorti · 1A1 rentré'],
  ['B3','WS5','GN','Taquet gauche escamoté · 1A2 sorti'],
  ['B4','WS6','YE','Taquet droit escamoté · 1A1 sorti'],
  ['B7','WS8','GY','Vérin 2A3 sorti · 160 mm'],
  ['B8','WS9','PK','Vérin 2A3 rentré · 160 mm'],
  ['B9','WS10','BU','Vérin 3A4 sorti · 100 mm'],
  ['B10','WS11','RD','Vérin 3A4 rentré · 100 mm']
];
const detectorRows=detectorData.map(([id,cable,core,title],n)=>
  row(title,[positive,x2(17+2*n),point(id,'1 → 2',cable+' · BN / BK'),x2(18+2*n),input(n,'WS15 · '+core)],
    [111,cable+' · BN',cable+' · BK',501+n]));

// The optical sensors have separately wired positive, negative and signal.
const optics=[];
for(const [id,cable,base,io,wire,core,role] of [
  ['B5','WS2',43,8,601,'BK','Palette sous élévateur'],
  ['B6','WS7',46,9,602,'VT','Palette en sortie']
]){
  optics.push(row(role+' · alimentation', [positive,x2(base),point(id,'+',cable+' · BN')],[111,cable+' · BN']));
  optics.push(row(role+' · commun', [zero,x2(base+1),point(id,'-',cable+' · BU')],[112,cable+' · BU']));
  optics.push(row(role+' · pont de programmation',[point(id,'-','Commun'),point(id,'P','Programmation reliée au commun')],['']));
  optics.push(row(role+' · signal', [point(id,'S',cable+' · WH'),x2(base+2),input(io,'WS15 · '+core)],[cable+' · WH',wire]));
}
const liftInputs=[
  ['S9','W13',35,11,604,'RD/BU','Position haute'],
  ['S10','W14',37,12,607,'WH/GN','Position intermédiaire'],
  ['S11','W15',39,13,608,'BN/GN','Position basse']
].map(([id,cable,terminal,io,wire,core,title])=>row(title,
  [positive,x2(terminal),point(id,'13 → 14',cable+' · 1 / 2 · contact NO'),x2(terminal+1),input(io,'WS15 · '+core)],
  [111,cable+' · 1',cable+' · 2',wire]));
const reserveInput=n=>row('Entrée de réserve',[input(n,'Non raccordée')],[]);

const feedback=[
  ['S8','II/13 → II/14','Position II',16,701,'WH','Sélection pneumatique'],
  ['S8','I/13 → I/14','Position I',17,702,'BN','Sélection hydraulique'],
  ['KM1','53 → 54','Auxiliaire NO',18,703,'GN','Retour de sécurité'],
  ['Q5','21 → 22','Auxiliaire NF',20,704,'GY','Défaut moteur hydraulique'],
  ['Q6','21 → 22','Auxiliaire NF',21,705,'PK','Défaut moteur élévateur']
].map(([id,pins,type,io,wire,core,title])=>row(title,[positive,point(id,pins,type),input(io,'WS16 · '+core)],[111,wire]));
feedback[1].points[0]=point('S8','II/13','Pont avec le second contact du commutateur S8');
feedback.splice(3,0,row('Défaut variateur convoyeur',[
  cross('2-5','Depuis le relais U3:R1C du variateur'),input(19,'WS16 · YE')],[225]));

const tableInputs=[
  [4,24,801,'BK','Présence en entrée de table'],
  [5,25,802,'VT','Présence en sortie de table'],
  [6,26,804,'GY/PK','Appel du palettiseur'],
  [7,27,803,'RD/BU','Fonctionnement avec table']
].map(([pin,io,wire,core,title])=>row(title,[xf1(pin),input(io,'WS16 · '+core)],[wire]));
const tableReserves=['WH/GN','BN/GN','WH/YE','YE/BN'].map((core,i)=>
  row('Réserve au bornier X2',[x2(59+i),input(28+i,'WS16 · '+core)],[805+i]));

// The printed sheet shows each individual valve connection and the common
// return of the manifold. Diode-isolated auxiliary outputs converge on Y6.
const valveFunction=['Sortir les taquets','Escamoter les taquets','Sortir 2A3','Rentrer 2A3','Sortir 3A4','Rentrer 3A4'];
const valveTracks=valveFunction.map((title,n)=>{
  const terminal=n<2?64+n:(64+n)+'b';
  return row(title,[output(n),x2(terminal),point('YV'+n,'Y'+n,'Îlot pneumatique MOD3')],[901+n,901+n]);
});
const diodeRows=Array.from({length:4},(_,i)=>row('Diode intégrée à X2, borne '+(66+i),
  [point('X2',(66+i)+'b → '+(66+i)+'h','Borne à diode')],[]));
diodeRows.push(row('Commun des quatre diodes vers le pilote YV6',
  [x2('66h'),x2('67h'),x2('68h'),x2('69h'),point('YV6','Y6','Îlot pneumatique MOD3')],[907,907,907,907]));
const contactor=(id,pin,desc)=>point(id,pin,desc);

// The two removable segments must be independent of the segments on either
// side: removing X2:33 ↔ KM4:21 must not remove S9 or the KM3 coil.
const liftOutputs=[];
for(const [cmd,io,first,limit,from,to,wire,lock,coil,cable] of [
  ['Montée',8,1001,'S9',34,33,1002,'KM4','KM3','W13'],
  ['Descente',9,1004,'S11',41,42,1005,'KM3','KM4','W15']
]){
  liftOutputs.push(row(cmd+' · fin de course',[
    output(io),x2(from),point(limit,'21 → 22',cable+' · 3 / 4 · contact NF'),x2(to)],[first,cable+' · 3',cable+' · 4']));
  liftOutputs.push(row(cmd+' · raccordement du verrouillage',[x2(to),contactor(lock,'21','Entrée du contact NF')],[wire]));
  liftOutputs.push(row(cmd+' · bobine et retour',[
    contactor(lock,'21 → 22','Verrouillage croisé NF'),contactor(coil,'A1 → A2','Bobine du contacteur'),zero],[wire+1,112]));
}
const hydraulicOutputs=[
  [10,49,'YV8','W23',1007,'Sortir le vérin 4A5'],
  [11,51,'YV9','W24',1008,'Rentrer le vérin 4A5']
].map(([io,terminal,id,cable,wire,title])=>row(title,[
  output(io),x2(terminal),point(id,'1 → 2',cable+' · électrodistributeur'),x2(terminal+1),zero],[wire,wire,112,112]));

export const ioFolios={
  6:[
    section('Taquets gauche et droit',detectorRows.slice(0,4)),
    section('Option pneumatique KP50 · détection élévateur',detectorRows.slice(4)),
    moduleSupply('WS15','WH/PK','PK/BN'),
    section('Renvois d’alimentation',[continuation(positive,'3-19','6-2'),continuation(zero,'3-20','6-2')])
  ],
  7:[
    section('Présence palette · sortie S indiquée WH ici et BK sur le bornier du folio 13',optics),
    section('Élévateur électrique ou hydraulique · KE50 / KH50',liftInputs),
    section('Supervision et réserves',[
      row('Option supervision',[positive,point('S1','13 → 14','Sélecteur I'),input(10,'WS15 · GY/PK')],[111,603]),
      reserveInput(14),reserveInput(15)
    ]), moduleSupply('WS15','WH/GY','GY/BN'),
    section('Renvois d’alimentation',[continuation(positive,'5-19','7-2'),continuation(zero,'5-19','7-2')])
  ],
  8:[
    section('Sélection, sécurité et retours de défaut',feedback),
    section('Réserves',[reserveInput(22),reserveInput(23)]),moduleSupply('WS16','WH/PK','PK/BN'),
    section('Renvois d’alimentation',[continuation(positive,'6-18','8-1'),continuation(zero,'6-18','8-1')])
  ],
  9:[
    section('Table de transfert en option · mode dépileur',tableInputs),
    section('Alimentation du connecteur',[
      row('Alimentation de l’option',[positive,xf1(8)],[111]),
      row('Commun de l’option',[zero,xf1(1)],[112]),
      row('Masse du coffret option',[point('','OPTION1','Masse du coffret'),cross('PE','Terre de protection')],['PE'])
    ]),section('Réserves raccordées au bornier',tableReserves),moduleSupply('WS16','WH/GY','GY/BN'),
    section('Renvois',[continuation(zero,'7-19','9-2'),row('Arrivée du +24 V',[cross('7-19','Folio amont'),positive],[111])])
  ],
  10:[
    section('Convoyeur · entrées du variateur',[
      row('Amener une palette',[output(6),cross('2-7','Renvoi vers U3:LI1')],[908]),
      row('Évacuer une palette',[output(7),cross('2-8','Renvoi vers U3:LI2')],[909])
    ]),
    section('Taquets · électrodistributeur',valveTracks.slice(0,2)),
    section('Élévateur pneumatique option KP50',valveTracks.slice(2)),
    section('Îlot pneumatique · diodes et commun',[
      ...diodeRows,
      row('Pilote sans commande raccordée',[point('YV7','Y7','Aucun fil en amont')],[]),
      row('Retour des pilotes',[point('MOD3','COM','Îlot pneumatique SMC'),x2(63),zero],[112,112])
    ]),
    section('Alimentation du module de sorties',[
      row('Premier commun',[switched,point('MOD3','WS17 · BK','Carte de sorties')],[113]),
      row('Deuxième commun',[switched,point('MOD3','WS17 · VT','Carte de sorties')],[113]),
      continuation(switched,'3-13','10-2'),continuation(zero,'8-17','10-2')
    ])
  ],
  11:[
    section('Montée / descente · option électrique',liftOutputs),
    section('Option hydraulique KH50',[
      ...hydraulicOutputs,
      row('Groupe hydraulique',[output(14),contactor('KM2','A1 → A2','Bobine du groupe'),zero],[1011,112])
    ]),
    section('Table de transfert en option',[
      row('Évacuer une palette',[output(12),xf1(3)],[1009]),
      row('Rentrer une palette',[output(13),xf1(2)],[1010])
    ]),
    section('Signalisation et alimentation',[
      row('Voyant de marche',[output(15),cross('1-18','Départ vers H3')],[1012]),
      row('Premier commun',[switched,point('MOD3','WS17 · WH/PK','Carte de sorties')],[113]),
      row('Deuxième commun',[switched,point('MOD3','WS17 · PK/BN','Carte de sorties')],[113]),
      row('Origine du 24 V commuté',[cross('9-18','Renvoi entrant'),switched],[113]),
      row('Retour 0 V',[zero,cross('9-4','Renvoi vers commun')],[112])
    ])
  ]
};
