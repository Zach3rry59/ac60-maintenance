import {ink,iron,rust,lamp,wood,brass,placard} from './hs-street-kit.js';

const marker={angle:-.063,font:'italic 900',wear:.6};
export const shopSigns=[
  placard('MOMO',[-7.05,3.55,-5.65],4.96,.97,'184741','ffdb8d',{wear:3.3,angle:.017}),
  placard('ÉPI',[-5.34,2.382,-5.664],.76,.39,'312f28','ffb847',{wear:0,visibleGroup:'hsEpi'}),
  placard('CERIE',[-4.59,2.382,-5.664],.74,.35,'312f28','5f5844'),
  placard('LE BRIC-À-BRAC',[-13.06,3.58,-5.644],5.53,1.08,'bc5525','ffdf9a',{wear:3,sub:'C H E Z    D É D É'}),
  placard('RELAIS COLIS',[-11.16,2.335,-5.699],1.61,.38,'313332','f1bc64'),
  placard('SAVON  1 €',[-8.87,1.08,-5.815],1.21,.38,'c1935b','34221c',marker),
  placard('BÂCHE  14 €',[-14.87,1.02,-5.815],1.31,.38,'bf935b','31211e',marker),
  placard('PALETTES',[-4.95,1.015,-5.442],1.108,.286,'275044','ffe5a0',{...marker,sub:'0,50 €  ·  4 MAXI / JOUR'}),
  placard('RÉSERVÉ',[-4.635,.128,-4.454],.512,.115,'ffcf64','38231c',{visibleGroup:'hsMomoPaid0',wear:.22}),
  placard('FRAIS',[-5.31,2.17,-10.835],1.13,.25,'24494b','dcead4'),
  placard('AU SEC',[-11.13,2.03,-10.86],1.17,.39,'ddae77','493226',{...marker,sub:'sauf en cas de pluie'}),
  placard('CAISSE',[-7,.63,-9.244],1.56,.35,'22534c','e9d694'),
  placard('JO',[-13.75,1.19,-9.41],.3,.16,'fff4d5','203032',{...marker,visibleGroup:'hsJoParcel'}),
  placard('DÉDÉ',[-13,.63,-9.244],1.56,.35,'c47033','ffda8b',{sub:'Pièces et bons conseils'})
];

function canopy(k,x,momo){
  const {face,box,board,flat,drip,stripe,chips,pick,rng,line,cord}=k;
  const trim=momo?'355446':'ad5427',sides=momo?'256057':'bd6532';
  box(x,3.55,-5.901,5.98,1.49,.417,trim);
  box(x,3.55,-5.738,5.83,1.21,.136,sides);
  for(const s of [-1,1]){
    board(x,3.55+.62*s,-5.661,5.94,.075,.09,s*(momo?.013:-.015),wood);
    box(x+2.873*s,1.418,-5.919,.225,2.86,.316,sides);
    chips(x+2.87*s,1.417,-5.756,.123,2.611,16,['68523c',ink,wood]);
    box(x+.917*s,1.27,-5.929,.105,2.57,.14,trim);
    line([x+2.77*s,2.32,-5.87],[x+2.77*s,2.734,-4.73],iron,.033);
  }
  for(let i=0;i<14;i++){
    const u=x-2.934+i*.419,z=-4.733+.089*rng(),y=2.74-.096*rng(),end=y-.116-.124*rng();
    const c=i%2?sides:pick(['cbb07a','ceb989','d5b27c']);
    face([[u,y,z],[u,3.018,-5.87],[u+.426,3.018,-5.87],[u+.426,y+.028,z]],c);
    flat(u,0,z,[[0,y],[0,end],[.379,end+.05],[.427,y+.027]],c);
    drip(u+.061,y,z+.014,.21*rng(),'755537');
    if(i===2||i===9||i===12){
      flat(u,y,z+.019,[[.11,0],[.098,-.11],[.203,-.08],[.244,-.012]],ink);
      for(let j=0;j<4;j++)stripe(u+.14+j*.028,y-.06,z+.026,.011,.133,-.28,'977454');
    }
    drip(u+.046,4.264,-5.68,rng()*.52,'66402d');
  }
  cord([x-2.91,2.68,-5.788],[x+2.7,2.83,-5.789],.37,.012);
  box(x,2.694,-5.808,5.88,.304,.23,ink);
  if(momo)box(x+2.04,2.382,-5.771,1.571,.422,.198,'312f28');
  for(const s of [-1,1]){
    const a=x+s*1.88;
    box(a,.33,-6,1.84,.66,.206,trim);
    box(a,.67,-5.97,1.85,.115,.296,wood);
    box(a,1.6,-5.942,.048,1.85,.087,trim);
    for(let i=0;i<4;i++)drip(a-.76+rng()*1.5,.61,-5.886,rng()*.47,'44372c');
    chips(a,.332,-5.884,1.61,.477,12,[wood,ink,rust]);
    for(const [u,w] of [[-.61,.024],[-.518,.082],[.49,.043]])stripe(a+u,1.6,-5.91,w,1.732,-.198,'8da199');
    // Just one stack left in this window. The other pane looks into the shop.
    if(s===-1){
      for(let i=0;i<3;i++)box(a-.325+i*.323,.902,-6.24,.272,.354,.24,momo?'dbb569':'267d83');
      box(a,1.24,-6.27,.4,.233,.224,momo?'c26b38':'214e59');
    }
  }
  // Old brass bell above the open doorway.
  line([x-.57,2.64,-5.742],[x-.57,2.4,-5.742],brass,.012);
  k.cyl([x-.57,2.401,-5.742],[x-.57,2.31,-5.742],.061,brass,8);
  k.cyl([x-.57,2.32,-5.742],[x-.57,2.285,-5.742],.087,brass,8);
  box(x-.57,2.275,-5.742,.044,.057,.044,ink);
}

function groceries(k,x){
  const {box,cyl,pick,rng}=k;
  // Frosted cabinet against the back wall.
  box(x+1.69,1.15,-11.14,1.28,2.298,.497,'e3d1a1');
  box(x+1.69,1.12,-10.883,1.2,1.852,.056,'436367');
  for(let i=0;i<4;i++){
    box(x+1.69,.294+.426*i,-10.821,1.122,.046,.048,'e7c77f');
    for(let j=0;j<4;j++){
      if((j+2*i)%5===0)continue;
      box(x+1.28+j*.253,.434+.426*i,-10.812,.146,.235,.047,pick(['b16037','8fa362','b49d68']));
    }
  }
  box(x+1.69,1.12,-10.766,.054,1.85,.046,'dbbe87');
  // A row of produce crates under bare upper shelves.
  for(let i=0;i<3;i++){
    const z=-9.43+i*.954;
    box(x+2.32,1.19,z,.736,.124,.872,wood);
    for(let j=0;j<6;j++){
      const c=pick(i===0?['a84027','d06c39']:['91a24e','c99f3c']);
      cyl([x+2.19+.23*(j%2),1.243,z-.239+Math.floor(j/2)*.24],[x+2.18+.23*(j%2),1.297+rng()*.089,z-.254+Math.floor(j/2)*.24],.112,c,6);
    }
    for(let j=0;j<3;j++){
      const h=.29+rng()*.2;
      box(x+2.288,1.46+h/2,z-.232+j*.27,.29,h,.218,['ac593f','c8a05b','638177'][i]);
      box(x+2.132,1.614,z-.232+j*.27,.032,.136,.178,'ebcc84');
    }
  }
  for(let i=0;i<10;i++){
    const z=-9.6+i*.259;
    box(x-2.38,.55,z,.326,.298,.205,i%3?'bfa466':'9d4031');
    box(x-2.21,.585,z,.023,.079,.19,'ecda95');
  }
}

function hardware(k,x){
  const {box,line,cyl,ring,pick}=k;
  for(let i=0;i<3;i++){
    const z=-9.422+i*.965;
    for(const y of [.415,1.116,1.464]){
      box(x+2.348,y+.119,z,.64,.227,.792,i%2?iron:'9b512e');
      for(let j=0;j<5;j++)box(x+2.163+j*.077,y+.231,z+(j%3-1)*.178,.057,.095,.159,pick(['6a7175','ada894',ink]));
      box(x+2.026,y+.141,z,.02,.094,.344,'b18e57');
    }
    const a=x+2.2;
    cyl([a,.01,z],[a,.359,z],.216,i%2?'9d6342':'477079',10);
    cyl([a,.344,z],[a,.372,z],.226,iron,10);
    cyl([a,.371,z],[a,.375,z],.191,ink,10);
    ring(a,.333,z,.22,'908670',.012,8);
  }
  box(x-1.752,1.472,-10.96,2.039,1.67,.129,wood);
  for(let i=0;i<7;i++){
    const u=x-2.608+i*.286;
    for(let j=0;j<7;j++)box(u,.925+j*.19,-10.889,.043,.043,.022,ink);
    line([u,1.811,-10.899],[u,1.811,-10.694],iron,.036);
    if(i%3!==0){
      line([u,1.8,-10.733],[u+.046,1.213,-10.722],i%2?'b3492b':brass,.054);
      box(u,1.732,-10.737,.24,.124,.116,iron);
    }
  }
}

function interior(k,x,momo){
  const {group,box,blot,drip,pick,cord}=k;
  group(momo?'hsGrocery':'hsHardware');
  box(x,1.409,-11.446,5.86,2.939,.8,momo?'936647':'896346');
  box(x,2.988,-8.984,5.946,.223,5.939,'604837');
  box(x,-.018,-8.835,5.967,.084,5.912,'7b6754');
  for(let i=0;i<7;i++){
    box(x,2.819,-6.394-i*.804,5.888,.127,.146,'533c31');
    for(let j=0;j<7;j++)box(x-2.49+.827*j,.029,-6.394-i*.804,.79,.011,.781,pick(['87674c','976f4c','795c44']));
  }
  for(const side of [-1,1]){
    box(x+side*2.925,1.484,-8.885,.144,2.938,5.811,momo?'ac7649':'bb8557');
    box(x+side*2.794,1.133,-8.426,.137,2.264,3.125,'603e2b');
    for(const z of [-9.947,-6.931])box(x+side*2.315,1.142,z,.818,2.231,.112,iron);
    for(const h of [.403,1.12,1.457,2.074]){
      box(x+side*2.342,h-.046,-8.449,.847,.092,3.067,wood);
      box(x+side*1.925,h-.034,-8.449,.05,.068,3.066,brass);
    }
  }
  if(momo)groceries(k,x);else hardware(k,x);
  box(x,.49,-9.602,2.364,.906,.564,momo?'306756':'99522c');
  box(x,.95,-9.602,2.49,.1,.677,'c49259');
  box(x+.961,1.097,-9.635,.423,.192,.362,iron);
  box(x+.961,1.248,-9.72,.389,.166,.136,ink);
  box(x+.961,1.26,-9.645,.312,.093,.025,'65937e');
  for(let i=0;i<6;i++)box(x+.821+i*.055,1.206,-9.542,.033,.036,.057,i<4?'d9b786':'ad5034');
  for(let i=0;i<3;i++)drip(x+.704+i*.15,.889,-9.312,.321,'613724');
  blot(x,.041,-6.244,.986,.48,'534332');
  cord([x-.13,2.748,-6.282],[x+1.42,2.8,-10.935],.3,.018);
  group(momo?'hsMomoLights':'hsDedeLights');
  for(const z of [-7.272,-9.856]){
    box(x,2.66,z,1.96,.064,.148,lamp);
    box(x,2.68,z,2.139,.058,.241,'be8253');
  }
  box(x,2.635,-5.434,4.98,.049,.091,'ffc767');
  for(let j=0;j<8;j++)blot(x,.024+j*.0007,-5.457+j*.141,1.97-j*.109,.201,'6b5741');
}

// Deux piles séparées, une pour la vente du jour et une pour les retraits.
// Les reliquats de la veille restent sur les tickets même si le présentoir est plein.
function yard(k) {
  k.group('hsMomoYard');
  k.box(-4.95,.1,-4.99,1.2,.195,1.048,'44685c');
  for (const x of [-5.47,-4.43]) k.box(x,.587,-5.5,.059,1.16,.045,wood);
  k.box(-4.95,1.015,-5.48,1.16,.32,.053,iron);
  for (const paid of [false,true]) {
    const x = paid ? -4.635 : -5.26;
    for (let i=0;i<4;i++) {
      k.group((paid ? 'hsMomoPaid' : 'hsMomoSale') + i);
      const y = .2 + .157*i;
      for (let j=-1;j<2;j++) {
        k.box(x+j*.204,y+.064,-4.972,.094,.122,.787,j ? 'ad7247' : 'b8824f');
        k.box(x,y+.135,-4.971+j*.28,.564,.033,.229,i%2 ? 'd6a168' : 'dfb076');
      }
      k.box(x+.2,y+.067,-4.573,.072,.076,.012,paid ? 'ffbe42' : '2e6d58');
    }
  }
}

export function highStreet(k){
  yard(k);
  for(const x of [-7,-13]){
    const momo=x===-7;
    k.group(momo?'hsMomoFront':'hsDedeFront');
    canopy(k,x,momo);
    interior(k,x,momo);
  }
  // Le carton personnel est posé à gauche de la caisse. L’étiquette et le colis
  // disparaissent ensemble au premier retrait, y compris sur une reprise.
  k.group('hsJoParcel');
  k.box(-13.75,1.175,-9.648,.632,.35,.454,'bd824b');
  k.box(-13.75,1.34,-9.648,.648,.042,.46,'deae71');
  k.box(-13.956,1.31,-9.648,.09,.11,.467,'e8c486');
  k.box(-13.956,1.154,-9.414,.09,.211,.005,'e7c288');
  for (let j=0;j<7;j++) k.box(-13.842+.018*j,1.064,-9.414,.008+.005*(j%3),.045,.005,ink);
  k.group('hsEpi');
  k.box(-5.347,2.388,-5.686,.803,.409,.029,'ffba55');
  k.group('hsBasin');
  const a=[-9.36,.027,-5.302],b=[-9.36,.224,-5.302];
  k.cyl(a,b,.292,'518491',12);
  k.cyl(b,[-9.36,.246,-5.302],.304,'97a9a0',12);
  k.cyl(b,[-9.36,.247,-5.302],.267,'49757f',12,.9);
  k.line([-9.36,2.854,-5.302],[-9.36,2.709,-5.302],'63412e',.039);
  k.group('hsBasinLeak');
  for(let j=0;j<3;j++)k.line([0,j*.638,0],[0,j*.638+.103,0],'92c5d3',.01);
}

export function animateShops(parts, frame) {
  parts.hsJoParcel.visible = frame.joParcel !== false;
  for (let i=0;i<4;i++) {
    parts['hsMomoSale' + i].visible = i < (frame.momoStock ?? 4);
    parts['hsMomoPaid' + i].visible = i < (frame.momoReserved || 0);
  }
}
