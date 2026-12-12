import {siteAction} from './ac60-site-assets.js';
import {vatPress} from './ac60-vat-action.js';
import {siteTargets,siteFittings,siteSigns,syncSite} from './ac60-site-fittings.js';
import {annex,storeGeometry} from './ac60-stores.js';
import {lessonDisplay} from './ac60-lesson-console.js';
import {buildHands,firstPerson} from './ac60-hands.js';
import {lockModel,rounded} from './ac60-tool-models.js';
import {outfitDepot,depotSigns} from './ac60-depot.js';
import {grip} from './ac60-gestures.js';
import {cartMesh,mountCart,planWalk} from './ac60-cart.js';
import {mountedLoom,channels} from './ac60-loom.js';
import {createHardwareCamera,hardwareLayout,cabinetMount} from './ac60-hardware-camera.js';
import {driveMechanisms,hinge,mushroom,onDoor,localPoint,lockSlide,rotaryMotion,slide} from './ac60-mechanisms.js';
import {blendCamera} from './ac60-camera.js';
import {mountHallControls} from './ac60-contact-hall.js';
import {mountPulpit,consoleDistance} from './ac60-pulpit.js';
import {pupitreCamera} from './ac60-fps-room.js';
import {createFpsRenderer} from './ac60-fps-renderer.js';
import {createFpsControls,walkFps,behindSolid} from './ac60-fps-controls.js';
import {applyAc60Pose} from './ac60-machine.js';
import {buildCast,createCrew,breakPose,team,coffeeVisit,breakCounter} from './ac60-crew.js';
import {animateFpsJo,mountJoBubble,JO} from './ac60-fps-jo.js';
import {cabinetParts} from './ac60-inspect.js';
import {machineName,equipment} from './ac60-factory.js';

import {workshopWindows} from './ac60-fps-room.js';
import {cabinetLocations,hardwareShape,device} from './ac60-hardware.js';
export const bay=id=>({x:(id%2?-4:4),z:-5.5*Math.floor((id-1)/2)});
export const exitPoint=[0,1.35,6.85];
const offset=(p,b)=>[p[0]+b.x,p[1],p[2]+b.z];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const serviceObjects={
  cabinet:[-2.27,1.84,.85,'Examiner la platine électrique'],air:[.77,1.60,1.03,'Distribution pneumatique'],
  field:[1.65,.78,1.04,'Inspecter le convoyeur et les capteurs'],s8:[-2.53,1.04,.87,'S8 · Hydraulique / Électrique / Pneumatique'],
  plate:[-2.29,1.94,.83,'Plaque AC60'],stop:[-2.304,1.04,.91,'Arrêt normal'],s4:[-2.503,1.212,.943,'S4 · arrêt d’urgence'],s6:[2.7,1.32,1.09,'S6 · arrêt d’urgence'],s7:[-1.58,1.35,1.09,'S7 · arrêt d’urgence'],door:[-1.916,1.21,.93,'Poignée de l’armoire'],
  ...siteTargets,q1:[-2.08,1.22,.9,'Q1 · sectionneur'],
  valve:[.55,1.15,1.07,'0V11 · vanne d’isolement'],vent:[.82,1.02,1.07,'Échappement'],gauge:[.77,1.38,1.07,'Manomètre aval'],
  vat:[-2.553,1.52,.724,'Poser les pointes sur les bornes'],reset:[-2.304,1.22,.9,'S5 · réarmement'],
  protection:[-2.65,1.952,.86,'Reprendre la protection'],test:[-2.345,1.57,.9,'Écran · détail du pupitre'],cycle:[-2.404,1.505,.868,'Départ cycle']
};
const deviceMap={'feed-wire':'U3','eject-wire':'U3','up-wire':'X2','down-wire':'X2','up-supply-wire':'X2','down-supply-wire':'X2','up-coil':'KM3','down-coil':'KM4','up-interlock':'KM4','down-interlock':'KM3','q2-fuse':'Q2','q4-fuse':'Q4'};
const outside={'s4-contact':[-2.5,1.22,.91],'s6-contact':[2.7,1.32,1.01],'s7-contact':[-1.58,1.35,1.01],'up-limit':[-.18,2.50,1.01],'down-limit':[-.18,1.09,1.01],'extend-coil':[.32,.82,1.04],'retract-coil':[.58,.82,1.04]};
export function componentPosition(id){return outside[id]||cabinetLocations.get(deviceMap[id]);}
export function operatorPoint(m,atPost=false){
  if(m.meetingPoint)return m.meetingPoint;
  // Keep the cabinet clear from the service aisle.
  // The operator steps back to the console only for the demonstration.
  const stance=[-3.48,0,1.42];
  const reach=m.gesture||0;
  stance[0]+=reach*(JO.position[0]-stance[0]);
  const b=bay(m.id),start=offset(stance,b),queue=[4.81,0,4.02];
  if(atPost)return start;
  const visit=coffeeVisit(m);
  if(visit)return visit.point;
  const path=[start,[start[0],0,b.z+2.25],[0,0,b.z+2.25],[0,0,2.4],[queue[0],0,2.4],queue];
  const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[2]-path[i][2]));
  let d=m.coffee/.74*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){if(d<=lengths[i]&&lengths[i])return path[i].map((n,j)=>n+(path[i+1][j]-n)*d/lengths[i]);d-=lengths[i];}
  return queue;
}
function workshop(g,depth){
  g.group('fpsFloor');g.box(0,-.09,(7-depth)/2,17,.18,depth+7,'80909a');
  g.group('fpsWalls');g.box(0,2.7,-depth,17,5.4,.16,'c5b7a3');storeGeometry(g);
  for(const x of [-8.45,8.45]){g.box(x,2.7,(7-depth)/2,.12,5.4,depth+7,'dfbb92');
    for(let z=4;z>-depth;z-=5.5){g.box(x*.992,3.45,z,.04,1.35,3.85,'87cff1');
      g.box(x*.98,2.7,z-2.3,.19,5.4,.20,'465a5d');g.box(0,5.29,z-2.3,16.9,.18,.2,'55686a');}}
  const window=workshopWindows(g.box,name=>Object.assign(g.group('hall:'+name),{castsShadow:false}));
  window(-3.6,3.55,-depth+.10,5.45,1.56,5,0);
  window(3.2,3.55,-depth+.10,5.45,1.56,5,0);
  window(-8.37,3.4,.15,4.14,1.41,4,Math.PI/2);
  g.group('hallWindows').castsShadow=false;
  for(const x of [-7,-4,-1,2,5,7]){
    g.box(x,1,-depth+.095,2.95,1.95,.11,'196279');
    g.box(x,2.01,-depth+.11,2.96,.07,.15,'e97432');
  }
  g.box(3.3,1.27,-depth+.18,3.6,2.52,.24,'556b69');
  for(let i=0;i<17;i++)g.box(3.3,.105+i*.14,-depth+.327,3.33,.117,.05,'9aa9a2');
  for(const x of [1.32,5.28]){
    g.cyl([x,.05,-depth+.62],[x,.73,-depth+.62],.075,'ddb74d');
    g.cyl([x,.43,-depth+.62],[x,.54,-depth+.62],.078,'393f3e');
  }
  for(const [dy,col] of [[0,'b18761'],[.15,'718b81']])g.rod([-8.1,4.45+dy,-depth+.15],[8.1,4.45+dy,-depth+.15],.046,col);
  for(const x of [-5.8,-5.18,-4.56]){g.box(x,.93,-depth+.35,.59,1.86,.45,'265167');g.box(x,1.0,-depth+.585,.53,1.65,.025,'387287');
    g.box(x+.17,1.0,-depth+.615,.035,.15,.035,'293b39');for(let i=0;i<4;i++)g.box(x,1.58+i*.044,-depth+.604,.28,.013,.01,'425950');}

  for(const side of [-1,1]){
    const x=side*8.34;
    for(let z=4;z>-depth;z-=5.5){
      for(const y of [2.77,3.43,4.12])g.box(x,y,z,.10,.055,3.93,'e4e6d5');
      for(const dz of [-1.94,-.98,0,.98,1.94])g.box(x,3.45,z+dz,.10,1.39,.046,'e6e9dc');
      g.box(x,1.03,z,.13,1.9,5.46,'216578');g.box(x,2.01,z,.14,.075,5.48,'f96c2d');
      g.box(x,2.71,z,.30,.065,4.04,'718580');
    }
  }
  g.group('hallFit').castsShadow=false;g.box(0,5.45,(7-depth)/2,17,.14,depth+7,'465968');
  for(let z=4;z>-depth;z-=5.5){
    for(const x of [-4,4]){
      g.box(x,4.96,z,2.1,.105,.26,'4d625f');g.box(x,4.899,z,1.93,.035,.20,'fff4ce');
      g.box(x,5.17,z,.042,.43,.042,'586563');
    }
    for(let x=-7.6;x<8;x+=1.9)g.rod([x,4.87,z-2.3],[x+.95,5.25,z-2.3],.025,'70827e');
    g.box(0,4.84,z-2.3,16.9,.070,.105,'647773');
  }
  for(let z=5;z>-depth;z-=2.75)g.box(0,.004,z,16.75,.004,.014,'576471');
  for(const x of [-6,-2,2,6])g.box(x,.005,(7-depth)/2,.016,.005,depth+7,'576471');
  for(const x of [-.65,.65])g.box(x,.01,(4-depth)/2,.055,.014,depth+4,'ffb91e');
  for(let z=3;z>-depth;z-=2)g.box(0,.013,z,.07,.015,.6,'f6ecb3');
  g.box(0,1.18,6.89,1.4,2.36,.09,'316856');g.box(.46,1.04,6.81,.32,.05,.06,'d3dad4');
  g.box(4,.86,4.97,.83,1.72,.72,'354448');g.box(4,1.36,4.59,.55,.3,.04,'9abbbb');g.box(4,.86,4.58,.46,.32,.04,'192d32');g.box(4,.71,4.53,.43,.031,.2,'84929c');
  for(let i=0;i<8;i++)g.box(3.83+i*.048,.731,4.52,.012,.008,.153,'293841');
  breakCounter(g);
  g.group('hall:pour');
  g.cyl([4,.958,4.49],[4,.875,4.49],.005,'6c3823',8);
  g.group('hall:spout');
  g.cyl([4,1.06,4.49],[4,.96,4.49],.032,'afbcc3',12);
  for(const d of [-1,1])g.box(4+.374*d,.92,4.583,.048,1.58,.052,'cd6e38');
  for(let i=0;i<4;i++){
    g.cyl([3.805+i*.13,1.126,4.57],[3.805+i*.13,1.126,4.545],.039,i?'9dafb4':'f8ac3f',14);
    g.box(3.805+i*.13,1.388,4.557,.111,.184,.023,'445e64');
    g.box(3.805+i*.13,1.353,4.535,.078,.055,.021,'eae2c8');
  }
}
const servicePins={screwA:[-.085,.07,.07],leadA:[-.085,.15,.06],screwB:[.085,-.068,.07],leadB:[.085,-.15,.06],piece:[0,0,.065],bin:[-.17,-.12,.06],spare:[.17,.12,.06],other:[.17,.035,.06]};
function distantModel(g){
  g.group('farFrame');g.box(.55,.78,0,4.6,.24,1.58,'7b8b8e');
  for(const x of [-1.76,.2,2.77])for(const z of [-.82,.82])g.box(x,x>.5?.52:1.55,z,.10,x>.5?1:3.1,.1,'a2adae');
  for(const z of [-.82,.82]){g.box(-.78,2.98,z,2.05,.14,.11,'a2adae');g.box(-.78,2.42,z,1.87,.09,.07,'e5b533');g.box(-.78,1.30,z,1.87,.09,.07,'e5b533');}
  for(let i=0;i<11;i++)g.box(-1.5+i*.38,.95,0,.1,.085,1.52,'c4ccca');
  g.box(-2.28,1.12,.36,.95,1.55,.72,'b4c3c0');g.box(-2.28,1.54,.742,.59,.32,.035,'364f54');
  g.group('farLoad');for(let j=0;j<3;j++)g.box(-.78,1.13+j*.22,0,1.18,.13,1.05,'b39160');
  g.group('farJo');g.box(0,1.02,0,.44,.55,.28,'478785');
  g.cyl([0,1.31,0],[0,1.60,0],.16,'d79a72',10);
  g.cyl([0,1.59,0],[0,1.71,0],.19,'e9a845',12);
  for(const x of [-.135,.135]){
    g.box(x,.46,0,.18,.70,.21,'344d59');g.box(x,.115,.035,.21,.17,.31,'4b3b32');
    g.cyl([x*1.65,1.24,0],[x*2.15,.85,.025],.075,'437f7e',8);
    g.cyl([x*2.15,.85,.025],[x*2.12,.73,.11],.069,'d79a72',8);
  }
  g.box(0,1.06,.15,.41,.057,.018,'f0d384');
  g.group('farLamp');g.box(-2.28,1.82,.76,.12,.07,.04,'f2d66d');
}
function servicePart(g){
  for(const [name,[x,y,z]] of Object.entries(servicePins)){
    if(name==='piece'||name==='spare'){
      for(const type of ['fuse','coil','contact','wire']){
        g.group('detail:'+name+':'+type);
        const size=name==='piece'?1:.45;
        if(type==='fuse'){
          const tube=(lo,hi,r,col)=>g.cyl([x+lo*size,y,z],[x+hi*size,y,z],r*size,col,16);
          tube(-.068,.068,.025,'e5e2ce');tube(-.084,-.053,.028,'9aaeb0');tube(.053,.084,.028,'9aaeb0');
          g.box(x,y,z+.024*size,.055*size,.011*size,.006*size,'717e71');
        }else if(type==='wire'){
          const pts=[[-.078,-.042],[0,-.055],[.043,.031],[.078,.047]];
          for(let i=1;i<pts.length;i++)g.rod([x+pts[i-1][0]*size,y+pts[i-1][1]*size,z],[x+pts[i][0]*size,y+pts[i][1]*size,z],.007*size,'4381a2');
          for(const [a,b] of [pts[0],pts.at(-1)])g.box(x+a*size,y+b*size,z,.02*size,.014*size,.015*size,'c0b085');
        }else hardwareShape(g,device(type==='coil'?'KM3':'KA1'),x,y,z-.029*size,.21*size);
      }
      continue;
    }
    g.group('detail:'+name);
    if(name==='bin'){g.box(x,y-.04,z,.08,.008,.072,'394943');for(const dx of [-.04,.04])g.box(x+dx,y,z,.007,.08,.072,'7b7460');g.box(x,y,z-.034,.08,.08,.007,'586159');g.box(x,y-.015,z+.034,.08,.05,.007,'8e866c');}
    else if(name==='other'){g.box(x,y,z,.064,.061,.041,'788da0');g.box(x,y+.01,z+.022,.036,.012,.006,'f3e7c7');}
    else if(name.startsWith('screw')){
      g.cyl([x,y,.039],[x,y,z],.024,'a8b5b3',14);g.box(x,y,z+.004,.036,.005,.006,'364744');
    }else if(name.startsWith('lead')){
      g.rod([x,y*.55,z],[x,y,z],.012,name==='leadA'?'354751':'648bac');g.box(x,y*.60,z,.021,.036,.021,'d7bc88');
    }else{g.box(0,0,.024,.22,.21,.045,'d6d8c6');g.box(0,0,z,.1,.085,.044,'385153');}
  }
}
const cabinetLayout=hardwareLayout('cabinet',serviceObjects,outside);
const cabinetWays=channels(cabinetLayout);
function fittings(g){
  mountedLoom(g,cabinetLayout,[cabinetMount.x,cabinetMount.y,cabinetMount.z],cabinetMount.scale);
  g.group('kitCabinet');
  for(const [id,[x,y,z]] of cabinetLocations)if(!['KM3','KM4','Q2'].includes(id))hardwareShape(g,device(id),x,y,z-.048,.134,id==='Q6');
  const [qx,qy,qz]=cabinetLocations.get('Q6');
  g.group('kitBreaker');g.box(qx,qy+.006,qz-.015,.084,.013,.012,'244f73');
  g.group('kitSlot');lockSlide(g,qx+.0335,qy-.0188,qz-.014,.134);
  g.group('kitBreakerLock');lockModel(g,qx+.0335,qy-.032,qz-.01,.162);
  for(const id of ['Q2','KM3','KM4']){g.group('kit'+id);const [x,y,z]=cabinetLocations.get(id);hardwareShape(g,device(id),x,y,z-.048,.134);}
  g.group('kitAir');hardwareShape(g,device('0Z10'),.75,1.55,1.0,.38);
  g.box(.75,1.53,.91,.46,.39,.09,'70827d');

  for(const id of ['s6','s7']){
    const [x,y,z]=serviceObjects[id];g.group('kit'+id);
    g.box(x,y-.16,z-.107,.067,.35,.056,'758892');
    g.box(x,y-.305,z-.107,.093,.041,.086,'465664');
    rounded(g,x,y,z-.077,.192,.192,.09,.019,'f4b52e');
    g.cyl([x,y,z-.033],[x,y,z-.02],.079,'263748',24);
    g.cyl([x,y,z-.02],[x,y,z-.01],.056,'381e22',20);
    for(const i of [-1,1])for(const j of [-1,1])g.cyl([x+i*.078,y+j*.078,z-.036],[x+i*.078,y+j*.078,z-.028],.007,'8b774d',6);
    g.group('kitCap'+id[1]);mushroom(g,x,y,z-.005);

  }
  g.group('kitTag');g.box(-2.65,1.952,.86,.206,.139,.014,'ebae3c');
  for(const x of [-2.71,-2.65,-2.59])g.box(x,1.952,.869,.029,.116,.008,'303a44');
  g.group('kitStop');g.cyl([-2.304,1.04,.85],[-2.304,1.04,.886],.045,'222d32',24);
  g.cyl([-2.304,1.04,.886],[-2.304,1.04,.894],.036,'43505c',20);
  g.box(-2.304,1.04,.895,.023,.023,.003,'e1e4dc');
  g.group('kitClosed');
  // A pair of hinges, the bezel, button collars and engraved indicator marks.
  for(const [x,y,r] of [[-2.304,1.04,.045],[-2.304,1.212,.055],[-2.503,1.212,.079]]){
    g.cyl([x,y,.846],[x,y,.852],r+.012,'b7c5c6',22);
    g.cyl([x,y,.852],[x,y,.854],r+.006,'203340',22);
    const labelX=y===1.04?x+.108:x,labelY=y===1.04?y:y+r+.05;
    rounded(g,labelX,labelY,.863,.099,.031,.009,.006,'f5eddb');
    for(const d of [-1,1])g.cyl([labelX+.044*d,labelY,.867],[labelX+.044*d,labelY,.87],.002,'6a747a',6);
  }


  for(const x of [-2.665,-1.938])for(const y of [1.459,1.814])
    g.cyl([x,y,.87],[x,y,.882],.009,'627584',8);
  rounded(g,-1.916,1.211,.863,.06,.237,.018,.012,'28343f');
  for(const y of [1.123,1.299])g.rod([-1.916,y,.86],[-1.916,y,.931],.016,'87949e');
  g.cyl([-1.916,1.12,.93],[-1.916,1.301,.93],.019,'354651',14);
  g.group('kitLug');lockSlide(g,-2.08,1.093,.866);
  g.group('kitTerminals');
  g.box(-2.28,.557,.57,.329,.024,.021,'5a6e71');
  g.group('kitFixed');
  for(let i=0;i<33;i++){
    const a=-2+i*.125;
    g.rod([.77+(i%4?.086:.072)*Math.sin(a),1.38+(i%4?.086:.072)*Math.cos(a),1.094],[.77+.096*Math.sin(a),1.38+.096*Math.cos(a),1.094],.003,'394649');
  }
  rounded(g,.68,1.11,.94,.52,.78,.13,.024,'546a70');
  for(const x of [.459,.906])for(const y of [.769,1.459])
    g.cyl([x,y,.995],[x,y,1.013],.013,'bccbc8',6);
  for(const i of [-1,1]){
    const a=.55+i*.114;
    g.cyl([a,1.13,1.03],[a+i*.043,1.13,1.03],.043,'d5af60',6);
    g.cyl([a+i*.043,1.13,1.03],[a+i*.066,1.13,1.03],.032,'232f37',14);
  }
  g.cyl([.77,1.38,1.016],[.77,1.38,1.082],.121,'253540',28);
  g.cyl([.77,1.38,1.08],[.77,1.38,1.089],.116,'b4bfbb',28);
  g.cyl([.77,1.38,1.093],[.77,1.38,1.106],.014,'132f40',12);
  for(let i=0;i<6;i++)g.cyl([.81,1.01,1.09+i*.006],[.81,1.01,1.095+i*.006],.032-i*.001,i%2?'c99752':'715939',14);
  g.box(-.75,.9,1.0,.38,.07,.15,'69746c');
  g.cyl([.55,1.03,1.0],[.55,1.03,1.10],.032,'656e6e',12);
  g.cyl([.55,1.03,1.10],[.55,1.03,1.104],.014,'24383a',10);
  g.box(.55,1.13,1.03,.22,.11,.08,'b49b48');g.box(.81,1.01,1.05,.10,.08,.08,'b68555');
  g.cyl([.77,1.38,1.0],[.77,1.38,1.09],.107,'e7e5cd',18);
  for(const [id,p] of Object.entries(outside)){if(['s4-contact','s6-contact','s7-contact'].includes(id))continue;
    g.box(...p,.13,.11,.06,id.startsWith('s')?'bd4535':'607d84');}
  g.group('kitValve');g.box(.55,1.18,1.085,.18,.04,.05,'df5846');
  g.group('kitValveShut');g.box(.55,1.18,1.085,.04,.18,.05,'df5846');
  g.group('kitGauge');g.rod([.77,1.38,1.10],[.833,1.421,1.10],.009,'2e3738');
  g.group('kitGaugeZero');g.rod([.77,1.38,1.10],[.702,1.349,1.10],.009,'2e3738');
  siteFittings(g);
  for(const [id,x,y,z] of [['Q1',-2.08,1.07,.91],['Air',.55,1.03,1.10]]){
    g.group('kitLock'+id);lockModel(g,x,y,z,.95);
  }
}
export function createHall(host,factory,{saved,onUse,onPose,onTool,report}){
  const canvas=host.querySelector('canvas'),stick=host.querySelector('.v2-stick'),layer=host.querySelector('.v2-picks');
  const training=factory.shift.scenario==='induction';
  const machines=factory.machines,depth=5.5*Math.floor((machines.length-1)/2)+3.3;
  const world={spawn:{x:0,y:1.55,z:4.15,yaw:-.32,pitch:-.09},bounds:[-8.3,8.3,-depth+.1,6.85],targets:[],solids:[]};
  const signs=[...depotSigns(depth),{p:[0,2.64,6.81],yaw:Math.PI,width:1.35,height:.34,text:'SORTIE',bg:'#267057',fg:'#ffffff'},{p:[4,1.98,4.57],yaw:Math.PI,width:1.2,height:.25,text:'PAUSE CAFÉ'}];
  const groups=[],levels=new Map(),doorAngles=new Map(),mechanisms=machines.map(()=>({})),interior=['cabinetCutaway',...cabinetParts.map(c=>'cabinet:'+c.id)];
  const target=(key,p,label,m,r=.14,range=2.35)=>{
    const t={key,p,label,m,r,range,id:(m?.id||0)+'-'+key};world.targets.push(t);return t;
  };
  target('exit',exitPoint,'Sortie · terminer le quart',null,.65,2.65);
  for(const m of machines){
    const b=bay(m.id);world.solids.push({box:[b.x-2.80,b.x+2.88,0,2.9,b.z-.91,b.z+.74]});
    siteSigns(signs,b,m.id);
    signs.push({p:offset([-.79,3.23,.86],b),width:1.6,height:.38,text:machineName(m.id),sub:m.operator,kind:'machine'});
    for(const [key,[x,y,z,label]] of Object.entries(serviceObjects))target(key,offset([x,y,z],b),label,m,key==='plate'?.19:key==='cycle'?.075:.115);
    for(const [x,y,text] of [[-2.196,1.04,'ARRÊT'],[-2.304,1.317,'S5'],[-2.503,1.341,'S4'],[-2.08,1.318,'Q1']]){
      signs.push({p:offset([x,y,.869],b),width:.096,height:.03,text,visibleGroup:'front'+m.id});
    }
    const pos=operatorPoint(m);target('operator',[pos[0],1.53,pos[2]],m.operator,m,.32,2.8);
    const seen=new Set();
    for(const part of equipment){
      const label=deviceMap[part.id]||part.name, key='part/'+label;
      if(seen.has(key))continue;seen.add(key);target(key,offset(componentPosition(part.id),b),label,m,.075,2.1);
    }
  }
  const space=training?{box:[],occludes:false}:null;
  function actorSpace(){
    if(!space)return;
    const [x,,z]=operatorPoint(machines[0]);
    space.box=[x-.22,x+.22,0,1.87,z-.18,z+.18];
  }
  if(space){actorSpace();world.solids.push(space);}
  const store=annex(world,signs,target,factory.inventory);
  const cart=mountCart(factory.inventory,target,world);
  let dial=null,shot=null,turning=null,workView=null,lastEye=null,returnFlight=null,sceneTime=0,lastPaint=0;
  const hands=firstPerson(host,factory.inventory);
  const crew=createCrew(host,world,training);
  const displays=machines.map(m=>lessonDisplay(signs,bay(m.id),'hmi-'+m.id+'-'));
  const renderer=createFpsRenderer(canvas,{signs,quality:()=>factory.shift.quality||'auto',buildWorld(g){workshop(g,depth);outfitDepot(g,depth);buildHands(g);cartMesh(g);fittings(g);servicePart(g);distantModel(g);buildCast(g,machines.map(m=>m.operator),training);},
    populate(parts,byName){
      for(const display of displays)Object.assign(byName,display.frames);
      const actors=parts.filter(p=>p.name.startsWith('crew:'));
      crew.add(actors);
      const fixed=parts.filter(p=>p.viewModel||p.name.startsWith('cart:')||p.name.startsWith('hall:')||['fpsWalls','fpsFloor','hallFit','hallWindows'].includes(p.name)),model=parts.filter(p=>!fixed.includes(p)&&!p.name.startsWith('crew:'));
      hands.register(fixed);cart.populate(fixed);parts.length=0;parts.push(...fixed);
      parts.push(...actors);
      for(const m of machines){
        const group={};
        for(const actor of actors)if(actor.name.startsWith('crew:'+m.operator+':'))group[actor.name.split(':')[2]]=actor;
        for(const p of model){const clone={...p,shift:[0,0,0],caster:p.caster&&!p.name.startsWith('detail:')};if(['joBody','joHelmet','farJo'].includes(p.name))clone.tint=[[1,1,1],[.52,.88,1],[1,.65,.76]][(m.id-1)%3];
          group[p.name]=clone;parts.push(clone);}
        byName['front'+m.id]=group.kitTerminals.front={visible:true};
        byName['paper'+m.id]=group.kitPaper;
        groups.push(group);
      }
    },
    animate(_,frame,camera,state,cam){
      store.draw(_,frame.t);
      _['hall:secondPour'].visible=machines.some(m=>m.coffee>=.768&&m.coffee<.803);
      _['hall:pour'].visible=frame.t%24>23.65||frame.t%24<.17;
      crew.animate(frame,camera,!!(suspended||bubble.visible||demonstration||!choices.hidden||factory.inventory.kit.gesture),
        machines.filter(m=>m.coffee>=.999).map(m=>({operator:m.operator,coffee:m.coffee,point:operatorPoint(m)})));
      const visible=canvas.dataset.renderer==='webgl'&&(training?
        ['meet','walk','report','rotate','reset','start'].includes(host.closest('[data-step]')?.dataset.step):
        !!(!suspended||factory.inventory.kit.gesture||host.querySelector('[data-hardware]')));
      host.classList.toggle('has-grips',visible);
      hands.draw(cam,frame,camera,visible,cart.attached,dial);
      cart.animate();
      for(const [i,m] of machines.entries()){
        const g=groups[i],b=bay(m.id),s=m.safety.state,open=m.door,op=operatorPoint(m);
        const dist=Math.hypot(camera.x-b.x,camera.z-b.z);
        const previous=levels.get(m.id)||{};
        const projectedScale=clamp(canvas.clientHeight/650,.88,1.25);
        const near=dist<(previous.near?8.6:7.7)*projectedScale||inspected?.m===m||focus?.machine===m;
        const actorDistance=Math.hypot(camera.x-op[0],camera.z-op[2]);
        const actorNear=actorDistance<(previous.actorNear?8:7.1)*projectedScale;
        levels.set(m.id,{near,actorNear});
        const behind=(x,z)=>Math.sin(camera.yaw)*(x-camera.x)-Math.cos(camera.yaw)*(z-camera.z);
        const seeFrame=behind(b.x,b.z)>-3.5,seeActor=behind(op[0],op[2])>-.55;
        if(near&&seeFrame){
          applyAc60Pose(g,m.sim.state,false);
          displays[i].draw(m.sim.state,!focus&&g.screen.visible&&!open&&(doorAngles.get(m.id)||0)===0);
          const detent=m.sim.state.driveSelector;
          const lever=g['kitS8-'+detent];
          lever.matrix=null;
          if(training&&dial!==null){
            const angle=(dial-({air:-48,electric:0,hydraulic:48})[detent])*Math.PI/180;
            const c=Math.cos(angle),sn=Math.sin(angle),x=-2.53,y=1.04;
            lever.matrix=[c,-sn,0,0,sn,c,0,0,0,0,1,0,x-c*x-sn*y,y+sn*x-c*y,0,1];
          }
          g.resetCap.shift=[0,0,m.sim.state.heldControls.includes('reset')?-.026:0];
        }
        for(const n of interior)g[n].visible=open&&n==='cabinetCutaway';
        g.kitCabinet.visible=open;g.kitQ2.visible=open&&(m.sim.state.q2?.mounted??true);for(const id of ['KM3','KM4'])g['kit'+id].visible=open&&(m.sim.state.reverser?.[id].mounted??true);g.kitAir.visible=true;
        for(const [key,guard] of [['s6','S6'],['s7','S7']]){
          g['kit'+key].visible=true;g['kit'+key].shift=[0,0,0];
        }
        if(workView?.machine===m&&workView.zone==='cabinet'){
          g.kitCabinet.visible=g.kitQ2.visible=g.kitKM3.visible=g.kitKM4.visible=false;
        }
        if(workView?.machine===m&&workView.zone==='air')g.kitAir.visible=false;
        g.kitTag.visible=factory.inventory.kit.items.some(o=>o.kind==='gear'&&(o.place==='porté'&&o.station===m.id||o.place==='poste/'+m.id+'/protection/'+o.id));
        const swing=doorAngles.get(m.id)??Number(open);
        const progress=swing+clamp(Number(open)-swing,-frame.dt*2.35,frame.dt*2.35);
        doorAngles.set(m.id,progress);
        g.kitTerminals.front.visible=progress===0;
        g.kitTerminals.visible=true;
        const showRack=(open||progress>0)&&!(workView?.machine===m&&workView.zone==='cabinet');
        g.kitLoom.visible=showRack;
        const breaker=m.sim.state.reverser;
        g.kitBreaker.visible=showRack;
        g.kitBreaker.matrix=breaker.open||breaker.tripped?slide(hinge(0),0,-.015,0):null;
        g.kitSlot.visible=showRack&&!!breaker.tab;
        g.kitBreakerLock.visible=showRack&&!!factory.inventory.mounted(m,'Q6');
        for(const [j] of cabinetWays.entries())g['kitLid'+j].visible=showRack&&!m.ducts[j];
        g.cabinetCutaway.visible=true;
        if(showRack){g.kitCabinet.visible=true;
          g.kitQ2.visible=m.sim.state.q2.mounted;
          for(const tag of ['KM3','KM4'])g['kit'+tag].visible=m.sim.state.reverser[tag].mounted;
        }
        g.pneumaticLiftOption.visible=g.hydraulicLiftOption.visible=false;
        g.kitValve.visible=!s.airIsolated;g.kitValveShut.visible=s.airIsolated;
        const job=factory.inventory.kit.gesture;
        syncSite(g,factory.inventory,m);
        driveMechanisms(g,m,mechanisms[i],frame.dt,progress,job?.station===m.id?job:null);
        const active=turning?.m===m?turning:job?.station===m.id&&job.kind==='rotate'?{air:job.key==='valve',a:job.angle,start:job.start}:null;
        rotaryMotion(g,m,mechanisms[i],frame.dt,active,progress);
        const visit=coffeeVisit(m);
        const stride=training&&m.sim.state.running&&op[0]>-6.86?Math.sin(frame.t*10):
          m.coffee>0&&m.coffee<1&&(!visit||visit.step>0)?Math.sin(frame.t*8):0;
        const chat=Number(crew.speaker()===m.operator||speaker===m&&bubble.visible);
        if(actorNear&&seeActor)animateFpsJo(g,{
          age:frame.t+i,...visit,sip:visit?breakPose(frame.t,i+3).sip*visit.step*(1-chat):0,chat,
          playerYaw:Math.atan2(camera.x-op[0],camera.z-op[2]),turn:m.gesture||0,reach:m.gesture||0,
          depth:m.gesture||0,shrug:(m.order?.remarks===1&&!visit) ? .65 : 0,
          wave:training?(shot?.wave??0):m.order&&!m.coffee?.2:0,happy:training?.54:0
        });

        for(const [name,p] of Object.entries(g)){
          if(name.startsWith('far')){
            p.visible=name==='farJo'?(!actorNear&&seeActor):(!near&&seeFrame);
            if(name==='farLamp')p.visible=p.visible&&m.sim.state.controlPowered;
            p.shift=name==='farJo'?[op[0],Math.abs(stride)*.04,op[2]]:[b.x,name==='farLoad'?m.sim.state.height*.55:0,b.z];continue;
          }
          if(name.startsWith('jo')){p.visible=actorNear&&seeActor&&(name!=='joCup'||!!visit);if(!p.visible)continue;}
          else if(!near||!seeFrame){p.visible=false;continue;}
          else if(!name.startsWith('detail:')&&!['screen','mushroom','resetCap','selector','switchOn','switchOff','cabinetShell','underSignal','exitSignal','pneumaticLiftOption','hydraulicLiftOption','movingPallet'].includes(name)&&!name.startsWith('stored')&&!name.startsWith('kit')&&!interior.includes(name))p.visible=true;
          if(name==='kitFixed')p.visible=true;
          if(name.startsWith('detail:')){
            const [item,type]=name.slice(7).split(':'),active=inspected?.m===m&&(!type||type===inspected.type);p.visible=active;
            if(active){
              const pt=inspected.p,k=m.order?.progress[inspected.id]||0;
              const loose=(item.endsWith('A')&&k>=2&&k<9)||(item.endsWith('B')&&k>=4&&k<11);
              p.shift=[pt[0]+(loose&&item.startsWith('lead')?.05:0),pt[1],pt[2]+.105];
              const fuse=inspected.type==='fuse';
              if(item==='piece'&&k>=(fuse?2:5)&&k<(fuse?5:8))p.visible=false;
              p.glow=k>=(fuse?5:8)&&item==='piece'?.16:0;
            }
          }else if(name.startsWith('jo'))p.shift=[op[0]-JO.position[0],Math.abs(stride)*.025,op[2]-JO.position[2]+(name==='joLegL'?stride*.12:name==='joLegR'?-stride*.12:0)];
          else{
            const delta=['platform','rollerMarks','movingPallet','dogNear','dogFar','mushroom','resetCap','kits6','kits7'].includes(name)||name.startsWith('stored')?p.shift:[0,0,0];
            p.shift=[b.x+delta[0],delta[1],b.z+delta[2]];
          }
        }
      }
    }
  });
  let paintedAction=null,unpainted=0;
  let route=[],look=null,suspended=false,aim=null,inspected=null,focus=null,speaker=null,hover=null,touched=null,guideTarget=null;
  const choices=document.createElement('div');choices.className='operator-options';choices.hidden=true;host.append(choices);
  let preferLook=!matchMedia('(pointer:coarse)').matches;
  function cursor(){controls.suspend();controls.resume({lock:false});}
  function dismiss(){
    const talking=!choices.hidden;
    choices.hidden=true;bubble.skip();speaker=null;
    if(talking&&!suspended&&preferLook)controls.resume();
  }
  const bubble=mountJoBubble(host,{onSkip:dismiss});
  let demonstration=null;
  function speak(m,text,actions=[]){
    if(actions.length&&controls.looking)cursor();
    speaker=m;bubble.say(text,'greeting',m.operator+' · '+team[m.operator].role);choices.replaceChildren();
    for(const [label,run] of actions){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=run;choices.append(button);
    }
    if(!actions.length&&!choices.hidden&&preferLook&&!suspended)controls.resume();
    choices.hidden=!actions.length;
  }
  function useTarget(t){
    if(training)return;
    if(t.bin||t.ground){hands.take(renderer.project(t.p));report(store.use(t));return;}
    if(t.cart){hands.take(renderer.project(t.p));report(cart.use(t,controls.pose));return;}
    if(cart.attached){cart.release();report('Servante stationnée.');return;}
    const action=siteAction(factory.inventory,t.m,t.key);
    if(action){
      if(action.ok){hands.take(renderer.project(t.p));factory.record(t.m,'matériel',action.message);}
      report(action.message);return;
    }
    if(['load','s4','s6','s7','door','stop','reset','vent'].includes(t.key))hands.take(renderer.project(t.p));
    onUse(t);
  }
  const controls=createFpsControls({surface:canvas,stick,stickKnob:stick.firstElementChild,world,onLookMode(mode){host.dataset.look=mode;hover=touched=null;},
    getSensitivity:()=>factory.shift.sensitivity||1,
    canCycle(slot){
      return factory.inventory.quick(slot).available;
    },
    toolCount:factory.inventory.kit.slots.length,getTool:()=>factory.inventory.kit.active,onTool,
    onDirect:()=>!route.length&&direct.aim(),onRelease:()=>direct.release(),onUse:t=>{if(!route.length)useTarget(t);},onAim:t=>aim=t,onPause(){
      if(!suspended){preferLook=false;controls.resume({lock:false});}
    }});
  if(training) setActive(false);else controls.resume({lock:preferLook});if(saved)controls.restore(saved);
  // Only actionable, reachable surfaces receive a projected pick marker.
  const markers=new Map();for(const t of world.targets){
    const button=document.createElement('button');button.type='button';button.className='v2-pick';button.title=t.label;button.setAttribute('aria-label',t.label);
    button.dataset.object=t.key;button.dataset.post=t.m?.id||0;button.hidden=true;button.textContent=({cycle:'▶',cabinet:'Platine 3D',s8:'S8',air:'Air',field:'Capteurs'})[t.key]||'•';
    if(t.cart)button.classList.add('cart-pick');
    if(t.key.startsWith('cart/drawer')){
      let travel=0;
      grip(button,{move(dx,dy){travel=dy;button.style.translate='0 '+clamp(dy,-54,54)+'px';},
        finish(){
          const open=factory.inventory.kit.cart.drawer;
          button.style.translate='';
          if((open?-travel:travel)>21)useTarget(t);
        },cancel(){travel=0;button.style.translate='';}});
    }
    if(t.key==='q1'||t.key==='valve'){
      const reset=()=>{turning=null;};
      grip(button,{move(dx,dy,e){
        const air=t.key==='valve',s=t.m.safety.state,expected=s.next;
        if((air?s.airLocked:s.electricLocked)||expected===(air?6:4))return;
        if(Math.hypot(dx,dy)<10)return;
        const start=(air?!s.airIsolated:t.m.sim.state.power)?90:0;
        turning={m:t.m,air,start,a:clamp(Math.atan2(dx,-dy)*180/Math.PI,0,90)};
      },finish(){
        if(turning&&Math.abs(turning.a-turning.start)>63){
          onUse({...t,committed:true});
        }
        reset();
      },cancel:reset});
    }
    button.onpointerenter=()=>hover=t;button.onpointerleave=()=>{if(hover===t)hover=null;};
    button.onclick=e=>{
      if(suspended||t.hidden||controls.looking)return;
      if(e.pointerType==='touch'&&!t.cart&&guideTarget!==t&&touched!==t&&!['s4','s6','s7','q1','valve','vat'].includes(t.key)){
        touched=t;return;
      }
      touched=null;useTarget(t);
    };layer.append(button);markers.set(t,button);
  }
  let hint=null,hintUntil=0;
  const direct=mountHallControls({host,layer,machines,inventory:factory.inventory,markers,onUse:useTarget,report});
  function highlight(id,key){hintUntil=performance.now()+5000;const next=world.targets.find(t=>t.key===key&&(t.m?.id||0)===id);if(next===hint)return;markers.get(hint)?.classList.remove("next-object");hint=next;markers.get(hint)?.classList.add("next-object");}
  function guide(id,object='door'){
    cart.release();
    const dest=id?bay(id):{x:0,z:4.25},p=controls.pose;
    const rows=Math.floor((machines.length-1)/2);
    const row=clamp(Math.round((2.25-p.z)/5.5),0,rows);
    const lane=p.z>3?p.z:2.25-5.5*row;
    guideTarget=world.targets.find(t=>(t.m?.id||0)===id&&t.key===(id?object:'exit'));
    const local=object==='plate'?[-2.385,1.495,.876]:object==='door'&&id&&!machines[id-1]?.door?[-2.385,1.245,.896]:id&&onDoor.has(object)&&machines[id-1]?.door?localPoint(hinge(1),serviceObjects[object]):serviceObjects[object]||serviceObjects.door;
    const person=object==='operator'?operatorPoint(machines[id-1],true):null;
    const end=object==='cart'?cart.approach(canvas.clientWidth<570).end:person?[person[0],Math.min(6.5,person[2]+1.35)]:id?[dest.x+local[0],dest.z+Math.max(object==='door'||object==='plate'?2.63:2.25,local[2]+1.12)]:[0,5.42];
    const waypoints=Math.abs(lane-end[1])<.15?[[p.x,lane],end]:[[p.x,lane],[0,lane],[0,end[1]],end];
    if(p.z>6.7){
      const x=p.x<0?-4.5:6.5;
      waypoints.splice(0,waypoints.length,[x,p.z],[x,5.9],[0,5.9],[0,end[1]],end);
    }
    route=planWalk(p,training?[end]:waypoints,world);
    look=object==='cart'?cart.approach(canvas.clientWidth<570).look:person?[person[0],1.53,person[2]]:id?offset(local,dest):exitPoint;
    setActive(true);
  }
  function visitStore(zone='store'){
    cart.release();
    if(zone!=='store'){
      const yard=zone==='yard',end=yard?[6.56,8.17]:[2.69,2.65];
      route=planWalk(controls.pose,yard?[[6.5,5.9],end]:[end],world);
      look=yard?[5.78,1.39,9.37]:[3.51,1.42,4.24];setActive(true);return;
    }
    const p=controls.pose,steps=p.z>7&&p.x<0?[]:p.z>7?[[6.5,p.z],[6.5,5.9]]:[[0,p.z],[0,5.9]];
    if(steps.length)steps.push([-4.5,5.9],[-4.5,8]);
    steps.push([-4.5,9.42]);
    route=planWalk(p,steps,world);look=[-4.5,1.22,10.88];setActive(true);
  }
  function drop(){
    const p=controls.pose,dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
    for(const d of [.88,.61,.36,.15]){
      const x=p.x+d*dx,z=p.z+d*dz;
      if(x<-8.21||x>8.21||z<world.bounds[2]+.1||z>11.46)continue;
      if(world.solids.some(({box:[a,b,,,c,e]})=>x>a-.12&&x<b+.12&&z>c-.12&&z<e+.12))continue;
      const item=factory.inventory.at('main');
      if(!factory.inventory.dropFuse(x,z))return false;
      item.ground.at=sceneTime;return true;
    }
    return false;
  }
  function setActive(active){
    suspended=!active;
    if(active)controls.resume({lock:preferLook});
    else{route=[];cart.release();dismiss();controls.suspend();}
  }
  function toggleCursor(){
    if(suspended)return;
    preferLook=!controls.looking;
    if(preferLook){dismiss();controls.resume();}else cursor();
  }
  function back(){
    if(cart.attached){cart.release();report('Servante stationnée.');return true;}
    if(bubble.visible||!choices.hidden){dismiss();return true;}
    if(route.length){route=[];guideTarget=null;return true;}
    if(touched){touched=null;return true;}
    return false;
  }
  function tick(dt,time,paint){
    sceneTime=time;actorSpace();
    // Input ticks can be faster than WebGL on a high-refresh monitor.
    // Include skipped frames in the elapsed time for speech and mechanisms.
    unpainted=Math.min(.25,unpainted+dt);
    const p=controls.pose;
    if(route.length&&!suspended){
      const cx=p.x,cz=p.z;
      const [x,z]=route[0],dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);
      if(len<.08){route.shift();if(!route.length){p.yaw=Math.atan2(look[0]-p.x,p.z-look[2]);p.pitch=clamp(Math.atan2(look[1]-p.y,Math.hypot(look[0]-p.x,look[2]-p.z)),look[1]===.66?-.63:-.22,.04);}}
      else{const step=Math.min(len,dt*3.1);walkFps(p,dx/len*step,dz/len*step,world);const yaw=Math.atan2(dx,-dz),diff=yaw-p.yaw;
        p.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*9));}
      if(len>=.08&&dt>0&&Math.hypot(p.x-cx,p.z-cz)<.00001){
        route=[];report('Passage occupé. Déplace la servante ou rappelle-la depuis le plan.');
      }
    }else{controls.update(dt);cart.follow(p);}
    cart.update(dt);store.update(controls.pose,touched||hover||aim);
    if(demonstration){
      const d=demonstration;d.age+=dt;
      d.machine.gesture=Math.max(0,Math.min(1,d.age/.65,(1.6-d.age)/.45));
      if(d.age>=.72 && !d.pressed){
        d.pressed=true;
        if(d.machine.coffee<.01)d.message=d.press();
      }
      if(d.age>=1.8){d.machine.gesture=0;demonstration=null;if(d.message)speak(d.machine,d.message);}
    }
    if(hint&&performance.now()>hintUntil){markers.get(hint)?.classList.remove('next-object');hint=null;}
    if(!paint)return;
    const eye=[p.x,p.y,p.z];
    for(const t of world.targets){
      if(training){t.hidden=true;continue;}
      if(t.cart||t.bin||t.ground){
        t.hidden=t.disabled||suspended||Math.hypot(t.p[0]-p.x,t.p[2]-p.z)>t.range||
          behindSolid(eye,t,Math.hypot(t.p[0]-p.x,t.p[1]-p.y,t.p[2]-p.z),world);
        continue;
      }
      if(onDoor.has(t.key)){
        t.p=offset(localPoint(hinge(doorAngles.get(t.m.id)??Number(t.m.door)),serviceObjects[t.key]),bay(t.m.id));
      }
      if(t.key==='operator'){const pos=operatorPoint(t.m);t.p=[pos[0],1.5,pos[2]];}
      const m=t.m,part=t.key.startsWith('part/'),inside=part&&Object.values(deviceMap).includes(t.key.slice(5));
      const near=Math.hypot(t.p[0]-p.x,t.p[2]-p.z)<=t.range;
      const emergencyContact=t.key.startsWith('part/Contact S')&&m.safety.state.stage!=='isolated';
      t.hidden=!!inspected||t.key==='cycle'&&(!m.sim.state.power||!m.sim.state.armed||m.sim.state.running)||t.key==='protection'&&!groups[m.id-1].kitTag.visible||!near||emergencyContact||(m&&t.key!=='operator'&&p.z<bay(m.id).z+.94)||(part&&(!m.order||!['service','isolated'].includes(m.safety.state.stage)||inside&&!m.door))||
        behindSolid(eye,t,Math.hypot(t.p[0]-p.x,t.p[1]-p.y,t.p[2]-p.z),world)||
        ((t.key==='vat'||t.key==='cabinet')&&!m.door)||(t.key==='s8'&&m.door)||(t.key==='reset'||t.key==='test'||t.key==='cycle'||t.key==='stop'||t.key==='q1')&&m.door;
    }
    let camera=inspected?{x:inspected.p[0],y:inspected.p[1]+.025,z:inspected.p[2]+.57,pitch:-.05,yaw:0}:p;
    if(focus){
      focus.pose.z=focus.b.z+consoleDistance(canvas);
      const progress=Math.min(1,(performance.now()-focus.start)/270);
      camera=blendCamera(focus.from,focus.frame?.(canvas)||focus.pose,progress);
      focus.surface.hidden=progress<1;
    }
    if(returnFlight&&!focus&&!inspected){
      const t=(performance.now()-returnFlight.start)/310;
      if(t<1)camera=blendCamera(returnFlight.pose,camera,t);
      else returnFlight=null;
    }
    const action=factory.inventory.kit.gesture;
    if(action&&!action.self&&action.kind!=='rotate'){
      const point=gesturePoint(action);
      const dx=point[0]-p.x,dz=p.z-point[2];
      const yaw=Math.atan2(dx,dz),pitch=Math.atan2(point[1]-p.y,Math.hypot(dx,dz));
      camera={...p,yaw,pitch:pitch-.12};
    }
    if(shot)camera=shot;
    lastEye={...camera};
    renderer.draw(camera,{}, {t:time,dt:unpainted,idle:suspended&&!inspected});
    unpainted=0;
    paintedAction=action;
    if(focus&&!focus.surface.hidden)focus.draw(point=>renderer.project(offset(point,focus.b)));
    if(inspected)for(const button of layer.querySelectorAll('[data-gesture]')){
      const local=servicePins[button.dataset.gesture],point=inspected.p.map((n,i)=>n+local[i]+(i===2?.107:0));
      const projected=renderer.project(point);button.style.left=projected.x+'px';button.style.top=projected.y+'px';
    }
    crew.show(renderer,camera);
    if(speaker&&bubble.visible){
      const [x,,z]=operatorPoint(speaker),anchor=[x,1.95,z],eye=[camera.x,camera.y,camera.z];
      const distance=Math.hypot(...anchor.map((v,i)=>v-eye[i])),projected=renderer.project(anchor);
      if(distance>5||!projected.visible||behindSolid(eye,{p:anchor,r:0},distance,world))bubble.skip();
      else {bubble.position(projected);bubble.tick(dt);
        if(!choices.hidden){const box=host.querySelector('.fps-jo-bubble');choices.style.left=box.style.left;choices.style.top=(box.offsetTop+box.offsetHeight+3)+'px';}
      }
    }
    if(!bubble.visible&&!choices.hidden)dismiss();
    direct.draw((m,p)=>renderer.project(offset(p,bay(m.id))),!suspended&&!training&&!route.length,controls.looking);
    for(const [t,el] of markers){
      const proj=t.hidden||suspended?null:renderer.project(t.p);
      if(t.ground||t.bin){
        el.ariaLabel=el.title=t.label;el.textContent=t.caption||t.bin||'↟';el.dataset.item=t.item||'';
      }
      if(t.cart){
        const caption=t.item?t.label:t.place?'+':t.key.endsWith('handle')?'↔':'≡';
        if(el.textContent!==caption){el.textContent=caption;el.title=el.ariaLabel=t.label;}
        if(el.dataset.item!==(t.item||''))el.dataset.item=t.item||'';
      }
      el.hidden=!proj?.visible;if(el.hidden)continue;
      el.style.left=proj.x+'px';el.style.top=proj.y+'px';el.classList.toggle('aimed',t===(touched||hover||aim));
    }
    const target=touched||hover||aim,display=host.querySelector('.v2-focus');
    const returning=guideTarget?.key==='operator'&&guideTarget.m.coffee>0;
    display.textContent=route.length?'Trajet en cours':
      returning&&!suspended?'Trajet de '+guideTarget.m.operator+' vers le pupitre…':
      !suspended&&choices.hidden&&factory.inventory.at('main')?.kind==='vat'?
        'Clic gauche · Autotest VAT'+(target&&!target.hidden?'   E · '+target.label:''):
      !suspended&&choices.hidden&&target&&!target.hidden?target.label+(controls.looking?' · Clic / E':''):'';
    onPose?.(p);
  }
  const cancel=e=>{
    if(e.button!==0||(training&&e.pointerType==='mouse'&&e.currentTarget===canvas))return;
    route=[];
    // Intercept before the camera can lock or actuate the part under the
    // reticle. The keyboard's E path remains the ordinary target action.
    if(!suspended&&e.currentTarget===canvas&&choices.hidden&&vatPress(factory.inventory.at('main')?.kind,e)){
      e.preventDefault();e.stopImmediatePropagation();
      onUse({key:'prover',self:true});return;
    }
    if(e.pointerType==='mouse'&&!suspended){preferLook=true;if(!choices.hidden){dismiss();e.stopImmediatePropagation();}}
  };canvas.addEventListener('pointerdown',cancel,true);stick.addEventListener('pointerdown',cancel,true);
  const manual=e=>{if(/^(Key[WAZQSD]|Arrow)/.test(e.code))route=[];};window.addEventListener('keydown',manual);
  function inspect(m,id,gesture){
    closeInspection();setActive(false);inspected={m,id,type:equipment.find(part=>part.id===id).type,p:offset(componentPosition(id),bay(m.id))};
    const labels={screwA:'Vis amont',leadA:'Conducteur amont',screwB:'Vis aval',leadB:'Conducteur aval',piece:'Corps de la pièce',bin:'Bac des pièces déposées',spare:'Rechange · '+equipment.find(e=>e.id===id).name,other:'Rechange incompatible'};
    for(const [key,label] of Object.entries(labels)){
      const button=document.createElement('button');button.type='button';button.className='v2-pick detail-pick';button.dataset.gesture=key;
      button.textContent='+';button.title=button.ariaLabel=label;button.onclick=()=>gesture(key);layer.append(button);
    }
  }
  function closeInspection(){
    if((inspected||focus)&&lastEye&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      returnFlight={pose:lastEye,start:performance.now()};
    inspected=null;focus?.draw.release?.();focus=null;layer.querySelectorAll('[data-gesture]').forEach(n=>n.remove());}
  const mountHardware=createHardwareCamera(renderer,{
    eye:()=>lastEye||controls.pose,
    draw(machine,zone,camera,state){
      workView={machine,zone};lastEye=camera;returnFlight=null;
      const now=performance.now(),dt=Math.min(.1,(now-lastPaint)/1000);lastPaint=now;
      renderer.draw(camera,state,{t:sceneTime,dt,idle:true});
    },
    leave(){
      workView=null;
      if(lastEye&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        returnFlight={pose:lastEye,start:performance.now()};
    }
  });
  function gesturePoint(job){
    const mount=job.key==='q1'?[-2.08,1.07,.91]:[.55,1.03,1.10];
    const point=job.kind==='lock'||job.kind==='key'?mount:serviceObjects[job.key];
    return offset(point,bay(job.station));
  }
  function contact(job){
    if(job.self)return {x:canvas.clientWidth/2,y:canvas.clientHeight*.44};
    // Until the first frame of the new gesture, projection still belongs to
    // the previous eye position. A grip must never jump under the pointer.
    if(paintedAction!==job)return null;
    const p=gesturePoint(job),projected=renderer.project(p);
    if(job.kind==='tester'){
      const right=renderer.project([p[0]+.055,p[1],p[2]]);
      projected.spacing=clamp(right.x-projected.x,22,54);
    }
    return projected;
  }
  return {cart,visitStore,drop,contact,press:hands.press,signal:hands.signal,project:(m,key)=>renderer.project(offset(serviceObjects[key],bay(m.id))),tick,guide,highlight,back,toggleCursor,hardwareLayout:zone=>hardwareLayout(zone,serviceObjects,outside),hardwareCamera:(m,zone,build,animate)=>mountHardware(m,zone,bay(m.id),build,animate),
    get moving(){return route.length>0;},
    get eye(){return lastEye||controls.pose;},
    shot(value){shot=value;},dial(value){dial=value;},
    collect(key,m){
      const t=key==='rack'?world.targets.find(item=>item.m===m&&item.key===key):cart.pickup(key);
      if(t&&!t.hidden&&!t.disabled)useTarget(t);
    },
    waypoint(id,key){
      const t=key==='cart'||key==='cart-vat'?cart.pickup(key):world.targets.find(item=>item.key===key&&(item.m?.id||0)===id);
      if(!t||!lastEye)return null;
      const p=controls.pose,point=key==='operator'?operatorPoint(t.m).map((v,i)=>i===1?1.54:v):t.p;
      const d=Math.hypot(point[0]-p.x,point[2]-p.z);
      const angle=Math.atan2(point[0]-p.x,p.z-point[2])-p.yaw;
      const clear=t.cart||!behindSolid([p.x,p.y,p.z],{p:point,r:t.r},Math.hypot(d,p.y-point[1]),world);
      return {...renderer.project(point),distance:d,side:Math.sin(angle),clear,reachable:training?clear&&d<2.1&&p.z>1.08:!t.hidden&&!t.disabled};
    },
    focus(m,surface,render,frame){
      const b=bay(m.id);surface.hidden=true;
      focus={machine:m,b,surface,frame,draw:render||mountPulpit(surface,m),from:lastEye||controls.pose,
        start:performance.now()-(matchMedia('(prefers-reduced-motion: reduce)').matches?300:0),
        pose:{...pupitreCamera,x:b.x+pupitreCamera.x,y:1.425,pitch:0}};
    },
    speak,
    demonstrate(m,press){if(demonstration)return;dismiss();demonstration={machine:m,press,age:0,pressed:false};},
setActive,inspect,closeInspection,interact(){controls.interact();controls.release();},pose:controls.pose,
    devices:key=>equipment.filter(p=>(deviceMap[p.id]||p.name)===key),
    destroy(){focus?.draw.release?.();direct.destroy();canvas.removeEventListener('pointerdown',cancel,true);stick.removeEventListener('pointerdown',cancel,true);window.removeEventListener('keydown',manual);controls.destroy();bubble.destroy();crew.destroy();renderer.destroy();}};
}
