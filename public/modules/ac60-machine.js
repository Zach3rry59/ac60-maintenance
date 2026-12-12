/* Multitec, vue de travail. Les longueurs de cette maquette sont relatives. */
import {mushroom} from './ac60-mechanisms.js';
import {cabinetParts,insideDevice} from './ac60-inspect.js';
import {buildDriveSelector,selectorModes} from './ac60-selector.js';
import {bindAc60CommandGestures} from './ac60-workshop-state.js';
const { sin, cos, min, max, abs, PI } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
const add = (a,b) => a.map((v,i)=>v+b[i]);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const mul = (a,k) => a.map(v=>v*k);
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a,1/(Math.hypot(...a)||1));
const zero=[0,0,0];
const colorCache=new Map();
function rgb(hex) {
  if (!colorCache.has(hex)) colorCache.set(hex,[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255));
  return colorCache.get(hex);
}
const c={
  post:'95a8b8', trim:'d2d9d9', bright:'e3e8e6', groove:'3a5061', frame:'294257', dark:'182f40', rubber:'273135',
  guard:'ffaf14', guardLight:'ffdb40', mesh:'e99a19', cabinet:'c4cece', edge:'87969b',
  roller:'b5c3c6', axle:'6b7b82', bolt:'aab4b4', blue:'427f9c', blueDark:'336781', blueLight:'6396ab'
};
export function makeModel(assembly,surroundings) {
  const parts=[];
  let part;
  function group(name) {
    part={name,faces:[],vertices:[],shift:zero,visible:true,glow:0};
    parts.push(part);
    return part;
  }
  function face(points,hex,normals,shine=.10) {
    const col=rgb(hex);
    const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    const ns=normals||points.map(()=>n);
    part.faces.push({points,n,col,shine});
    for(let j=1;j<points.length-1;j++){
      for(const i of [0,j,j+1])part.vertices.push(...points[i],...ns[i],...col,shine);
    }
  }
  function box(x,y,z,w,h,d,color,shine=.10) {
    const p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([i,j,k])=>[x+i*w/2,y+j*h/2,z+k*d/2]);
    for(const f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])face(f.map(i=>p[i]),color,null,shine);
  }
  function cyl(a,b,r,color,sides=12,shine=.28){
    const axis=unit(sub(b,a));
    const u=unit(cross(axis,abs(axis[1])<.9?[0,1,0]:[1,0,0])),v=cross(axis,u);
    const rays=Array.from({length:sides},(_,i)=>add(mul(u,cos(2*PI*i/sides)),mul(v,sin(2*PI*i/sides))));
    const bottom=rays.map(t=>add(a,mul(t,r))),top=rays.map(t=>add(b,mul(t,r)));
    face(bottom.slice().reverse(),color,null,shine); face(top,color,null,shine);
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      face([bottom[i],bottom[j],top[j],top[i]],color,[rays[i],rays[j],rays[j],rays[i]],shine);
    }
  }
  const rod=(a,b,r=.016,col=c.axle)=>cyl(a,b,r,col,8);
  function vertical(x,z,lo,hi,w=.108) {
    const h=hi-lo,y=(hi+lo)/2;
    box(x,y,z,w,h,w,c.post);
    for(const side of [-1,1]){
      box(x,y,z+side*w*.504,w*.27,h*.994,.003,c.groove);
      box(x+side*w*.504,y,z,.003,h*.994,w*.27,c.groove);
    }
    box(x,hi+.009,z,w+.012,.018,w+.012,c.dark);
  }
  function beamX(x,y,z,w,h=.115) {
    box(x,y,z,w,h,.115,c.post);
    for(const s of [-1,1]) box(x,y,z+s*.059,w*.99,.014,.004,c.groove);
    box(x,y+h/2+.001,z,w*.99,.003,.018,c.groove);
  }
  function beamZ(x,y,z,d,h=.115){
    box(x,y,z,.115,h,d,c.post);
    for(const s of [-1,1]) box(x+s*.059,y,z,.004,.014,d*.99,c.groove);
  }
  function foot(x,z){
    cyl([x,.020,z],[x,.064,z],.127,c.rubber,14);
    cyl([x,.065,z],[x,.18,z],.034,c.axle,8);
    cyl([x,.105,z],[x,.144,z],.061,c.bright,6);
    box(x,.18,z,.14,.035,.14,c.dark);
  }
  function panelX(x,y,z,w,h,near=false) {
    const t=.047;
    for(const dx of [-1,1])box(x+dx*w/2,y,z,t,h,t,c.guard);
    for(const dy of [-1,1])box(x,y+dy*h/2,z,w+t,t,t,c.guardLight);
    // The mesh is carried behind the door surround, like a removable guard.
    for(let dx=-w/2+.108;dx<w/2-.035;dx+=.118)box(x+dx,y,z-.012,.009,h-.05,.010,near?'ad973c':c.mesh,0);
    for(let dy=-h/2+.127;dy<h/2-.035;dy+=.135)box(x,y+dy,z-.012,w-.05,.008,.01,near?'ad973c':c.mesh,0);
  }
  function panelZ(x,y,z,d,h){
    const t=.047;
    for(const dz of [-1,1])box(x,y,z+dz*d/2,t,h,t,c.guard);
    for(const dy of [-1,1])box(x,y+dy*h/2,z,t,t,d+t,c.guardLight);
    for(let dz=-d/2+.10;dz<d/2-.02;dz+=.116)box(x+.009,y,z+dz,.01,h-.04,.009,c.mesh,0);
    for(let dy=-h/2+.124;dy<h/2-.04;dy+=.135)box(x+.009,y+dy,z,.010,.008,d-.04,c.mesh,0);
  }
  if(assembly){
    const model=assembly({group,box,cyl,rod,beamX,beamZ,vertical,foot,face});
    return {...model,parts};
  }
  group('frame');
  const magazineX=-.78,insideZ=.72,postZ=.82;
  for(const x of [-1.76,.20,2.77]){
    for(const z of [-postZ,postZ]){
      foot(x,z);vertical(x,z,.18,x<1?3.03:1.04);
      box(x,.89,z,.147,.175,.133,c.frame);
    }
    beamZ(x,.34,0,1.66,.105);
  }
  for(const z of [-postZ,postZ]){
    beamX(.50,.34,z,4.52,.105);
    beamX(.50,.91,z,4.66,.16);
    beamX(magazineX,2.96,z,1.99,.105);
    box(.50,1.008,z,4.67,.043,.144,c.dark);
    box(.50,1.056,z,4.67,.042,.114,c.trim);
    for(let x=-1.67;x<2.8;x+=.29){
      cyl([x,.916,z+Math.sign(z)*.081],[x,.916,z+Math.sign(z)*.09],.025,c.axle,6);
    }
  }
  for(const x of [-1.76,.20])beamZ(x,2.96,0,1.64,.105);
  // Yellow perimeter panels and access door hardware.
  panelX(magazineX,1.994,-postZ,1.82,1.79);
  panelZ(-1.76,1.994,0,1.48,1.79);
  panelZ(.20,2.34,0,1.45,1.10);
  panelX(magazineX,2.04,postZ-.015,1.77,1.72,true);
  for(const y of [1.32,2.75]){
    box(-1.63,y,postZ+.036,.136,.104,.065,c.frame);
    cyl([-1.66,y-.073,postZ+.075],[-1.66,y+.073,postZ+.075],.027,c.groove);
  }
  box(.019,1.94,.874,.065,.253,.057,c.dark);
  rod([.006,1.85,.918],[.006,2.035,.918],.022,c.rubber);
  box(.115,1.91,.854,.12,.105,.065,c.dark);
  // Internal elevator guides, screw drive and contact stops.
  for(const x of [-1.44,-.12]){
    vertical(x,-.64,1.05,2.83,.078);
    rod([x,.42,-.57],[x,2.73,-.57],.041,c.bright);
    box(x,2.74,-.59,.18,.13,.22,c.frame);
    box(x,.71,-.59,.18,.15,.22,c.frame);
  }
  for(const z of [-.54,.54]){
    box(-1.635,1.86,z,.082,1.39,.103,c.frame);
    box(.06,1.86,z,.074,1.39,.10,c.frame);
  }
  // Pneumatic island below the magazine. Its two pilots command the same
  // paired dog cylinders shown on SCAC6000001G, pneumatic folio 1.
  group('airIsland');
  box(-.86,.70,.85,1.35,.34,.075,c.edge);
  cyl([-1.53,.71,.96],[-1.42,.71,.96],.052,'bcab74',10);
  for(const x of [-1.34,-1.16,-.98]){
    box(x,.73,.92,.16,.12,.12,'65818a');
    cyl([x,.69,.92],[x,.55,.92],.049,c.roller,12);
    box(x,.816,.92,.10,.045,.099,c.dark);
  }
  box(-.66,.72,.92,.27,.15,.13,c.roller);
  for(const x of [-.78,-.54]){
    box(x,.73,.995,.085,.097,.055,c.blueDark);
    cyl([x,.786,.997],[x,.812,.997],.020,'c5ba97',8);
  }
  for(const x of [-1.34,-.23]){
    for(const z of [-.64,.64]){
      cyl([x,1.59,z-.12],[x,1.59,z+.12],.049,c.roller,12);
      for(const sign of [-1,1])box(x,1.59,z+sign*.115,.105,.105,.026,c.frame);
      rod([x,1.646,z],[x,1.69,z],.017,'bb9d65');
    }
  }
  for(const [name,x] of [['dogPilotOut',-.78],['dogPilotIn',-.54]]){
    group(name);box(x,.738,1.029,.035,.034,.010,'e7ac32');
  }
  // KP50 is the alternative pneumatic elevator, only fitted to that variant.
  group('pneumaticLiftOption');
  for(const [x,length] of [[-1.42,.36],[-.16,.25]]){
    cyl([x,.57,.45],[x,.57+length,.45],.080,'768a91',16);
    for(const y of [.57,.57+length])box(x,y,.45,.18,.056,.18,c.frame);
    cyl([x,.57+length,.45],[x,1.01,.45],.030,c.bright,12);
    box(x,.62,.55,.088,.084,.093,c.blue);
  }
  // Three directional valves on the KP50 island. The two cylinder feeds
  // have separate pilot-operated valves and flow controls on folio 2.
  for(const x of [-1.34,-1.03,-.72]){
    box(x,.48,.92,.21,.115,.11,c.roller);
    for(const dx of [-.085,.085])box(x+dx,.49,.989,.062,.083,.05,c.blueDark);
  }
  group('hydraulicLiftOption');
  box(-.28,.45,-.5,.51,.28,.43,c.frame);
  cyl([-.49,.66,-.5],[-.20,.66,-.5],.104,c.blue,14);
  for(let j=0;j<5;j++)cyl([-.48+j*.05,.66,-.5],[-.469+j*.05,.66,-.5],.109,c.axle,12);
  cyl([-.27,.59,-.58],[-.27,1.02,-.58],.068,c.axle,12);
  cyl([-.27,1.01,-.58],[-.27,1.21,-.58],.03,c.bright,12);
  group('frameDetails');
  // Separated roller ends and mounting channels make the drive direction readable.
  for(let i=0;i<27;i++){
    const x=-1.685+i*.168;
    cyl([x,1.02,-.801],[x,1.02,.801],.033,c.axle,8);
    cyl([x,1.023,-.733],[x,1.023,.733],.072,c.roller,16,.48);
    for(const z of [-.697,.697])cyl([x,1.023,z-.009],[x,1.023,z+.009],.073,c.axle,12);
  }
  // Under-frame gearbox, motor fins, wiring and mounting bracket.
  box(1.86,.755,.92,.28,.32,.34,c.frame);
  cyl([1.54,.61,.963],[1.94,.61,.963],.146,'52696f',16);
  for(let i=0;i<8;i++){
    const x=1.54+i*.045;
    cyl([x,.61,.963],[x+.013,.61,.963],.158,'718589',16);
  }
  cyl([1.49,.61,.963],[1.55,.61,.963],.132,c.frame,16);
  box(1.67,.785,.976,.18,.105,.16,c.dark);
  rod([1.67,.78,1.03],[1.55,.78,1.14],.016,c.rubber);
  rod([1.55,.78,1.14],[.33,.81,1.14],.016,c.rubber);
  rod([.33,.81,1.14],[.20,.88,.90],.016,c.rubber);
  for(const x of [-.76,2.55]){
    box(x,1.14,-.877,.122,.16,.069,c.dark);
    box(x,1.15,-.835,.077,.068,.022,'de793a');
    box(x,1.105,.897,.129,.125,.032,c.axle);
  }
  // Operator cabinet, screen and controls on the front.
  const cx=-2.285,cz=.38,front=.759;
  group('cabinetFoot');
  for(const x of [-2.64,-1.94]){
    for(const z of [.12,.65]){
      foot(x,z);
      vertical(x,z,.16,.50,.078);
    }
  }
  box(cx,.47,cz,.964,.15,.736,c.frame);
  if(surroundings){
    group('cabinetFrame');
    for(const x of [-2.76,-1.81])box(x,1.19,.54,.041,1.48,.485,c.cabinet);
    for(const y of [.498,1.908])box(cx,y,.53,.966,.061,.49,c.cabinet);
    for(const y of [.68,1.69])cyl([-2.753,y-.071,.798],[-2.753,y+.071,.798],.019,'667580',12);
  }
  group('cabinetShell');
  if(!surroundings)box(cx,1.195,cz,.998,1.46,.75,c.cabinet);
  box(cx,1.205,front+.011,.927,1.356,.034,c.edge);
  box(cx,1.205,front+.032,.904,1.333,.027,'d6dcda');
  if(!surroundings)box(cx,1.943,cz,1.016,.031,.772,c.trim);
  box(-1.908,1.21,.817,.032,.136,.036,c.frame);
  for(const x of [-2.504,-2.305,-2.08]){
    cyl([x,1.212,.747],[x,1.212,.696],.049,c.dark,16);
    for(const side of [-1,1]){
      box(x+.023*side,1.212,.673,.042,.087,.065,side===1?'466d63':'85443f');
      for(const y of [1.185,1.239])cyl([x+.023*side,y,.64],[x+.023*side,y,.633],.009,'c1c6b9',8);
    }
    rod([x,1.17,.659],[x,1.09,.67],.005,'355379');
    rod([x,1.09,.67],[-2.709,1.08,.68],.006,'365368');
  }
  box(cx,1.578,.721,.47,.216,.072,c.dark);
  for(let i=0;i<8;i++)box(cx+.146,1.531+i*.013,.68,.113,.005,.012,'445758');
  box(-1.918,1.21,.737,.049,.245,.044,'354651');
  box(cx,1.577,.815,.628,.389,.059,c.dark);
  box(cx,1.582,.849,.542,.299,.017,'263f46');
  box(cx,1.051,.803,.546,.032,.009,'899697');
  for(let i=0;i<7;i++)box(cx-.115,.76+i*.029,.805,.379,.011,.011,c.edge);
  // Lightning pictogram on the service door, printed on a yellow triangle.
  face([[-2.139,.787,.81],[-1.980,.787,.81],[-2.059,.929,.81]],'dfad33');
  face([[-2.057,.908,.812],[-2.083,.851,.812],[-2.057,.851,.812]],'36434a');
  face([[-2.063,.868,.812],[-2.042,.868,.812],[-2.065,.809,.812]],'36434a');
  cyl([-2.503,1.212,.806],[-2.503,1.212,.83],.086,c.dark,16);
  cyl([-2.503,1.212,.83],[-2.503,1.212,.864],.069,'e9b625',16);
  cyl([-2.304,1.212,.806],[-2.304,1.212,.83],.069,c.dark,16);
  group('cabinetCutaway');
  box(cx,1.20,.36,.95,1.47,.09,c.cabinet);
  for(const side of [-1,1])box(cx+side*.48,1.19,.53,.035,1.5,.40,c.edge);
  for(const y of [.50,.80,1.00,1.20,1.41,1.62,1.93])box(cx,y,.55,.94,.037,.27,c.edge);
  for(const device of cabinetParts){
    const [x,y,z]=device.p,w=.124,h=.148;
    group('cabinet:'+device.id);
    box(x,y,z-.11,w,h,.15,device.family==='KM'?c.cabinet:c.trim);
    box(x,y,z-.030,w*.78,h*.42,.023,device.family==='KM'?c.frame:device.family==='Q'?c.blueDark:c.groove);
    for(let i=0;i<3;i++)for(const dy of [-1,1])cyl([x+(i-1)*.031,y+dy*.059,z-.047],[x+(i-1)*.031,y+dy*.059,z-.030],.008,c.axle,6);
  }
  buildDriveSelector({group,box,cyl,rod});
  group('resetCap');
  cyl([-2.304,1.212,.83],[-2.304,1.212,.864],.055,'287aa9',16);
  group('mushroom');
  mushroom({cyl,rod},-2.503,1.212,.877,1.06);
  group('selector');
  box(-2.081,1.212,.824,.137,.14,.041,'ebba2f');
  cyl([-2.081,1.212,.842],[-2.081,1.212,.875],.05,'98423a',14);
  group('switchOn');box(-2.081,1.212,.889,.096,.039,.043,'ba4635');box(-2.047,1.212,.912,.023,.005,.004,'f6efdb');
  group('switchOff');box(-2.081,1.212,.889,.039,.096,.043,'ba4635');box(-2.081,1.245,.912,.005,.023,.004,'f6efdb');
  group('beacon');
  cyl([-2.52,1.947,.255],[-2.52,1.988,.255],.084,c.dark);
  cyl([-2.52,1.988,.255],[-2.52,2.153,.255],.029,c.axle);
  cyl([-2.52,2.148,.255],[-2.52,2.174,.255],.067,c.dark);
  for(const [i,name,hex] of [[0,'greenLamp','479578'],[1,'redLamp','b95a50'],[2,'whiteLamp','d1d8d1']]){
    group(name);
    const y=2.175+i*.086;
    cyl([-2.52,y,.255],[-2.52,y+.072,.255],.065,hex,16);
    cyl([-2.52,y+.072,.255],[-2.52,y+.086,.255],.065,c.frame,16);
  }
  group('screen');
  box(cx,1.582,.858,.504,.255,.007,'407a82');
  box(cx,1.665,.863,.461,.032,.004,'92c4c0');
  for(let i=0;i<3;i++)box(cx-.108,1.607-i*.044,.863,.21-.030*i,.014,.004,'aac3bb');
  box(cx+.130,1.539,.863,.12,.088,.004,'6da79b');
  group('platform');
  for(const z of [-.51,.51]){
    beamX(magazineX,.985,z,1.49,.093);
    box(magazineX,1.051,z,1.43,.047,.09,c.guard);
    box(magazineX,.796,z,1.48,.126,.115,c.frame);
  }
  beamZ(magazineX,.864,0,1.16,.106);
  for(const x of [-1.43,-.13])box(x,.889,-.566,.202,.253,.175,c.frame);
  for(const [name,sign] of [['dogNear',1],['dogFar',-1]]){
    group(name);
    for(const x of [-1.34,-.23]){
      box(x,1.604,sign*.67,.21,.076,.25,c.guard);
      box(x,1.593,sign*.754,.255,.125,.123,c.frame);
    }
  }
  function pallet(x,y,z) {
    const color=c.blue;
    for(const zz of [-.478,0,.478]){
      box(x,y+.025,z+zz,1.33,.049,.18,c.blueDark);
      for(const xx of [-.529,0,.529])box(x+xx,y+.115,z+zz,.212,.133,.18,color);
    }
    for(const xx of [-.532,0,.532])box(x+xx,y+.202,z,.22,.047,1.146,c.blueDark);
    for(let i=0;i<6;i++)box(x,y+.246,z-.512+i*.204,1.36,.052,.173,color);
    for(const side of [-1,1]){
      for(const xx of [-.53,0,.53]){
        for(const j of [-.05,.05])box(x+xx+j,y+.2729,z+side*.51,.013,.002,.013,c.blueDark);
      }
    }
  }
  // Narrow witness marks near the end of each roller make its rotation visible.
  group('rollerMarks');
  for(let i=0;i<27;i++){
    box(-1.685+i*.168,1.023,.548,.010,.009,.155,'6b858b');
  }
  group('movingPallet'); pallet(magazineX,1.096,0);
  for(let i=0;i<6;i++){
    group('stored'+i);
    pallet(magazineX,1.642+i*.273,0);
  }
  for(const [name,x] of [['underSignal',-.76],['exitSignal',2.55]]){
    group(name);box(x,1.194,-.837,.052,.025,.02,'86ce6c');
  }
  surroundings?.({group,box,cyl,rod,beamX,beamZ,vertical,foot,face});
  return parts;
}

export function applyAc60Pose(byName,sg,cabinetOpen=false){
  const p=Math.max(0,sg.position??0),height=clamp(sg.height??0,0,1);
  byName.platform.shift=[0,height*.546,0];
  const rollerAngle=p*2.83/.072;
  byName.rollerMarks.shift=[.072*sin(rollerAngle),.072*cos(rollerAngle),0];
  byName.movingPallet.visible=sg.carried!==false;
  byName.movingPallet.shift=[p*2.83,p<.012?height*.546:0,0];
  for(let i=0;i<6;i++){
    const part=byName['stored'+i];part.visible=i<(sg.stack??2);
    part.shift=[0,(sg.stockLift||0)*.273,0];
  }
  const dogExtension=clamp(sg.dogExtension??(sg.extended?1:0),0,1);
  byName.dogNear.shift=[0,0,(1-dogExtension)*.19];
  byName.dogFar.shift=[0,0,-(1-dogExtension)*.19];
  byName.dogPilotOut.glow=sg.dogs==='extend'?.60:0;
  byName.dogPilotIn.glow=sg.dogs==='retract'?.60:0;
  byName.mushroom.shift=[0,0,sg.estop?-.036:0];
  byName.switchOn.visible=!!sg.power;byName.switchOff.visible=!sg.power;
  const control=sg.controlPowered??sg.power;
  byName.whiteLamp.glow=control ? .24 : 0;
  byName.redLamp.glow=control&&!sg.armed ? .37 : 0;
  byName.greenLamp.glow=control&&sg.running ? .40 : 0;
  byName.screen.visible=!!control;
  byName.kitS8.visible=!cabinetOpen;
  for(const [mode] of selectorModes)byName['kitS8-'+mode].visible=!cabinetOpen&&mode===(sg.driveSelector||'electric');
  if(cabinetOpen){
    for(const name of ['screen','mushroom','resetCap','selector','switchOn','switchOff'])byName[name].visible=false;
  }else for(const name of ['mushroom','resetCap','selector'])byName[name].visible=true;
  byName.underSignal.visible=!!control&&!!sg.underSensor;
  byName.exitSignal.visible=!!control&&!!sg.exitSensor;
}

export function makeCamera(width,height,azimuth,elevation,zoom,bounds){
  const right=[cos(azimuth),0,-sin(azimuth)];
  const forward=[sin(azimuth)*cos(elevation),sin(elevation),cos(azimuth)*cos(elevation)];
  const up=cross(forward,right);
  const points=[];
  // An equipment model supplies one bounding box. The AC60 room adds
  // several boxes around the original machine for Jo and the workstations.
  const sceneBounds=bounds && typeof bounds[0]==='number' ? [bounds] : [
    [-1.84,.28,0,3.10,-.90,.92],[.20,2.88,0,1.30,-.90,1.15],[-2.81,-1.77,0,2.43,-.02,.96],
    ...(bounds||[])];
  for(const [x0,x1,y0,y1,z0,z1] of sceneBounds)for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1])points.push([x,y,z]);
  const xs=points.map(p=>dot(p,right)),ys=points.map(p=>dot(p,up));
  const x0=min(...xs),x1=max(...xs),y0=min(...ys),y1=max(...ys);
  const heightFill=width>height*1.35?.85:.755;
  const scale=min(width*.86/(x1-x0),height*heightFill/(y1-y0))*zoom;
  const ox=width*.51-(x0+x1)*scale/2,oy=height*.505+(y0+y1)*scale/2;
  const project=p=>[ox+dot(p,right)*scale,oy-dot(p,up)*scale,dot(p,forward)];
  const matrix=new Float32Array([
    right[0]*2*scale/width,up[0]*2*scale/height,-forward[0]/20,0,
    right[1]*2*scale/width,up[1]*2*scale/height,-forward[1]/20,0,
    right[2]*2*scale/width,up[2]*2*scale/height,-forward[2]/20,0,
    ox*2/width-1,1-oy*2/height,0,1
  ]);
  return {project,forward,matrix,scale,ox,oy,right,up};
}
export function gpu(canvas,parts) {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,depth:true,premultipliedAlpha:true});
  if(!gl)return null;
  function compile(type,src){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program=gl.createProgram();
  const vert=compile(gl.VERTEX_SHADER,`
    attribute vec3 pos;
    attribute vec3 normal;
    attribute vec3 color;
    attribute float sheen;
    uniform mat4 projection;
    uniform vec3 offset;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying float vSheen;
    void main(){
      gl_Position=projection*vec4(pos+offset,1.0);
      vNormal=normal; vColor=color; vSheen=sheen;
    }`);
  const frag=compile(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying float vSheen;
    uniform vec3 eye;
    uniform float glow;
    void main(){
      vec3 n=normalize(vNormal);
      vec3 light=normalize(vec3(-0.65,1.0,0.65));
      float diffuse=max(dot(n,light),0.0);
      float sky=n.y*0.5+0.5;
      float back=max(0.0,dot(n,normalize(vec3(0.7,0.18,-0.5))));
      float intensity=0.59+0.23*sky+0.25*diffuse+0.068*back;
      float spec=pow(max(0.0,dot(n,normalize(light+eye))),24.0)*vSheen*0.65;
      gl_FragColor=vec4(clamp(vColor*intensity+spec+glow*vColor,0.0,1.0),1.0);
    }`);
  gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vert);gl.deleteShader(frag);
  gl.useProgram(program);
  const loc=name=>gl.getUniformLocation(program,name);
  const projection=loc('projection'),offset=loc('offset'),eye=loc('eye'),glow=loc('glow');
  const stride=10,data=[];
  for(const p of parts){
    p.start=data.length/stride;p.count=p.vertices.length/stride;
    for(const value of p.vertices)data.push(value);
    delete p.vertices;
  }
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
  for(const [name,size,idx] of [['pos',3,0],['normal',3,3],['color',3,6],['sheen',1,9]]){
    const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at,size,gl.FLOAT,false,stride*4,idx*4);
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const paint = camera=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(projection,false,camera.matrix);gl.uniform3fv(eye,camera.forward);
    for(const p of parts){
      if(!p.visible)continue;
      gl.uniform3fv(offset,p.shift);gl.uniform1f(glow,p.glow+(p.inspectGlow||0));
      gl.drawArrays(gl.TRIANGLES,p.start,p.count);
    }
  };
  paint.destroy = () => {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  return paint;
}

export function canvasPainter(canvas,parts){
  const ctx=canvas.getContext('2d');
  const light=unit([-.65,1,.65]);
  const all=parts.flatMap(p=>p.faces.map(f=>({part:p,face:f})));
  const cache=new WeakMap();
  return (camera,dpr)=>{
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,canvas.width/dpr,canvas.height/dpr);
    const visible=[];
    for(const {part,face} of all){
      if(!part.visible||dot(face.n,camera.forward)<-.0001)continue;
      const p=face.points.map(q=>camera.project(add(q,part.shift)));
      visible.push([p.reduce((sum,v)=>sum+v[2],0)/p.length,p,face,part]);
    }
    visible.sort((a,b)=>a[0]-b[0]);
    for(const [,p,f,part] of visible){
      let color=cache.get(f);
      const glow=part.glow+(part.inspectGlow||0);
      if(!color || glow!==0){
        const lum=.60+.115*(1+f.n[1])+.25*max(0,dot(f.n,light))+glow;
        color='rgb('+f.col.map(n=>Math.round(min(1,n*lum)*255)).join(',')+')';
        if(!glow)cache.set(f,color);
      }
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);
      for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);
      ctx.closePath();ctx.fill();
    }
  };
}
export function drawFloor(ctx,w,h,dpr,cam,bounds) {
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const pt=(x,z)=>cam.project([x,0,z]);
  // The projected grid and all contact shadows follow the exact camera transform.
  for(let i=-26;i<=26;i++){
    const n=i*.50;
    ctx.strokeStyle=i%4===0?'rgba(95,123,128,.15)':'rgba(95,123,128,.085)';
    ctx.lineWidth=i%4===0?.85:.70;
    ctx.beginPath();
    for(const [a,b] of [[pt(n,-13),pt(n,13)],[pt(-13,n),pt(13,n)]]){
      ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
    }
    ctx.stroke();
  }
  function shadow(x,z,rx,rz,opacity){
    const p=pt(x,z),dx=pt(x+rx,z),dz=pt(x,z+rz);
    ctx.save();ctx.transform(dx[0]-p[0],dx[1]-p[1],dz[0]-p[0],dz[1]-p[1],p[0],p[1]);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(39,53,55,'+opacity+')');
    g.addColorStop(.58,'rgba(39,53,55,'+opacity*.67+')');g.addColorStop(1,'rgba(39,53,55,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  if(bounds){
    const [x0,x1,,,z0,z1]=bounds;
    shadow((x0+x1)/2,(z0+z1)/2,(x1-x0)*.62,(z1-z0)*.75,.22);
    return;
  }
  shadow(.29,-.15,3.29,1.34,.19);
  shadow(-.9,-.35,1.64,1.12,.14);shadow(-2.27,.39,.84,.71,.18);
  for(const x of [-1.76,.20,2.77])for(const z of [-.82,.82])shadow(x,z,.29,.26,.27);
}

/**
 * @param {HTMLElement} container 3D viewport with a CSS height.
 * @param {(action: string) => boolean} dispatch Shared machine command.
 * @param {{panelHost?: HTMLElement, panelToggle?: HTMLElement}} options
 */
export function createMachine(container, dispatch, {panelHost, panelToggle, pneumaticLift=false,inspectTargets=[],onInspect,getSimulation,environment} = {}) {
  const surface=document.createElement('div');surface.className='mt-surface';
  const floor=document.createElement('canvas'),canvas=document.createElement('canvas');
  floor.className='mt-floor';floor.setAttribute('aria-hidden','true');
  canvas.className='mt-object';canvas.tabIndex=0;
  canvas.setAttribute('role','group');
  canvas.setAttribute('aria-label','Maquette 3D Multitec. Flèches pour tourner, plus et moins pour zoomer, Entrée pour ouvrir le pupitre.');
  const labels=document.createElement('div');labels.className='mt-labels';
  const lines=document.createElement('canvas');lines.className='mt-lines';lines.setAttribute('aria-hidden','true');
  container.classList.add('ac60-canvas-host');
  const ownsPanelHost = !panelHost;
  if (ownsPanelHost) {
    panelHost = document.createElement('div');
    container.after(panelHost);
  }
  panelHost.classList.add('ac60-panel-host');
  const panel=document.createElement('section');
  panel.className='mt-panel';panel.hidden=true;
  panel.setAttribute('aria-label','Pupitre de commande Multitec AC60');
  const touchKeys=[
    ['Convoyeur','feed','Amener','eject','Évacuer'],
    ['Élévateur','up','Monter','down','Descendre'],
    ['Taquets','extend','Sortir','retract','Rentrer']
  ];
  panel.innerHTML=`
    <header class="mt-heading"><strong>Multitec <b>AC60</b></strong><span>Armoire de commande</span><button type="button" class="mt-close" aria-label="Fermer le pupitre" title="Fermer le pupitre">×</button></header>
    <div class="mt-lamps" role="group" aria-label="Voyants de l’armoire">
      <span data-lamp="white"><i></i><b>H1</b><span>Sous tension</span></span>
      <span data-lamp="red"><i></i><b>H2</b><span>À réarmer</span></span>
      <span data-lamp="green"><i></i><b>H3</b><span>Marche</span></span>
    </div>
    <div class="mt-terminal">
      <div class="mt-terminal-header"><span>Interface opérateur</span><small>M340</small></div>
      <div class="mt-display">
        <div class="mt-screen-head">
          <label><select data-setting="cycle" aria-label="Cycle machine"><option value="unstack">Dépilage</option><option value="stack">Empilage</option></select></label>
          <label><select data-setting="mode" aria-label="Mode de conduite"><option value="continuousMode">Continu</option><option value="stepMode">Pas à pas</option></select></label>
        </div>
        <div class="mt-readout" role="status"><span data-read="phase"></span><b data-read="count"></b></div>
        <div class="mt-touch">${touchKeys.map(([name,a,first,b,second])=>`<span>${name}</span><button type="button" data-a="${a}">${first}</button><button type="button" data-a="${b}">${second}</button>`).join('')}</div>
        <div class="mt-cycle-keys"><button type="button" data-a="cycle"><i aria-hidden="true">▶</i><span>Lancer le cycle</span></button><button type="button" data-a="stop"><i aria-hidden="true">■</i> Arrêter</button></div>
      </div>
      <div class="mt-dark-screen" aria-hidden="true"></div>
    </div>
    <div class="mt-hardware" role="group" aria-label="Commandes physiques">
      <button type="button" data-a="power"><span class="mt-metal-label"><b>Q1</b> Sectionneur</span><span class="mt-part"><span class="mt-switchplate"><small>0　I</small><i></i></span></span><span class="mt-caption" data-read="power"></span></button>
      <button type="button" data-a="estop"><span class="mt-metal-label"><b>S4</b> Arrêt d’urgence</span><span class="mt-part"><span class="mt-yellow-base"><i>↻</i></span></span><span class="mt-caption" data-read="estop"></span></button>
      <button type="button" data-a="reset"><span class="mt-metal-label"><b>S5</b> Réarmement</span><span class="mt-part"><span class="mt-push-base"><i></i></span></span><span class="mt-caption">Réarmer</span></button>
    </div>`;
  surface.append(floor,canvas,lines,labels);container.append(surface);
  panelHost.append(panel);
  const floorCtx=floor.getContext('2d'),lineCtx=lines.getContext('2d');
  const parts=makeModel(undefined,environment?.build),byName=Object.fromEntries(parts.map(p=>[p.name,p]));
  byName.pneumaticLiftOption.visible=pneumaticLift;
  byName.hydraulicLiftOption.visible=false;
  let cabinetOpen=false;
  const interior=[byName.cabinetCutaway,...cabinetParts.map(d=>byName['cabinet:'+d.id])];
  interior.forEach(p=>p.visible=false);
  let painter=gpu(canvas,parts);if(!painter)painter=canvasPainter(canvas,parts);
  let state={},az=.59,el=.385,zoom=1,w=0,h=0,dpr=1,camera;
  let labelsShown=true,frame=0,sceneDirty=true,paintKey='',panelKey='';
  const anchors={
    hmi:{p:[-2.285,1.578,.87],r:.32,open:true,label:'Pupitre',title:'Ouvrir les commandes du pupitre'},
    estop:{p:[-2.503,1.212,.936],r:.108,label:'S4 · Urgence',title:'Actionner ou libérer l’arrêt d’urgence S4'},
    reset:{p:[-2.304,1.212,.872],r:.071,title:'Réarmer avec S5'},
    power:{p:[-2.081,1.212,.93],r:.082,title:'Manœuvrer le sectionneur Q1'}
  };
  if(environment){
    for(const a of Object.values(anchors))delete a.label;
    for(const [key,a] of Object.entries(environment.stations))anchors[key]={...a};
  }
  for(const [id,title,p] of inspectTargets)anchors['inspect@'+id]={p,title:id+' — '+title,r:.14};
  const inspection=document.createElement('span');inspection.className='mt-tag mt-inspection';inspection.hidden=true;
  inspection.style.pointerEvents='none';labels.append(inspection);
  let focusPoint=null;
  function setInspection(point,label,owner=label){
    focusPoint=point;inspection.hidden=!point;inspection.textContent=label||'';
    const groups={YV0:['dogPilotOut'],YV1:['dogPilotIn'],'0V0':['airIsland'],'1A1':['dogNear'],'1A2':['dogFar'],
      '2A3':['pneumaticLiftOption'],'3A4':['pneumaticLiftOption'],S4:['mushroom'],S5:['resetCap'],Q1:['switchOn','switchOff'],
      M3:['platform'],B5:['underSignal'],B6:['exitSignal']};
    for(const p of parts)p.inspectGlow=groups[label]?.includes(p.name)?.18:0;
    const item=insideDevice(owner||'');cabinetOpen=!!item;
    for(const p of interior)p.visible=cabinetOpen;
    byName.cabinetShell.visible=!cabinetOpen;
    if(item)byName['cabinet:'+item.id].inspectGlow=.37;
    byName.pneumaticLiftOption.visible=pneumaticLift||/^(2A3|3A4|B(?:[789]|10)|YV[2-6])$/.test(label);
    byName.hydraulicLiftOption.visible=/^(M2|4A5|YV[89])$/.test(label);
    markScene();
  }
  let returnFocus=canvas;
  function setPanel(open,trigger){
    panel.hidden=!open;
    if(trigger&&open)returnFocus=trigger;
    for(const b of [panelToggle,anchors.hmi.button])b?.setAttribute('aria-expanded',String(!!open));
    if(open){
      syncPanel();
      if(trigger)panel.querySelector('.mt-close').focus();
    }else if(trigger){
      const target=returnFocus?.offsetParent?returnFocus:panelToggle;
      target?.focus({preventScroll:true});
    }
  }
  function command(key,trigger){
    if(environment?.stations[key]){environment.visit(key);return;}
    if(key.startsWith('inspect@')){onInspect?.(key.slice(8));return;}
    if(key==='hmi')setPanel(panel.hidden,trigger);else dispatch(key);
  }
  for(const [key,a] of Object.entries(anchors)){
    if(!a.label)continue;
    const b=document.createElement('button');b.type='button';b.className='mt-tag mt-'+key;
    b.dataset.id=key;b.title=a.title;b.setAttribute('aria-label',a.title);
    if(key==='hmi'){if (panelHost.id) b.setAttribute('aria-controls',panelHost.id);b.setAttribute('aria-expanded','false');}
    b.innerHTML='<i aria-hidden="true"></i><span>'+a.label+'</span>';
    b.addEventListener('click',()=>command(key,b));labels.append(b);a.button=b;
  }
  const togglePanel = () => command('hmi', panelToggle);
  panelToggle?.addEventListener('click', togglePanel);
  panel.querySelector('.mt-close').addEventListener('click',e=>setPanel(false,e.currentTarget));
  let releasePanel=()=>{};
  if(getSimulation){
    for(const b of panel.querySelectorAll('button[data-a]'))b.dataset.ac60Act=b.dataset.a;
    releasePanel=bindAc60CommandGestures(panel,getSimulation,()=>render(getSimulation().state));
  }else{
    panel.addEventListener('click',e=>{
      const b=e.target.closest('button[data-a]');if(b)dispatch(b.dataset.a);
    });
  }
  panel.addEventListener('change',e=>{
    if(e.target.matches('select[data-setting]'))dispatch(e.target.value);
  });
  for(const element of [surface,panel])element.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){e.preventDefault();setPanel(false,e.target);}
  });
  function markScene(){sceneDirty=true;request();}
  function request(){if(!frame)frame=requestAnimationFrame(draw);}
  let pressTimer=0;
  function notify(action){
    if(action!=='reset')return;
    const cap=byName.resetCap;
    clearTimeout(pressTimer);
    panel.classList.add('mt-s5-pressed');
    cap.shift=[0,0,-.026];
    request();
    pressTimer=setTimeout(()=>{
      panel.classList.remove('mt-s5-pressed');
      cap.shift=zero;
      request();
    },450);
  }
  function placeLabels() {
    lineCtx.setTransform(dpr,0,0,dpr,0,0);lineCtx.clearRect(0,0,w,h);
    if(!labelsShown)return;
    if(environment){
      environment.place(anchors,camera,lineCtx,w,h);
      return;
    }
    const compact=w<420;
    for(const [key,a] of Object.entries(anchors)){
      if(!a.button)continue;
      const p=camera.project(a.p),b=a.button;
      const bw=b.offsetWidth||75,bh=b.offsetHeight||24;
      const x=clamp(key==='hmi'?p[0]-bw-32:p[0]-bw-14,6,max(6,w-bw-6));
      let y=key==='hmi'?p[1]-(compact?50:61):p[1]+(compact?35:48);
      y=clamp(y,7,max(7,h-bh-7));
      const inFrame=p[0]>0 && p[0]<w && p[1]>0 && p[1]<h;
      b.style.visibility=inFrame?'visible':'hidden';
      if(!inFrame)continue;
      b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
      const sx=clamp(p[0],x+10,x+bw-10),sy=key==='hmi'?y+bh:y;
      lineCtx.lineWidth=1;lineCtx.strokeStyle=key==='hmi'?'#598386':'#ab7065';
      lineCtx.beginPath();lineCtx.moveTo(sx,sy);lineCtx.lineTo(p[0],p[1]);lineCtx.stroke();
      lineCtx.beginPath();lineCtx.arc(p[0],p[1],2.65,0,2*PI);
      lineCtx.fillStyle=key==='hmi'?'#4b7c78':'#bc5746';lineCtx.fill();
      lineCtx.strokeStyle='#fff';lineCtx.stroke();
    }
  }
  function placeInspection(){
    if(!focusPoint||!labelsShown)return;
    const p=camera.project(focusPoint),bw=inspection.offsetWidth||80,bh=inspection.offsetHeight||24;
    const x=clamp(p[0]+22,5,max(5,w-bw-5)),y=clamp(p[1]-52,6,max(6,h-bh-6));
    inspection.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
    lineCtx.beginPath();lineCtx.moveTo(x,y+bh);lineCtx.lineTo(p[0],p[1]);lineCtx.lineWidth=1.6;lineCtx.strokeStyle='#187668';lineCtx.stroke();
    lineCtx.beginPath();lineCtx.arc(p[0],p[1],5,0,PI*2);lineCtx.fillStyle='#199883';lineCtx.fill();
    lineCtx.strokeStyle='#fff';lineCtx.stroke();
  }
  function draw(){
    frame=0;if(!w||!h)return;
    const sg=state;
    if(sceneDirty){
      camera=makeCamera(w,h,az,el,zoom,environment?.bounds);drawFloor(floorCtx,w,h,dpr,camera);
      placeLabels();placeInspection();sceneDirty=false;
    }
    applyAc60Pose(byName,sg,cabinetOpen);
    const moving=environment?.animate(byName,performance.now());
    painter(camera,dpr);
    if(moving)request();
  }
  function render(s){
    state=s;
    const resetHeld=s.heldControls?.includes('reset');
    if(getSimulation){
      panel.classList.toggle('mt-s5-pressed',!!resetHeld);
      byName.resetCap.shift=resetHeld?[0,0,-.026]:zero;
    }
    const key=[s.power,s.controlPowered,s.estop,s.armed,s.running,s.carried,s.extended,s.position,s.height,s.stack,s.stockLift,s.dogExtension,s.dogs,s.underSensor,s.exitSensor,resetHeld].join('|');
    if(key!==paintKey){paintKey=key;request();}
    if(!panel.hidden)syncPanel();
    if(anchors.estop.button){
      anchors.estop.button.classList.toggle('is-engaged',!!s.estop);
      anchors.estop.button.title=s.estop?'Libérer l’arrêt d’urgence S4':'Enclencher l’arrêt d’urgence S4';
      anchors.estop.button.setAttribute('aria-label',anchors.estop.button.title);
    }
  }
  function syncPanel(){
    const s=state;
    const key=[s.power,s.controlPowered,s.estop,s.armed,s.running,s.commandedConveyor,s.commandedLift,s.commandedDogs,s.auto,s.cycleType,s.stepIndex,s.stepLabel,s.stepTotal,s.stepMode,s.waitingForStep,s.phaseLabel,s.heldControls?.join(',')].join('|');
    if(key===panelKey)return;panelKey=key;
    const control=s.controlPowered??s.power;
    const motionReady=!!control&&!!s.armed&&!s.estop&&!s.running;
    const indicators={white:!!control,red:!!control&&!s.armed,green:!!control&&!!s.running};
    panel.classList.toggle('mt-offline',!control);
    for(const lamp of panel.querySelectorAll('[data-lamp]')){
      const lit=indicators[lamp.dataset.lamp];
      lamp.classList.toggle('is-lit',lit);
      lamp.setAttribute('role','img');
      lamp.setAttribute('aria-label',lamp.querySelector('b').textContent+' '+lamp.lastElementChild.textContent+' · '+(lit?'allumé':'éteint'));
    }
    const cycleSelect=panel.querySelector('[data-setting=cycle]');
    cycleSelect.value=s.cycleType==='stack'?'stack':'unstack';
    cycleSelect.disabled=!!s.running||!control;
    const modeSelect=panel.querySelector('[data-setting=mode]');
    modeSelect.value=s.stepMode?'stepMode':'continuousMode';
    modeSelect.disabled=!control;
    const values={
      phase:!s.blockedCommand&&s.stepIndex&&s.auto?s.stepLabel:s.phaseLabel,
      count:s.stepIndex?'Étape '+s.stepIndex+'/'+s.stepTotal:'',
      power:s.power?'I · Fermé':'0 · Ouvert',
      estop:s.estop?'Accroché · tourner':'Déverrouillé'
    };
    for(const element of panel.querySelectorAll('[data-read]'))element.textContent=values[element.dataset.read]||'';
    for(const b of panel.querySelectorAll('[data-a]')){
      const k=b.dataset.a;
      if(k==='power'||k==='estop'){
        const pressed=k==='power'?!!s.power:!!s.estop;
        b.setAttribute('aria-pressed',String(pressed));
        b.title=k==='power'?(pressed?'Ouvrir Q1':'Fermer Q1'):(pressed?'Tourner pour libérer S4':'Enclencher S4');
      }else if(k==='stop')b.disabled=!s.running&&!s.waitingForStep;
      else if(k==='reset')b.classList.toggle('is-requested',!!control&&!s.estop&&!s.armed);
      else b.disabled=!motionReady&&!s.heldControls?.includes(k);
      b.classList.toggle('is-current', [s.commandedConveyor,s.commandedLift,s.commandedDogs,s.auto?'cycle':''].includes(k));
      if(k==='cycle')b.querySelector('span').textContent=s.stepMode?'Étape suivante':s.stepIndex&&!s.cycleComplete?'Poursuivre':'Lancer le cycle';
    }
  }
  function size(){
    const r=surface.getBoundingClientRect();
    if(!r.width||!r.height)return;
    w=r.width;h=r.height;dpr=min(2,window.devicePixelRatio||1);
    for(const c of [floor,canvas,lines]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
    markScene();
  }
  const obs=new ResizeObserver(size);obs.observe(surface);
  function changeZoom(n){zoom=clamp(zoom*Math.pow(1.16,n),.63,2.8);markScene();}
  function setView(name){
    [az,el]=name==='front'?[0,.14]:name==='top'?[0,PI/2-.012]:[.59,.385];
    markScene();
  }
  function resetView(){zoom=1;setView('iso');}
  function setLabels(value){
    labelsShown=!!value;labels.hidden=!labelsShown;markScene();
  }
  function hit(e){
    if(!camera)return;
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    const behind=camera.forward[2]<.075;
    let target,best=Infinity;
    for(const [key,a] of Object.entries(anchors)){
      if(behind&&!key.startsWith('inspect@')&&!environment?.stations[key])continue;
      const q=camera.project(a.p),dx=q[0]-x,dy=q[1]-y;
      const radius=max(a.r*camera.scale,key==='hmi'?10:5.5);
      const d=Math.hypot(dx,dy*(key==='hmi'?1.35:1))/radius;
      if(d<=1&&d<best){best=d;target=key;}
    }
    return target;
  }
  const pointers=new Map();
  let drag=false,start,previous,pinch=0;
  const heldCaps=new Set();
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(getSimulation&&pointers.size===1&&hit(e)==='reset'){
      heldCaps.add(e.pointerId);
      getSimulation().setControl('reset',true);
      render(getSimulation().state);
    }
    if(pointers.size===1){start=previous=[e.clientX,e.clientY];drag=false;}
    else if(pointers.size===2){drag=true;const [a,b]=[...pointers.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)){
      const a=hit(e);canvas.style.cursor=a?'pointer':'grab';canvas.title=a?anchors[a].title:'';return;
    }
    const p=[e.clientX,e.clientY];pointers.set(e.pointerId,p);
    if(pointers.size===2){
      const [a,b]=[...pointers.values()],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(pinch>0&&len>0)zoom=clamp(zoom*len/pinch,.63,2.8);
      pinch=len;markScene();return;
    }
    if(!drag&&Math.hypot(p[0]-start[0],p[1]-start[1])>=4)drag=true;
    if(drag){
      az-=(p[0]-previous[0])*.009;el=clamp(el+(p[1]-previous[1])*.007,.075,PI/2-.012);
      canvas.style.cursor='grabbing';markScene();
    }
    previous=p;
  });
  function release(e){
    if(!pointers.has(e.pointerId))return;
    if(heldCaps.delete(e.pointerId)){
      getSimulation().setControl('reset',false);render(getSimulation().state);
    }else if(pointers.size===1&&!drag&&e.type==='pointerup'){
      const key=hit(e);if(key)command(key,canvas);
    }
    pointers.delete(e.pointerId);
    if(pointers.size===1)previous=start=[...pointers.values()][0];
    canvas.style.cursor='grab';
  }
  for(const key of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(key,release);
  canvas.addEventListener('wheel',e=>{e.preventDefault();changeZoom(clamp(-e.deltaY*.008,-1.5,1.5));},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')az-=.14;
    else if(e.key==='ArrowRight')az+=.14;
    else if(e.key==='ArrowUp')el=clamp(el+.10,.075,PI/2-.012);
    else if(e.key==='ArrowDown')el=clamp(el-.10,.075,PI/2-.012);
    else if(e.key==='+')changeZoom(1);
    else if(e.key==='-')changeZoom(-1);
    else if(e.key==='Home')resetView();
    else if(e.key==='Enter'||e.key===' '){command('hmi',canvas);}
    else return;
    e.preventDefault();markScene();
  });
  size();
  function snapshot() {
    return {version:1, azimuth:az, elevation:el, zoom, labels:labelsShown, panel:!panel.hidden};
  }
  function restore(saved) {
    if (saved?.version !== 1 || ![saved.azimuth,saved.elevation,saved.zoom].every(Number.isFinite)) return false;
    az = saved.azimuth % (2 * PI);
    el = clamp(saved.elevation,.075,PI/2-.012);
    zoom = clamp(saved.zoom,.63,2.8);
    setLabels(saved.labels !== false);
    setPanel(Boolean(saved.panel));
    return true;
  }
  function destroy() {
    releasePanel();
    if(heldCaps.size)getSimulation().setControl('reset',false);
    obs.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(pressTimer);
    panelToggle?.removeEventListener('click', togglePanel);
    painter.destroy?.();
    surface.remove();
    panel.remove();
    if (ownsPanelHost) panelHost.remove();
  }
  function setAngle(value){if(Number.isFinite(Number(value))){az=Number(value)*PI/180;markScene();}}
  return {render,zoom:changeZoom,setView,setAngle,setInspection,resetView,setLabels,setPanel,notify,snapshot,restore,redraw:request,destroy};
}
