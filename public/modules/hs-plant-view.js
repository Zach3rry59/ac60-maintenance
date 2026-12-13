import {hallTheme,hallDisplay,hallSigns,buildProcess,moveProcess} from './hs-canal-halls.js';
import {storeOpening} from './hs-handles.js';
import {buildCabinets,buildShell,cabinetSigns,moveCabinet} from './hs-cabinet-view.js';
import {mushroom} from './ac60-mechanisms.js';
import {currentIssue} from './hs-line-issues.js';
import {mountSigns,buildMount,animateMount} from './hs-quai-view.js';
import {buildReceiving,moveReceiving,receivingSigns} from './hs-receiving-view.js';
import {capacity,readyCount,packet,inletSignal} from './hs-delivery.js';
import {pallet} from './hs-load-view.js';
import {entrance,baseRack,reserveCount} from './hs-porter.js';
import {panels,stations,beltZ,stockX,stockZ,coupler,clamp,dockX} from './hs-plant-line.js';
import {alignX,cargoPose,shelfY,shelfZ,truckSlot} from './hs-flow-view.js';
import {cableEnd} from './hs-coupler.js';

const unitLimit=2*capacity+16;
const dark='203235',iron='465557',alum='a5ada6',white='eee6ce',yellow='f2b533',teal='21645e',rust='994634',blue='387fa8',wood='ae754a';
const text={emergency:'ARRÊT D’URGENCE\nS4 verrouillé',reset:'À L’ARRÊT\nRéarmement S5',standby:'PRÊT',jo:'PRÊT · Jo au pupitre',feed:'Attente chargement',running:'Dépilage en cours',full:'Mise en réserve',
  call:'Lot prêt · Appeler Sylvie',queue:'Sortie pleine · Appeler Sylvie',wait:'Attente palette A',transfer:'Regroupement',blocked:'Expédition en attente\nZone de réception occupée',dock:'Attente camion',send:'Quai libre',ticket:'Valider le bon',loaded:'Chargement',gone:'Commande expédiée',
  input1:'ENTRÉES · QUA-1\nPrésence = 1',input0:'ENTRÉES · QUA-1\nPrésence = 0',paused:'À L’ARRÊT'};
const states={A:['emergency','reset','standby','jo','feed','running','full'],B:['emergency','reset','wait','transfer','blocked','dock','send','ticket','loaded','gone','input1','input0','paused','call','queue']};
const label=(t,x,y,z,width,height,bg=dark,fg=white,yaw=0,visibleGroup)=>({text:t,p:[x,y,z],width,height,bg:'#'+bg,fg:'#'+fg,yaw,visibleGroup});
function flow(c,w,h){
  c.fillStyle='#efe5c8';c.fillRect(0,0,w,h);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 34px Arial';c.fillStyle='#183d39';c.fillText('FLUX OPTIMISÉ',w*.5,h*.14,w*.92);
  c.lineWidth=12;c.strokeStyle='#a4422e';c.beginPath();c.moveTo(.74*w,h*.75);c.lineTo(w*.14,h*.75);c.lineTo(w*.14,h*.34);c.lineTo(w*.85,h*.34);c.lineTo(.85*w,h*.59);c.stroke();
  c.fillStyle='#a4422e';c.beginPath();c.moveTo(w*.79,h*.54);c.lineTo(w*.91,h*.54);c.lineTo(w*.85,h*.67);c.fill();
  c.fillStyle='#183d39';c.font='bold 26px Arial';
  for(const [t,x,y] of [['A',.28,.48],['B',.58,.48],['QUAI',.86,.8],['STOCK',.60,.9]])c.fillText(t,x*w,y*h);
}
export function plantSigns(s){
  const theme=hallTheme(s.canal?.site),stripe=theme?.base??teal;
  const front=theme?hallSigns(theme,label):[
    label('ACCUEIL',-2,2.24,5.25,2.45,.42,rust),label('SYLVIE',-2,.78,7.26,.97,.18),
    label('BUREAU DU PDG',1.45,2.26,5.25,2.78,.41,teal),label('BERNARD',1.4,.64,7.26,1.21,.19),
    label('POINTAGE  ↓',-5.892,2.04,5.394,1.206,.267,rust),label('←   ATELIER',-3.98,2.54,5.4,1.73,.35,teal),label('SORTIE',-2,2.51,10.36,1.6,.37,teal,white,Math.PI),
    label('ACCUEIL   •   SORTIE   →',-1.42,2.54,5.04,3.8,.4,teal,white,Math.PI),
    label('POINTAGE',-6.45,1.96,5.16,1.02,.21,rust,white,Math.PI/2),
    label('BADGE',-6.48,1.56,5.16,.43,.115,dark,'a9ffbf',Math.PI/2),
    label('VESTIAIRE',-6.31,2.25,3,2.28,.3,teal,white,Math.PI/2),
    label('004',-6.28,1.61,3,.32,.16,yellow,dark,Math.PI/2),
  ];
  const badges=[...front,
    label('CAFÉ',3.79,1.77,4.2,.88,.24,rust,white,Math.PI),
    label('MAGASIN CENTRAL',5.73,2.18,4.124,1.9,.26,dark,white,Math.PI),
    ...(s.mode==='free'?['1 A aM','1 A aM','KM3','KM4','6 A aM','2 A aM'].map((ref,n)=>
      label(ref,n<4?5.93+.29*(n%2):6.51,n<2||n===4?1.344:.954,4.29,.226,.052,
        n===4?rust:n===5?yellow:dark,n===5?dark:white,Math.PI)):[]),
    {...label('',1.14,1.43,5.049,2.27,1.37,dark,white,Math.PI),paint:flow},
    label('A   DÉPILAGE',-3.95,2.47,-2.46,2.57,.41,stripe),
    label('B   REGROUPEMENT',.17,2.47,-2.46,2.65,.41,stripe),
    label('QUAI   01',4.72,2.71,-2.38,2.08,.44,theme?.accent??rust),
    label('TRANSFERT   B',2.24,2.1,-2.75,1.67,.2,yellow,dark),
    label('STOCK',stockX,.58,-1.38,.72,.21),
    label('SUPPORTS   B',baseRack[0],.656,baseRack[1]+.421,1.099,.123,teal),
    ...mountSigns(label),
    label('MAINTENANCE',.41,1.523,-2.119,.56,.108,teal),
    label('SIGNALÉ',.41,1.221,-2.096,.295,.073,'a05120',white,0,'repairTag'),
    label('BON ERRONÉ',panels.B-.205,.67,-2.001,.264,.063,rust,white,0,'wrongOrder'),
    label('DOUBLE',5.906,1.125,1.82,.234,.089,white,dark,-Math.PI/2,'driverSlip'),
    ...receivingSigns(label),
    label('BON DE\nSORTIE',panels.B-.205,.78,-2.006,.25,.159,white,dark,0,'closedB'),
    label('VALIDÉ',panels.B-.205,.67,-2.002,.225,.063,teal,white,0,'validated')
  ];
  for(const [id,x] of Object.entries(panels)){
    const a=id==='A';
    badges.push(...cabinetSigns(label,id),label(id+'   •   AC60   KE50',x,1.89,-2.094,.84,.105,dark,white,0,'closed'+id),label('AIR',x-.64,1.801,-2.091,.284,.074,blue),
      label('ÉLECTRIQUE',x-.64,1.432,-2.09,.382,.085,rust),
      label('S5   RÉARMER',x-.15,1,-2.087,.303,.072,blue,white,0,'closed'+id),label('S4   ARRÊT',x+.21,1,-2.087,.302,.072,rust,white,0,'closed'+id),
      label('DOSSIER',x+.155,.526,-2.069,.311,.078,dark,white,0,'closed'+id),
      label(a?'COMMANDES A':'PUPITRE B',x-(a?0:.138),1.441,-2.067,a?.668:.385,.132,'167357','f6ffe9',0,'on'+id));
    if(!a)badges.push(label('ENTRÉES',x+.212,1.441,-2.066,.262,.132,'2a5b88','f4ffff',0,'onB'),
      label('EXPÉDIER',x-.138,1.441,-2.061,.385,.132,'176952',white,0,'shipping'));
    for(const k of states[id])badges.push(label(theme&&k==='jo'?'PRÊT':theme&&['call','queue'].includes(k)?'Lot prêt · Appeler le quai':text[k],x,1.641,-2.066,.68,.193,['emergency','blocked'].includes(k)?'a52f24':'162f3c','fff1ce',0,id+k));
  }
  return badges;
}
function shell({group,box,cyl,face},theme){
  const stripe=theme?.base??teal,path=theme?.path??'4b7870';
  group('floor');
  box(0,-.077,2.33,14.4,.144,16.56,theme?.floor??'928777');
  box(0,-.011,7.82,14,.019,5.28,theme?.floor??'b19574');
  for(let x=-6;x<=6;x+=2)box(x,-.003,2.2,.009,.006,16,'616762');
  for(let z=-5;z<=10;z+=2)box(0,-.003,z,14,.006,.009,'616762');
  box(-4.84,0,5.76,1.39,.009,9.25,path);
  box(.22,.001,.8,11.5,.008,1.43,path);
  for(const i of [-1,1]){
    box(-4.84+i*.745,.006,5.8,.059,.006,8.48,'f5dd9d');
    box(.59,.006,.8+.75*i,10.72,.006,.06,'f5dd9d');
  }
  for(let i=0;i<13;i++)box(-5.3+.925*i,.005,-.14,.48,.008,.072,yellow);
  // Scuffed pedestrian arrows, painted directly on the concrete.
  for(const z of [8.8,6.37,2.81]){
    face([[-5.21,.012,z],[-4.47,.012,z],[-4.84,.012,z-.46]],'fcdf96');
    box(-4.84,.01,z+.15,.21,.005,.32,'fcdf96');
  }
  group('walls');
  box(0,2.45,-5.84,14.44,4.95,.23,theme?.wall??'bcb8a4');
  box(0,.758,-5.7,14,1.51,.055,theme?.base??'52655f');
  box(-7.14,2.41,2.37,.28,4.85,16.4,theme?.wall??'cbbd9e');
  box(7.14,2.41,6.32,.28,4.85,8.48,theme?.wall??'bfbca8');
  box(7.14,2.41,-.89,.28,4.85,.56,theme?.wall??'bfbca8');
  box(7.14,3.8,.74,.28,2.25,2.8,iron);
  box(7.14,4,-3.47,.28,1.72,4.67,iron);
  box(0,2,10.57,14.36,4,.23,theme?.wall??'cbbd9e');
  box(1.73,1.94,5.155,10.55,3.88,.15,theme?.wall??'d4c6a9');
  box(1.73,.48,5.151,10.54,.96,.175,stripe);
  box(0,4.91,2.24,14.44,.15,16.75,theme?.ceiling??'65655e');
  box(0,3.34,7.84,14,.14,5.36,theme?.ceiling??'9b8e79');
  box(-2,1.16,10.418,1.86,2.32,.08,stripe);
  box(-2,1.516,10.365,1.611,1.21,.033,'91b5bd');box(-2,.9,10.28,1.33,.06,.076,yellow);
  box(-4.24,2.54,5.25,2.3,.52,.24,iron);
  box(-5.472,2.34,5.19,.084,.886,.075,stripe);
  if(!theme)box(-5.89,2.04,5.29,1.24,.29,.185,dark);
  box(-6.917,1.53,5.07,.148,3.06,.92,stripe);
  for(const x of theme?[3.08,5.73]:[-5.7,-3.05,-.4,2.25,4.9]){
    box(x,3.57,-5.659,2.47,1.674,.106,dark);
    for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(x+(i-1)*.8,3.18+j*.78,-5.584,.735,.71,.051,['bfcece','b4c6ca','ffe2b7'][(i+j)%3]);
    box(x,2.72,-5.52,2.58,.13,.43,iron);
  }
  for(const z of [-5.3,-1.57,2.4,5.02]){
    box(0,4.31,z,14,.33,.13,dark);
    for(const x of [-6.87,6.87])box(x,2.16,z,.22,4.33,.22,iron);
    for(const x of [-4.3,.1,4.5]){
      box(x,3.97,z,2.72,.115,.39,iron);box(x,3.89,z,2.56,.075,.34,theme?.light??'fff3d4');
      for(const d of [-1,1])box(x+d*1.14,4.116,z,.026,.29,.026,alum);
    }
  }
  for(const x of [-6.66,-6.51,-6.33])cyl([x,3.38,-5.57],[x,3.38,5.05],.065,x===-6.51?rust:iron,7);
  for(const [x,y,z,w] of [[-3.95,2.47,-2.54,2.65],[.17,2.47,-2.54,2.73],[4.72,2.71,-2.46,2.16]]){
    box(x,y,z,w,.49,.147,dark);
    for(const d of [-1,1])box(x+d*(w*.42),(4.5+y)/2,z,.031,4.5-y,.027,dark);
  }
  box(18,-.116,-3.45,24,.24,12,'6a655b');
  box(15,1.84,-7.16,21,3.7,.26,'ac9b88');
  for(let i=0;i<7;i++)box(7.6+i*2.7,2.54,-6.97,1.83,.77,.15,'748b8d');
}
function reception({group,box,cyl}){
  group('reception');
  for(const [x,y,w] of [[-2.04,.972,2.98],[1.73,.865,3.25]]){
    box(x,y/2,6.91,w-.09,y,.6,x<0?teal:wood);
    box(x,y,6.88,w,.076,.785,'a36945');
    box(x,y+.045,6.88,w-.03,.021,.764,'c49363');
    box(x,.09,7.225,w,.18,.04,dark);
    box(x,.31,7.225,w,.014,.04,'e3c18c');
    for(let i=0;i<5;i++)box(x+.87+(i%2)*.028,y+.077+i*.038,6.96,.415,.038,.31,i%2?white:'beae94');
    box(x-.91,y+.096,6.844,.34,.075,.21,dark);
    box(x-.91,y+.337,6.844,.077,.48,.06,iron);
    box(x-.91,y+.43,6.91,.54,.343,.095,dark);
    for(let i=0;i<3;i++)box(x-.91,y+.512-i*.03,6.96,.255,.012,.008,iron);
  }
  box(-.315,1.28,6.24,.17,2.56,2,teal);
  box(-2.39,1.083,7.086,.364,.02,.28,white);
  cyl([-2.53,1.105,7.02],[-2.25,1.112,7.14],.012,blue);
  box(-2.43,1.06,6.71,.295,.088,.2,dark);
  for(const d of [-1,1])box(-2.43+d*.129,1.124,6.71,.045,.086,.2,iron);
  group('bell');
  for(const [y,r,h,c] of [[1.033,.132,.04,dark],[1.085,.106,.08,'d3a445'],[1.135,.056,.028,'f9d56d'],[1.166,.021,.052,iron],[1.19,.041,.019,yellow]])
    cyl([-2,y-h/2,7.04],[-2,y+h/2,7.04],r,c,16,.48);
  group('badge');
  box(1.37,.949,7.079,.246,.024,.17,'f8ebbb');
  box(1.32,.968,7.078,.073,.018,.105,blue);box(1.43,.965,7.09,.095,.013,.031,dark);
}
function frontDesk(g,theme){
  const {group,box,cyl}=g;
  if(theme)hallDisplay(g,theme);else reception(g);
  group('lobby');
  box(5.58,.345,5.786,2.69,.272,.823,theme?.accent??'994739');
  box(5.58,.716,5.423,2.68,.64,.184,theme?.accent??'994739');
  for(const x of [4.57,5.55,6.5])box(x,.11,5.8,.097,.22,.69,dark);
  box(5.423,.51,5.766,.317,.052,.418,white);
  if(!theme){
    box(-6.73,1.433,5.16,.37,.708,.65,'294949');box(-6.552,1.364,5.16,.069,.492,.558,alum);
    box(-6.504,1.36,5.16,.034,.099,.46,dark);box(-6.47,1.333,5.16,.066,.028,.4,blue);
    box(-6.5,1.973,5.16,.059,.264,1.077,dark);
  }
  box(-6.42,2.24,3,.15,.37,2.39,dark);
  for(let i=-2;i<=2;i++){
    const z=3+.52*i;
    box(-6.672,1.033,z,.65,2.066,.51,iron);box(-6.314,1.078,z,.049,1.88,.464,theme?.base??(i?'507771':'c08135'));
    for(let j=0;j<4;j++)box(-6.28,1.91-.052*j,z,.013,.018,.312,dark);
    box(-6.25,1.12,z+.128,.067,.187,.041,dark);
  }
  box(3.8,1,4.68,1.14,2,.81,'7f372e');box(3.8,1.38,4.226,1,.48,.092,iron);
  box(3.8,.9,4.24,.48,.45,.13,dark);box(3.8,.663,4.157,.54,.067,.267,alum);
  group('coffeeCup');
  cyl([3.8,.699,4.12],[3.8,.865,4.12],.069,white,9);
  group('coffeeMachine');
  for(const d of [-1,0,1])cyl([3.8+d*.193,1.38,4.183],[3.8+d*.193,1.38,4.14],.052,d?yellow:'6ddf87',12);
  box(3.83,.56,4.058,1.047,.042,.355,iron);
  for(const [id,x,col] of [['can2',3.47,rust],['can3',3.643,yellow],['plastic',4.17,teal]]){
    group('coffee'+id);
    cyl([x,.581,4.012],[x,.741,4.012],.057,col,10);
    cyl([x,.74,4.012],[x,.752,4.012],.057,alum,10);
    cyl([x,.589,4.012],[x,.616,4.012],.058,white,10);
    if(id==='plastic')cyl([x,.752,4.012],[x,.854,4.012],.025,teal,8);
  }
  group('store');
  box(5.73,1.21,4.981,2.16,2.42,.137,'514237');
  box(5.73,2.216,4.598,2.16,.41,.921,'725439');
  for(const y of [.074,1.61,1.943])box(5.73,y,4.613,2.16,.069,.717,wood);
  box(5.296,.841,4.607,.058,1.52,.655,'896146');
  for(const y of [.561,.954,1.344])box(6.017,y,4.613,1.419,.046,.638,'866445');
  for(const d of [-1,1])box(5.73+d*1.04,1.061,4.64,.098,2.108,.815,'775239');
  for(const d of [-1,1]){
    group('storeDoor'+d);
    box(5.73+d*.518,1.057,4.22,1.019,1.915,.094,wood);
    box(5.73+d*.082,1.307,4.13,.052,.331,.093,dark);
    for(const y of [.28,1.84])box(5.73+d*.524,y,4.162,.934,.094,.035,'805432');
  }
  group('storeWeb');
  for(let i=0;i<6;i++)cyl([5.298,1.581,4.138],[5.415+i*.094,1.236+i*.057,4.14],.004,white,4);
  for(const t of [.36,.65,1])cyl([5.298+.117*t,1.581-.345*t,4.134],[5.298+.587*t,1.581-.06*t,4.137],.004,white,4);
  group('storeSpider');
  cyl([5.605,1.612,4.302],[5.605,1.392,4.302],.003,white,5);
  box(5.605,1.38,4.304,.052,.076,.044,dark);
  for(const d of [-1,1])for(let i=0;i<4;i++)cyl([5.605,1.36+i*.014,4.301],[5.605+.066*d,1.331+i*.029,4.301],.005,dark,4);
  for(const i of [1,2,5,6]){
    group('storeFuse'+i);
    const x=i<3?5.64+.29*i:6.51,y=i===6?1.037:1.428;
    box(x,y,4.441,.245,.12,.195,white);
    box(x,y+.039,4.441,.247,.028,.198,i===5?rust:i===6?yellow:teal);
    cyl([x-.073,y-.011,4.333],[x+.073,y-.011,4.333],.021,iron,10);
    for(const d of [-1,1])cyl([x+.054*d,y-.011,4.333],[x+.084*d,y-.011,4.333],.025,yellow,10);
  }
  for(const n of [2,3]){
    group('storeContactor'+n);
    const x=5.93+.29*(n%2);
    box(x,1.101,4.448,.188,.243,.213,'34434d');
    box(x,1.101,4.335,.178,.208,.035,'dfe2d7');
    box(x,1.108,4.309,.119,.074,.025,'156260');
    box(x,1.108,4.295,.054,.043,.009,'29343c');
    for(const dy of [-.077,.077])for(const dx of [-.053,0,.053]){
      cyl([x+dx,1.101+dy,4.319],[x+dx,1.101+dy,4.311],.018,'424f56',7);
      box(x+dx,1.101+dy,4.309,.019,.004,.005,'b2b4af');
    }
  }
  group('storeBucket');
  for(let i=0;i<4;i++)cyl([5.69,.105+.076*i,4.514],[5.69,.181+.076*i,4.514],.135+.013*i,alum,12);
  cyl([5.69,.407,4.514],[5.69,.412,4.514],.153,dark,12);
  for(const d of [-1,1])cyl([5.69+.174*d,.353,4.514],[5.69,.213,4.316],.008,iron,6);
  group('storeBroom');
  cyl([5.088,.211,4.511],[4.852,1.542,4.596],.024,'d8a872',8);
  box(5.026,.255,4.511,.354,.085,.179,teal);
  for(let i=0;i<11;i++)box(4.866+i*.032,.166,4.511,.027,.118,.123,i%2?wood:yellow);
}

function panel(g,id,x){
  const {group,box,cyl,rod}=g;
  buildShell(g,id,x);
  box(x,1.56,-2.1,.813,.45,.054,dark);
  box(x,1.563,-2.074,.744,.409,.008,'141d1b');
  const disc=(dx,y,z,r,d,col)=>cyl([x+dx,y,z],[x+dx,y,z+d],r,col,16);
  disc(.215,1.18,-2.1,.126,.041,yellow);disc(-.15,1.18,-2.1,.089,.033,dark);
  group('supply'+id);
  disc(-.64,1.61,-2.11,.124,.082,dark);disc(-.64,1.61,-2.031,.101,.019,white);
  rod([x-.64,1.61,-2.007],[x-.58,1.669,-2.007],.009,rust);
  rod([x-.86,.18,-2.34],[x-.86,1.61,-2.34],.043,blue);
  rod([x-.86,1.61,-2.34],[x-.64,1.61,-2.122],.052,blue);
  disc(-.64,1.24,-2.1,.141,.041,rust);disc(-.64,1.24,-2.057,.103,.015,dark);
  box(x-.64,1.37,-2.047,.032,.032,.026,yellow);
  box(x-.78,.564,-1.991,.315,.054,.299,iron);
  rod([x-.86,.09,-2.002],[x-.86,.264,-2.002],.035,dark);
  group('front'+id);
  box(x+.152,.754,-2.066,.35,.404,.071,iron);
  box(x+.152,.607,-2.004,.37,.094,.1,alum);
  if(id==='B')box(x-.205,.754,-2.043,.283,.364,.072,'e5d4b7');
  group('book'+id);
  box(x+.152,.793,-2.001,.268,.344,.059,white);
  box(x+.152,.793,-1.965,.278,.344,.022,id==='A'?teal:blue);
  box(x+.151,.855,-1.946,.192,.086,.009,white);
  group('estop'+id);mushroom(g,x+.215,1.18,-2.056,1.1);
  group('push'+id);disc(-.15,1.18,-2.067,.073,.049,'287acf');
  group('on'+id);disc(.414,1.876,-2.096,.036,.027,'a5ff80');
  group('plug'+id);
  const a=coupler(x,0);
  cyl([a[0],a[1],a[2]-.064],[a[0],a[1],a[2]+.095],.102,'d75931',14);
  cyl([a[0],a[1],a[2]+.083],[a[0],a[1],a[2]+.134],.081,dark,14);
  for(const off of [.012,.044,.077])cyl([a[0],a[1],a[2]+off],[a[0],a[1],a[2]+off+.012],.108,rust,14);
  box(a[0],a[1]+.067,a[2]+.136,.032,.048,.009,yellow);
  box(a[0],a[1]-.091,a[2]+.052,.092,.183,.092,'df712e');
  for(let i=0;i<6;i++){
    group('lead'+id+i);
    cyl([0,0,0],[0,1,0],.025,dark,7);
  }
  for(const name of states[id])group(id+name);
}
function mechanisms({group,box,cyl,rod},id,x){
  group('frame'+id);
  for(const d of [-1,1]){
    for(const z of [beltZ-.58,beltZ+.58]){
      box(x+d*.586,1.1,z,.078,2.2,.078,alum);
      box(x+d*.586,1.1,z+.039,.021,2.19,.006,iron);
      box(x+d*.586,.085,z,.189,.17,.182,dark);
    }
    box(x+d*.59,1.89,beltZ,.044,.073,1.19,yellow);
    box(x+d*.59,.35,beltZ,.056,.09,1.19,iron);
    box(x+d*.59,2.18,beltZ,.088,.08,1.26,alum);
    const z=beltZ+.589*d;
    box(x,2.18,z,1.24,.088,.093,alum);
    box(x,1.902,z,1.132,.063,.043,yellow);
    box(x,.294,z,1.13,.098,.064,iron);
    for(const side of [-1,1])box(x+side*.517,1.14,z,.044,1.55,.04,yellow);
    for(let i=-5;i<=5;i++)box(x+i*.09,1.668,z,.009,.42,.009,'bd8d34');
    for(let i=0;i<4;i++)box(x,1.43+.112*i,z,1.045,.009,.009,'ce9632');
  }
  box(x,.36,beltZ,.84,.16,.71,dark);
  box(x,.45,beltZ,.62,.082,.6,blue);
  rod([x-.374,.14,beltZ-.473],[x-.374,2.16,beltZ-.473],.026,iron);
  for(const d of [-1,1]){
    group('dog'+id+d);
    box(x+d*.395,.932,beltZ,.278,.041,.684,iron);
    box(x+d*.459,.905,beltZ,.186,.033,.728,yellow);
  }
  group('lift'+id);
  box(x,.549,beltZ,.49,.089,.819,'2e789a');
  for(const d of [-1,1])box(x+d*.193,.589,beltZ,.082,.037,.82,alum);
  box(x,.43,beltZ,.186,.231,.383,iron);
}
function dock(g){
  const {group,box,cyl,rod}=g;
  group('conveyor');
  for(const d of [-1,1])box(-1.28,.499,beltZ+d*.448,4.93,.134,.078,iron);
  for(let i=0;i<18;i++){
    const x=-2.89+.19*i;
    cyl([x,.552,beltZ-.445],[x,.552,beltZ+.445],.051,i%2?alum:iron,8);
  }
  for(const x of [-2.26,-1.34,-.16])for(const d of [-1,1])box(x,.232,beltZ+.443*d,.085,.464,.091,iron);
  // A · the feed rollers meet the raised pallet at 0.97 m.
  for(const d of [-1,1]){
    box(stations.A+d*.368,.87,-2.14,.076,.16,1.42,teal);
    for(const z of [-1.56,-2.74])box(stations.A+d*.368,.417,z,.072,.834,.072,iron);
    box(stockX+d*.328,.408,stockZ,.074,.816,.779,dark);
    box(d<0?1.57:2.04,2.056,beltZ+d*.533,d<0?2.10:3.04,.145,.096,yellow);
    box(2.49,.997,beltZ+d*.533,.11,1.994,.087,iron);
  }
  box(stations.A,.699,-1.49,.755,.224,.082,teal);
  for(let i=0;i<11;i++){
    const z=-1.52-i*.135;
    cyl([stations.A-.34,.92,z],[stations.A+.34,.92,z],.05,i%2?iron:alum,9);
  }
  group('feedDetector');
  for(const d of [-1,1]){
    const x=stations.A+d*.378;
    box(x,.98,-1.58,.061,.284,.064,iron);
    box(x,1.058,-1.58,.079,.095,.135,dark);
    box(x-d*.043,1.052,-1.58,.01,.067,.062,d<0?'fbefa6':'ae2926');
  }
  group('feedEye');
  box(-2.972,1.083,-1.501,.048,.045,.02,yellow);
  group('feedFault');
  box(-2.972,1.083,-1.501,.052,.054,.023,'fc3321');
  group('feedStop');
  for(const d of [-1,1])box(stations.A+d*.182,1.005,-2.316,.088,.117,.037,yellow);
  group('retainerA');
  for(const d of [-1,1]){
    box(stations.A+d*.35,1.166,beltZ,.213,.053,.74,yellow);
    box(stations.A+d*.445,1.31,beltZ,.049,.309,.74,iron);
  }
  group('transfers');
  box(stockX,.8,stockZ,.756,.097,.832,teal);
  box(stockX,.538,stockZ+.399,.71,.256,.052,dark);
  // A separate low stand for Jo's empty large pallets.
  const [rackX,rackZ]=baseRack;
  box(rackX,.656,rackZ,1.233,.148,.833,teal);
  for(const d of [-1,1])box(rackX+d*.507,.299,rackZ,.113,.598,.783,iron);
  for(let i=0;i<3;i++){group('spareBase'+i);pallet(g,true);}
  group('loader');
  for(let i=0;i<7;i++){
    const z=-2.21-.115*i;
    cyl([2.994,.681,z],[4.209,.681,z],.049,i%2?alum:iron,8);
  }
  for(const d of [-1,1]){
    box(3.60+d*.614,.598,-2.562,.044,.17,.803,teal);
    box(3.60+d*.614,.288,-2.207,.069,.576,.068,dark);
    const x=dockX+d*.672;
    for(const z of [shelfZ+.411,shelfZ-.411])box(x,1.88,z,.079,3.76,.074,iron);
    box(x,3.756,shelfZ,.104,.123,.93,yellow);
    box(x,.34,shelfZ,.103,.123,.93,yellow);
    box(x,1.89,shelfZ+.50,.055,3.713,.094,alum);
  }
  for(let i=0;i<capacity;i++){
    const y=shelfY(i);
    for(const d of [-1,1]){
      box(dockX+d*.565,y-.102,shelfZ,.174,.064,.925,teal);
      box(dockX+d*.565,y-.102,shelfZ+.467,.17,.064,.011,yellow);
    }
    box(dockX,y-.052,shelfZ-.432,1.31,.112,.045,iron);
  }
  // The travelling fork fits between the fixed rails on every level.
  group('carrier');
  for(const d of [-1,1]){
    box(d*.334,-.103,0,.148,.065,.768,yellow);
    box(d*.334,-.13,0,.081,.017,.737,iron);
  }
  group('outRollers');
  for(let i=0;i<16;i++){
    const x=4.025+i*.143;
    const w=x<4.86?.504:1.266;
    cyl([x,.674,beltZ-w],[x,.674,beltZ+w],.056,i%2?alum:iron,9);
  }
  for(const d of [-1,1]){
    box(4.414,.579,beltZ+d*.531,1,.144,.078,teal);
    box(5.562,.579,beltZ+d*1.292,1.347,.151,.078,teal);
    for(const x of [4.966,6.148])box(x,.273,beltZ+d*1.222,.088,.546,.079,iron);
    box(alignX+d*.386,.721,beltZ,.078,.022,2.512,dark);
  }
  for(const x of [4.185,5.63,6.32])box(x,.49,-2.132,.084,.98,.088,yellow);
  for(const y of [.387,.813])box(5.25,y,-2.132,2.123,.067,.066,yellow);
  box(4.268,.873,-2.215,.063,.563,.095,iron);
  box(4.18,1.10,-2.21,.194,.08,.071,iron);
  box(4.085,1.104,-2.18,.207,.184,.146,dark);
  group('loadingFault');
  box(4.085,1.107,-2.096,.125,.095,.034,'fc3723');
  group('loadingEye');
  box(4.085,1.107,-2.096,.105,.072,.034,'90eebe');
  group('intercom');
  box(.41,.725,-2.327,.082,1.45,.113,iron);
  box(.41,1.495,-2.208,.588,.173,.162,iron);
  box(.41,1.276,-2.218,.326,.388,.162,'a9a791');
  for(let i=0;i<5;i++)box(.41,1.385-i*.022,-2.13,.205,.009,.021,iron);
  cyl([.41,1.205,-2.16],[.41,1.205,-2.109],.062,teal,10);
  group('repairTag');
  box(.41,1.243,-2.105,.298,.117,.012,yellow);
  group('signalCall');
  box(.533,1.213,-2.109,.031,.069,.021,yellow);
  group('wrongOrder');
  box(panels.B-.205,.668,-2.013,.253,.078,.018,rust);
  group('driverSlip');
  box(6.039,.904,1.82,.049,.65,.054,iron);
  box(5.942,1.127,1.82,.065,.295,.273,white);
  box(5.902,1.232,1.82,.019,.042,.101,iron);
  group('labelObstruction');
  box(4.57,1.188,-2.117,.274,.32,.037,'d7bc82');
  for(let i=0;i<6;i++)box(4.48+.034*i,1.177,-2.096,i%2?.014:.022,.14,.006,iron);
  rod([4.571,1.33,-2.13],[4.438,1.486,-2.11],.012,wood);
  buildMount(g);
  group('fork');
  box(0,.761,0,.281,.123,1.01,teal);
  for(const d of [-1,1]){
    box(0,.37,d*.461,.081,.732,.054,iron);
    box(0,-.071,d*.313,.295,.052,.334,yellow);
  }
  for(let i=0;i<=capacity;i++){group('big'+i);pallet(g,true);}
  for(let i=1;i<=unitLimit;i++){group('unit'+i);pallet(g);}
  for(let i=0;i<4;i++){group('arrival'+i);pallet(g);}
  group('truck');
  box(8.309,.596,beltZ,4.117,.179,2.733,iron);
  box(8.309,.701,beltZ,4.116,.056,2.695,'987149');
  box(8.318,2.571,beltZ,4.13,.134,2.743,'eadfc4');
  box(8.318,1.617,beltZ-1.339,4.12,1.88,.085,rust);
  box(10.347,1.617,beltZ,.111,1.88,2.69,white);
  // Nine guides flush with the bed. The side curtain is rolled up.
  for(let i=0;i<capacity;i++){
    const [x,,z]=truckSlot(i);
    for(const d of [-1,1])box(x,.732,z+d*.408,1.237,.006,.02,'f8d679');
    box(x+.62,.733,z,.021,.007,.81,'dfb63a');
  }
  for(const x of [6.286,10.347])box(x,1.617,beltZ+1.339,.106,1.88,.088,rust);
  box(8.318,2.392,beltZ+1.339,4.133,.239,.116,rust);
  box(8.317,.636,beltZ+1.367,4.105,.121,.038,'d9d2b7');
  for(let i=0;i<9;i++)box(6.43+.447*i,.638,beltZ+1.39,.212,.064,.012,i%2?rust:yellow);
  for(const z of [-1.25,1.25])box(6.242,.573,beltZ+z,.05,.101,.138,'f0582d');
  box(11.37,1.217,beltZ,1.842,1.751,2.328,'a64932');
  box(11.458,1.724,beltZ+.017,1.617,.593,2.337,'243f48');
  box(11.37,2.06,beltZ,1.97,.092,2.404,rust);
  box(11.281,1.755,beltZ+1.193,.081,.65,.065,rust);
  box(11.509,1.278,beltZ+1.185,.259,.044,.052,dark);
  box(11.922,1.735,beltZ+1.25,.182,.241,.124,iron);
  box(12.285,.585,beltZ,.184,.198,2.371,alum);
  for(const x of [7.31,9.857,11.72])for(const d of [-1,1]){
    cyl([x,.392,beltZ+d*.774],[x,.392,beltZ+d*1.249],.387,dark,14);
    cyl([x,.392,beltZ+d*1.246],[x,.392,beltZ+d*1.271],.188,alum,12);
  }
  group('shutter');box(6.279,0,beltZ,.068,1,2.587,white);
  for(let i=-4;i<=4;i++)box(6.227,i*.108,beltZ,.033,.019,2.585,alum);
  group('shipping');group('validated');
}
// Le numéro reste sur le même casier dans toutes les poses calculées
// par cargoPose. Le reste de la ligne garde ses palettes ordinaires.
function crate({group,box,cyl},n){
  group('witness'+n);
  const c=n===42?'1e676e':'375567',edge='62a195';
  box(0,.086,0,.526,.032,.679,c);
  for(const d of [-1,1]){
    box(0,.163,d*.327,.528,.143,.029,c);
    box(.249*d,.163,0,.03,.143,.65,c);
    box(0,.235,d*.328,.538,.024,.038,edge);
    box(d*.251,.235,0,.036,.024,.682,edge);
    for(let i=-2;i<=2;i++)box(.103*i,.161,d*.344,.015,.136,.013,edge);
  }
  for(const x of [-.157,0,.157])for(const z of [-.22,-.074,.074,.22]){
    const glass=(x<0?'24856a':'2c9593');
    cyl([x,.101,z],[x,.241,z],.057,glass,7);
    cyl([x,.241,z],[x,.261,z],.044,'51afa3',7);
    cyl([x,.261,z],[x,.309,z],.025,glass,7);
    cyl([x,.309,z],[x,.322,z],.032,'e1ca8c',7);
  }
  if(n!==42)return;
  // Autocollant sur les deux faces, chiffres en relief.
  for(const d of [-1,1]){
    box(0,.171,d*.355,.278,.154,.014,'ff740c');
    const ink=(x,y,w,h)=>box(x*d,.171+y,d*.364,w,h,.006,'fff5d8');
    ink(-.095,.028,.017,.068);ink(-.064,0,.08,.015);ink(-.034,0,.018,.116);
    for(const y of [-.049,0,.049])ink(.062,y,.08,.017);
    ink(.094,.026,.016,.047);ink(.03,-.026,.016,.047);
  }
}
export function buildHall(g,theme){
  shell(g,theme);frontDesk(g,theme);
  if(theme)buildProcess(g,theme);
  for(const id of ['A','B']){panel(g,id,panels[id]);mechanisms(g,id,stations[id]);}
  buildCabinets(g);
  dock(g);buildReceiving(g);
  if(theme===hallTheme('verrerie'))for(const n of [42,43,44])crate(g,n);
  groupMarker(g);
}
function groupMarker(g){
  g.group('witnessStripe');
  g.box(0,0,.398,.345,.098,.012,'ef8d28');
  for(const x of [-.132,.132])g.box(x,0,.408,.022,.099,.009,'fff1c1');
}


function panelState(id,m,l,occupied){
  if(!m.controlPowered)return '';
  if(m.estop)return 'emergency';
  if(!m.armed)return 'reset';
  if(id==='A')return !l.incident?'jo':!l.runA||l.stage!=='production'?'standby':l.raiseA||l.buffer&&!l.inA?'full':l.inA?'running':'feed';
  if(l.inputs)return 'input'+Number(occupied);
  if(l.stage==='gone')return 'gone';
  if(l.pausedB)return 'paused';
  if(l.stage==='loading'||l.stage==='truck')return 'loaded';
  if(l.output.length&&!l.running)return !l.pickup?(l.output.length===capacity?'queue':'call'):l.dock<1?'dock':occupied?'blocked':l.ticket?'send':'ticket';
  return l.inB||l.fork?'transfer':'wait';
}
const transform=(x,y,z,angle=0,scaleY=1)=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  return [c,0,-s,0,0,scaleY,0,0,s,0,c,0,x,y,z,1];
};
function cable(parts,id,end){
  const x=panels[id],origin=coupler(x,0);
  parts['plug'+id].shift=end.map((v,i)=>v-origin[i]);
  let [u,v,w]=[x-.86,.26,-2.002];
  for(let i=0;i<6;i++){
    const t=(i+1)/6;
    const a=origin[0]-.08+(end[0]-origin[0]+.08)*t-(id==='A'?.38:.24)*Math.sin(t*Math.PI);
    const b=.26+(end[1]-.415)*t,c=-2.002+(end[2]+2.063)*t;
    const dx=a-u,dy=b-v,dz=c-w,n=Math.hypot(dx,dy);
    parts['lead'+id+i].matrix=[dy/n,-dx/n,0,0,dx,dy,dz,0,0,0,1,0,u,v,w,1];
    u=a;v=b;w=c;
  }
}
export function moveHall(parts,frame,s,inv,m,occupied,pose){
  const l=s.line;
  if(s.canal?.site)moveProcess(parts,frame);
  parts.badge.visible=!s.canal?.site&&inv.object('badge')?.place==='desk';
  const opening=storeOpening(s),open=opening>.2;
  for(const id of ['can2','can3','plastic'])parts['coffee'+id].visible=inv.object(id)?.place==='coffee';
  parts.storeWeb.visible=!open;parts.storeSpider.visible=open;
  parts.storeBroom.visible=inv.object('broom')?.place==='closet';
  parts.storeBucket.visible=inv.object('bucket')?.place==='closet';
  for(const i of [1,2]){
    parts['storeFuse'+i].visible=s.mode==='free'?!!inv.at('magasin/'+(i-1)):
      s.canal?s.canal.site==='froid'&&i===1&&inv.object('canal/froid/rechange')?.place==='magasin/froid':
      inv.object('parcel/fuse'+i)?.place==='closet';
    parts['storeContactor'+(i+1)].visible=s.mode==='free'&&!!inv.at('magasin/'+(i+1));
    parts['storeFuse'+(i+4)].visible=s.mode==='free'&&!!inv.at('magasin/'+(i+3));
  }
  for(const d of [-1,1]){
    const hinge=5.73+d*1.027,angle=-d*1.43*opening,c=Math.cos(angle),sn=Math.sin(angle);
    parts['storeDoor'+d].matrix=transform(hinge-hinge*c-4.22*sn,0,4.22-4.22*c+hinge*sn,angle);
  }
  parts.bell.visible=!s.canal?.site&&!s.facts.bellHidden;
  animateMount(parts,s,inv,pose);
  moveReceiving(parts,l);
  const issue=currentIssue(l);
  parts.wrongOrder.visible=parts.driverSlip.visible=!!l.orderMismatch;
  parts.labelObstruction.visible=!!inv.at('beam')?.id.startsWith('loose-slip/');
  parts.repairTag.visible=issue?.phase==='service';
  parts.signalCall.visible=!!issue&&['cell','link','q2'].includes(issue.kind);
  parts.signalCall.glow=.56;
  const parcel=packet(l);
  for(let i=0;i<4;i++){
    const mesh=parts['arrival'+i];
    mesh.visible=!!parcel?.open&&i<parcel.ids.length;
    mesh.shift=[entrance[0],.836+.14*i,entrance[1]];
  }
  parts.validated.visible=!!l.ticket;
  parts.shipping.visible=readyCount(l)>0&&(!l.running||l.stage!=='production')&&m.B.controlPowered;
  for(const id of ['A','B']){
    const state=m[id],status=panelState(id,state,l,occupied);
    for(const key of states[id])parts[id+key].visible=status===key;
    parts['book'+id].visible=!!inv.at('rack'+id);
    parts['on'+id].visible=state.controlPowered;
    parts['on'+id].glow=.62;
    parts['estop'+id].shift=[0,0,state.estop?-.038:0];
    parts['push'+id].shift=[0,0,l['push'+id]?-.024:0];
    parts['lift'+id].shift=[0,.37*state.height,0];
    for(const d of [-1,1])parts['dog'+id+d].shift=[(1-state.dogExtension)*d*.134,0,0];
    cable(parts,id,id==='A'?cableEnd(l):coupler(panels.B,+l.connectedB));
    moveCabinet(parts,s,id,state,states[id]);
  }
  const {positions,fork,truckX,bases,shuttle,shift}=cargoPose(l,m);
  const spares=reserveCount(l);
  for(let i=0;i<3;i++){
    const part=parts['spareBase'+i];
    part.visible=i<spares;
    part.shift=[baseRack[0],.80+.14*i,baseRack[1]];
  }
  parts.carrier.shift=shuttle;
  parts.retainerA.shift=[0,.14*shift,0];
  parts.feedEye.visible=inletSignal(l)&&l.jam!=='inlet';
  parts.feedStop.shift=[0,l.jam==='inlet'?0:-.15,0];
  parts.feedFault.visible=l.jam==='inlet';
  parts.loadingFault.visible=l.jam==='loading';
  parts.loadingEye.visible=occupied&&l.jam!=='loading';
  parts.feedFault.glow=parts.loadingFault.glow=.9;
  parts.feedEye.glow=parts.loadingEye.glow=.46;
  if(parts.witness42)for(const n of [42,43,44]){
    const part=parts['witness'+n],p=positions.get('temoin/verrerie/'+n);
    part.visible=!!p;
    if(p)part.matrix=transform(p.x,p.y,p.z,p.yaw);
  }
  const marker=l.trial&&!parts.witness42&&positions.get(l.trial.id);
  parts.witnessStripe.visible=!!marker;
  if(marker)parts.witnessStripe.matrix=transform(marker.x,marker.y,marker.z,marker.yaw);
  let i=0;
  for(const p of positions.values()){
    const part=parts['unit'+(++i)];
    if(!part)break;
    part.visible=true;part.matrix=transform(p.x,p.y,p.z,p.yaw);
  }
  while(i<unitLimit)parts['unit'+(++i)].visible=false;
  for(let k=0;k<=capacity;k++){
    const base=parts['big'+k];
    base.visible=!!bases[k];
    if(base.visible)base.matrix=transform(...bases[k]);
  }
  parts.fork.shift=fork;
  parts.truck.shift=[truckX,0,0];parts.truck.visible=l.dock>0&&l.stage!=='gone';
  const door=l.received?clamp(l.progress/.225):clamp((1-l.dock)/.23);
  parts.shutter.visible=parts.truck.visible&&door>0;
  parts.shutter.matrix=transform(truckX,2.52-door*.887,0,0,door*1.774);
}
