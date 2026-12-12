// Horizontal coordinates are common to the scenery, the walking controller and the props.
import {streetKit} from './hs-street-kit.js';
import {buildBus,animateBus} from './hs-bus.js';
import * as shops from './hs-street-shops.js';
import {standing,mobile,joStop,buildWakeProps,wakeProps} from './hs-street-dawn.js';
export {joIntro,streetView} from './hs-street-dawn.js';
import {shelter,stopSigns,tin} from './hs-street-home.js';
import {factory,worksSigns,showBalance} from './hs-street-works.js';
import {district,roadSigns,streetWear} from './hs-street-road.js';

import {streetProps,positionProps} from './hs-street-props.js';
import {weather,animateWeather} from './hs-street-weather.js';
import {buildRepairs,repairs} from './hs-street-repairs.js';
export {isSheltered} from './hs-street-weather.js';

export const streetPoints={
  home:[-1.8,.65,6.65],bed:[-1.8,.32,6.75],tin:[tin[0],.16,tin[2]],phone:mobile,roof:[-1.8,1.48,6.49],
  bus:[4.35,1.45,7.49],door:[.7,1.26,-5.8],poster:[-1.3,1.6,-5.58],jo:joStop,
  parcel:[-13.75,1.19,-9.41],momoYard:[-4.95,.49,-4.58],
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
  spawn:standing,bounds:[-17,9,-11.8,9.5],
  solids:[
    solid('home',-2.97,-.72,6.59,8.35,1.56),solid('phone',-.81,-.32,5.86,6.27,.52),
    solid('momoYard',-5.58,-4.33,-5.54,-4.43,1),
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
    target('bed','Dormir',.52,2.55,'home'),target('roof','Aménager mon carton',.43,2.6,'home'),
    target('parcel','Colis de Jo · Demander à Dédé',.28,2.4,'dedeCounter'),
    target('momoYard','Palettes de Momo · 0,50 €',.4,2.4),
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
export const streetSigns=[...shops.shopSigns,...stopSigns,...worksSigns,...roadSigns];
export function buildStreet(g){
  const kit=streetKit(g);
  district(kit);
  shops.highStreet(kit);
  factory(kit);
  shelter(kit);
  buildRepairs(kit);
  streetProps(kit);
  buildWakeProps(kit);
  streetWear(kit);
  weather(kit);
  buildBus(kit);
}

function hingeX(y,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [1,0,0,0,0,c,s,0,0,-s,c,0,0,y-y*c+z*s,z-y*s-z*c,1];
}

// All game state comes from the current frame. No changes to the inventory,
// money, shelter or clock are made while drawing.
export function animateStreet(parts,frame={},pose=streetWorld.spawn){
  if(['bus','aboard','end'].includes(frame.finale?.stage))frame={...frame,rain:false,minute:840};
  const {t=0,rain=true,reduced=false,binOpen=false,tarp=false,crush=0}=frame;
  animateWeather(parts,frame,pose);
  animateBus(parts,frame.finale);
  shops.animateShops?.(parts,frame);
  positionProps(parts,frame,streetPoints,pose);
  wakeProps(parts,frame,pose);
  const p=parts;
  repairs(p,frame);
  p.hsRoof.matrix=hingeX(1.43,8.36,frame.workbench&&!frame.pieces?.roof ? .075:0);
  p.hsTin.shift=frame.tinShift||[0,0,0];
  const fall=(t%1.374)/.524;
  const drop=frame.drop===undefined
    ? rain&&!reduced&&fall<1?[tarp?-3.127:tin[0],1.376-(tarp?1.32:1.376-tin[1])*fall*fall,tarp?6.52:tin[2]]:null
    :frame.drop;
  p.hsDrop.visible=!!drop;
  if(drop)p.hsDrop.shift=drop;
  p.hsBinLid.matrix=hingeX(.858,-5.03,(1-Number(binOpen))*Math.PI/2);
  const squeeze=.111*Math.sin(Math.PI*crush);
  p.hsRollLeft.shift=[squeeze,0,0];
  p.hsRollRight.shift=[-squeeze,0,0];
  showBalance(parts,frame.cents);
}
