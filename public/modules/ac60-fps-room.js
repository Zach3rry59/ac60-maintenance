// The AC60 model uses relative metres, with Y up. Workstation targets and their
// collision volumes use the same positions as the visible furniture.
export {renderFpsHand} from './ac60-fps-hand.js';
import {buildInterventionEquipment,interventionSigns,updateInterventionEquipment} from './ac60-fps-terminals.js';
export {physicalTerminals,interventionCamera,interventionTargets,openCabinetDoorTarget} from './ac60-fps-terminals.js';
import {selectorPoint} from './ac60-selector.js';
const boxSolid=(id,...box)=>({id,box});
const target=(id,p,r,range,solid,label)=>({id,p,r,range,solid,label});
const bench={x:3.85,z:2.17,w:2.26,d:.82,top:1.04};
// A training test panel brings out the seven accessible 24 V measurement
// points. The captions identify the actual remote terminals; the two commons
// remain distinct places at which the technician can place a lead.
const probeDepth=.039;
const probe=(id,label,x,y,color)=>({id,label,p:[x,y,.751+probeDepth],color});
export const probeStations=[
  probe('P24','113',-2.612,1.016,'a94d36'),
  probe('M0','112',-2.397,1.016,'416689'),
  probe('FEED_OUT','Q0.2.6',-2.181,1.016,'9b7845'),
  probe('EJECT_OUT','Q0.2.7',-1.966,1.016,'9b7845'),
  probe('LI_COM','U3:COM',-2.504,.771,'416689'),
  probe('LI1','U3:LI1',-2.289,.771,'9b7845'),
  probe('LI2','U3:LI2',-2.074,.771,'9b7845')
];
export const probeCamera={x:-2.289,y:.922,z:1.515,yaw:0,pitch:.0};
export const cabinetCamera={x:-2.285,y:1.31,z:2.02,yaw:0,pitch:-.035};
export const pupitreCamera={x:-2.285,y:1.47,z:1.91,yaw:0,pitch:-.035};
export const fpsRoom={
  spawn:{x:-4.42,y:1.62,z:3.84,yaw:.66,pitch:-.10},
  bounds:[-6.30,6.30,-4.58,5.72],
  solids:[
    boxSolid('lift',-1.83,.24,.02,3.04,-.89,.9),
    boxSolid('rollers',.23,2.88,.02,1.08,-.90,.90),
    boxSolid('motor',1.45,2.03,.4,.92,.89,1.15),
    boxSolid('cabinet',-2.8,-1.78,.03,1.96,-.02,.804),
    boxSolid('jo',-3.18,-2.72,.01,1.98,1.43,1.85),
    boxSolid('bench',bench.x-bench.w/2,bench.x+bench.w/2,0,bench.top,bench.z-bench.d/2,bench.z+bench.d/2),
    boxSolid('racks',2.94,5.54,0,2.35,-4.58,-3.78),
    boxSolid('locker',-6.3,-5.58,0,2.04,-2.95,-.66)
  ],
  targets:[
    target('sortie',[3.35,1.18,5.57],.67,2.2,'personnel','Quitter l’atelier'),
    target('jo',[-2.95,1.54,1.66],.48,2.35,'jo','Parler à Jo'),
    target('feed',[-2.323,1.567,.884],.072,1.65,'cabinet','Appuyer sur Amener'),
    target('pupitre',[-2.20,1.57,.868],.235,2.1,'cabinet','Utiliser le pupitre'),
    target('q1',[-2.081,1.225,.899],.096,1.75,'cabinet','Inspecter Q1'),
    target('s8',selectorPoint,.065,1.75,'cabinet','Régler le sélecteur S8'),
    target('s5',[-2.304,1.212,.872],.072,1.62,'cabinet','Appuyer sur S5'),
    target('armoire',[-1.912,1.02,.85],.33,2.1,'cabinet','Ouvrir l’armoire'),
    target('classeur',[3.28,1.26,2.29],.28,2.05,'bench','Ouvrir le classeur'),
    target('etabli',[3.87,1.13,2.41],.31,1.9,'bench','Prendre un instrument'),
    target('tablette',[4.56,1.25,2.31],.23,1.95,'bench','Consulter la tablette')
  ]
};

const sign=(text,p,width,height,options={})=>({text,p,width,height,yaw:0,fg:'#f9f2d9',bg:'#285851',...options});
export const roomSigns=[
  ...interventionSigns,
  sign('SORTIE',[3.35,2.77,5.61],1.22,.29,{yaw:Math.PI,bg:'#226557'}),
  sign('ATELIER MAINTENANCE',[-3.14,3.83,-4.57],5.14,.55,{bg:'#194842'}),
  sign('MULTITEC   AC60',[-.78,2.85,.866],1.33,.183,{bg:'#223c40',sub:'EMPILEUR – DÉPILEUR'}),
  sign('PUPITRE',[-2.285,1.854,.803],.62,.105,{bg:'#334b51',visibleGroup:'cabinetShell'}),
  sign('Amener',[-2.168,1.567,.870],.137,.053,{fg:'#edf7db',bg:'#285852',visibleGroup:'screen'}),
  sign('S4',[-2.505,1.078,.822],.106,.054,{bg:'#eff0df',fg:'#26343a',visibleGroup:'cabinetShell'}),
  sign('S5',[-2.304,1.078,.822],.106,.054,{bg:'#eff0df',fg:'#26343a',visibleGroup:'cabinetShell'}),
  sign('Q1',[-2.080,1.078,.822],.106,.054,{bg:'#f3c549',fg:'#26343a',visibleGroup:'cabinetShell'}),
  sign('POINTS DE MESURE 24 V CC',[-2.289,1.125,.714+probeDepth],.737,.059,{fg:'#edf4dc',bg:'#2a5855',visibleGroup:'fpsProbePanel'}),
  ...probeStations.map(pt=>sign(pt.label,[pt.p[0],pt.p[1]-.054,.714+probeDepth],.167,.044,{fg:'#273d3f',bg:'#eae8d6',visibleGroup:'fpsProbePanel'})),
  sign('B5',[-.76,1.29,-.922],.143,.069,{bg:'#f3c549',fg:'#26343a',yaw:Math.PI}),
  sign('M1',[1.73,.781,1.165],.185,.071,{bg:'#eaeeda',fg:'#26343a'}),
  sign('ÉTABLI',[3.86,.827,2.60],.644,.137,{bg:'#204e4a'}),
  sign('FOLIOS AC60',[3.27,1.132,2.491],.425,.078,{bg:'#213e45'}),
  sign('GMAO',[4.56,1.257,2.376],.245,.085,{bg:'#184446',fg:'#dbf1cf'}),
  sign('OUTILLAGE',[4.24,2.24,-3.73],1.36,.18,{bg:'#ecb94f',fg:'#20373c'}),
  sign('ACCÈS ATELIER',[3.35,2.74,5.70],1.67,.235,{bg:'#d9e5d3',fg:'#23423f',yaw:Math.PI})
];

export function buildFpsRoom({group,box,cyl,rod,face}){
  const steel='42605f',dark='253e42',cream='eee6ce',teal='346a61',rubber='293a37',wood='bf8a51',yellow='e0ae48';
  const staticSurface=name=>{const part=group(name);part.castsShadow=false;return part;};
  function pipe(points,r,color){
    for(let i=1;i<points.length;i++)cyl(points[i-1],points[i],r,color,8,.27);
  }
  function stripe(x,z,w,d,color,height=.007){
    box(x,height,z,w,.002,d,color,.016);
  }
  // Large concrete pours, hairline joints and the clear machine perimeter.
  staticSurface('fpsFloor');
  box(0,-.074,.55,13.16,.14,10.94,'9b9f91',.035);
  const slab=['b6b5a3','b9b8a5','b5b4a1','bcb9a5','bebaa4','b4b3a0','b9b6a2'];
  for(let ix=0;ix<6;ix++)for(let iz=0;iz<5;iz++){
    box(-5.43+ix*2.174,-.0052,-3.582+iz*2.12,2.167,.009,2.114,slab[(ix*3+iz*2)%slab.length],.036);
  }
  for(const z of [-1.22,1.25])stripe(.1,z,6.18,.054,yellow);
  for(const x of [-2.96,3.16])stripe(x,.015,.054,2.52,yellow);
  for(const x of [-2.96,3.16])for(const z of [-1.22,1.25]){
    stripe(x,z,.126,.126,'d29836',.008);
  }
  // Painted diagonals on the sides of the motor (not on the access path).
  for(let i=0;i<8;i++){
    const x=1.28+i*.132,z=1.024;
    face([[x,.008,z],[x+.043,.008,z],[x+.168,.008,z+.14],[x+.125,.008,z+.14]],'dcad4e');
  }
  // Clean walking aisles; expansion joints and a recessed linear drain.
  box(-4.99,.0007,.42,.17,.002,5.83,'7f8e84');
  for(let i=0;i<54;i++)box(-4.99,.002,-2.41+i*.106,.115,.002,.024,'556960');
  stripe(.4,4.76,5.5,.018,'d4cdae');stripe(.4,4.80,5.5,.018,'d4cdae');

  staticSurface('fpsWalls');
  const wall=(x,z,w,d)=>{
    box(x,2.55,z,w,5.12,d,'e4dcc0',.016);
    box(x,.62,z,w+.012,1.24,d+.012,'689080',.043);
    box(x,1.236,z,w+.018,.035,d+.018,'345d55');
    box(x,.079,z,w+.025,.154,d+.025,'43665d');
  };
  wall(0,-4.76,13.16,.21);wall(0,5.89,13.16,.21);
  wall(-6.51,.56,.19,10.85);wall(6.51,.56,.19,10.85);
  box(0,5.14,.51,13.2,.19,10.88,'e7dfc8',.026);
  // Deep, splayed windows. Flat inset panes use a sky, hazy distant trees,
  // the roofline outside and a sill that catches the morning light.
  const windows=workshopWindows(box,staticSurface);
  windows(-3.43,2.362,-4.65,4.75,1.68,4,0);
  windows(2.51,3.43,-4.65,5.65,1.56,6,0);
  windows(-6.405,2.92,-.31,6.32,1.83,6,Math.PI/2);
  // Structural columns, steel crown, twin rails and high service lines.
  staticSurface('fpsArchitecture');
  for(const x of [-6.25,0,6.25]){
    for(const z of [-4.54,5.68]){
      box(x,2.32,z,.158,4.64,.148,'566e62');
      for(const dx of [-.104,.104])box(x+dx,2.32,z,.034,4.64,.23,'648279');
      box(x,.40,z,.30,.78,.28,'416c63');
    }
  }
  for(const z of [-4.49,-1.22,2.08,5.66]){
    box(0,4.73,z,12.88,.23,.095,'60766c');
    for(const dy of [-.123,.123])box(0,4.73+dy,z,12.90,.032,.24,'708077');
    for(const x of [-5.98,6])rod([x,4.02,z],[x-Math.sign(x)*.68,4.65,z],.05,'62796c');
  }
  // A pair of continuous pipes turns the corner above the lockers.
  for(const [offset,color] of [[0,'b47750'],[.16,'798e83']]){
    pipe([[-6.12,3.94+offset,5.44],[-6.12,3.94+offset,-4.30],[-5.92,3.94+offset,-4.5],[5.98,3.94+offset,-4.5]],.051,color);
    for(let z=-3.96;z<5.7;z+=1.36)box(-6.20,3.94+offset,z,.28,.036,.048,'587066');
  }
  for(const z of [-2.7,.73,3.98])for(const x of [-3.34,2.96]){
    for(const dx of [-.91,.91])rod([x+dx,4.47,z],[x+dx,4.9,z],.011,'54645f');
    box(x,4.44,z,2.42,.09,.26,'64736b');
  }
  const lamps=staticSurface('fpsCeilingDiffusers');lamps.glow=.42;
  for(const z of [-2.7,.73,3.98])for(const x of [-3.34,2.96]){
    box(x,4.386,z,2.32,.031,.213,'fff0c8',.02);
  }

  // Workshop roller door at the back, personnel door and lockers beside it.
  staticSurface('fpsDoors');
  box(.28,1.445,-4.57,2.60,2.89,.139,'725f49');
  box(.28,1.41,-4.479,2.45,2.8,.051,'b77f54');
  for(let i=0;i<18;i++)box(.28,.11+i*.151,-4.444,2.43,.018,.018,'a56846');
  for(const xx of [-1.05,1.61])box(xx,1.49,-4.444,.078,2.97,.115,'69776c');
  box(.28,3.06,-4.52,2.88,.28,.29,'997e5a');
  box(3.35,1.25,5.701,1.85,2.50,.095,'49665f');
  box(3.35,1.20,5.635,1.72,2.39,.025,'628277');
  box(3.35,1.61,5.610,.82,.62,.034,'aac6bd');
  box(3.35,.90,5.603,1.23,.073,.047,'e0d9c2');
  group('fpsLockers');
  for(let i=0;i<3;i++){
    const z=-2.56+i*.735;
    box(-5.97,1.03,z,.663,1.97,.718,'45665d');
    box(-5.625,1.03,z,.036,1.90,.669,i===1?'739183':'829989');
    for(let j=0;j<4;j++)box(-5.601,1.69-j*.05,z,.012,.018,.37,'49685e');
    box(-5.587,1.10,z+.215,.041,.134,.028,'d1c6a9');
    box(-5.599,1.43,z,.012,.112,.195,'d6d3bc');
    box(-5.590,1.43,z,.006,.071,.147,'acbca8');
  }
  // Shelved hardware bins add depth and establish where maintenance equipment lives.
  group('fpsStockShelf');
  for(const x of [3.01,4.28,5.50])for(const z of [-4.46,-3.80]){
    box(x,1.14,z,.055,2.28,.050,'426660');
    for(let y=.4;y<2.2;y+=.32)box(x,y,z+.03,.016,.034,.012,'a8b29e');
  }
  for(let level=0;level<4;level++){
    const y=.18+level*.61;
    box(4.255,y,-4.13,2.54,.064,.74,'a89470');
    box(4.255,y-.043,-3.766,2.58,.089,.036,'dda74c');
    for(let i=0;i<6;i++) {
      if((i+level*3)%11===0)continue;
      const x=3.22+i*.401,z=-4.06;
      const col=['638c82','a88252','8e6851','698e87'][(i+2*level)%4];
      box(x,y+.159,z,.35,.245,.44,col);
      box(x,y+.083,z+.228,.34,.11,.022,'75877b');
      box(x,y+.111,z+.243,.12,.038,.007,'d7cfad');
    }
  }

  group('fpsBench');
  const {x:bx,z:bz,w:bw,d:bd,top}=bench;
  for(const dx of [-.99,.99])for(const dz of [-.32,.32]){
    box(bx+dx,.51,bz+dz,.066,.96,.066,steel);
    box(bx+dx,.061,bz+dz,.105,.09,.104,rubber);
  }
  box(bx,.90,bz,bw-.05,.14,bd-.035,teal);
  box(bx,.65,bz,bw-.16,.50,bd-.16,'3a645b');
  for(const dx of [-.50,.5])for(let i=0;i<3;i++){
    const yy=.466+i*.145;
    box(bx+dx,yy,bz+.34,.98,.134,.031,i===1?'5c8174':'52796c');
    box(bx+dx,yy+.032,bz+.362,.69,.018,.023,'bac3a9');
  }
  // Laminated wood top, solid edge/end grain and an inset anti-slip mat.
  box(bx,top-.045,bz,bw,.088,bd,wood,.22);
  for(let j=0;j<6;j++){
    const z=bz-bd/2+.067+j*.134;
    box(bx,top-.0005,z,bw-.008,.005,.131,['cd9c64','c39258','d1a26d','ca985f','d6a56b','cca06b'][j]);
  }
  box(bx-.03,top+.011,bz+.095,.75,.013,.485,'3e5a53');
  for(let j=0;j<9;j++)box(bx-.032,top+.019,bz-.084+j*.044,.68,.002,.006,'526960');
  // Ring binder tilted towards the aisle; both pages contain native linework.
  box(3.27,1.083,2.275,.58,.050,.398,'315e63');
  const a=[3.005,1.115,2.474],b=[3.273,1.096,2.455],c=[3.273,1.42,2.158],d=[3.005,1.443,2.137];
  const e=[3.536,1.12,2.47],f=[3.537,1.435,2.14];
  face([a,b,c,d],'f0e2b9');face([b,e,f,c],'fff0cd');
  for(let j=0;j<3;j++){
    const y=1.155+j*.106,z=2.404-j*.097;
    pipe([[3.247,y,z],[3.252,y+.018,z+.009],[3.279,y+.021,z+.009],[3.295,y,z]],.0048,'949b88');
  }
  for(const side of [3.042,3.322]){
    for(let i=0;i<4;i++){
      const y=1.163+i*.052,z=2.432-i*.052;
      pipe([[side,y,z],[side+.063,y,z],[side+.063,y+.019,z-.019],[side+.145,y+.019,z-.019]],.0033,i%2?steel:'7f9a86');
    }
  }
  // Multimeter and two-pole VAT remain physically distinct on the bench.
  box(3.855,1.083,2.33,.192,.056,.285,'d8a43f');
  box(3.855,1.117,2.297,.143,.012,.17,'394b47');
  box(3.855,1.126,2.272,.119,.006,.063,'b8cdb5');
  cyl([3.855,1.117,2.381],[3.855,1.139,2.381],.043,dark,14);
  for(const [dx,col] of [[-.055,'a74b38'],[.053,'344b4b']]){
    pipe([[3.855+dx,1.096,2.45],[3.855+dx*2,1.074,2.51],[3.95+dx,1.072,2.51],[4.05+dx,1.074,2.37]],.007,col);
    rod([4.05+dx,1.086,2.38],[4.05+dx,1.086,2.22],.014,col);
  }
  for(const [dx,col] of [[0,'b45941'],[.083,dark]]){
    box(4.148+dx,1.091,2.064,.049,.043,.202,col);rod([4.148+dx,1.09,1.961],[4.148+dx,1.09,1.893],.006,'b4bfad');
  }
  box(4.56,1.078,2.25,.408,.05,.269,'325451');
  cyl([4.56,1.099,2.25],[4.56,1.197,2.25],.043,'91a59a',10);
  box(4.56,1.265,2.337,.423,.271,.063,'374b49');
  box(4.56,1.27,2.371,.387,.229,.006,'265451');
  box(4.56,1.347,2.377,.271,.015,.005,'bdd2b7');
  // Tool rail and sockets against the back edge of the worktop.
  for(const dx of [-.95,.96])box(bx+dx,1.35,bz-.398,.039,.65,.049,steel);
  box(bx,1.54,bz-.403,1.99,.258,.047,'49766b');
  for(let i=0;i<7;i++){
    const x=bx-.828+i*.264;
    box(x,1.537,bz-.367,.058,.027,.039,'96ad98');
    if(i===2||i===4)continue;
    const len=.102+(i%3)*.035;
    rod([x,1.545,bz-.343],[x,1.545-len,bz-.343],.012,'aab8a5');
    cyl([x,1.572,bz-.352],[x,1.572,bz-.336],.026,'c3cabe',10);
  }

  // Door pivots about the left-hand vertical edge. Its reverse carries a
  // wiring pocket; the rails/devices behind it belong to the shared AC60.
  group('fpsServiceDoor');
  box(.461,0,0,.923,1.345,.048,'cbd3c4');
  box(.461,0,-.03,.866,1.27,.022,'aab7a8');
  box(.462,-.40,-.049,.60,.189,.031,teal);
  box(.462,-.282,-.064,.54,.144,.012,'e8dfc7');
  for(let i=0;i<3;i++)box(.463,-.246-i*.035,-.072,.434,.009,.006,'819c8c');
  box(.82,.01,.037,.039,.159,.033,dark);
  const panel=group('fpsProbePanel');panel.shift=[0,0,probeDepth];panel.visible=false;
  box(-2.289,.903,.647,.889,.564,.113,'536c69');
  box(-2.289,.903,.705,.865,.546,.009,'c8caba');
  for(const x of [-2.70,-1.88])for(const y of [.655,1.154]){
    cyl([x,y,.710],[x,y,.715],.011,'828e85',8);
    box(x,y,.716,.012,.002,.001,'3b4e4b');
  }
  for(const {p:[x,y,z],color} of probeStations){
    cyl([x,y,.712],[x,y,.726],.035,'515c55',16);
    cyl([x,y,.726],[x,y,.743],.029,color,20);
    cyl([x,y,.743],[x,y,.748],.015,'b9b79e',16);
    cyl([x,y,.748],[x,y,z-probeDepth],.0115,'28302e',16);
  }
  buildInterventionEquipment({group,box,cyl,rod});
  // Button on the operator's touchscreen. The simulated cap visibly travels
  // into its surround for the actual command, including Jo's gesture.
  group('fpsAmenerBezel');
  box(-2.323,1.567,.87,.155,.091,.012,'263e42');
  group('fpsStopCap');
  cyl([-2.53,1.40,.85],[-2.53,1.40,.90],.045,'343d43',12);
  group('fpsAmenerCap');
  box(-2.323,1.567,.879,.137,.076,.010,'5fba98');
  const x=-2.323,y=1.567,z=.886;
  face([[x-.019,y-.023,z],[x+.022,y,z],[x-.019,y+.023,z]],'f1f3ce');
}

export function updateFpsRoom(parts,state,view={}){
  const get=id=>parts instanceof Map?parts.get(id):parts[id];
  const open=!!view.cabinetOpen,door=get('fpsServiceDoor'),cap=get('fpsAmenerCap'),bezel=get('fpsAmenerBezel');
  const stop=get('fpsStopCap');if(stop)stop.visible=!open;
  const panel=get('fpsProbePanel');
  if(panel)panel.visible=open&&!!view.trainingPanel;
  updateInterventionEquipment(get,open,!!view.trainingPanel);
  if(door){
    door.visible=open;
    door.shift=[-2.752,1.205,.804];
    const angle=-1.52,c=Math.cos(angle),s=Math.sin(angle);
    door.matrix=[c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];
  }
  if(cap){
    const push=Math.max(0,Math.min(1,view.buttonDepth??(view.feedPressed?1:0)));
    cap.visible=!open;cap.shift=[0,0,-.015*push];cap.glow=(state?.power&&!open) ? .08 : 0;
  }
  if(bezel)bezel.visible=!open;
}

export function workshopWindows(box,staticSurface){
  let windowId=0;
  return function windows(x,y,z,w,h,panes,yaw){
    const C=Math.cos(yaw),S=Math.sin(yaw);
    function piece(u,v,d,a,b,t,color,shine=.09){
      box(x+u*C+d*S,y+v,z-u*S+d*C,
        Math.abs(C)*a+Math.abs(S)*t,b,Math.abs(S)*a+Math.abs(C)*t,color,shine);
    }
    const id=++windowId;
    staticSurface('fpsWindowReveal'+id);
    piece(0,0,.002,w+.14,h+.14,.12,'b8bca9');
    const glass=staticSurface('fpsWindowGlass'+id);
    glass.daylight={center:[x,y,z],width:w,height:h,panes,normal:[S,0,C]};glass.glow=.22;
    piece(0,0,.07,w,h,.025,'b2d8d1');
    piece(0,.27*h,.092,w-.024,.45*h,.01,'bddee0');
    piece(0,-.306*h,.091,w-.024,.384*h,.012,'a4c5ac');
    for(let i=0;i<panes*4;i++){
      const step=(w-.08)/(panes*4);
      const height=(.05+.14*(.5+.5*Math.sin(i*1.72)))*h;
      piece(-w/2+.04+(i+.5)*step,-.5*h+height/2,.100,step+.003,height,.012,i%3?'86a89a':'91b09b',.012);
    }
    staticSurface('fpsWindowFrame'+id);
    for(const side of [-1,1]){
      piece(side*(w*.5-.027),0,.136,.057,h+.037,.085,'c9cec0');
      piece(0,side*(h*.5-.027),.136,w,.055,.085,'d3d5c4');
    }
    for(let j=1;j<panes;j++){
      const px=-w/2+w*j/panes;
      piece(px,0,.148,.046,h,.1,'748e85');piece(px+.011,0,.206,.014,h,.012,'dae1c9');
    }
    piece(0,-h*.225,.135,w,.036,.076,'7e978b');
    piece(0,-h*.5-.068,.191,w+.17,.075,.34,'ced1bc');
  }
}
