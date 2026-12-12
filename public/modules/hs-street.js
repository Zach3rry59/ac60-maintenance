// Horizontal coordinates are common to the scenery, the walking controller and the props.
import {streetKit} from './hs-street-kit.js';
import {highStreet,shopSigns} from './hs-street-shops.js';
import {shelter,stopSigns} from './hs-street-home.js';
import {factory,worksSigns,showBalance} from './hs-street-works.js';
import {district,roadSigns} from './hs-street-road.js';

import {streetProps,positionProps} from './hs-street-props.js';
import {weather,animateWeather} from './hs-street-weather.js';
export {isSheltered} from './hs-street-weather.js';

export const streetPoints={
  home:[-1.8,.65,6.65],bed:[-1.8,.32,6.75],tin:[-.87,.16,6.52],phone:[-.58,.54,6.6],roof:[-1.8,1.51,6.61],
  bus:[4.35,1.45,7.49],door:[.7,1.26,-5.8],poster:[-1.3,1.6,-5.58],jo:[-.68,0,-4.88],
  momo:[-7,0,-10.28],dede:[-13,0,-10.28],momoCounter:[-7,1,-9.6],dedeCounter:[-13,1,-9.6],
  momoShelf:[-9,1.3,-8.25],dedeShelf:[-15,1.3,-8.25],momoEntry:[-7,0,-6],dedeEntry:[-13,0,-6],
  recycler:[6.5,1.2,-4.43],can:[2.64,.08,4.49],bin:[5.44,.88,-4.35],
  recycDisplay:[6.5,1.55,-4.42],cashButton:[6.81,.94,-4.37],coins:[6.5,.51,-4.32],
  neon:[-5.2,2.4,-5.7],lamp:[-3.8,3.98,3.55]
};
const solid=(id,x0,x1,z0,z1,h=3)=>({id,box:[x0,x1,0,h,z0,z1]});
const target=(id,label,r,range,parent=id,y)=>({
  id,label,r,range,solid:parent,p:streetPoints[id].map((n,i)=>i===1?y??n:n)
});
function shop(id){
  const [x]=streetPoints[id];
  return [
    solid(id+'Left',x-3,x-2.85,-11.8,-5.9),
    solid(id+'Right',x+2.85,x+3,-11.8,-5.9),
    solid(id+'Window',x-3,x-.9,-6.14,-5.9),
    solid(id+'WindowR',x+.9,x+3,-6.14,-5.9),
    solid(id+'Shelf',x-2.8,x-1.93,-10,-6.9,2.2),
    solid(id+'Stock',x+1.93,x+2.8,-10,-6.9,2.2),
    solid(id+'Counter',x-1.25,x+1.25,-9.94,-9.26,1),
    solid(id+'Back',x-2.9,x+2.9,-11.85,-11.04)
  ];
}
export const streetWorld={
  spawn:{x:0,y:1.62,z:7.15,yaw:0,pitch:-.07},bounds:[-17,9,-11.8,9.5],
  solids:[
    solid('home',-2.97,-.72,6.59,8.35,1.56),solid('phone',-.81,-.32,6.42,6.83,.52),
    solid('busWall',1.72,5.63,7.56,7.7,2.48),solid('bench',2,3.92,7.02,7.57,.96),
    solid('pole',1.67,1.81,6.27,6.41),solid('end',5.49,5.63,6.27,7.57),solid('litter',5.85,6.35,6.96,7.5,.87),
    solid('lamp',-3.92,-3.68,3.43,3.67,4.3),solid('alley',-17,-4,6.8,9.5),solid('yard',6.9,9,7.3,9.5),
    solid('door',-4,9,-11.8,-5.83),solid('poster',-1.88,-.75,-5.83,-5.62,2.23),
    solid('basin',-9.65,-9.07,-5.59,-5.01,.24),solid('planter',7.68,9,-5.81,-5.15,.56),
    solid('tyres',2.2,3.08,-5.82,-5.05,.62),
    solid('flats',-17,-16,-11.8,-5.82),solid('bike',2.08,3.99,-3.14,-2.62,1.08),
    solid('pallet',3.13,4.4,-5.9,-5.29,1.26),solid('bin',5.08,5.8,-5.04,-4.33,.87),
    solid('recycler',5.95,7.05,-5.36,-4.46,2.12),solid('van',-13.53,-9.62,2.81,4.64,2.19),
    ...shop('momo'),...shop('dede')
  ],
  targets:[
    target('bed','Dormir',.52,2.55,'home'),target('roof','Examiner la bâche',.38,2.2,'home'),
    target('phone','Prendre le téléphone',.24,2.05),target('bus','Lire l’horaire',.49,2.4),
    target('jo','Parler à Jo',.44,2.5,'jo',1.45),target('poster','Regarder le panneau',.39,2.25),
    target('door','Entrer à l’accueil',.79,2.55),target('bin','Ouvrir la poubelle',.38,2.1),
    target('can','Ramasser la canette',.2,2.34),target('recycler','Présenter un déchet',.34,2.1),
    target('cashButton','Encaisser',.13,2.1,'recycler'),target('coins','Prendre la monnaie',.19,2.1,'recycler'),
    ...['momo','dede'].flatMap(id=>[
      target(id,id==='momo'?'Parler à Momo':'Parler à Dédé',.46,2.7,id,1.47),
      target(id+'Counter','Poser sur le comptoir',.43,2.15),
      target(id+'Shelf','Examiner le rayon',.68,2.16)
    ])
  ]
};
export const streetSigns=[...shopSigns,...stopSigns,...worksSigns,...roadSigns];
export function buildStreet(g){
  const kit=streetKit(g);
  district(kit);
  highStreet(kit);
  factory(kit);
  shelter(kit);
  streetProps(kit);
  weather(kit);
}

function hingeX(y,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [1,0,0,0,0,c,s,0,0,-s,c,0,0,y-y*c+z*s,z-y*s-z*c,1];
}

// All game state comes from the current frame. No changes to the inventory,
// money, shelter or clock are made while drawing.
export function animateStreet(parts,frame={},pose=streetWorld.spawn){
  const {t=0,rain=true,reduced=false,binOpen=false,tarp=false,corners=0,crush=0}=frame;
  animateWeather(parts,frame,pose);
  positionProps(parts,frame,streetPoints,pose);
  const p=parts;
  p.hsLining.visible=!!frame.floor;
  p.hsWall.visible=!!frame.wall;
  p.hsWet.visible=!tarp;
  p.hsNewRoof.visible=!!tarp||corners>0;
  p.hsRopeLeft.visible=!!tarp||corners>0;
  p.hsRopeRight.visible=!!tarp||corners>1;
  p.hsRoof.visible=!tarp;
  p.hsRoof.matrix=hingeX(1.43,8.36,.218*(frame.liftRoof||0));
  p.hsTin.shift=frame.tinShift||[0,0,0];
  const fall=(t%1.374)/.524;
  const drop=frame.drop===undefined
    ? rain&&!reduced&&fall<1?[tarp?-3.127:-.87,1.376-(tarp?1.32:1.115)*fall*fall,6.52]:null
    :frame.drop;
  p.hsDrop.visible=!!drop;
  if(drop)p.hsDrop.shift=drop;
  p.hsBinLid.matrix=hingeX(.858,-5.03,(1-Number(binOpen))*Math.PI/2);
  const squeeze=.111*Math.sin(Math.PI*crush);
  p.hsRollLeft.shift=[squeeze,0,0];
  p.hsRollRight.shift=[-squeeze,0,0];
  showBalance(parts,frame.cents);
}
