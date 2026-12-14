// Le Canal conserve la ligne, les commandes et les zones de circulation des Ateliers.
// Les procédés en arrière-plan sont hors de la zone d’intervention du joueur.
import {buildActors} from './hs-actors.js';

const steel='9baeb0',slate='243945',ivory='fff1d2',porter='residentCanalPorter';
const halls={
  verrerie:{
    name:'Verrerie du Canal',area:'FOURS  •  VERRE CREUX',band:'N° 03   /   EMBALLAGES',
    accent:'ac422e',base:'263e4d',wall:'c4aea0',path:'596775',floor:'867e79',ceiling:'6a5a51',light:'ffdbae',
    profile:{skin:'8e5133',hair:'482c28',hat:'f4be49',coat:'425873',trim:'ef853a',longHair:true}
  },
  brasserie:{
    name:'Brasserie du Pont',area:'SALLE DE BRASSAGE',band:'DEPUIS  1897   /   MALTERIE',
    accent:'b86932',base:'1f5444',wall:'e8d7b6',path:'387869',floor:'ad977d',ceiling:'78583e',light:'ffe5b8',
    profile:{skin:'d78757',hair:'632d1e',hat:'db9632',coat:'396b50',trim:'fce8a4',longHair:true}
  },
  froid:{
    name:'Froid des Docks',area:'TUNNEL DE SURGÉLATION',band:'CHAMBRE  02   /   EXPORT',
    accent:'1575ae',base:'183e62',wall:'cddde3',path:'367da2',floor:'879ca6',ceiling:'59768a',light:'dffbff',
    profile:{skin:'edb692',hair:'3d3836',hat:'184b68',coat:'2e6591',trim:'7fded8'}
  }
};
export const hallTheme=site=>Object.hasOwn(halls,site)?halls[site]:null;
const uniform=theme=>({
  height:1,width:.253,tempo:.92,lip:'863e35',shirt:'ecdfa8',pants:'24344a',shoe:'302932',...theme.profile
});
export const hallOperator=(theme,actor)=>({...actor,id:porter,profile:uniform(theme)});

export function hallSigns(theme,label){
  const {name,band,area,base,accent}=theme;
  return [
    label(name.toUpperCase(),-2.04,2.184,5.454,3.01,.538,base,ivory),
    label(area,1.73,2.18,5.455,2.87,.384,base,ivory),
    label(band,-2.04,.59,7.263,2.51,.224,base,ivory),
    label('FABRICATION   →',1.71,.69,7.27,2.44,.247,accent,ivory),
    label('←   ATELIER',-4.24,2.54,5.4,1.85,.35,base,ivory),
    label('SORTIE',-2,2.51,10.36,1.6,.37,base,ivory,Math.PI),
    label('RETOUR AU CANAL   →',-1.42,2.54,5.04,3.8,.4,base,ivory,Math.PI),
    label('PERSONNEL',-6.31,2.25,3,2.28,.3,base,ivory,Math.PI/2),
    label(name.toUpperCase(),-2.1,3.557,-4.664,4.76,.542,base,ivory),
    label(area,-6.852,2.69,.55,2.88,.361,accent,ivory,Math.PI/2)
  ];
}

// Anneaux superposés pour les échantillons, le cône des cuves et le col des bouteilles.
function vessel({cyl},x,y,z,levels,n=10){
  let bottom=y;
  for(const [h,r,color] of levels){
    cyl([x,bottom,z],[x,bottom+h,z],r,color,n,.52);
    bottom+=h;
  }
}
function bottle(g,x,y,z,glass,seal){
  vessel(g,x,y,z,[[.259,.075,glass],[.036,.064,glass],[.027,.049,glass],[.101,.031,glass],[.028,.039,seal]],8);
  g.box(x-.034,y+.132,z+.066,.009,.202,.007,'88c2bb');
}
function keg(g,x,y,z){
  vessel(g,x,y,z,[[.06,.22,slate],[.414,.234,steel],[.045,.24,slate],[.037,.048,'637677']],12);
  for(const h of [.133,.321])g.cyl([x,y+h,z],[x,y+h+.044,z],.247,'879694',12);
}
export function hallDisplay(g,theme){
  const {group,box,cyl}=g;
  const {base,accent,wall}=theme;
  group('canalDisplay');
  // Un ancien guichet sert de vitrine pour un échantillon de la fabrication.
  for(const [x,w] of [[-2.04,2.97],[1.73,3.24]]){
    box(x,.48,6.91,w,.96,.6,base);
    box(x,.965,6.88,w+.02,.07,.761,accent);
    box(x,.082,7.225,w,.164,.035,slate);
    box(x,.31,7.226,w,.027,.039,accent);
    box(x,1.626,5.316,w+.21,2.901,.164,base);
    box(x,2.178,5.402,w+.088,.655,.079,accent);
    box(x,1.332,5.413,w-.128,.857,.065,wall);
    for(const d of [-1,1])box(x+d*(w/2-.039),1.383,6.651,.054,.767,.087,steel);
    box(x,1.805,6.647,w,.082,.24,base);
    box(x,1.754,6.641,w*.94,.031,.17,theme.light);
  }
  box(-.315,1.28,6.24,.17,2.56,2,base);
  if(theme===halls.verrerie){
    for(let i=0;i<9;i++){
      bottle(g,-3.14+i*.277,1,6.962,['12604e','378ba4','2c6e7c'][i%3],'60a9bc');
      vessel(g,.536+i*.298,1,6.97,[[.247,.111,'3e8979'],[.057,.097,'276c69'],[.022,.119,steel]],8);
    }
  }else if(theme===halls.brasserie){
    for(const x of [.64,1.36,2.08,2.8])keg(g,x,1,6.895);
    for(let i=0;i<7;i++){
      const x=-3.059+i*.34;
      bottle(g,x,1,6.92,'68341b','ce8f39');
      cyl([x,1.055,6.92],[x,1.202,6.92],.079,i%2?ivory:'3b704e',8);
    }
  }else{
    for(const x of [-2.84,-2.04,-1.24,.85,1.65,2.45]){
      const col=x<0?'bce1ea':'94b8d2';
      box(x,1.148,6.9,.736,.293,.48,col);
      box(x,1.308,6.9,.756,.057,.509,ivory);
      for(const d of [-1,1])box(x+d*.217,1.171,6.9,.056,.346,.52,accent);
      box(x,1.152,7.144,.283,.133,.01,base);
      for(const a of [0,1.047,2.094]){
        const dx=.065*Math.cos(a),dy=.058*Math.sin(a);
        cyl([x-dx,1.152-dy,7.159],[x+dx,1.152+dy,7.159],.009,ivory,5);
      }
    }
  }
  box(-2,.852,7.267,.45,.232,.029,'c98b3e');
  box(-2,.885,7.284,.417,.14,.012,'fff2ce');
  for(let i=0;i<3;i++)box(-2.024,.918-i*.031,7.294,.245,.01,.009,'284559');
  box(-1.846,.891,7.294,.051,.055,.01,'ad4339');
  group('bell');group('badge');
}

// Tout le décor de process reste dans la travée interdite derrière le convoyeur.
const centers=[-4.49,-2.119,.252];
function furnace({box,cyl},x){
  const brick='914d39';
  box(x,1.407,-5.31,2.17,2.813,.736,'5d3d35');
  box(x,2.792,-5.265,2.253,.246,.869,slate);
  cyl([x,2.893,-5.223],[x,4.363,-5.223],.253,'514b46');
  for(const y of [2.993,3.98])cyl([x,y,-5.223],[x,y+.067,-5.223],.29,steel);
  for(const d of [-1,1]){
    box(x+d*.862,1.413,-4.891,.422,2.646,.194,brick);
    for(let i=0;i<10;i++)box(x+d*.862,.28+i*.241,-4.789,.419,.016,.024,'b17e60');
    box(x+d*.961,1.413,-4.759,.073,2.706,.076,slate);
  }
  box(x,1.118,-4.851,1.462,1.725,.21,slate);
  box(x,2.525,-4.879,1.35,.27,.198,brick);
  box(x,2.186,-4.906,1.333,.426,.106,'d75720');
  box(x,2.021,-4.837,1.28,.076,.187,'ff7030');
  box(x,1.975,-4.808,1.79,.084,.331,slate);
  for(let i=0;i<8;i++){
    const dx=(i-3.5)*.165,dy=.133*Math.cos(dx*2.7);
    box(x+dx,2.388+dy,-4.793,.164,.265,.133,'b9754b');
  }
}
function tanks(g,x){
  const z=-5.197;
  for(const dx of [-.516,.516]){
    const cx=x+dx;
    vessel(g,cx,.242,z,[[.15,.202,steel],[.21,.271,'9a542f'],[.16,.362,'ba733e'],[2.137,.442,'bc7138'],
      [.108,.394,'d6914e'],[.108,.321,'db9455'],[.073,.228,'da9853'],[.11,.126,steel],[.64,.073,steel]],14);
    for(const y of [.8,2.097,2.82])g.cyl([cx,y,z],[cx,y+.042,z],.451,'ead095',14);
    g.cyl([cx,2.464,z+.403],[cx,2.464,z+.482],.151,'ead095',14);
    g.cyl([cx,2.464,z+.481],[cx,2.464,z+.502],.11,'1e443d',14);
    for(const d of [-1,1])g.box(cx+d*.289,.366,z,.081,.732,.081,steel);
  }
}
function cooler({group,box,cyl},x,i){
  box(x,1.364,-5.36,2.172,2.703,.547,'c3d6e0');
  box(x,2.013,-5.067,2,.126,.055,slate);
  for(let j=0;j<9;j++)box(x,.45+j*.155,-5.067,1.749,.061,.084,'869eb2');
  box(x,2.485,-5.279,2.238,1.489,.751,'85a6b8');
  for(const d of [-1,1]){
    const cx=x+d*.524,y=2.58;
    cyl([cx,y,-4.96],[cx,y,-4.852],.485,steel,16);
    cyl([cx,y,-4.848],[cx,y,-4.804],.436,slate,16);
    for(let j=-2;j<=2;j++){
      const dx=Math.sqrt(.43**2-(j*.14)**2);
      cyl([cx-dx,y+j*.14,-4.683],[cx+dx,y+j*.14,-4.683],.009,'668e9e',5);
    }
    group(fanName(i,d)).castsShadow=false;
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,r=.247,c=Math.cos(a),s=Math.sin(a);
      cyl([r*.38*c,r*.38*s,0],[r*1.56*c,r*1.56*s,0],.062,'afd4ed',6);
    }
    cyl([0,0,-.074],[0,0,.074],.11,'5caabf',10);
    group('fanGuard'+i+'_'+d);
  }
}
const fanName=(i,d)=>'canalFan'+i+'_'+d;
export function buildProcess(g,theme){
  const {box,cyl,group}=g;
  group('canalProcess');
  box(-2.10,3.557,-4.701,4.84,.63,.057,theme.accent);
  box(-6.913,2.69,.55,.084,.42,2.953,theme.base);
  const frost=theme===halls.froid;
  for(const [i,x] of centers.entries()){
    if(frost)cooler(g,x,i);
    else if(theme===halls.brasserie)tanks(g,x);
    else furnace(g,x);
  }
  group('canalService');
  for(const y of [3.891,4.083]){
    cyl([-6.51,y,-5.197],[2.5,y,-5.197],.07,y>4?steel:theme.accent,8);
    for(const x of [-5.59,-3.27,-.91,1.391])cyl([x,y,-5.197],[x+.062,y,-5.197],.096,slate,10);
  }
  if(theme===halls.verrerie){
    group('canalGlass').castsShadow=false;
    for(const x of centers){
      box(x,2.154,-4.833,1.262,.207,.04,'ffac29');
      box(x,2.115,-4.797,1.18,.096,.04,'ffeb91');
    }
  }
  buildActors(g,[porter],{[porter]:{profile:uniform(theme)}});
}
export function moveProcess(parts,frame){
  const t=frame.reduced?0:frame.t||0;
  if(parts.canalGlass)parts.canalGlass.glow=.84+.096*Math.sin(5.7*t)+.06*Math.sin(3*t);
  if(parts[fanName(0,1)]){
    for(const [i,x] of centers.entries())for(const d of [-1,1]){
      const a=t*(3.74+.145*i)+d*.424,c=Math.cos(a),s=Math.sin(a);
      parts[fanName(i,d)].matrix=[c,s,0,0,-s,c,0,0,0,0,1,0,x+d*.524,2.58,-4.77,1];
    }
  }
}
