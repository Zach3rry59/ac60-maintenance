import {ink,iron,rust,lamp,wood,brass,placard} from './hs-street-kit.js';

export const worksSigns=[
  placard('GROUPE  INTERNATIONAL',[.28,3.98,-5.51],9.46,1.21,'983f2c','ffdf98',{angle:-.036,wear:2.6}),
  placard('A C C U E I L',[.7,2.58,-5.67],1.85,.419,'243337','ffda7c'),
  placard('ENTREZ',[1.03,1.65,-5.718],.45,.14,'f1dfb2','472d28',{angle:-.04}),
  placard('JO !',[-2.8,1.06,-5.75],1.58,.95,'354043','ffd480',{angle:-.17,font:'italic 900',wear:2.6}),
  placard('B',[3.64,1.36,-5.74],.47,.45,'d4b670','293131'),
  placard('A',[-.56,1.27,-5.74],.29,.34,'d4b670','293131'),
  placard('RECYCLAGE  →',[5.91,2.76,-5.78],2.7,.45,'275450','c8c79e'),
  placard('Recyc’Thune',[6.5,1.88,-4.41],1.01,.26,'113f3c','acf4bb',{font:'italic 900'}),
  placard('€',[6.173,1.553,-4.391],.103,.153,'172128','89fcb5',{wear:0}),
  placard('ENCAISSER',[6.78,.78,-4.408],.42,.094,'402e2c','fff1a3',{wear:.2}),
  placard('Merci de vider',[6.26,.87,-4.408],.46,.255,'e0c58f','282324',{sub:'les canettes AVANT !',angle:-.036}),
  placard('DÉCHETS',[5.44,.52,-4.316],.51,.19,'233333','e0bb70')
];

function returnMachine({group,box,cyl,chips,ring,line,blot}){
  group('hsRecycle');
  blot(6.39,.022,-4.81,1.7,.87,'22272a');
  box(6.5,1.04,-4.93,1.12,2.05,.94,'21645d');
  box(6.5,1.07,-4.468,1.03,1.9,.09,'388a77');
  box(6.5,.15,-4.44,1.06,.165,.08,iron);
  for(const x of [6.001,6.999])box(x,1.04,-4.411,.038,1.94,.04,'b1b59c');
  box(6.5,1.55,-4.417,.8,.267,.022,ink);
  box(6.5,.49,-4.406,.46,.217,.024,ink);
  box(6.5,.41,-4.34,.49,.055,.16,'b2b299');
  box(6.5,.452,-4.269,.495,.059,.02,iron);
  for(const x of [6.27,6.73])box(x,.45,-4.34,.033,.071,.16,iron);
  box(6.5,1.21,-4.4,.74,.343,.066,'98a79e');
  box(6.5,1.21,-4.365,.663,.281,.017,ink);
  for(const x of [6.265,6.735]){
    group(x<6.5?'hsRollLeft':'hsRollRight');
    cyl([x,1.088,-4.33],[x,1.334,-4.33],.069,'7e9290',9,.63);
    for(let i=0;i<5;i++)cyl([x,1.09+i*.049,-4.33],[x,1.108+i*.049,-4.33],.072,iron,9);
  }
  group('hsBinTrim');
  chips(6.49,.28,-4.416,.76,.14,9,[rust,iron]);
  cyl([6.81,.94,-4.43],[6.81,.94,-4.37],.084,ink);
  group('hsReturnLamp');
  cyl([6.81,.94,-4.37],[6.81,.94,-4.353],.063,'efc642');
  box(6.5,2.037,-4.415,.77,.022,.03,'99ffb1');
  // Seven-segment display. One visible part per lit segment, no texture uploads per frame.
  for(let i=0;i<4;i++){
    const x=6.5+(i-1.5)*.136+(i>1?.02:-.02);
    for(let s=0;s<7;s++){
      group('hsDigit'+i+'_'+s);
      const vertical=s>2;
      box(x+(vertical?(s%2?-.043:.043):0),1.55+(vertical?(s<5?.04:-.04):.08-.08*s),-4.398,
        vertical?.012:.078,vertical?.068:.013,.005,'89fcb5');
    }
  }
  group('hsBin');
  box(6.5,1.472,-4.397,.017,.024,.004,'89fcb5');
  for(const s of [-1,1]){
    box(5.44+s*.325,.45,-4.68,.04,.84,.68,iron);
    box(5.44,.45,-4.68+s*.325,.68,.84,.04,'4b6257');
    cyl([5.44+s*.24,.12,-4.93],[5.44+s*.35,.12,-4.93],.1,ink,9);
    line([5.44+s*.34,.82,-4.32],[5.44+s*.34,.82,-5.04],ink,.032);
  }
  box(5.44,.05,-4.68,.68,.08,.68,ink);
  group('hsBinLid');
  box(5.44,1.18,-5.03,.72,.68,.052,'394d49');
  box(5.44,1.48,-5.00,.38,.037,.081,ink);
}

const segments=['1011111','0000101','1110110','1110101','0101101','1111001','1111011','1000101','1111111','1111101'];
export function showBalance(parts,cents){
  const value=Math.min(9999,Math.max(0,Math.round(cents)||0)).toString().padStart(3,'0').padStart(4);
  for(let i=0;i<4;i++)for(let s=0;s<7;s++){
    parts['hsDigit'+i+'_'+s].visible=segments[value[i]]?.[s]==='1';
  }
}

export function factory(k){
  const {group,box,board,pane,flat,face,rng,pick,stripe,line,cord,drip,chips,cyl,ring}=k;
  group('hsWorks');
  box(.28,2.45,-8.49,8.52,4.92,5,'544d46');
  box(7.5,1.78,-8.53,5.94,3.6,5,'75483c');
  // North lights over the two production bays.
  for(let i=0;i<3;i++){
    const x=-3.98+i*2.84,z=-5.97;
    flat(x,4.88,z,[[0,0],[2.84,0],[2.84,1.47]],'6d7f7e');
    face([[x+2.84,4.86,z],[x+2.84,4.86,z-5],[x+2.84,6.39,z-5],[x+2.84,6.39,z]],iron);
    face([[x,4.89,z],[x+2.84,6.36,z],[x+2.84,6.36,z-5],[x,4.89,z-5]],'4f565b');
    for(let j=1;j<=7;j++){
      const u=j*.349;
      box(x+u,4.89+.244*u,z+.016,.038,.49*u,.05,pick([ink,iron]));
      drip(x+u,4.91+.46*u,z+.05,.16+rng()*.57,'47332d');
    }
    board(x+1.42,5.63,z+.05,3.31,.114,.21,.478,ink);
    box(x+2.8,5.58,z+.093,.122,1.69,.13,ink);
    if(i===2)for(let j=0;j<2;j++)board(x+2.22,5.37+j*.28,z+.21,1.07,.2,.08,.12-.25*j,wood);
  }
  for(const [x,h,r] of [[-2.85,9,.44],[-1.4,11.3,.53],[7.34,7,.35]]){
    cyl([x,0,-10.65],[x,h,-10.65],r,'8a493b',10);
    for(let a=1;a<6;a++)cyl([x,h-a*1.155,-10.65],[x,h-a*1.155-.09,-10.65],r+.025,iron,10);
    cyl([x,h,-10.65],[x,h+.19,-10.65],r+.07,ink,12);
    for(const s of [-1,1])line([x+s*.15,5,-10.02],[x+s*.15,h+.21,-10.02],iron,.029);
    for(let y=5;y<h;y+=.38)line([x-.17,y,-10.02],[x+.17,y,-10.02],iron,.017);
  }
  box(.28,4.86,-5.84,8.68,.18,.27,ink);
  for(let i=0;i<58;i++){
    const x=-3.91+i*.146,col=pick(['654039','4e4844','745147','565957']);
    box(x,2.45,-5.946,.096,4.79,.139,col);
    drip(x,4.75,-5.864,.1+rng()*.82,pick([rust,ink]));
  }
  for(const x of [-2.2,3.03]){
    box(x,1.48,-5.84,2.8,2.96,.14,ink);
    for(let j=0;j<21;j++)box(x+(j===7?.048:0),.09+.137*j,-5.78,2.58,.116,.048,pick(['333c41','394347','404b4e']));
    for(let i=0;i<17;i++)drip(x-1.2+rng()*2.4,2.97,-5.712,rng()*1.08,pick([rust,'503834',ink]));
    chips(x,.24,-5.741,2.34,.38,26,[rust,iron,ink]);
  }
  box(-1.3,1.55,-5.70,1.12,1.36,.18,'493930');
  box(-1.3,1.55,-5.604,1.04,1.28,.018,'ba9766');
  for(const x of [-1.76,-.85])for(const y of [1,2.1])stripe(x,y,-5.59,.18,.049,.79,'cebc91');
  for(const x of [-3.88,-.25,1.67,4.43])box(x,1.61,-5.81,.143,3.17,.23,iron);
  pane(6.11,1.74,-5.955,2.33,1.26);
  for(const a of [-.4,.29])board(6.7,1.74,-5.8,1.36,.17,.08,a,wood);
  for(let i=0;i<6;i++)board(3.26+i*.18,.62,-5.38,.13,1.24,.064,-.09,wood);
  for(let i=0;i<3;i++)board(3.71,.16+i*.43,-5.43,1.18,.114,.16,.03,'624631');
  for(let i=0;i<3;i++){
    cyl([2.6+i*.05,.03+i*.198,-5.43],[2.6+i*.05,.21+i*.198,-5.43],.383,ink,12);
    cyl([2.6+i*.05,.21+i*.198,-5.43],[2.6+i*.05,.22+i*.198,-5.43],.226,'10161a',12);
  }
  // Crooked oversized frame and failing supports.
  board(.28,3.98,-5.625,9.65,1.32,.19,.05,'632f24');
  for(const s of [-1,1])board(.28,3.98+s*.61,-5.49,9.7,.069,.077,.043,iron);
  for(let i=0;i<42;i++){
    const x=-4.41+i*.218;
    drip(x,3.39+.043*x,-5.426,rng()*.65,'5b3024');
    if(i%4===0)drip(x,4.55+.043*x,-5.458,.13+rng()*.23,rust);
  }
  for(const x of [-3.64,2.49]){
    line([x,4.95,-5.9],[x+.09,4.38,-5.45],ink,.046);
    box(x,4.77,-5.33,1.11,.12,.43,ink);
  }
  cord([-3.8,3.28,-5.54],[2.97,3.48,-5.56],.55,.026);
  cord([3.55,3.57,-5.54],[4.63,3.82,-5.47],1.25,.025);
  box(.7,1.25,-5.84,1.86,2.58,.13,ink);
  group('hsLitDoor');
  box(.7,1.279,-5.766,1.59,2.14,.033,'eb9c4a');
  stripe(.7,1.54,-5.743,1.52,1.39,0,'ffcc74');
  stripe(.26,1.57,-5.739,.17,1.29,-.23,'ffe7ae');
  box(.7,2.325,-5.66,1.68,.051,.14,lamp);
  box(-3.64,4.695,-5.33,.91,.06,.12,lamp);
  group('hsDoorTrim');
  box(.7,1.24,-5.722,.084,2.35,.094,ink);
  for(const y of [.23,.7,2.18])box(.7,y,-5.714,1.65,.085,.098,iron);
  for(const x of [.5,.9])box(x,1.22,-5.61,.046,.46,.089,ink);
  for(const y of [.4,1.5])for(const x of [-.22,1.61])box(x,y,-5.684,.11,.21,.036,brass);
  group('hsSputter');
  box(2.49,4.69,-5.33,.9,.071,.15,lamp);
  returnMachine(k);
}
