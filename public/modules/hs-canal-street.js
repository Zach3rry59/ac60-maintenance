import {aftermathTargets,mealSolid,aftermathSigns,syncAftermath,buildAftermath,aftermathActors,animateAftermath} from './hs-after-view.js';
// Le Canal : deux quais, le pont piéton central et la passerelle à l’est.
// Les coordonnées des entrées servent aussi aux enseignes et aux collisions.
import {streetKit,placard} from './hs-street-kit.js';
import {buildActors} from './hs-actors.js';
import {factories,market,terraces,house,riverfront,trees,bicycles} from './hs-canal-decor.js';

const works=[
  {id:'verrerie',x:-9,name:'VERRERIE DU CANAL',color:'126970',badge:'01'},
  {id:'brasserie',x:0,name:'BRASSERIE DU PONT',color:'973d27',badge:'02'},
  {id:'froid',x:9,name:'FROID DES DOCKS',color:'235085',badge:'03'}
];
const shops=[
  {id:'epicerie',x:-8.8,name:'CHEZ NINA',color:'27674c',sub:'ÉPICERIE   •   CAFÉ'},
  {id:'quincaillerie',x:0,name:'QUINCAILLERIE',color:'b14b29',sub:'DU PONT   •   OUTILLAGE'}
];
const lime='ffecbc',dark='203647',pi=Math.PI;
const labels=[
  ...works.flatMap(({x,color,badge,name})=>[
    placard(name,[x,3.54,-8.245],6.82,.81,color,lime,{wear:.4}),
    placard(badge+'  /  ACCUEIL',[x,2.4,-8.225],1.84,.337,dark,lime,{wear:0})
  ]),
  ...shops.flatMap(({x,color,name,sub})=>[
    placard(name,[x,3.42,8.94],4.87,.86,color,lime,{sub,yaw:pi,wear:.21}),
    placard('CAISSE',[x,.62,9.082],1.24,.32,color,lime,{yaw:pi,wear:.15})
  ]),
  placard('LE CANAL',[-3.97,2.47,6.37],2.65,.42,dark,lime,{wear:.2,yaw:pi}),
  placard('4',[-5.83,2.55,6.52],.49,.49,'dfac44',dark,{wear:0}),
  placard('MISSIONS',[-4.67,1.56,6.21],1.14,.28,'f4b745',dark,{wear:0,yaw:pi}),
  placard('17',[8.07,1.66,9.009],.4,.31,dark,lime,{yaw:pi,wear:0}),
  placard('QUAI DES FONDEURS',[9.17,2.57,9.009],2.48,.37,'244c52',lime,{yaw:pi}),
  placard('INÈS',[2.7,1.59,3.03],.94,.37,'204352',lime,{wear:.08}),
  placard('VERRERIE    ←',[2.7,2.64,3.03],1.99,.29,'126970',lime,{wear:.12}),
  placard('↑    BRASSERIE',[2.7,2.3,3.03],1.99,.29,'973d27',lime,{wear:.12}),
  placard('FROID    →',[2.7,1.96,3.03],1.99,.29,'235085',lime,{wear:.12})
];
export const canalSigns=[...labels,...aftermathSigns];
const grove=[[-12.6,3.11],[-7.15,3.15],[5.53,3.48],[12.89,6.77],[-11.9,-4.58],[-4.46,-5.17],[4.5,-4.25],[12.61,-4.71]];
const bikes=[[-10.4,2.43],[7.81,-3.39]];
const solid=(id,x0,x1,z0,z1,h=3,y=0)=>({id,box:[x0,x1,y,h,z0,z1]});
const aim=(id,label,p,r=.54,range=2.54,parent=id)=>({id,label,p,r,range,solid:parent});
export const canalWorld={
  spawn:{x:0,y:1.62,z:7.08,yaw:.18,pitch:.014},bounds:[-13.75,13.75,-8.43,13.69],
  solids:[mealSolid,
    ...works.map(({id,x})=>solid(id,x-4.5,x+4.5,-16,-8.4,8)),
    solid('riveOuest',-15,-2.16,-2.94,1.94,.93),
    solid('riveCentre',2.16,9.55,-2.94,1.94,.93),
    solid('riveEst',11.92,15,-2.94,1.94,.93),
    solid('bus',-5.45,-2.5,6.21,6.76,2.64),
    solid('poteau',-5.93,-5.73,6.31,6.51,2.75),
    solid('banc',-3.85,-2.54,5.86,6.25,.62),
    solid('ines',.57,1.09,3.25,3.79,1.71),
    solid('repere',2.60,2.8,2.82,3.07,2.8),
    ...grove.map(([x,z],i)=>solid('arbre'+i,x-.36,x+.36,z-.36,z+.36,2.75)),
    ...bikes.map(([x,z],i)=>solid('velo'+i,x-.98,x+.98,z-.21,z+.21,1.07)),
    ...shops.map(({id,x})=>solid(id,x-3.27,x+3.27,9.105,14,7)),
    solid('maison13',-15,-12.05,9.105,14,7),solid('maison15',-5.54,-3.26,9.105,14,7),
    solid('maison16',3.26,6.24,9.105,14,7),solid('maison19',12.15,15,9.105,14,7),
    solid('logis',6.22,8.44,9.105,9.28),solid('mur17',9.87,12.23,9.105,9.28),
    {...solid('canape17',11.22,12.12,9.37,11.12,.91),walkThrough:true,occludes:false},
    solid('fond17',6.24,12.17,13.59,14),solid('table17',6.31,7.56,10.33,11.38,.85),
    solid('cuisine17',6.24,9.58,12.87,13.66,1.03),solid('bed',10.48,11.94,11.24,13.54,.72)
  ],
  targets:[...aftermathTargets,
    ...works.map(({id,x,name})=>aim(id,'Entrer · '+name,[x,1.29,-8.28],.75)),
    aim('ines','Parler à Inès',[.83,1.44,3.52],.403,2.51),
    aim('bus','Ligne 4 · Tableau des missions',[-4.67,1.26,6.16],.59),
    aim('quincaillerie','Quincaillerie du Pont',[0,1.35,9.16],.78),
    aim('epicerie','Épicerie chez Nina',[-8.8,1.35,9.16],.78),
    aim('table004','Dossier 004 · Examiner les pièces',[7.28,.89,10.55],.22,2.4,'table17'),
    aim('logis','Ma maison · 17 quai des Fondeurs',[8.07,1.42,8.99],.38,2.38),
    {...aim('radio','Écouter la radio',[7.01,1.01,10.96],.23,2.4,'table17'),hidden:true},
    aim('bed','Dormir chez moi',[11.13,.62,11.87],.56,2.55)
  ]
};

const resident=(name,x,z,yaw,height,skin,hair,coat,trim,hat,longHair)=>({
  name,x,z,yaw,profile:{height,width:.248,tempo:height,skin,hair,lip:'8c433a',shirt:'fff5c3',
    coat,trim,hat,pants:'273a51',shoe:'463136',longHair}
});
const people={
  residentInes:resident('Inès',.83,3.52,-.16,.986,'b9744c','332124','11656e','f7cd5d','df8e21',true),
  residentNina:resident('Nina',-8.8,10.15,pi,.955,'f1a779','854227','7f2941','f2ce86','b5414b',true),
  residentLuc:resident('Luc',0,10.15,pi,1.02,'df9663','756756','2d4454','f68c35','215672',false)
};
export function canalActors(s,pose){
  return Object.entries(people).map(([id,a])=>{
    const distance=Math.hypot(a.x-pose.x,a.z-pose.z);
    const greet=id==='residentInes'&&distance<5&&distance>2.65;
    return {...a,id,distance,lookTarget:[pose.x,pose.y,pose.z],facePlayer:distance<3.86,gesture:greet?'wave':'idle',progress:greet?1:0};
  }).concat(aftermathActors(s,pose));
}
export function buildCanal(g){
  const k=streetKit(g);
  riverfront(k);factories(k,works);market(k,shops);house(k);terraces(k);
  k.group('papers17');
  k.box(7.28,.873,10.56,.43,.018,.30,'d79942');
  k.box(7.28,.886,10.56,.33,.01,.27,'fff3d4');
  for(let i=0;i<5;i++)k.box(7.28,.894,10.47+i*.043,.23,.004,.012,i===0?'a14028':'496e82');
  k.box(7.432,.897,10.505,.045,.013,.081,'ad4339');
  trees(k,grove);bicycles(k,bikes);
  buildActors(g,Object.keys(people),people);
  buildAftermath(g);
}

export function animateCanal(p,f,pose){
  animateAftermath(p,f,pose);
  const t=f.reduced?0:f.t;
  p.canalBarge.shift=[.14*Math.sin(t*.38),.034*Math.sin(t*1.35),0];
  for(let i=0;i<3;i++)p['canalRipples'+i].shift=[.27*Math.sin(.82*t+i*2),0,.14*Math.cos(.42*t+i)];
  for(const name of ['lamp','radio','sofa'])p['home17'+name].visible=!!f.canal?.home?.[name];
  p.canalLamps.glow=f.night?.96:.32;
  p.canalWindows.glow=f.night?.68:.09;
}
export function syncCanal(world,s){
  syncAftermath(world,s);
  const home=s.canal?.home;
  world.targets.find(t=>t.id==='radio').hidden=!home?.radio;
  const couch=world.solids.find(t=>t.id==='canape17');
  couch.walkThrough=!home?.sofa;couch.occludes=!!home?.sofa;
}
