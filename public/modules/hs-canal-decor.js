// Briques de la rive industrielle, platanes du quai et maisons des ouvriers.
import {ink,iron,wood,lamp,brass} from './hs-street-kit.js';
const ivory='ffeabc',slate='374955',glass='74aab7',clay='a6543b',cream='efd5a2',steel='486875';
const signs=[-1,1];
function masonry({flat,rng,pick},x,z,w,h,side=1){
  for(let i=0;i<80;i++){
    const u=x+(rng()-.5)*(w-.38),y=.15+Math.floor(rng()*(h-.43)/.146)*.146;
    flat(u,y,z,[[-.156,0],[.156,0],[.156,.116],[-.156,.116]],pick(['b35b43','a85137','924732','bd6948']),side);
  }
}
function windowPane({box},x,y,z,w,h,dir){
  box(x,y,z,w,h,.102,iron);
  box(x,y,z+.055*dir,w-.1,h-.1,.02,glass,.72);
  for(const dx of [-.22,.22])box(x+dx*w,y,z+.08*dir,.043,h,.042,slate);
  box(x,y+h*.14,z+.08*dir,w,.044,.055,slate);
  box(x,y-h*.51,z+.08*dir,w+.18,.115,.179,cream);
}

export function factories(k,works){
  const {group,box,cyl,flat,line}=k;
  group('canalIndustrie');
  for(const {x,id,color} of works){
    const cold=id==='froid',brew=id==='brasserie',h=cold?5.9:brew?6.6:5.2;
    box(x,h/2,-11.4,8.98,h,6,cold?'bacfd3':clay);
    if(cold){
      for(let j=0;j<39;j++)box(x-4.34+j*.228,h*.5,-8.39,.033,h,.06,'9ab4bf');
    }else masonry(k,x,-8.39,8.96,h);
    box(x,.24,-8.36,8.97,.48,.14,slate);
    box(x,h,-11.4,9.1,.24,6.35,ink);
    box(x,h-.16,-8.32,9,.17,.23,cream);
    for(const d of signs){
      const a=x+d*2.52;
      box(x+d*4.29,h/2,-8.32,.29,h,.19,cold?slate:'713e30');
      windowPane(k,a,1.61,-8.303,2.14,1.59,1);
      windowPane(k,a,h-.79,-8.29,2.34,.9,1);
      box(x+d*1.12,1.32,-8.29,.125,2.66,.25,cream);
      box(x+d*1.57,.41,-7.95,.139,.82,.139,'e7b747');
      for(const y of [.36,.67])box(x+d*1.57,y,-7.95,.145,.131,.145,ink);
      cyl([x+d*3.956,.17,-8.22],[x+d*3.956,h,-8.22],.073,iron,7);
    }
    box(x,1.13,-8.28,1.98,2.27,.146,color);
    for(const d of signs){
      box(x+d*.47,1.48,-8.176,.794,1.019,.051,'345362');
      box(x+d*.128,1.01,-8.075,.054,.48,.088,ivory);
      box(x+d*.468,.198,-8.175,.85,.25,.056,steel);
    }
    box(x,2.44,-8.334,2,.48,.197,dark(color));
    box(x,2.801,-7.903,3.126,.132,1.055,color);
    box(x,3.548,-8.32,7.02,.985,.133,ivory);
    if(brew){
      flat(x,h,-8.40,[[-4.3,0],[4.3,0],[0,1.71]],clay);
      for(const d of signs){
        line([x+d*4.46,h,-8.27],[x,h+1.79,-8.27],slate,.111);
        const a=x+d*2.2;
        cyl([a,6,-11.4],[a,9.114,-11.4],1.22,'c4864c',17,.58);
        for(const y of [6.9,8.62,9.12])cyl([a,y-.079,-11.4],[a,y+.079,-11.4],1.25,'814a29',17);
        cyl([a,9.1,-11.4],[a,9.47,-11.4],.14,'7d4329',7);
      }
      cyl([x,h+.604,-8.52],[x,h+.604,-8.298],.607,'ffd690',16);
      cyl([x,h+.604,-8.298],[x,h+.604,-8.28],.511,'813a23',16);
      for(const d of signs)box(x+d*.124,h+.601,-8.243,.117,.592,.062,brass);
      windowPane(k,x,5.031,-8.331,1.64,1.45,1);
    }else if(cold){
      for(let i=0;i<3;i++){
        const a=x-2.61+i*2.66;
        box(a,6.73,-10.07,2.51,1.63,2.22,ivory);
        cyl([a,6.73,-9],[a,6.73,-8.86],.67,slate,12);
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3;
          line([a,6.73,-8.826],[a+Math.cos(angle)*.585,6.73+Math.sin(angle)*.585,-8.826],steel,.094);
        }
      }
    }else{
      for(const [a,top] of [[x-2.68,10.7],[x-.62,8.78]]){
        cyl([a,5,-11],[a,top,-11],.66,'773627',10);
        for(let i=0;i<3;i++)cyl([a,top-i*.77,-11],[a,top-.39-i*.77,-11],.674,cream,10);
        cyl([a,top,-11],[a,top+.18,-11],.745,iron,10);
      }
      for(let j=0;j<3;j++){
        const a=x-3.98+j*2.65;
        flat(a,5.23,-8.34,[[0,0],[2.65,0],[2.65,1.31]],steel);
        box(a+2.42,5.71,-10.8,.26,1.07,5,glass);
        line([a,5.23,-8.25],[a+2.69,6.54,-8.25],iron,.08);
      }
    }
  }
  function dark(col){return col==='126970'?'18454c':'26394a';}
}

export function market(k,shops){
  const {box,group,cyl}=k;
  group('canalShops');
  for(const {id,x,color} of shops){
    const food=id==='epicerie';
    box(x,4.622,12.17,6.5,3.9,6.052,clay);

    box(x,6.53,12.14,6.67,.18,6.38,slate);
    for(const d of signs)box(x+d*2.983,1.38,10.38,.38,2.77,2.61,color);
    // Fenêtre ouverte jusqu'au comptoir. La caisse, le marchand et les rayons
    // se trouvent dans une alcôve de la façade.
    box(x,1.37,10.937,6.47,2.76,.11,ink);
    for(const d of signs){
      const a=x+d*2.09;
      windowPane(k,a,5.204,9.1,1.482,1.694,-1);
      box(x+d*3.14,1.49,9.108,.152,2.96,.237,cream);
      for(let j=0;j<4;j++){
        const y=.32+.551*j;
        box(a,y,9.713,1.39,.077,.71,wood);
        for(let i=0;i<5;i++){
          box(a-.547+i*.268,y+.214,9.546,.23,.327+(i%2)*.08,.27,food?[brass,'d45839','7b9638'][(i+j)%3]:[steel,'d8752e',cream][(i+j)%3]);
          box(a-.547+i*.268,y+.222,9.4,.15,.062,.032,ivory);
        }
      }
    }
    windowPane(k,x,5.204,9.1,1.48,1.694,-1);
    box(x,.44,9.46,2.756,.87,.688,color);
    box(x,.925,9.46,2.85,.108,.82,wood);
    box(x-.93,1.063,9.45,.46,.188,.37,steel);
    box(x-.93,1.224,9.385,.37,.185,.06,iron);
    box(x-.93,1.226,9.345,.33,.15,.021,'88bc80');
    for(let i=0;i<13;i++){
      const a=x-2.988+i*.497;
      box(a,2.815,8.77,.495,.094,1.47,i%2?ivory:color);
      box(a,2.688,8.059,.495,.234,.071,i%2?ivory:color);
    }
    box(x,3.42,9.077,5.11,1.05,.21,slate);
    for(let j=0;j<4;j++)cyl([x+.67+j*.169,1.004,9.408],[x+.67+j*.169,1.202,9.408],.071,food?'da782c':steel,7);
  }
}
export function house(k){
  const {group,box,cyl,line,ring}=k;
  group('canal17');
  box(9.19,4.375,11.44,6.08,3.25,4.65,'b97852');
  box(9.19,5.97,11.44,6.18,.21,5.13,slate);
  for(const x of [7.21,9.19,11.23])windowPane(k,x,4.36,9.1,1.24,1.729,-1);
  box(9.19,1.38,13.68,6.09,2.76,.18,'e4c898');
  for(const x of [6.24,12.13])box(x,1.38,11.48,.18,2.76,4.44,cream);
  box(9.19,.001,11.43,5.9,.038,4.26,wood);
  for(let i=0;i<11;i++)box(9.19,.022,9.412+i*.4,5.9,.014,.38,i%2?'c68f5b':'c29465');
  box(9.19,.038,11.35,1.81,.022,2.335,'9a4642');
  for(const d of signs){
    box(9.19,.054,11.35+d*1.034,1.75,.013,.046,ivory);
    const x=9.16+1.84*d;
    box(x,1.38,9.19,2.23,2.76,.171,clay);
    windowPane(k,9.16+d*2.092,1.545,9.092,1.3,1.436,-1);
    box(9.16+d*.736,1.23,9.111,.087,2.46,.298,'185352');
  }
  box(9.16,2.554,9.184,1.53,.394,.209,clay);
  box(8.071,1.262,9.04,.354,.38,.147,'27454a');
  box(8.071,1.28,8.935,.23,.039,.099,ink);
  box(11.18,.301,12.37,1.42,.45,2.24,'7b4a32');
  box(11.18,.504,12.37,1.43,.234,2.23,ivory);
  box(11.18,.632,12.045,1.427,.161,1.53,'24777c');
  box(11.18,.716,12.643,1.43,.062,.249,'68b2a1');
  box(11.18,.707,13.166,.93,.224,.438,'fff6dd');
  box(11.18,.646,13.49,1.45,1.11,.124,wood);
  box(7.014,.811,10.84,1.19,.104,.966,'754a35');
  for(const d of signs)for(const e of signs)box(7.01+d*.477,.41,10.86+e*.39,.095,.8,.092,iron);
  for(const x of [6.85,7.89,8.936]){
    box(x,.49,13.274,1.02,.92,.602,'386e66');
    box(x,.788,12.949,.316,.043,.074,brass);
    box(x,1.015,13.274,1.048,.101,.71,cream);
    box(x,1.98,13.364,1.02,.677,.421,'527d70');
    box(x,1.744,13.124,.281,.036,.076,brass);
  }
  box(6.88,1.078,13.21,.752,.038,.563,slate);
  for(const d of signs)cyl([6.88+d*.182,1.081,13.21],[6.88+d*.182,1.121,13.21],.14,ink,8);
  box(8.936,1.072,13.249,.664,.058,.477,steel);
  line([8.936,1.095,13.408],[8.936,1.322,13.408],iron,.033);
  line([8.936,1.322,13.408],[8.936,1.322,13.251],iron,.033);
  line([9.16,2.812,11.492],[9.16,2.46,11.492],iron);
  cyl([9.16,2.334,11.492],[9.16,2.494,11.492],.269,'b06232',9);
  group('home17lamp');
  cyl([10.01,.028,13.176],[10.01,.145,13.176],.247,ink,9);
  line([10.01,.121,13.176],[10.01,1.735,13.176],brass,.036);
  cyl([10.01,1.472,13.176],[10.01,1.782,13.176],.272,lamp,11);
  group('home17sofa');
  box(11.73,.34,10.231,.88,.532,1.72,'b65136');
  box(12,.761,10.231,.224,.651,1.712,'94482a');
  for(const d of signs){
    box(11.604,.688,10.231+d*.776,.762,.338,.163,'a34932');
    box(11.802,.851,10.231+d*.328,.194,.523,.64,d===1?'ce8c3d':'df7542');
  }
  group('home17radio');
  box(7.014,1.032,10.944,.566,.352,.269,'c06a39');
  for(const d of signs){
    cyl([7.014+d*.166,1.032,10.847],[7.014+d*.166,1.032,10.8],.113,ink,10);
    cyl([7.014+d*.166,1.032,10.806],[7.014+d*.166,1.032,10.787],.056,steel,10);
  }
  box(7.014,1.032,10.802,.098,.052,.044,lamp);
  line([7.13,1.2,10.965],[7.41,1.655,10.965],steel,.012);
}

export function terraces(k){
  const {group,box,cyl,flat}=k;
  group('canalMaisons');
  for(const [x,w,h] of [[-13.63,3.22,5.6],[-4.395,2.254,5.963],[4.756,2.953,6.4],[13.62,2.95,6.165]]){
    box(x,h/2,11.93,w,h,5.64,x<0?'944837':'b86c4d');
    box(x,h,11.93,w+.2,.218,5.84,slate);
    box(x,.311,9.102,w,.61,.112,'664135');
    box(x-.492,1.113,9.05,.924,2.225,.133,'33525b');
    box(x-.8,1.018,8.97,.115,.11,.08,brass);
    windowPane(k,x+.545,1.393,9.04,.918,1.39,-1);
    windowPane(k,x,4.055,9.04,1.572,1.514,-1);
    box(x+.47,h+.574,12.171,.53,1.28,.732,'6c4033');
  }
  for(const d of signs)for(const z of [-8,-4.56,3.891,7.413]){
    const x=d*16.36;
    box(x,2.81,z,4.789,5.59,3.49,z<0?slate:'985740');
    box(x,5.623,z,5.11,.242,3.49,ink);
    box(d*13.973,1.11,z-.844,.096,2.223,1.022,iron);
    for(const y of [1.617,3.942])box(d*13.963,y,z+.591,.106,1.56,1.332,glass);
  }
  // Rangée lointaine le long de la courbe du canal.
  for(let j=0;j<12;j++){
    const x=-23.75+j*4.44,h=5.56+Math.cos(j)*2.1;
    box(x,h/2,-19.31,4.371,h,6,j%3?slate:'895649');
    box(x,2.42,19.917,4.386,4.839,4.51,j%2?'984830':'796352');
  }
  for(const d of signs)for(let i=0;i<5;i++){
    const x=d*(18+i*3.667);
    box(x,1.816,-4.65,3.65,3.633,3.4,iron);
    box(x,1.732,3.764,3.65,3.467,3.559,'864231');
  }
  group('canalWindows');
  for(const x of [-10.49,-7.16,-1.69,1.69,7.014,11.314])box(x,5.109,9.015,.311,.471,.031,lamp);
  for(const j of [0,1,2])box(-9.01+9*j,2.731,-7.643,1.053,.052,.163,lamp);
  cyl([9.16,2.304,11.492],[9.16,2.337,11.492],.239,lamp,9);
}
export function riverfront(k){
  const {group,box,cyl,line,patch,rng,pick,blot,cord,ring}=k;
  group('fpsFloor');
  for(const d of signs){
    const edge=d*2.35-.5;
    box(0,-.413,edge+d*9,70,.808,18,'978c7a');
    box(0,-.461,edge,70,.917,.22,slate);
    for(let i=0;i<36;i++){
      const x=-17.5+i;
      box(x,-.023,edge+d*.104,.988,.088,.345,i%2?'c4b397':'b3a78e');
      for(const depth of [2.28,5.735])box(x,-.019,edge+d*depth,.993,.054,.113,'d9c8a9');
      box(x,-.013,edge+d*1.221,.015,.039,2.14,'74695d');
      box(x,-.013,edge+d*6.37,.015,.039,1.26,'817569');
    }
    box(0,-.047,edge+d*4.02,36,.091,3.349,'58606a');
    for(let i=0;i<11;i++)box(-13+i*2.61,.002,edge+d*4.02,1.112,.014,.055,'d6c491');
    for(let i=0;i<8;i++)box(0,.003,edge+d*(2.66+i*.38),2.441,.012,.174,'e7d8b8');
    for(let j=0;j<90;j++){
      const x=-14+rng()*28,z=edge+d*(.436+rng()*1.66);
      patch(x,.009,z,[[0,0],[.215,0],[.212,.062],[0,.06]],pick(['8b7c6f','aa9d89']));
    }
    for(const [a,b] of [[-14.11,-2.16],[2.16,9.55],[11.92,14.4]]){
      const z=edge+d*.113,n=Math.ceil((b-a)/1.46);
      for(let j=0;j<=n;j++){
        const x=a+(b-a)*j/n;
        box(x,.465,z,.083,.948,.083,iron);
        box(x,.941,z,.124,.094,.124,brass);
      }
      for(const h of [.31,.855])box((a+b)/2,h,z,b-a,.046,.048,iron);
    }
  }
  group('canalPonts');
  for(const [a,b] of [[-2.16,2.16],[9.55,11.92]]){
    box((a+b)/2,-.187,-.5,b-a,.336,4.935,iron);
    for(let j=0;j<20;j++)box((a+b)/2,-.037,-2.782+j*.24,b-a,.076,.224,j%2?'b98a5c':'ac784f');
    for(const x of [a,b]){
      const col='1b6161';
      box(x,.95,-.5,.091,.102,4.96,col);
      box(x,.16,-.5,.112,.141,5.03,col);
      for(let j=0;j<=8;j++){
        const z=-2.937+j*.612;
        box(x,.49,z,.082,1.037,.066,col);
        if(j<8)line([x,j%2?.909:.21,z],[x,j%2?.21:.909,z+.612],col,.052);
      }
      for(const z of [-2.947,1.945]){
        box(x,.536,z,.195,1.115,.193,col);
        box(x,1.107,z,.235,.127,.234,brass);
      }
    }
  }
  group('canalEau');
  box(0,-.955,-.5,72,.19,4.832,'29747f',.82);
  for(let i=0;i<3;i++){
    group('canalRipples'+i);
    for(let j=0;j<95;j++){
      const w=.051+rng()*.622;
      patch(rng()*43-21,-.858+i*.003,-2.669+rng()*4.263,[[-w,0],[w,-.03],[w*.69,.046],[-w*.49,.054]],
        pick(['409399','63aaac','255970','82bab5','317583']),.87);
    }
  }
  group('canalBarge');
  const boat='1b3544';
  box(-7.316,-.495,-.449,7.621,.868,2.518,boat);
  for(const x of [-11.111,-3.509])cyl([x,-.919,-.449],[x,-.069,-.449],1.254,boat,10);
  box(-7.316,-.014,-.449,7.766,.142,2.512,'b34936');
  box(-8.191,.094,-.449,5.38,.096,2.244,'65868c');
  for(let i=0;i<13;i++)box(-10.757+i*.43,.173,-.449,.061,.101,2.201,cream);
  box(-4.487,.565,-.448,1.627,1.045,1.879,ivory);
  box(-4.487,.81,-.448,1.649,.419,1.897,glass);
  box(-4.487,1.127,-.448,1.865,.166,2.086,'963d2a');
  for(const d of signs){
    for(const dx of [-.74,0,.74])box(-4.487+dx,.824,-.448+d*.947,.07,.456,.063,iron);
    for(let i=0;i<5;i++)ring(-10.85+i*1.66,-.261,-.449+d*1.27,.199,ink,.073,9);
  }
  line([-3.337,0,-.443],[-3.337,1.81,-.443],iron,.033);
  group('canalStop');
  box(-3.97,1.242,6.574,2.926,2.465,.113,steel);
  box(-3.97,2.438,6.509,3.056,.535,.226,iron);
  box(-3.97,2.711,6.134,3.235,.119,1.384,iron);
  box(-4.67,1.228,6.374,1.328,1.228,.242,ivory);
  for(let i=0;i<3;i++){
    box(-5.09+.41*i,1.067,6.238,.331,.517,.028,i===1?'e3af5b':'c3d8d1');
    for(let j=0;j<4;j++)box(-5.09+.41*i,1.22-.072*j,6.217,.25,.02,.018,steel);
  }
  box(-3.197,.451,6.116,1.342,.169,.571,wood);
  for(const x of [-3.689,-2.709])box(x,.231,6.116,.13,.461,.445,slate);
  box(-5.83,1.332,6.405,.093,2.684,.093,slate);
  box(-5.83,2.55,6.436,.556,.559,.115,ink);
  box(2.7,1.357,2.911,.109,2.739,.091,slate);
  for(let j=0;j<4;j++)box(2.7,2.641-.347*j,2.964,j===3?1.043:2.071,.317,.113,iron);
  for(const x of [-2.16,2.16,9.55,11.92])for(const z of [-2.947,1.945]){
    cyl([x,1.091,z],[x,2.691,z],.05,iron,7);
    box(x,2.724,z,.327,.099,.321,iron);
    box(x,3.063,z,.354,.093,.356,slate);
  }
  for(const z of [-2.947,1.945])cord([-2.16,2.675,z],[2.16,2.675,z],.299,.014,iron,16);
  group('canalLamps');
  for(const x of [-2.16,2.16,9.55,11.92])for(const z of [-2.947,1.945])
    box(x,2.882,z,.24,.254,.239,lamp);
  for(let j=1;j<=9;j++)for(const z of [-2.947,1.945]){
    const f=j/10;
    box(-2.16+4.32*f,2.601-1.196*f*(1-f),z,.082,.109,.082,j%2?lamp:'ee7c41');
  }
}

export function trees({group,cyl,line,blot,pick,rng},places){
  group('canalPlatanes');
  for(const [x,z] of places){
    blot(x,.023,z,1.143,.763,'706353');
    cyl([x,.024,z],[x,.292,z],.475,'745247',9);
    cyl([x,.28,z],[x,2.643,z],.145,'74523c',7);
    for(let j=0;j<7;j++){
      const a=j*1.047,b=x+.711*Math.cos(a),c=z+.711*Math.sin(a),h=j===6?3.976:2.771+j*.13;
      line([x,1.748,z],[b,h,c],'614432',.069);
      const leaf=pick(['639343','5e833e','91aa50','9bb554','81a745']);
      cyl([b,h-.39,c],[b+.25,h+.542,c-.173],.717+rng()*.17,leaf,7,.064);
    }
  }
}
export function bicycles({group,line,ring,box},places){
  group('canalVelos');
  for(const [x,z] of places){
    for(const d of signs){
      const a=x+d*.55;
      ring(a,.347,z,.322,ink,.034,14);
      for(let j=0;j<4;j++){
        const u=.299*Math.sin(j*.7854),v=.299*Math.cos(j*.7854);
        line([a-u,.347-v,z],[a+u,.347+v,z],steel,.009);
      }
    }
    const a=[x-.55,.347,z],b=[x+.55,.347,z],c=[x,.314,z],d=[x-.244,.784,z],e=[x+.432,.829,z];
    for(const [u,v] of [[a,c],[d,a],[c,d],[c,e],[d,e],[e,b]])line(u,v,'bd572c',.037);
    line(e,[x+.401,1.032,z],iron,.029);
    line([x+.401,1.032,z-.181],[x+.401,1.032,z+.181],ink,.032);
    box(x-.244,.825,z,.294,.123,.142,ink);
    box(x,.157,z,.073,.31,.069,iron);
  }
}
