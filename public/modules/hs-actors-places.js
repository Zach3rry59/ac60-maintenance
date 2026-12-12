const paint='256560',cream='eadbbe',metal='40545a',tile='ced0b8',red='9d4233',white='f5eedb';
const sign=(text,x,y,z,width,height,yaw,bg=paint,visibleGroup)=>({
  text,p:[x,y,z],width,height,yaw,bg:'#'+bg,fg:'#fff7db',visibleGroup
});
const door=-Math.PI/2;
export const breakSigns=[
  sign('W C',4.885,2.38,9.43,1.25,.36,door),
  sign('CHASSE D’EAU\nINSISTEZ.',4.916,1.75,8.35,.76,.41,door,red),
  sign('LIBRE',4.842,1.55,9.99,.43,.16,door,paint,'wcFree'),
  sign('OCCUPÉ',4.842,1.55,9.99,.43,.16,door,red,'wcLocked'),
  sign('WC  →',3.52,2.27,5.25,.88,.26,0),
  sign('LAVABO',4.916,1.32,8.35,.71,.166,door,metal)
];
export function installBreakRoom(world){
  const solid=(id,box)=>world.solids.push({id,box});
  solid('wc',[4.93,6.99,0,2.78,7.71,10.4]);
  solid('sink',[4.43,4.92,0,1.06,7.98,8.72]);
  solid('coffeeShelf',[2.59,3.3,0,.725,3.91,4.67]);
  world.targets.push(
    {id:'wc',solid:'wc',label:'Utiliser les WC',p:[4.86,1.24,9.43],range:2.33,r:.52},
    {id:'sink',solid:'sink',label:'Se laver les mains',p:[4.62,.986,8.35],range:2.14,r:.354}
  );
}
export function breakRoom({group,box,cyl}){
  group('wcWalls');
  box(6,1.38,7.75,2.06,2.76,.112,cream);
  box(6,2.778,9.07,2.086,.096,2.66,paint);
  box(4.99,1.38,8.31,.116,2.76,1.18,tile);
  box(4.99,1.38,10.16,.116,2.76,.447,tile);
  box(4.99,2.46,9.425,.117,.59,1.05,paint);
  for(const z of [8.894,9.957])box(4.944,1.123,z,.132,2.245,.071,metal);
  for(let i=1;i<=5;i++)box(4.928,i*.215,8.312,.013,.012,1.16,'7b9389');
  for(let i=0;i<5;i++)box(4.928,.541,7.824+.216*i,.013,1.08,.011,'7b9389');
  box(5.96,.014,9.07,1.95,.024,2.61,'76948c');
  box(6.76,.63,9.427,.273,.82,.502,white);
  cyl([6.334,.049,9.427],[6.334,.363,9.427],.177,white,12);
  cyl([6.334,.348,9.427],[6.334,.457,9.427],.26,white,14);
  cyl([6.334,.454,9.427],[6.334,.498,9.427],.249,paint,14);
  cyl([6.334,.497,9.427],[6.334,.502,9.427],.166,metal,14);
  box(6.568,.89,9.284,.124,.057,.091,'838987');
  cyl([6.11,.778,10.19],[6.39,.778,10.19],.029,'896d47',9);
  cyl([6.142,.778,10.19],[6.302,.778,10.19],.039,white,9);
  box(6.221,.724,10.147,.156,.096,.006,white);
  group('wcDoor');
  box(5.105,1.093,9.427,.066,2.145,1.083,paint);
  box(5.063,1.143,9.427,.028,1.726,.891,'468276');
  box(5.038,1.218,9.778,.052,.283,.086,metal);
  box(5.003,1.257,9.68,.046,.05,.255,'d6c3a3');
  for(let i=0;i<4;i++)box(5.031,.362+i*.061,9.425,.047,.03,.508,metal);
  for(const [name,col] of [['wcLocked','ca4032'],['wcFree','78c986']]){
    group(name);
    box(4.901,1.55,9.99,.106,.23,.47,metal);
    box(4.91,1.363,10.009,.12,.08,.113,col);
  }
  group('washbasin');
  box(4.731,.352,8.35,.18,.715,.199,white);
  box(4.71,.758,8.35,.476,.152,.681,white);
  box(4.711,.837,8.35,.325,.012,.51,'6d8b8b');
  for(const z of [8.032,8.668])box(4.712,.862,z,.464,.119,.068,white);
  box(4.477,.858,8.35,.066,.132,.69,white);
  box(4.851,.931,8.35,.048,.213,.055,metal);
  box(4.785,1.054,8.35,.185,.049,.054,metal);
  box(4.631,.932,8.055,.128,.03,.056,'e9a978');
  group('washJet');
  cyl([4.706,1.047,8.35],[4.706,.848,8.35],.013,'93cfc5',6);
  group('coffeeShelf');
  box(2.943,.694,4.29,.715,.056,.758,metal);
  for(const x of [2.713,3.173])box(x,.372,4.562,.063,.697,.063,red);
  group('forgotCup');
  cyl([2.886,.724,4.027],[2.901,.868,4.027],.055,white,9);
  cyl([2.892,.772,4.027],[2.897,.817,4.027],.058,paint,9);
  group('officeGlass');
  box(-3.02,1.683,5.251,.857,.891,.029,metal);
  box(-3.02,1.683,5.27,.809,.827,.025,'728d96');
  for(const dx of [-.22,.19])box(-3.02+dx,1.703,5.289,.022,.721,.015,'b9c9b8');
  group('officeSash');
  box(-3.02,1.68,5.302,.828,.857,.058,cream);
  box(-3.02,1.68,5.337,.77,.786,.024,'a9b9b8');
  box(-3.063,1.678,5.38,.744,.027,.063,metal);
  box(-3.057,1.29,5.41,.148,.037,.08,metal);
  group('officePrinter');
  box(-1.322,1.149,6.704,.478,.248,.353,'606962');
  box(-1.322,1.259,6.713,.473,.08,.381,metal);
  box(-1.322,1.234,6.903,.387,.034,.031,'26383a');
  box(-1.154,1.301,6.818,.045,.009,.041,'8ecc5f');
  group('officeSlip');
  box(-1.322,1.238,6.786,.341,.012,.22,white);
  for(let i=0;i<3;i++)box(-1.351,1.246,6.79+i*.026,.203,.002,.009,'39483f');
}
export function streetDetails({group,box,cyl}){
  group('residentDoors');
  for(const x of [-7,-13,-5.012]){
    box(x,1.099,6.911,.931,2.198,.221,'422f2c');
    box(x,1.064,6.792,.851,2.124,.043,x===-7?paint:red);
    for(const y of [.406,1.11,1.754])box(x,y,6.755,.681,.471,.049,'674838');
    box(x,.963,6.712,.508,.116,.032,metal);
    cyl([x-.31,1.189,6.735],[x-.31,1.189,6.653],.046,'e6a650',8);
  }
  group('wetAshtray');
  cyl([5.203,.05,7.213],[5.203,.663,7.213],.087,metal,9);
  cyl([5.203,.61,7.213],[5.203,.762,7.213],.166,red,9);
  cyl([5.203,.747,7.213],[5.203,.771,7.213],.143,'759496',10);
  for(let i=0;i<3;i++)cyl([5.1+.043*i,.771,7.217],[5.129+.043*i,.776,7.15+.018*i],.013,white,6);
  group('savedCan');
  cyl([3.664,.524,7.146],[3.664,.682,7.146],.044,'b3492d',10);
  cyl([3.664,.68,7.146],[3.664,.687,7.146],.04,'e0d5c9',10);
  cyl([3.664,.589,7.146],[3.664,.613,7.146],.046,'e6a650',10);
}
export function animateBreakRoom(p,v){
  p.wcDoor.shift=[0,0,-1.102*v.door];
  p.wcLocked.visible=!!(v.wc||v.reserved);
  p.wcFree.visible=!p.wcLocked.visible;
  p.washJet.visible=v.jet>0;
  p.officeSash.shift=[0,.234*v.window,0];
  p.officeSlip.shift=[0,0,.24*v.paper];
  p.forgotCup.visible=!!v.cups;
  if(p.coffeeCup){
    p.coffeeCup.visible=v.cup!=null;
    p.coffeeCup.shift=[0,.195*(1-(v.cup||0)),0];
  }
}
