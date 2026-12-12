import {ink,iron,rust,lamp,wood,brass,placard} from './hs-street-kit.js';
const back=Math.PI;
// Clear both the crate and the cardboard post. The lip is also the impact point.
export const tin=[-.92,.26,6.38];
function caravan(ctx,w,h){
  ctx.fillStyle='#87a39c';ctx.fillRect(0,.52*h,w,h*.48);
  ctx.fillStyle='#fff0c1';ctx.fillRect(w*.27,h*.59,w*.46,h*.28);
  ctx.fillStyle='#344551';ctx.fillRect(w*.32,h*.63,w*.15,h*.13);ctx.fillRect(w*.58,h*.63,w*.09,h*.24);
  ctx.fillRect(w*.73,h*.835,w*.1,h*.023);ctx.fillRect(w*.40,h*.83,w*.07,h*.08);
}
export const stopSigns=[
  placard('0 bis',[-.981,1.094,6.51],.411,.217,'dcc398','311e1a',{yaw:back,font:'italic 900',angle:-.08}),
  placard('Ma future résidence',[-1.954,.816,8.063],.742,.45,'fbdfad','934b34',{yaw:back,sub:' ',illustrate:caravan}),
  placard('B I E N V E N U E',[-1.758,.048,6.189],1.213,.433,'d4a664','37251e',{normal:[0,1,-.002],wear:0}),
  placard('4   LES ATELIERS',[3.84,2.336,6.211],3.388,.267,'e4ab47','162127',{yaw:back,wear:2}),
  placard('4   LES ATELIERS',[3.35,2.336,7.804],3.296,.267,'d39b43','162127',{wear:2}),
  placard('4',[1.736,2.58,6.15],.423,.461,ink,'ebb748',{yaw:back}),
  placard('Ville voisine  →',[1.736,2.102,6.17],.958,.221,ink,'fff1cb',{yaw:back}),
  placard('HORAIRES',[4.35,1.905,7.503],.75,.145,'34484e','decfb1',{yaw:back}),
  placard('J’ATTENDS',[3.414,1.165,7.494],.916,.354,'352a26','f5dfb6',{yaw:back,sub:'DEPUIS 98',angle:-.08}),
  placard('AILLEURS,',[2.39,1.49,7.513],.9,1.124,'658883','fbe4a6',{yaw:back,sub:'c’est à deux pas',wear:2.6}),
  placard('4',[5.366,2.406,7.776],.416,.41,ink,'eaae42')
];

function bed(k){
  const {group,box,face,board,line,cord,blot,flat,stripe,drip,pick,rng,cyl}=k;
  group('hsBox');
  blot(-1.75,.025,7.3,1.88,1.65,'1c2528');
  box(-1.8,.089,7.416,2.298,.122,1.663,'694428');
  box(-1.8,.737,8.193,2.074,1.295,.159,'80522e');
  // Folded, uneven kraft panels. The low side looks onto the street.
  for(const s of [-1,1]){
    const x=-1.8+s*1.065;
    const A=[x,0,6.56],B=[x,0,8.28],C=[x-s*.146,1.398,8.28],D=[x-s*.101,1.493,6.55];
    face(s===1?[A,D,C,B]:[A,B,C,D],'895936');
    face([A,B,C,D].map(([x,y,z])=>[x-s*.018,y,z]),'60422c');
    board(x-s*.14,.762,6.59,.383,1.512,.086,s*.076,'946135');
    board(x-s*.131,.198,6.54,.376,.336,.018,s*.083,'58402d');
    for(let i=0;i<8;i++){
      const y=.18+rng()*1.162;
      stripe(x-s*.124,y,6.515-i*.0005,.26+rng()*.18,.052+rng()*.052,rng()*1.43-.78,pick(['bca981','9f9873','bcaa89']),-1);
      drip(x-s*.143+rng()*.12,1.42,6.53,.1+rng()*.32,'483b2d',-1);
    }
    board(x-s*.22,.68,8.299,.59,1.38,.054,.04*s,'99613b');
    for(let j=0;j<7;j++)stripe(x-s*.16,.28+.16*j,8.331,.42,.077,.53*Math.sin(j),'bca77d');
  }
  // Letterbox in permanent marker.
  for(const s of [-1,1]){
    stripe(-2.659,.893+s*.127,6.506,.255,.014,.1,ink,-1);
    stripe(-2.659+s*.122,.894-s*.012,6.506,.253,.014,1.67,ink,-1);
    stripe(-2.659+s*.059,.924,6.505,.159,.012,s*.703,ink,-1);
  }
  stripe(-2.659,.82,6.506,.136,.013,.1,ink,-1);
  box(-1.76,.033,6.187,1.329,.024,.522,'58331b');
  // Crate serving as bedside cabinet, with the phone's support surface at .52 m.
  box(-.565,.252,6.065,.489,.487,.405,'62472d');
  for(let i=0;i<4;i++)box(-.565,.065+i*.132,5.857,.49,.108,.023,i===1?'875632':'a46d39');
  box(-.565,.493,6.065,.495,.054,.433,'bd8d54');
  for(const x of [-.778,-.355])box(x,.26,5.834,.039,.49,.026,'71503c');
  box(-1.76,.215,7.366,1.697,.147,1.29,'b28c65');
  box(-2.285,.331,7.475,.537,.184,.917,'d7b684');
  box(-2.362,.397,7.334,.369,.11,.402,'cda67e');
  // Stitched quilt over the uneven mattress.
  const quilt=['335458','45615a','885143','4e6256','36464a'];
  function corner(i,j){
    return [-2.153+i*.21,.336+.076*Math.sin(i*.62)+.037*Math.sin(i*2.15+j*1.41)-(j===0?.146:0),6.674+j*.21];
  }
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const a=corner(i,j),b=corner(i,j+1),c=corner(i+1,j+1),d=corner(i+1,j);
    face([a,b,c,d],quilt[(i+2*j)%5]);
    line(a,b,'ba9868',.008);line(a,d,'ad9664',.009);
  }
  cord([-2.652,1.346,6.489],[-1.033,1.254,6.493],.219,.011,'b9915b');
  // A hole worn through the heel.
  flat(-2.181,1.114,6.477,[[-.072,0],[-.038,-.18],[-.02,-.25],[.181,-.25],[.178,-.167],[.076,-.155],[.086,0]],'ad4f35',-1);
  stripe(-2.188,1.06,6.469,.141,.032,.05,'f5cb91',-1);
  stripe(-2.181,.932,6.465,.054,.042,.3,ink,-1);
  for(const x of [-2.245,-2.116])board(x,1.133,6.456,.029,.116,.032,.113,'cf9750');
  cyl([-2.42,.041,6.265],[-2.42,.183,6.265],.071,'8daca1',10);
  cyl([-2.42,.181,6.265],[-2.42,.186,6.265],.059,'4e392c',10);
  line([-2.489,.143,6.265],[-2.55,.14,6.265],'8daca1');
  line([-2.55,.14,6.265],[-2.48,.064,6.265],'8daca1');
  group('hsLining');
  box(-1.803,.122,7.416,2.315,.111,1.713,'d09b5f');
  for(let i=0;i<26;i++)box(-2.92+i*.088,.127,6.552,.044,.06,.02,'86502d');
  group('hsWall');
  for(let i=0;i<4;i++)board(-1.778,.248+i*.303,8.086,1.87,.293,.026,i*.009,'b17c42');
  group('hsTin');
  const [tx,,tz]=tin;
  cyl([tx,.022,tz],[tx,.249,tz],.108,'a4aba0',14);
  for(let i=0;i<5;i++)cyl([tx,.05+i*.039,tz],[tx,.061+i*.039,tz],.111,i===2?rust:'647774',14);
  cyl([tx,.244,tz],[tx,.257,tz],.116,'d3c7ac',14);
  cyl([tx,.257,tz],[tx,.258,tz],.099,'476067',14,.65);
  group('hsWet');
  for(let i=0;i<5;i++)blot(-1.219+.281*rng(),.154,6.792+.221*rng(),.26,.19,'463628');
  group('hsRoof');
  // The inside is corrugated packing, patched with a strip of freight tape.
  for(let i=0;i<7;i++){
    const x=-2.68+i*.296;
    box(x,1.376-.021*Math.sin(i),7.31,.292,.027,1.646,i%2?'98683c':'b7824e');
    for(let n=0;n<6;n++)box(x+(n-2.5)*.046,1.36-.021*Math.sin(i),7.31,.004,.004,1.622,'745034');
    for(let n=0;n<4;n++){
      const z=6.565+n*.43;
      box(x-.091,1.353-.021*Math.sin(i),z,.024,.007,.117,'95734a');
    }
  }
  box(-1.765,1.333,6.899,.087,.013,.763,'ccb189');
  box(-1.636,1.325,6.688,.404,.008,.062,'c6ae7b');
  for(let i=0;i<6;i++)box(-1.733+.034*i,1.318,6.683,.009,.006,.043,ink);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    line([-1.585,1.34,7.019],[-1.585+.123*Math.cos(a),1.346,7.019+.137*Math.sin(a)],i%3?'694c32':'65452b',.031);
  }
  cyl([-1.585,1.284,7.019],[-1.585,1.326,7.019],.046,'302822',9);
  // Separate folded strips leave real gaps between the old offcuts.
  for(let i=0;i<8;i++){
    const x=-3.014+i*.303,y=1.48+rng()*.055,h=.135+rng()*.123;
    const front=[x,y,6.396+rng()*.16],next=[x+.316,y-.021,6.48],c=pick(['2e4946','365854','435a4e','385259']);
    face([front,[x,1.439,8.372],[x+.312,1.4,8.362],next],c);
    face([front,next,[x+.278,y-h,6.473],[x+.036,y-h*.86,6.421]],c);
    stripe(x+.156,y-.107,6.37,.207,.063,.17+i*.43,'8c9079',-1);
    if(i%3===0)flat(x+.21,y-.077,6.361,[[-.061,0],[-.052,-.068],[.028,-.051],[.064,.022]],ink,-1);
  }
  box(-2.409,1.607,6.941,.463,.167,.246,'984833');
  stripe(-2.409,1.616,6.813,.38,.027,.07,'bc6a3b',-1);
  group('hsNewRoof');
  for(let i=0;i<10;i++){
    const x=-3.144+i*.274,y=1.776-Math.abs(x+1.768)*.137;
    const yy=1.776-Math.abs(x+.274+1.768)*.137,c=i%2?'268595':'277987';
    face([[x,y,6.207],[x,y,8.541],[x+.274,yy,8.541],[x+.274,yy,6.207]],c);
    face([[x,y,6.207],[x+.274,yy,6.207],[x+.274,yy-.145,6.216],[x,y-.145,6.216]],c);
    line([x,y-.14,6.198],[x+.274,yy-.14,6.198],'d49536',.014);
    line([x,y-.05,8.542],[x+.274,yy-.05,8.542],c,.067);
  }
  for(const x of [-3.082,-.497]){
    group(x< -1?'hsRopeLeft':'hsRopeRight');
    line([x,1.51,6.202],[x,1.41,6.202],brass,.036);
    line([x,1.41,6.202],[x,.15,6.373],'fad17c',.009);
  }
  group('hsDrop');
  cyl([0,0,0],[0,.057,0],.014,'bdeafa',6);
}

function stop(k){
  const {group,box,cyl,board,flat,drip,stripe,blot,line,chips,pick,rng}=k;
  group('hsBus');
  blot(3.616,.023,7.11,2.63,1.14,'272c2e');
  box(3.65,2.553,7.005,4.104,.157,1.554,iron);
  for(const z of [6.283,7.705])box(3.65,2.391,z,4.023,.445,.062,'965f36');
  for(const x of [1.737,5.576])for(const z of [6.337,7.626]){
    box(x,1.214,z,.138,2.46,.133,'cb913c');
    box(x,.123,z,.2,.24,.188,iron);
    chips(x,1.223,z-.071,.062,2,13,[rust,'754331'],-1);
  }
  box(1.735,2.58,6.236,.486,.513,.118,ink);
  box(1.735,2.102,6.221,.973,.245,.086,ink);
  for(const x of [1.824,2.912,4.008,5.49])box(x,1.247,7.625,.058,1.942,.07,iron);
  for(const y of [.286,2.148])box(3.661,y,7.625,3.682,.066,.089,iron);
  // Narrow opaque glints leave the view through the cracked panes open.
  for(const x of [2.089,3.088,3.191,3.761,5.011]){
    stripe(x,1.208,7.62,x===3.191?.11:.026,1.79,-.116,'7e9292',-1);
  }
  const impact=[3.452,1.578,7.565];
  for(let i=0;i<9;i++){
    const a=i/9*Math.PI*2;
    let q=impact;
    for(let j=1;j<=4;j++){
      const t=a+.48*rng(),pt=[impact[0]+Math.cos(t)*.176*j,impact[1]+Math.sin(t)*.118*j,7.561];
      line(q,pt,'a5b1aa',.007);q=pt;
    }
  }
  box(4.35,1.453,7.577,.93,1.191,.094,ink);
  box(4.35,1.38,7.516,.813,.867,.023,'445359');
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=4.35+s*.312,y=1.38+t*.34;
    flat(x,y,7.496,[[.048*s,.069*t],[-.062*s,.069*t],[.048*s,-.056*t]],'e4d3a9',-1);
    stripe(x,y,7.49,.182,.047,-s*t*.74,'a59974',-1);
  }
  box(2.397,1.484,7.589,.959,1.18,.084,'3b4c4e');
  for(const x of [2.254,3.674])box(x,.242,7.274,.088,.47,.348,iron);
  for(let i=0;i<3;i++){
    box(2.972,.487,7.09+i*.145,1.935,.075,.123,'72472c');
    board(2.972,.612+i*.144,7.478,1.934,.126,.095,i===1?-.033:0,i===1?'b08855':'744732');
  }
  chips(2.975,.742,7.416,1.738,.285,14,[ink,wood],-1);
  for(let i=0;i<17;i++)drip(1.729+i*.235,2.239,6.235,rng()*.184,rust,-1);
  cyl([6.11,.02,7.24],[6.11,.783,7.24],.263,iron,10);
  cyl([6.11,.753,7.24],[6.11,.826,7.24],.275,ink,10);
  for(let i=0;i<9;i++)board(5.922+rng()*.338,.891+rng()*.139,7.117+rng()*.296,.194,.174,.1,rng(),pick(['c0b182','664936','202927']));
  group('hsNightLight');
  box(3.612,2.29,6.574,3.456,.048,.126,lamp);
  box(3.612,2.212,6.234,3.464,.038,.049,'ffdc8d');
  for(let i=0;i<8;i++)blot(3.423+rng()*.5,.027,6.219+rng()*.62,.619,.13,'6e6048');
}
export function shelter(k){bed(k);stop(k);}
