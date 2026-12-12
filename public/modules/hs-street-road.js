import {ink,iron,rust,lamp,wood,placard} from './hs-street-kit.js';

export const roadSigns=[
  ...[.66,3.04,5.42].map(x=>placard('DIRECTION',[x,.016,-1.261],1.61,.324,'404649','ccaf6a',{normal:[0,1,.001],wear:2.6})),
  placard('À LOUER',[-12.21,1.493,4.657],1.91,.558,'aa8e58','382a22',{wear:3,sub:'presque neuf',angle:.053}),
  placard('FREIN  →',[-10.053,.57,4.669],.74,.224,'983c28','e6bd77',{wear:2}),
  placard('TRAVAUX',[-17.42,1.057,.68],2.055,.622,'a35d2c','f8d998',{yaw:Math.PI/2,sub:'depuis 1997'}),
  placard('IMPASSE',[9.287,1.61,.914],1.764,.474,'314951','dbca93',{yaw:-Math.PI/2}),
  placard('RUE DES ATELIERS',[-3.79,2.211,3.398],1.077,.278,'233c46','c9ddcd',{wear:2})
];

function asphalt(k){
  const {group,box,blot,flat,patch,line,rng,pick}=k;
  group('fpsFloor');
  box(-4,-.14,0,49,.264,28,'333e44',.18);
  group('hsRoad');
  // Broken curbs set just above the road so no step hides a dropped object.
  for(const s of [-1,1]){
    box(-4,-.055,6.64*s,40,.131,4.99,'555551');
    for(let i=0;i<34;i++){
      const x=-19.73+1.019*i,z=s*(4.167+rng()*.06);
      box(x,-.032,z,.988,.074+rng()*.026,.264,pick(['777265','696761','565656']));
      patch(x,.016,s*5.33,[[0,0],[.018,0],[.043,1.058*s],[.021,1.058*s]],'343c3e');
    }
    for(let j=0;j<20;j++){
      const x=-17.53+rng()*27,z=s*(4.292+rng()*1.369);
      blot(x,.019,z,.163+rng()*.503,.093+rng()*.329,pick(['394144','49494a','414243']));
    }
  }
  for(const x of [-.53,1.85,4.23,6.61]){
    for(let i=0;i<7;i++)box(x,.002,-3.85+.438*i,.081,.013,.412,'ad985e');
    box(x,.002,-3.857,1.1,.013,.085,'b29860');
  }
  for(let i=0;i<14;i++)box(-19.42+i*2.83,-.002,1.01,1.136,.01,.095,'8d8874');
  for(const dz of [0,1.35]){
    for(let j=0;j<21;j++){
      const x=-11.391+j*.68,z=-1.944+dz+Math.sin(j*.14)*1.57;
      patch(x,.005,z,[[0,0],[.697,-.223*Math.cos(j*.14)],[.699,.186-.223*Math.cos(j*.14)],[0,.186]],'293336');
    }
  }
  for(const [x,z,r] of [[-8.19,-3.15,1.43],[-2.2,-2.16,.85],[3.137,.138,1.2],[1.84,3.54,.99],[-4.53,2.56,1.29],[6.88,2.597,.63],[-13.65,-2.664,.77]]){
    blot(x,.012,z,r*1.231,r*.792,'222a2e',13);
    blot(x,.016,z,r,r*.584,'697c81',11);
    for(let j=0;j<7;j++){
      const u=x+r*(rng()-.5),v=z+r*(rng()-.5)*.49;
      patch(u,.017+j*.00024,v,[[-.17,0],[.27,-.016],[.111,.023],[-.272,.017]],pick(['88a29c','586868','8d8a75']),.91);
    }
    // Asphalt split and tufted moss.
    for(let j=0;j<4;j++){
      const a=x+r+.21*j,b=z+.094*Math.sin(j*2.34);
      line([a,.01,b],[a+.219,.009,z+.094*Math.sin((j+1)*2.34)],'22292b',.013);
      const h=.06+.158*rng();
      flat(a,.019,b,[[0,0],[.059,0],[rng()*.23-.162,h]],pick(['778347','5b683f']));
    }
  }
  // Soaked packing stuck under the bars of a storm drain.
  box(-3.113,.004,3.835,.956,.022,.447,ink);
  for(let i=0;i<10;i++)box(-3.533+i*.093,.019,3.831,.052,.025,.411,'56554c');
  for(let j=0;j<6;j++)blot(-3.241+rng()*.424,.032+j*.001,3.693+rng()*.18,.157,.128,pick(['91785d','b19a70','b5ae93']),5);
  for(let j=0;j<8;j++)blot(-2.836+rng()*.73,.024+j*.001,5.257+rng()*.39,.309,.224,pick(['634c35','886443','6c533d']),4);
}

function bike(k){
  const {group,ring,line,board,blot}=k;
  group('hsBicycle');
  blot(3.022,.013,-2.93,1.32,.419,'232e31');
  const z=-2.901,a=[2.474,.374,z],b=[3.642,.374,z],c=[3.264,.312,z],d=[3.413,.809,z],e=[2.692,.791,z];
  for(const x of [a[0],b[0]]){
    ring(x,.374,z,.343,ink,.035,16);
    ring(x,.374,z,.293,'938665',.011,12);
    for(let j=0;j<6;j++)line([x,.374,z],[x+.282*Math.sin(j*1.047),.374+.282*Math.cos(j*1.047),z],'687376',.007);
  }
  for(const [p,q] of [[a,e],[e,d],[d,c],[e,c],[b,c],[b,d]])line(p,q,'b74c2e',.029);
  line(e,[2.738,1.037,z],iron,.022);
  line([2.731,1.034,z-.186],[2.745,1.034,z+.186],ink,.032);
  board(3.417,.846,z,.274,.087,.168,.03,ink);
  ring(3.264,.312,z+.035,.102,iron,.018,8);
  line([3.267,.313,z+.041],[3.156,.217,z+.052],ink,.018);
  line([3.156,.217,z+.052],[3.156,.217,z+.174],iron,.031);
  line([3.274,.317,z],[3.341,.021,z+.217],iron,.022);
}

function vehicles(k){
  const {group,box,cyl,flat,line,board,chips,drip,stripe,blot,rng}=k;
  group('hsVan');
  blot(-11.56,.022,3.831,2.84,1.332,'1e262b');
  box(-11.603,.738,3.723,3.773,.817,1.696,'9e7750');
  box(-12.279,1.373,3.723,2.377,1.398,1.72,'b19a74');
  box(-10.716,1.501,3.723,.725,.876,1.688,'697b7d');
  box(-11.923,2.086,3.723,3.218,.133,1.74,'ac8e68');
  box(-10.055,.936,3.723,.742,.425,1.559,'996a45');
  const poly=[[-10.374,1.14],[-9.909,1.14],[-10.339,1.969],[-10.374,1.969]];
  for(const s of [-1,1]){
    const z=3.723+s*.877;
    flat(0,0,z,s===1?poly:poly.slice().reverse(),'405761');
    line([-9.91,1.142,z],[-10.34,1.977,z],iron,.051);
    box(-10.714,.923,z,.914,.896,.057,s===1?'32676b':'843d2b');
    box(-10.849,1.144,z+.041*s,.198,.06,.044,ink);
    box(-11.135,1.514,z,.092,.969,.051,iron);
    box(-13.433,.885,z,.099,.46,.046,'b5422d');
    box(-10.351,1.423,z+s*.037,.127,.188,.105,ink);
    for(const x of [-12.779,-10.51]){
      cyl([x,.366,z-s*.244],[x,.366,z+s*.041],.351,ink,12);
      cyl([x,.366,z+s*.042],[x,.366,z+s*.056],.188,'7d7360',10);
      cyl([x,.366,z+s*.056],[x,.366,z+s*.076],.076,iron,8);
    }
  }
  k.face([[-9.91,1.142,4.597],[-9.91,1.142,2.849],[-10.34,1.977,2.849],[-10.34,1.977,4.597]],'53696f');
  for(const s of [-1,1])box(-9.669,.894,3.723+s*.56,.04,.173,.299,'edc675');
  for(let i=0;i<5;i++)box(-9.652,.595+i*.05,3.723,.044,.026,.655,ink);
  box(-9.624,.411,3.723,.113,.121,1.714,iron);
  for(let i=0;i<16;i++)drip(-13.377+rng()*2.13,2.035,4.593,.174+rng()*.695,rust);
  chips(-12.247,.818,4.604,2.209,.481,28,[rust,wood,iron]);
  for(let i=0;i<4;i++)stripe(-12.126+i*.103,.709,4.622,.335,.045,.58,'c8ad7b');
  board(-11.577,.869,4.614,.63,.24,.062,.157,'574637');
  // Car on concrete blocks behind the scrap yard fence.
  group('hsYard');
  box(9.076,.814,8.874,3.418,.679,1.46,'6f372d');
  box(9.164,1.372,8.874,1.624,.547,1.342,'374f58');
  box(9.164,1.712,8.874,1.791,.137,1.516,'793c2d');
  box(8.973,1.38,8.206,.071,.602,.044,iron);
  for(const x of [7.967,10.122]){
    box(x,.241,8.437,.42,.487,.267,'74716a');
    cyl([x,.597,8.21],[x,.597,8.072],.204,rust,9);
  }
  for(let i=0;i<=7;i++)box(6.984+i*.628,.538,7.37,.078,1.071,.068,iron);
  for(const y of [.23,.92])box(9.146,y,7.37,4.356,.083,.061,wood);
  box(6.942,.511,8.864,.116,1.021,3.058,iron);
}

function terrace(k,x,y,z,w,c,side){
  const {box,flat,line,board,drip,chips,face,pick,rng}=k;
  const h=2.63,d=side*4.9;
  box(x,y+h/2,z-d/2,w,h,4.9,c);
  if(y>0||side===1){
    flat(x,y+h,z,[[-w/2,0],[w/2,0],[0,1.354]],c,side);
    for(const s of [-1,1]){
      const xx=x+w*.512*s;
      face([[x,y+h+1.413,z+.28*side],[xx,y+h,z+.28*side],[xx,y+h,z-d],[x,y+h+1.413,z-d]],pick(['574841','42454b','514442']));
      board(x+w*.256*s,y+h+.689,z+.278*side,Math.hypot(w*.512,1.413),.142,.129,-s*Math.atan2(1.413,w*.512),iron);
    }
    box(x+.793,y+h+1.353,z-d*.44,.648,1.626,.59,'734637');
    box(x+.793,y+h+2.139,z-d*.44,.769,.127,.675,iron);
    if(rng()<.75){
      line([x-.497,y+h+.704,z-d*.259],[x-.774,y+h+2.43,z-d*.259],iron,.033);
      for(let j=0;j<4;j++)line([x-1.304,y+h+2.387-j*.167,z-d*.259],[x-.122,y+h+2.198-j*.167,z-d*.31],ink,.016);
    }
  }
  for(let i=0;i<8;i++){
    const u=x+(rng()-.5)*(w-.27),v=y+rng()*2.571;
    flat(u,v,z+.013*side,[[-.134,-.067],[.134,-.067],[.134,.064],[-.134,.064]],pick(['85503e','894536','574037']),side);
  }
  for(const s of [-1,1]){
    const u=x+s*w*.231,v=y+1.35;
    box(u,v,z,1.291,1.571,.135,ink);
    box(u,v,z+.071*side,1.21,1.449,.04,rng()<.3?'dfa857':'475961');
    box(u,v,z+.133*side,1.273,.062,.054,iron);
    box(u,v,z+.133*side,.074,1.486,.054,iron);
    box(u,v-.748,z+.15*side,1.402,.102,.257,'907c66');
    if(rng()<.52)board(u,v,z+.159*side,1.653,.251,.077,rng()-.5,wood);
    else board(u+.882,v,z+.106*side,.397,1.464,.105,s*.078,'3e534c');
    for(let j=0;j<5;j++)drip(u+(rng()-.5)*1.175,v-.777,z+.038*side,rng()*.62,'462f29',side);
  }
  const u=x-w/2+.088;
  line([u,y,z+.124*side],[u,y+h,z+.124*side],iron,.067);
  line([u,y+h,z+.124*side],[u+w,y+h,z+.124*side],iron,.092);
  chips(x,y+.34,z+.021*side,w*.89,.64,26,['543a2d','805446','684c43'],side);
}

function waterDamage(k){
  const {box,flat,line,board,blot,patch,drip,face,rng,pick}=k;
  // Patched brickwork, with the mortar appearing where the render came off.
  function bricks(x,y,z,side,n){
    for(let i=0;i<n;i++){
      const count=3+Math.floor(rng()*4);
      for(let j=0;j<count;j++){
        const a=x+.274*(j-count/2+(i%2)*.5);
        flat(a,y+i*.12,z,[[-.128,-.056],[.129,-.054],[.128,.054],[-.127,.053]],pick(['5b3e31','854837','995549','814639','985a42']),side);
      }
    }
  }
  for(const x of [-14.04,-6.67])bricks(x,4.446,-6.145,1,7);
  for(const x of [-12.77,-7,-1.37,4.117])bricks(x,.27,x< -4?7.028:12.938,-1,6);
  bricks(8.388,.438,-6.002,1,10);
  // Upper windows in the side streets complete the horizon behind the fence.
  for(const x of [-17.572,9.43]){
    const s=Math.sign(x),u=x+s*.39;
    for(let j=0;j<3;j++){
      const z=-4.42+j*5.294,y=3.466+.361*j;
      box(u,y,z,.196,1.548,2.426,iron);
      box(u-.072*s,y,z,.126,1.421,2.274,j===1?'b88753':'45545b');
      for(let i=-1;i<2;i++)box(u-.139*s,y,z+.553*i,.086,1.457,.093,ink);
      box(u-.143*s,y+.232,z,.09,.092,2.341,ink);
      box(u-.143*s,y-.843,z,.329,.127,2.586,'64544a');
      for(let i=0;i<5;i++){
        const d=rng()*.853;
        box(u-.076*s,y-.9-d*.5,z+2*rng()-1,.057,d,.075,'443b39');
      }
    }
  }
  // Bent downpipe over the flooded planter at the end of the parking bays.
  line([8.293,3.669,-5.868],[8.293,1.193,-5.868],iron,.09);
  line([8.293,1.193,-5.868],[8.398,1.042,-5.527],iron,.09);
  line([4.512,3.603,-5.936],[10.082,3.603,-5.936],ink,.118);
  for(let i=0;i<19;i++)drip(4.899+rng()*4.25,3.573,-5.917,rng()*.74,'4c372e');
  box(8.386,.262,-5.48,1.309,.53,.582,'83462e');
  box(8.386,.511,-5.48,1.415,.101,.666,'ab6640');
  box(8.386,.555,-5.48,1.278,.036,.514,'4a6b75',.86);
  for(let j=0;j<18;j++){
    const u=7.863+rng()*1.073,h=rng()*.419;
    flat(u,.572,-5.478+rng()*.19,[[-.023,0],[.062,0],[rng()*.4-.2,h]],pick(['65783a','7c763d','4b5632']));
  }
  blot(8.342,.021,-4.954,1.34,.491,'42535a');
  // Rusted repair to the corner by the bins.
  for(let i=0;i<3;i++)board(8.885,2.452+i*.218,-5.926,1.298,.162,.083,.086-.037*i,wood);
  // Irregular reflected strips of the lights stretch across wet asphalt.
  for(const [x,z,r] of [[.66,-3.895,1.49],[-6.93,-3.669,1.15],[-12.57,-3.428,1.7],[3.57,3.995,-1.12]]){
    blot(x,.009,z+r*.4,.895,Math.abs(r)*.89,'454845');
    for(let j=0;j<18;j++){
      const t=rng(),h=.015+rng()*.036,w=.065+rng()*.36;
      patch(x+(rng()-.5)*.51,.01+.0003*j,z+r*t,[[-w,0],[w,-h*.23],[w*.67,h],[-w*.42,h*.87]],pick(['70634d','887456','5f584b','50504b']),.45);
    }
  }
  // Uneven facade behind the shelter helps judge walking distance.
  for(let i=0;i<11;i++){
    const x=-3.729+i*.259;
    box(x,.619,9.761,.244,1.23+rng()*.132,.07,pick(['724b34','704731','815637']));
  }
  for(const y of [.265,.986])box(-2.431,y,9.691,2.859,.103,.08,'55362a');
  for(const s of [-1,1]){
    const x=-2.914+s*.524;
    face([[x,.067,9.452],[x+.353,.157,9.439],[x+.156,.357,9.471]],'6a7051');
  }
  k.group('hsDrainLeak');
  for(let i=0;i<3;i++)line([8.398,i*.126,-5.527],[8.399,i*.126+.081,-5.522],'7ba5b3',.014);
}

function neighbourhood(k){
  const {group,box,cord,line,flat,pick,rng}=k;
  group('hsArchitecture');
  for(const x of [-19,13])terrace(k,x,0,-6.038,6,'66453a',1);
  for(const x of [-19,-13,-7])terrace(k,x,4.173,-6.166,6,x===-13?'81513b':'795347',1);
  for(const x of [-19,-13,-7,9.91]){
    terrace(k,x,0,7.066+(x>0?3.025:0),6,'694739',-1);
    terrace(k,x,2.641,7.066+(x>0?3.025:0),6,pick(['794937','63544b','755444']),-1);
  }
  for(const x of [-1.25,4.25]){
    terrace(k,x,0,12.96,5.5,'60483d',-1);
    terrace(k,x,2.64,12.96,5.5,'7a5444',-1);
  }
  // Drying laundry suspended across the view from the shelter.
  cord([-4.073,4.64,7.042],[7.126,4.852,10.212],1.29,.019);
  for(let i=0;i<7;i++){
    const t=.204+i*.081,x=-4.073+11.199*t,z=7.042+3.17*t,y=4.64+.212*t-5.16*t*(1-t);
    flat(x,y,z,[[-.272,.021],[-.33,-.684],[.27,-.828],[.292,-.028]],pick(['b8a074','a86748','597279','73897a']),-1);
    for(const s of [-1,1])box(x+s*.22,y,z,.045,.132,.066,wood);
  }
  for(const x of [-17.572,9.43]){
    box(x,.94,.229,.226,1.871,12.423,'483b35');
    for(let j=0;j<26;j++)box(x,.965,-5.7+j*.474,.256,1.774+rng()*.559,.435,pick([wood,'705340','875433','714630']));
    for(const y of [.411,1.42])box(x-Math.sign(x)*.159,y,.164,.076,.129,12.457,iron);
    for(let i=0;i<3;i++)box(x+Math.sign(x)*3.11,2.278+.41*i,-4.42+i*5.294,5.3,4.502+i*.71,4.985,pick(['67483c','554b46','4a5154']));
  }
  box(-3.8,2.211,3.473,1.114,.316,.122,iron);
  line([-3.8,.019,3.55],[-3.8,4.386,3.55],iron,.087);
  line([-3.8,.019,3.55],[-3.8,.836,3.55],'7a4c34',.124);
  line([-3.8,4.349,3.55],[-3.8,4.704,2.33],iron,.063);
  box(-3.8,4.701,2.198,.463,.212,.787,ink);
  cord([-3.8,4.333,3.55],[-10.08,6.744,-6.029],.812,.021);
  cord([-3.8,4.283,3.55],[4.405,4.863,-5.79],.76,.018);
  cord([-3.8,4.456,3.55],[-10,5.499,7.024],1.37,.013);
  waterDamage(k);
  group('hsStreetLight');
  box(-3.8,4.59,2.198,.383,.061,.649,lamp);
  for(let j=0;j<6;j++)k.blot(-3.79+.1*rng(),.025+j*.001,2.427+j*.176,.811,.084,'78614a');
}

export function district(k){
  asphalt(k);bike(k);vehicles(k);neighbourhood(k);
}
