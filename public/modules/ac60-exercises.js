// SCAC6000001G. Positions refer to complete original PDF pages at 1200 × 849.
// Each reading specifies which component(s) must conduct for the expected result.
const fault = (id,label,repair) => ({id,label,repair});
const check = (label,x,y,healthy,failed,path,part) => ({label,x,y,healthy,failed,path,part});
const pass = 'Continuité établie', open = 'OL · circuit ouvert';
const high = '24 V ⎓', low = '0 V ⎓';
const connected = 'Liaison établie', disconnected = 'Liaison interrompue';
const yes = 'Détecté', no = 'Absent';

const distribution = {
  page:2, title:'Distribution des alimentations',
  condition:'Q1 est fermé. Le pupitre et les entrées 24 V sont éteints. Les tensions se lisent entre les deux conducteurs indiqués.',
  faults:[fault('q2','Fusible Q2 ouvert','Rétablir la protection du primaire U1.'),fault('u1','Alimentation U1 en défaut','Rétablir la conversion 400 V~ / 24 V⎓ de U1.')],
  checks:[check('U1 · tension entre les deux entrées du primaire',531,375,'400 V ~','0 V ~',['q2'],'Q2'),
    check('U1 · tension entre 111 et 112',548,448,high,low,['q2','u1'],'U1')]
};
const motors = {
  page:3, title:'Puissance des moteurs',
  condition:'Une manœuvre du convoyeur est défaillante. Les essais virtuels demandent chaque sens séparément et contrôlent les entrées du variateur U3.',
  faults:[fault('q4','Fusible Q4 ouvert','Rétablir le départ 230 V du variateur.'),fault('feed','Liaison LI1 du fil 908 ouverte','Rétablir la liaison Q0.2.6 – LI1.'),fault('eject','Liaison LI2 du fil 909 ouverte','Rétablir la liaison Q0.2.7 – LI2.')],
  checks:[check('U3 · alimentation entre N et L1',130,348,'230 V ~','0 V ~',['q4'],'Q4'),
    check('LI1 par rapport à COM, pendant la demande d’amenée',416,345,high,low,['feed'],'feed'),
    check('LI2 par rapport à COM, pendant la demande d’évacuation',444,345,high,low,['eject'],'eject')]
};
const safety = {
  page:4,title:'Chaîne de sécurité',
  condition:'Les arrêts sont déverrouillés et la porte est fermée. S5 ne réarme pas la chaîne. Le circuit est isolé pour les contrôles de continuité.',
  faults:[fault('s4','Contact de S4 bloqué ouvert','Rétablir le contact de sécurité de S4.'),fault('s6','Contact de l’arrêt d’urgence latéral S6 ouvert','Rétablir le contact de sécurité de S6.')],
  checks:[check('S4 · continuité du contact libéré',278,95,pass,open,['s4'],'S4'),
    check('S6 · continuité du contact déverrouillé',278,248,pass,open,['s6'],'remote')]
};
const ethernet = {
  page:5,title:'Réseau Ethernet',
  condition:'Un équipement perd la communication. Le hub MOD 5 et les équipements sont alimentés. Le testeur vérifie chaque cordon isolément.',
  faults:[fault('ws12','Cordon WS12 interrompu','Remplacer le cordon repéré WS12.'),fault('ws13','Cordon WS13 interrompu','Remplacer le cordon repéré WS13.'),fault('ws14','Cordon WS14 interrompu','Remplacer le cordon repéré WS14.')],
  checks:[check('Test de liaison WS12',286,540,connected,disconnected,['ws12']),
    check('Test de liaison WS13',570,435,connected,disconnected,['ws13']),check('Test de liaison WS14',601,545,connected,disconnected,['ws14'])]
};
const dogInputs = {
  page:6,title:'Entrées des taquets',
  condition:'Les taquets sont mécaniquement sortis. L’automate ne reçoit qu’une des deux confirmations. Mesures des entrées par rapport à 112.',
  faults:[fault('b1','Signal B1 interrompu','Rétablir le retour B1 sur I0.1.0.'),fault('b2','Signal B2 interrompu','Rétablir le retour B2 sur I0.1.1.')],
  checks:[check('I0.1.0 · retour de B1',186,545,high,low,['b1']),check('I0.1.1 · retour de B2',272,545,high,low,['b2'])]
};
const palletInputs = {
  page:7,title:'Détection des palettes',
  condition:'Une palette témoin est présentée successivement devant B5 puis B6. Une détection manque. Mesures de signal par rapport à 112.',
  faults:[fault('b5','Retour du capteur B5 ouvert','Rétablir le signal de présence sous l’élévateur.'),fault('b6','Retour du capteur B6 ouvert','Rétablir le signal de présence en sortie.')],
  checks:[check('B5 · signal avec palette sous l’élévateur',258,397,high,low,['b5']),
    check('B6 · signal avec palette en sortie',356,447,high,low,['b6'])]
};
const feedback = {
  page:8,title:'Retours de sécurité et de défaut',
  condition:'KM1 est enclenché et Q6 en état normal. Le circuit de retour est isolé. Vérifiez la continuité des contacts dans la position indiquée.',
  faults:[fault('km1','Auxiliaire KM1 53–54 ouvert','Rétablir le contact de retour de KM1 lié à I0.1.18.'),fault('q6','Auxiliaire Q6 21–22 ouvert','Rétablir le contact de retour Q6 lié à I0.1.21.')],
  checks:[check('KM1 · 53–54, contacteur enclenché',478,310,pass,open,['km1']),check('Q6 · 21–22, protection au repos',771,310,pass,open,['q6'])]
};
const transfer = {
  page:9,title:'Option table de transfert',
  condition:'Exercice sur le connecteur XF1 de l’option table de transfert. Le testeur présente une palette témoin en entrée puis en sortie et lit les entrées automate.',
  faults:[fault('input','Retour présence entrée via XF1 interrompu','Rétablir le retour vers I0.1.24.'),fault('output','Retour présence sortie via XF1 interrompu','Rétablir le retour vers I0.1.25.')],
  checks:[check('I0.1.24 · palette en entrée',185,603,yes,no,['input']),check('I0.1.25 · palette en sortie',284,603,yes,no,['output'])]
};
const conveyor = {
  page:10,title:'Sorties automate du convoyeur',
  condition:'Le convoyeur ne répond pas dans un sens. Q1 est ouvert et les extrémités des conducteurs sont isolées pour les essais de continuité.',
  faults:[fault('feed','Fil 908 interrompu','Rétablir 908 entre Q0.2.6 et LI1 du variateur.'),fault('eject','Fil 909 interrompu','Rétablir 909 entre Q0.2.7 et LI2 du variateur.')],
  checks:[check('908 · Q0.2.6 vers U3/LI1',843,322,pass,open,['feed'],'feed'),check('909 · Q0.2.7 vers U3/LI2',942,322,pass,open,['eject'],'eject')]
};
const lift = {
  page:11,title:'Sorties de montée et de descente',
  condition:'L’élévateur manque une commande. Q1 est ouvert. Les bobines KM3 et KM4 sont isolées. Les 240 Ω sont la valeur de la maquette.',
  faults:[fault('km3','Bobine KM3 coupée','Rétablir la bobine KM3 de montée.'),fault('km4','Bobine KM4 coupée','Rétablir la bobine KM4 de descente.')],
  checks:[check('KM3 · résistance A1–A2',197,565,'240 Ω',open,['km3'],'up'),check('KM4 · résistance A1–A2',295,565,'240 Ω',open,['km4'],'down')]
};
const x1 = {
  page:12,title:'Bornier X1 · départ M3',
  condition:'Le départ M3 présente un conducteur interrompu. Q1 est ouvert et W4 est isolé aux deux extrémités. Contrôlez les conducteurs point à point.',
  faults:[fault('u','W4 entre X1:4 et M3/U interrompu','Rétablir le conducteur 220 de W4.'),fault('v','W4 entre X1:5 et M3/V interrompu','Rétablir le conducteur 221 de W4.'),fault('w','W4 entre X1:6 et M3/W interrompu','Rétablir le conducteur 206 de W4.')],
  checks:[check('X1:4 ↔ M3/U · 220',233,287,pass,open,['u']),check('X1:5 ↔ M3/V · 221',260,287,pass,open,['v']),check('X1:6 ↔ M3/W · 206',288,287,pass,open,['w'])]
};
const x2Up = {
  page:13,title:'Bornier X2 · liaisons de S9',
  condition:'La commande de montée est interrompue. Q1 est ouvert et les fils sont déconnectés pour mesurer leur continuité.',
  faults:[fault('w1001','Fil 1001 de X2:34 à S9/21 coupé','Rétablir le fil 1001 repéré sur X2:34.'),fault('w1002','Fil 1002 de X2:33 à S9/22 coupé','Rétablir le fil 1002 repéré sur X2:33.')],
  checks:[check('X2:34 ↔ S9/21 · 1001',1054,286,pass,open,['w1001']),check('X2:33 ↔ S9/22 · 1002',1026,286,pass,open,['w1002'])]
};
const x2Down = {
  page:14,title:'Bornier X2 · liaisons de S11',
  condition:'La commande de descente est interrompue. Q1 est ouvert et les fils sont déconnectés pour mesurer leur continuité.',
  faults:[fault('w1004','Fil 1004 de X2:41 à S11/21 coupé','Rétablir le fil 1004 repéré sur X2:41.'),fault('w1005','Fil 1005 de X2:42 à S11/22 coupé','Rétablir le fil 1005 repéré sur X2:42.')],
  checks:[check('X2:41 ↔ S11/21 · 1004',233,286,pass,open,['w1004']),check('X2:42 ↔ S11/22 · 1005',260,286,pass,open,['w1005'])]
};
const dogs = {
  page:16,title:'Distributeur pneumatique des taquets',
  condition:'L’air est disponible en amont de l’îlot. Le banc envoie séparément chaque commande au distributeur 0V0 et observe la commutation.',
  faults:[fault('yv0','Pilote YV0 du distributeur inopérant','Rétablir le pilotage YV0 pour la sortie des taquets.'),fault('yv1','Pilote YV1 du distributeur inopérant','Rétablir le pilotage YV1 pour le retrait des taquets.')],
  checks:[check('Commander YV0 et observer la commutation',631,588,'Commutation observée','Aucune commutation',['yv0'],'extend'),check('Commander YV1 et observer la commutation',747,588,'Commutation observée','Aucune commutation',['yv1'],'retract')]
};
const pneumaticLift = {
  page:17,title:'Élévateur pneumatique · option KP50',
  condition:'Exercice sur l’option KP50 dessinée ici. L’air arrive à l’îlot. Le testeur demande le déplacement de chaque vérin et observe sa course.',
  faults:[fault('a3','Vérin A3 grippé','Rétablir la mobilité du vérin de course 160 mm.'),fault('a4','Vérin A4 grippé','Rétablir la mobilité du vérin de course 100 mm.')],
  checks:[check('Observer la course du vérin 2A3',263,115,'Course 160 mm atteinte','Tige immobile',['a3']),check('Observer la course du vérin 3A4',489,115,'Course 100 mm atteinte','Tige immobile',['a4'])]
};

export const diagramSources = [distribution,motors,safety,ethernet,dogInputs,palletInputs,feedback,transfer,conveyor,lift,x1,x2Up,x2Down,dogs,pneumaticLift];
const byPage = new Map(diagramSources.map(source => [source.page,source]));
const byCircuit = {overview:distribution,safety,conveyor,lift,dogs};
const covers = {1:2,15:16};

export function diagramScope(request) {
  if (Number.isInteger(request?.page) && request.page >= 1 && request.page <= 17) {
    const page = covers[request.page] || request.page;
    const source = byPage.get(page);
    return {source,page,originPage:request.page,circuit:null,title:source.title,contextKey:'folio-'+request.page};
  }
  if (typeof request?.circuit === 'string' && Object.hasOwn(byCircuit,request.circuit)) {
    const source = byCircuit[request.circuit];
    return {source,page:source.page,originPage:null,circuit:request.circuit,title:source.title,contextKey:'circuit-'+request.circuit};
  }
  return null;
}

export function diagramReading(source, faultId, index) {
  const reading = source?.checks[index];
  if (!reading) return null;
  return reading.path.includes(faultId) ? reading.failed : reading.healthy;
}
