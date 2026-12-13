import {morningChoice,nightLabels,nightOpen} from './hs-after.js';
import {buildActors} from './hs-actors.js';
import {placard} from './hs-street-kit.js';

const ivory='fff2d6',ink='193544',wood='96643d',red='a9352b',teal='137a79';
const paper=[-7.71,.082,8.885],table=[7.55,.8,3.54],malik=[7.53,1.34,2.77];
export const aftermathTargets=[
  {id:'courrier',label:'Prendre la une sous le comptoir',p:paper,r:.29,range:2.55,solid:'epicerie',hidden:true},
  {id:'malik',label:'Écouter Malik',p:[table[0],1.085,3.575],r:.43,range:2.76,solid:'repas',hidden:true}
];
export const mealSolid={id:'repas',box:[6.22,8.97,0,.95,2.45,4.27],walkThrough:true,occludes:false};
export const aftermathSigns=[
  placard('LE COURRIER',[paper[0],.066,8.682],.404,.06,red,ivory,{yaw:Math.PI,wear:0,visibleGroup:'lastCopy'}),
  placard('004',[7.56,.91,4.254],.334,.134,teal,ivory,{wear:0,visibleGroup:'meal'}),
  placard('MALIK',[7.55,.855,4.059],.365,.143,teal,ivory,{wear:0,visibleGroup:'meal'})
];
export function syncAftermath(world,s){
  const ending=morningChoice(s.canal),table=world.solids.find(o=>o.id==='repas');
  table.walkThrough=ending!=='union';table.occludes=!table.walkThrough;
  world.targets.find(o=>o.id==='courrier').hidden=ending!=='public'||!!s.canal.morning?.seen;
  world.targets.find(o=>o.id==='malik').hidden=ending!=='union';
}
const resident=(skin,hair,coat,trim,hat,longHair=false)=>({profile:{
  height:1,width:.247,tempo:.92,skin,hair,lip:'8c433a',shirt:ivory,coat,trim,hat,pants:'273a51',shoe:'463136',longHair
}});
const staff={
  residentBoss:resident('df9663','756756','5a3b46','f68c35','7b3330'),
  residentMalik:resident('a7603f','322021','204682','d6f690','df9e33'),
  residentTeam:resident('eeb780','814033','9e3254','eff4f1','a6404a',true)
};
export function buildAftermath(g){
  const {box,group,cyl}=g;
  function print(x,y,z,w){
    box(x,y,z,w,.049,w*.72,ivory);
    box(x,y+.026,z+.09,w*.91,.005,.054,red);
    for(let i=0;i<4;i++)box(x,y+.026,z+.019-i*.038,w*.88,.005,.013,ink);
  }
  group('newsPile');
  for(let i=0;i<5;i++)print(-7.984,1.009+i*.055,9.392,.46);
  group('lastCopy');
  print(paper[0],.055,paper[2],.548);
  box(-7.71,.138,9.077,.142,.118,.098,wood);
  group('copies');
  box(0,.944,0,.589,.325,.431,'b67a46');
  box(0,.965,0,.089,.322,.437,'d69c51');
  box(.147,.943,-.217,.16,.098,.008,ivory);
  for(let i=0;i<3;i++)print(0,1.125+i*.055,0,.501);
  group('meal');
  const [x,y,z]=table;
  box(x,y,z,1.79,.09,.859,wood);
  box(x,y+.045,z,1.8,.021,.879,'e0a544');
  for(const a of [-1,1])for(const b of [-1,1]){
    box(x+a*.762,.391,z+b*.292,.087,.782,.087,ink);
    box(x+a*.182,.24,z+.495+b*.166,.039,.48,.039,ink);
  }
  box(x,.489,z+.5,.43,.045,.433,teal);
  box(x,.707,z+.695,.428,.442,.043,teal);
  // Les douze plis restent sur la table pour le comptage.
  for(let i=0;i<12;i++){
    const a=x-.715+i%6*.241,b=z-.231+Math.floor(i/6)*.195;
    box(a,.868,b,.216,.019,.143,ivory);
    box(a+.014,.881,b,.119,.007,.018,ink);
    box(a-.073,.881,b-.041,.037,.006,.029,red);
  }
  for(const a of [x-.593,x+.531]){
    cyl([a,.859,z+.236],[a,.895,z+.236],.154,ivory,15);
    cyl([a,.895,z+.236],[a,.966,z+.236],.095,'6f3a29',12);
    cyl([a,.966,z+.236],[a,.981,z+.236],.096,'f6cf78',12);
    cyl([a,.981,z+.236],[a,1.01,z+.236],.036,red,8);
  }
  buildActors(g,[...Object.keys(staff),'jo'],staff);
}
export function aftermathActors(s,pose){
  const ending=morningChoice(s.canal);
  if(ending==='public'){
    return [{...staff.residentBoss,id:'residentBoss',x:-9.798,z:8.1,yaw:Math.PI,gesture:'carry'}];
  }
  if(ending!=='union')return [];
  const lookTarget=[pose.x,pose.y,pose.z];
  return [
    {...staff.residentMalik,id:'residentMalik',x:malik[0],z:malik[2],gesture:'inspect',handTarget:[7.32,1.026,3.241],lookTarget},
    {...staff.residentTeam,id:'residentTeam',x:6.374,z:3.474,yaw:1.55,gesture:'point',handTarget:[6.832,.906,3.517]},
    {id:'jo',x:8.725,z:3.633,yaw:-1.22,gesture:'point',handTarget:[8.122,.99,3.804],lookTarget}
  ];
}
export function animateAftermath(p,f,pose){
  const c=f.canal,ending=morningChoice(c);
  p.newsPile.visible=ending!=='public';
  p.lastCopy.visible=ending==='public'&&!c.morning?.seen;
  p.meal.visible=ending==='union';
  p.copies.visible=ending==='public';
  if(p.copies.visible){
    const boss=f.actors?.find(a=>a.id==='residentBoss');
    // Le patron recule à l’approche du client. Carton et avant-bras ont la même origine.
    const delta=pose?Math.max(0,Math.min(1,(6-Math.hypot(pose.x+9.791,pose.z-8))/4)):0;
    const z=8.102-(f.reduced?0:1.324*delta);
    if(boss)boss.z=z;
    p.copies.shift=[-9.798,0,z-.442];
  }
}

// La pointeuse n'est installée qu'en vacation de nuit chez Froid des Docks.
const clock=[-2.399,1.364,7.455],jo=[-1.496,1.383,7.622],receipt=[-1.765,1.483,8.017];
export function nightShift(s,world){
  const c=s.canal;
  if(c?.site!=='froid'||!nightOpen(c))return;
  const targets=[
    {id:'nightClock',p:clock,r:.301,range:2.42,solid:'counter'},
    {id:'nightGuide',p:[-2.288,1.324,7.461],r:.163,range:2.31,solid:'counter'},
    {id:'nightJo',p:jo,r:.41,range:2.65,solid:'nightJo'}
  ];
  world.targets.push(...targets);
  world.solids.push({id:'nightJo',box:[-1.78,-1.215,0,1.76,7.35,7.915]});
  const m=c.morning;
  let previous,elapsed=0;
  const cue=()=>{
    if(previous!==m.night){previous=m.night;elapsed=0;}
    for(const t of targets){
      t.hidden=m.night==='done'||t.id!==(m.night==='read'?'nightJo':m.night==='align'?'nightGuide':'nightClock');
      t.label=nightLabels[m.night];
    }
  };
  cue();
  const signs=[
    {text:'POINTAGE 004',p:[clock[0],1.554,7.46],width:.421,height:.102,bg:'#173349',fg:'#ffebbc'},
    {text:s.contract.name,p:[clock[0],1.197,7.464],width:.318,height:.078,bg:'#ffebbc',fg:'#173349',visibleGroup:'receipt'}
  ];
  function build(g){
    const {box,cyl,group}=g;
    group('nightClock');
    box(clock[0],1.285,7.327,.53,.651,.248,ink);
    box(clock[0],.968,7.285,.712,.077,.372,'586572');
    box(clock[0],1.103,7.455,.341,.042,.012,'13131b');
    cyl([-2.57,1.336,7.456],[-2.228,1.336,7.456],.052,ivory,12);
    group('nightCover');
    box(clock[0],1.343,7.513,.446,.238,.035,'227bc0');
    box(clock[0],1.302,7.539,.224,.036,.027,ivory);
    group('nightClip');
    box(-2.288,1.339,7.482,.043,.144,.082,'fe8425');
    group('nightOK');
    box(-2.592,1.099,7.458,.038,.057,.024,'62ffaa');
    group('receipt');
    box(clock[0],1.166,7.459,.339,.122,.009,ivory);
    group('nightTicket');
    box(0,0,0,.171,.222,.008,ivory);
    for(let i=0;i<5;i++)box(0,.072-.028*i,.004,.137,.011,.003,i?ink:red);
    buildActors(g,['jo']);
  }
  function frame(p,f){
    cue();elapsed+=f.dt||0;
    const open=['align','close'].includes(m.night),reading=m.night==='read',done=m.night==='done';
    const flip=f.reduced?Math.PI:Math.PI*Math.min(1,elapsed/1.26),a=Math.cos(flip),b=Math.sin(flip);
    p.nightCover.shift=[0,open?.267:0,0];
    p.nightClip.shift=[['close','test','done'].includes(m.night)?-.114:0,0,0];
    p.nightOK.visible=done;p.nightOK.glow=.83;
    p.receipt.visible=reading||done;
    p.nightTicket.visible=m.night==='open';
    p.nightTicket.matrix=[a,0,-b,0,0,1,0,0,b,0,a,0,...receipt,1];
  }
  function actor(){
    const inspect=m.night==='open';
    return {id:'jo',x:jo[0],z:jo[2],yaw:0,gesture:inspect?'inspect':'wave',handTarget:inspect?receipt:null,
      lookTarget:inspect?receipt:clock};
  }
  return {actor,frame,build,signs,update:cue};
}
