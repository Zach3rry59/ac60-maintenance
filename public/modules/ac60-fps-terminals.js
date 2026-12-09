// SCAC6000001G, folios 2/13 and 9/13, AC60 / M340 with touchscreen.
// The drawing identifies devices, conductors and I/O channels. It does not
// dimension the cabinet. World positions belong to the existing training model.
import {insideDevice} from './ac60-inspect.js';

const drive=insideDevice('U3').p, outputs=insideDevice('MOD3').p;
const driveY=drive[1]-.064,plcY=outputs[1]-.047,front=.789;
const term=(id,label,terminal,device,wire,folio,x,y,detail,source)=>({
  id,label,shortLabel:label,terminal,device,wire,folio,detail,source,p:[x,y,front]
});
export const physicalTerminals=[
  term('LI_COM','U3:COM','COM','U3','112',2,drive[0]-.093,driveY,
    'Commun des entrées logiques du variateur',
    'Folio 2/13 · fil 112 · commun logique'),
  term('LI1','U3:LI1','LI1','U3','908',2,drive[0],driveY,
    'Entrée logique 1 · amenée de la palette',
    'Folio 2/13 · fil 908 · renvoi 9-15'),
  term('LI2','U3:LI2','LI2','U3','909',2,drive[0]+.093,driveY,
    'Entrée logique 2 · évacuation de la palette',
    'Folio 2/13 · fil 909 · renvoi 9-16'),
  term('FEED_OUT','Q0.2.6','.6','MOD 3','908',9,outputs[0]-.054,plcY,
    'API1 · RACK0, emplacement 1 · BMX DRA 1605, voie .6',
    'Folio 9/13 · WS17 BU · fil 908 · renvoi 2-7'),
  term('EJECT_OUT','Q0.2.7','.7','MOD 3','909',9,outputs[0]+.054,plcY,
    'API1 · RACK0, emplacement 1 · BMX DRA 1605, voie .7',
    'Folio 9/13 · WS17 RD · fil 909 · renvoi 2-8')
];

export const interventionTargets=[
  {id:'meter-drive',p:[drive[0],drive[1],front],r:.155,range:1.55,solid:'cabinet',label:'Mesurer sur le variateur U3'},
  {id:'meter-plc',p:[outputs[0],outputs[1],front],r:.144,range:1.55,solid:'cabinet',label:'Mesurer sur les sorties de l’automate'}
];
export const openCabinetDoorTarget={id:'cabinet-door',p:[-2.71,1.22,1.55],r:.19,range:1.68,solid:'cabinet',label:'Refermer la porte'};

export function interventionCamera(aspect){
  const verticalAngle=(aspect<1?75:65)*Math.PI/360;
  const distance=Math.max(.56,.280/(Math.max(.15,aspect)*Math.tan(verticalAngle)));
  return {x:(outputs[0]+drive[0])/2,y:1.255,z:front+distance,yaw:0,pitch:0};
}

const cabinetGroup='fpsIntervention';
const plate=(text,x,y,w,h,fg='#edf4e5',bg='#293d43')=>({
  text,p:[x,y,.788],width:w,height:h,fg,bg,visibleGroup:cabinetGroup
});
export const interventionSigns=[
  plate('U3',drive[0]-.099,drive[1]+.078,.075,.039,'#193d3b','#eeead9'),
  plate('VARIATEUR',drive[0]+.04,drive[1]+.077,.148,.029),
  plate('ENTRÉES LOGIQUES',drive[0],driveY+.057,.240,.025,'#edf5e6','#366d62'),
  plate('MOD 3',outputs[0]-.069,outputs[1]+.087,.102,.033,'#f3f5e7','#334f59'),
  plate('API1',outputs[0]+.085,outputs[1]+.087,.077,.033,'#163e40','#e3efdc'),
  plate('BMX DRA 1605',outputs[0],outputs[1]+.050,.263,.029,'#e6ecdc','#31544e'),
  ...physicalTerminals.map(pt=>plate(pt.device==='U3'?pt.terminal:pt.label,pt.p[0],pt.p[1]+.026,
    pt.device==='U3'?.079:.095,.021,'#203235','#eee8d6')),
  ...physicalTerminals.map(pt=>plate(pt.wire,pt.p[0],pt.p[1]-.045,.044,.020,'#24383a','#eddebd'))
];

export function buildInterventionEquipment({group,box,cyl,rod}){
  const body=group(cabinetGroup);body.visible=false;
  const [dx,dy]=drive,[px,py]=outputs;
  // The covers, DIN rail feet, detachable control blocks and wire ferrules give
  // the user a physical reference for each tip. Other circuits stay covered.
  box(dx,dy-.006,.661,.325,.270,.133,'3a4848');
  box(dx,dy+.036,.732,.305,.178,.035,'b6c1b6',.08);
  box(dx,dy+.079,.753,.289,.055,.03,'4b5c5b');
  for(let i=0;i<8;i++)box(dx-.118+i*.034,dy+.001,.754,.020,.022,.015,'586b66');
  box(dx,driveY-.020,.740,.301,.104,.075,'376459');
  box(dx,driveY+.021,.776,.296,.028,.012,'dfdfcd');
  for(const off of [-.0465,.0465])box(dx+off,driveY-.006,.778,.005,.046,.017,'839b8c');

  box(px,py+.001,.654,.293,.255,.152,'495b60');
  box(px,py+.040,.735,.276,.164,.025,'d3d8c8',.08);
  box(px,py+.066,.756,.259,.095,.028,'728883');
  box(px,plcY-.025,.739,.224,.103,.071,'596d6c');
  box(px,plcY+.022,.776,.214,.029,.012,'dddece');
  box(px,plcY-.006,.780,.008,.040,.014,'8ea29b');
  for(const side of [-1,1]){
    box(px+side*.133,py,.731,.009,.219,.029,'82958e');
    box(dx+side*.146,dy-.024,.733,.008,.216,.038,'8a9990');
  }
  for(const pin of physicalTerminals){
    const [x,y,z]=pin.p;
    cyl([x,y,.771],[x,y,z-.003],.0145,'283736',16,.18);
    cyl([x,y,z-.003],[x,y,z-.001],.0092,'b4b8a5',12,.32);
    rod([x-.005,y-.005,z],[x+.005,y+.005,z],.0014,'394540');
    const sheath=pin.id==='FEED_OUT'?'446a92':pin.id==='EJECT_OUT'?'a5564a':'586361';
    const lower=y-.088;
    cyl([x,y-.024,.762],[x,y-.059,.762],.009,'d6c6a9',10);
    cyl([x,y-.056,.762],[x,lower,.746],.006,sheath,10);
    cyl([x,lower,.746],[x,lower-.014,.698],.006,sheath,10);
  }
  for(const [x,y,w] of [[dx,driveY-.097,.326],[px,plcY-.099,.282]]){
    box(x,y,.693,w,.034,.057,'7b8b83');
    box(x,y-.009,.724,w,.009,.005,'4d645c');
  }
}

export function updateInterventionEquipment(get,open,training){
  const visible=open&&!training,devices=get(cabinetGroup);
  if(devices)devices.visible=visible;
  if(visible)for(const id of ['U3','MOD3']){
    const generic=get('cabinet:'+id);if(generic)generic.visible=false;
  }
}
