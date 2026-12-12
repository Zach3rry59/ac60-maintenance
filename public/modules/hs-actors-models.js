// Figurines made in the workshop's native model format. Local +Z faces the player.
import {buildFpsJo} from './ac60-fps-jo.js';

const dress={officer:true,hat:'243956',trim:'527793',coat:'213854',shirt:'c1d9e8',pants:'172e46',shoe:'1c2028'};
export const cast={
  agent1:{...dress,height:.982,width:.232,skin:'a85d36',hair:'392521',lip:'743827',tempo:1.14},
  agent2:{...dress,height:1.055,width:.278,skin:'e9a47e',hair:'604433',lip:'863f2f',tempo:.93},
  jo:{height:1,skin:'f4aa72',hair:'572e25',lip:'994635',tempo:1,pants:'243857',shoe:'503831'},
  sylvie:{height:.958,skin:'f2ac86',hair:'7a3526',lip:'af294b',tempo:1.26,
    coat:'a33255',trim:'e47a77',shirt:'ffdfad',pants:'442e48',shoe:'652d42'},
  bernard:{height:1.072,skin:'f2b486',hair:'523438',lip:'984e41',tempo:.91,
    coat:'354364',trim:'596487',shirt:'ffefd5',pants:'293555',shoe:'241923'},
  momo:{height:1.012,skin:'ad603a',hair:'352123',lip:'733124',tempo:1.08,
    coat:'138377',trim:'7fcda0',shirt:'ffe9c2',pants:'39374d',shoe:'8f3925'},
  dede:{height:.974,skin:'d89465',hair:'897568',lip:'754634',tempo:.73,
    coat:'ce6332',trim:'f69c4e',shirt:'504342',pants:'394956',shoe:'523626'}
};

const ink='302431',ivory='fff1d2',gold='ffbe42',steel='a5b4b1';
const sides=[-1,1];
const key=(id,name)=>'hs:'+id+':'+name;

export function buildActors(g,ids=Object.keys(cast),residents={}){
  const {face,cyl,box}=g;
  const tube=(a,b,r,col)=>cyl(a,b,r,col,7);
  function stroke(col,r,...path){
    for(let i=1;i<path.length;i++)tube(path[i-1],path[i],r,col);
  }
  // Loft elliptical rings. The same small set of profiles works for cheeks,
  // clothing folds, soles and sleeves without building or uploading per frame.
  function loft(x,z,col,rings,n=12,shine=.18){
    const rays=Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)]);
    const verts=rings.map(([y,w,d])=>rays.map(([u,v])=>[x+u*w,y,z+v*d]));
    for(let i=1;i<rings.length;i++){
      const a=verts[i-1],b=verts[i],lo=rings[i-1],hi=rings[i];
      const normals=rays.map(([u,v])=>{
        const slope=((lo[1]-hi[1])*u*u+(lo[2]-hi[2])*v*v)/(hi[0]-lo[0]);
        const ratio=(hi[1]+lo[1])/(hi[2]+lo[2]),m=Math.hypot(u,slope,v*ratio);
        return [u/m,slope/m,v*ratio/m];
      });
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        face([a[j],b[j],b[k],a[k]],col,[normals[j],normals[j],normals[k],normals[k]],shine);
      }
    }
    face(verts[0],col);face(verts.at(-1).slice().reverse(),col);
  }
  const oval=(x,y,z,rx,ry,rz,col,n=10)=>loft(x,z,col,
    [[-.98,.2],[-.65,.77],[0,1],[.65,.77],[.98,.2]].map(([h,r])=>[y+ry*h,rx*r,rz*r]),n);
  for(const id of new Set(ids)){
    const c=residents[id]?.profile??cast[id],jo=id==='jo',syl=id==='sylvie',boss=id==='bernard',shop=id==='momo',dede=id==='dede';
    if(!c)continue;
    const group=name=>{
      const part=g.group(key(id,name));
      if(/^(Brow|Mouth|Cheeks|Stubble|Pupils|Eyes|Jaw|Patch|Puff|Steam)/.test(name))part.castsShadow=false;
      return part;
    };
    // At the far end of the hall the torso is only a few dozen pixels high.
    // Keep the same skeleton, silhouette, colours and contact points. Integrate
    // small details into two simpler meshes instead of shadowing each stitch.
    const uniform=jo?'156374':c.coat;
    group('FarBody');
    loft(0,0,uniform,[[.611,.232,.149],[.79,.255,.169],[1.164,c.width??.26,.158],[1.256,.17,.114]],8);
    box(0,1.278,0,.146,.11,.142,c.skin);
    if(jo){
      box(0,.82,0,.507,.035,.329,'ffca31');
      for(const side of sides)box(side*.121,1.108,.156,.036,.189,.019,'ffca31');
    }else if(shop||dede)box(0,.931,.15,.371,.36,.038,shop?'bc4040':'3c5365');
    else if(boss)box(0,1.122,.154,.052,.25,.034,'b53240');
    else box(0,1.197,.141,.373,.082,.026,c.trim);
    group('FarHead');
    loft(0,0,c.skin,[[.016,.138,.124],[.124,.214,.18],[.297,.213,.171],[.37,.157,.13]],9);
    loft(0,-.021,jo?'ffac17':c.hat??(dede?'36505c':boss?c.skin:c.hair),
      [[.286,.22,.186],[.337,.236,.205],[jo?.487:.428,.109,.123]],9);
    if(jo)box(0,.314,.175,.369,.03,.146,'ee7917');
    if(syl)box(.026,.385,-.107,.203,.22,.202,c.hair);
    for(const side of sides){
      box(side*.083,.202,.171,.067,.068,.023,ivory);
      box(side*.083,.202,.187,.041,.045,.009,ink);
    }
    box(0,.097,.171,.099,.016,.018,c.lip);
    for(const s of sides){
      const suffix=s===1?'R':'L',r=syl?.082:jo?.108:.101;
      group('FarUpper'+suffix);
      cyl([0,0,0],[0,1,0],.099,uniform,6);
      group('FarFore'+suffix);
      cyl([0,0,0],[0,1,0],.079,shop?c.skin:uniform,6);
      group('FarHand'+suffix);
      box(0,0,.039,.127,.126,.159,c.skin);
      group('FarLeg'+suffix);
      box(0,.086,.05,.201,.154,.315,c.shoe);
      group('FarThigh'+suffix);
      cyl([0,-.078,0],[0,1.07,0],r,c.pants,6);
      group('FarShin'+suffix);
      cyl([0,0,0],[0,1.08,0],r,c.pants,6);
      group('Leg'+suffix);
      loft(0,.047,'231f25',[[.006,.095,.15],[.043,.108,.166]],10);
      loft(0,.049,c.shoe,[[.045,.109,.166],[.107,.11,.165],[.142,.092,.146],[.193,.08,.08]],10,boss?.83:.25);
      if(boss)tube([-.056,.125,.186],[.046,.125,.187],.004,'bea6a1');
      else for(const y of [.129,.151])tube([-.041,y,.169],[.041,y,.169],.007,syl?'cc6869':'d29b58');
      group('Shin'+suffix);
      loft(0,0,c.pants,[[-.025,r,.1],[.12,r+.003,.11],[.88,r,.107],[1.13,r*.9,.097]],9);
      if(jo)box(0,.43,.105,.147,.38,.023,'446571');
      group('Thigh'+suffix);
      loft(0,0,c.pants,[[-.14,r*.89,.094],[.04,r,.108],[.78,r+.007,.119],[1.09,r,.11]],9);
      if(boss)tube([0,.045,.112],[0,.91,.118],.004,c.trim);
      if(dede||jo)box(s*.099,.469,0,.051,.45,.141,jo?'13304a':'526270');
    }
    if(jo){
      // Reuse the hall's Jo, replacing only the fixed legs and painted pupils.
      let replace=false;
      const adapt=fn=>(...args)=>{if(!replace)fn(...args);};
      buildFpsJo({face:adapt(face),cyl:adapt(cyl),box:adapt(box),group(name){
        replace=name.startsWith('joLeg')||name==='joEyes';
        if(!replace)return group(name.slice(2));
      }},{worker:true});
      group('Patch');
      // Sewn patch and a seam repaired in contrasting thread.
      oval(-.184,.885,.117,.049,.043,.018,'497981');
      for(const x of [-.208,-.19,-.172,-.154])tube([x,.908,.134],[x+.009,.92,.135],.003,ivory);
      stroke('669396',.006,[.164,.851,.131],[.184,.885,.125],[.169,.905,.13]);
      for(const [x,y,r] of [[.06,.886,.042],[.045,.932,.021],[-.046,1.18,.029],[.067,1.22,.02],[-.118,.843,.015]])
        oval(x,y,.158,r,r*.75,.009,'685f39',7);
      stroke('665e38',.011,[-.11,1.237,.072],[.01,1.207,.14],[.087,1.217,.118]);
      group('Stubble');
      for(let j=0;j<37;j++){
        const x=Math.sin(47*j)*.163,y=.033+(j%4)*.009+.21*Math.abs(x),z=.167*Math.sqrt(1-(x/.206)**2);
        tube([x,y,z],[x+.003,y+.009+(j%3)*.002,z+.002],.0034,j%3?'784431':'4d3327');
      }
      group('Can');
      loft(0,0,'b3492d',[[-.079,.035,.035],[-.073,.043,.043],[-.032,.043,.043],[-.017,.036,.041],[.03,.044,.044],[.081,.043,.043],[.089,.037,.037]],10);
      for(const y of [-.079,.084])cyl([0,y,0],[0,y+.008,0],.04,steel,12);
      for(const y of [-.055,.046])cyl([0,y,0],[0,y+.013,0],.044,'efb648',12);
      oval(0,0,.043,.028,.034,.006,'f8dfaf',9);
      oval(0,.093,.017,.012,.002,.014,ink,8);
      group('Stub');
      tube([0,0,0],[.021,.013,.049],.008,'b75a26');
      tube([.021,.013,.049],[.042,.016,.112],.007,ivory);
      tube([.042,.016,.112],[.046,.009,.124],.008,'5f5551');
      for(let i=0;i<3;i++){
        group('Puff'+i).castsShadow=false;
        oval(0,0,0,1,1,1,i===1?'96b84e':'b7cf72',6);
      }
      group('Stapler');
      box(0,.026,.065,.064,.043,.212,ink);
      box(0,.055,.065,.054,.016,.203,steel,.6);
      cyl([-.035,.076,0],[.035,.076,0],.024,'788685');
      group('Lid');
      box(0,0,.065,.071,.043,.219,'c52923');
      box(0,.018,.069,.056,.021,.185,'ee5942');
      box(0,-.021,.151,.058,.019,.04,'e3d3b8');
      for(let i=0;i<3;i++){
        group('Steam'+i).castsShadow=false;
        oval(0,0,0,1,1,1,'c8cebf',6);
      }
    }else{
      const width=c.width??(boss?.29:syl?.235:shop?.286:.269);
      for(const s of sides){
        const suffix=s===1?'R':'L';
        group('Upper'+suffix);
        const r=syl?.085:boss?.111:.096;
        loft(0,0,c.coat,[[0,r*.78,r*.78],[.16,r,r],[.96,r*.81,r*.81],[1,r*.75,r*.75]]);
        if(shop||dede)for(const y of [.43,.66])loft(0,0,c.trim,[[y,.093,.093],[y+.08,.092,.092]]);
        group('Fore'+suffix);
        loft(0,0,shop?c.skin:c.coat,[[0,.079,.079],[.17,.085,.085],[1,.062,.062]]);
        const y=shop?.14:.82;
        loft(0,0,boss?ivory:c.trim,[[y,.081,.081],[y+.16,.075,.075]]);
        if(boss&&s===-1){
          loft(0,0,'562f25',[[.78,.086,.086],[.89,.086,.086]]);
          cyl([0,.835,.068],[0,.835,.094],.053,gold,10);
          cyl([0,.835,.094],[0,.835,.098],.044,ivory,10);
          tube([.026,.807,.099],[0,.835,.099],.005,ink);
          tube([0,.835,.099],[-.031,.853,.099],.005,ink);
        }
        group('Hand'+suffix);
        oval(0,0,.036,.066,.069,.079,c.skin);
        oval(-s*.048,.028,.06,.035,.034,.05,c.skin);
        for(let i=-1;i<=1;i++)oval(.002,.026*i,.093,.05,.019,.028,c.skin,7);
        if(boss&&s===1)cyl([.005,0,.093],[.022,0,.093],.029,gold,10,.79);
      }
      group('Body');
      cyl([0,1.19,0],[0,1.39,0],.09,c.skin,12);
      loft(0,0,c.pants,[[syl?.423:.588,.24,.14],[.715,.243,.158],[.87,.211,.138]]);
      loft(0,0,c.coat,[[boss?.59:.708,width,.16],[.769,width,.166],[.902,width-(syl?.036:0),.166],
        [1.138,width+.009,.161],[1.22,width,.148],[1.255,.165,.109]],16);
      face([[-.125,1.249,.106],[0,.923,.177],[.125,1.249,.106],[0,1.264,.122]],c.shirt);
      for(const s of sides){
        face([[0,.924,.179],[s*.19,1.164,.138],[s*.135,1.184,.15],[s*.17,1.232,.119],[s*.091,1.26,.121]],c.trim);
        if(boss||syl)box(s*.173,.794,.136,.11,.023,.022,c.trim);
      }
      if(boss){
        for(const y of [.712,.802,.892])cyl([0,y,.163],[0,y,.18],.016,gold,10);
        box(-.174,1.026,.144,.101,.017,.025,c.trim);
        face([[-.218,1.034,.146],[-.157,1.034,.152],[-.175,1.075,.149]],ivory);
        group('Tie');
        oval(0,0,0,.041,.046,.023,'cc3343');
        face([[-.024,-.024,0],[-.049,-.235,.028],[0,-.284,.031],[.049,-.235,.028],[.024,-.024,0]],'a3223b');
        for(const y of [-.115,-.178])tube([-.033,y,.021],[.033,y+.028,.021],.006,gold);
        group('Bottle');
        loft(0,0,'25473a',[[-.191,.046,.046],[-.182,.056,.056],[.012,.056,.056],[.052,.021,.021],[.151,.019,.019]],12,.65);
        cyl([0,-.139,0],[0,-.052,0],.057,ivory,12);
        cyl([0,.099,0],[0,.161,0],.023,'ae3247',12);
        oval(0,-.094,.055,.022,.03,.004,'ae3247');
      }else if(syl){
        for(let i=-4;i<=4;i++)oval(i*.025,1.162+i*i*.005,.166-i*i*.0015,.014,.014,.014,ivory,7);
        for(const y of [.826,.921,1.016])oval(0,y,.177,.012,.012,.012,gold,7);
        group('Receiver');
        tube([0,-.117,.039],[0,.118,0],.029,'31444a');
        for(const y of [-1,1]){
          const z=y<0?.04:0;
          cyl([-.046,y*.105,z],[.026,y*.105,z],.05,'273739',10);
          cyl([-.059,y*.105,z],[-.044,y*.105,z],.054,'677b76',10);
        }
        group('Stamp');
        box(0,-.058,0,.118,.043,.073,'813328');
        box(0,-.083,0,.118,.012,.074,ink);
        cyl([0,-.045,0],[0,.032,0],.018,'af5429');
        oval(0,.028,0,.033,.03,.033,'cf6333');
        group('Card');
        box(0,0,0,.161,.099,.009,'c33936');
        box(0,.026,.004,.161,.017,.003,gold);
        for(let i=-2;i<=2;i++)cyl([i*.028,-.016,0],[i*.028,-.016,.008],.01,ivory,8);
        group('Drink');
        loft(0,0,ivory,[[-.064,.044,.044],[.07,.058,.058]],12);
        cyl([0,.066,0],[0,.074,0],.06,'6aa0a8',12);
      }else if(c.officer){
        loft(0,0,'152535',[[.757,width+.01,.179],[.834,width+.01,.179]],16);
        box(0,.794,.182,.097,.069,.023,steel);
        box(0,1.123,.174,.035,.185,.021,'182633');
        for(const side of sides){
          box(side*.189,1.224,0,.129,.042,.206,c.trim);
          box(side*.189,1.247,0,.054,.008,.201,ivory);
          box(side*.14,.981,.156,.116,.093,.027,'192b46');
          box(side*.14,1.029,.174,.129,.027,.02,c.trim);
        }
        box(-.142,1.107,.159,.14,.037,.025,'c6e8ed');
        oval(.138,1.11,.178,.043,.052,.014,gold,7);
        oval(.138,1.115,.191,.026,.03,.008,c.trim,7);
        box(0,1.111,-.164,.357,.046,.023,'c6e8ed');
        for(let i=-1;i<=1;i++)box(.074*i,1.048,-.168,.041,.016,.018,steel);
      }else if(c.hat){
        loft(0,0,c.trim,[[1.17,.235,.157],[1.247,.221,.147]]);
        box(.103,1.048,.173,.07,.29,.035,c.trim);
        if(c.bag){
          tube([-.173,1.228,.134],[.253,.804,.131],.027,'703f27');
          box(.263,.797,.061,.116,.22,.263,'62381d');
          box(.267,.866,.068,.12,.08,.278,'a5693a');
        }
      }else{
        // Grocer's red bib with a stitched fruit, hardware merchant's deep tool pockets.
        const apron=shop?'bc4040':'3c5365',edge=shop?'ffe1a3':'7d94a1';
        loft(0,0,apron,[[.505,.278,.175],[.851,width+.008,.181]],16);
        box(0,.978,.165,.327,.324,.033,apron);
        for(const s of sides){
          tube([s*.133,1.124,.171],[s*.157,1.249,.088],.021,apron);
          oval(s*.13,1.114,.188,.017,.017,.009,gold,7);
          box(s*.125,.73,.165,.206,.158,.037,apron);
          box(s*.125,.802,.182,.208,.016,.016,edge);
        }
        if(shop){
          oval(0,1.006,.186,.06,.055,.015,'ffbd43');
          stroke('a9d57b',.012,[0,1.056,.191],[.026,1.077,.191],[.055,1.079,.191]);
          for(const y of [.546,.579])loft(0,0,edge,[[y,.285,.18],[y+.012,.286,.18]],16);
        }else{
          for(const x of [-.142,-.108,-.074])tube([x,.809,.165],[x+.016,.928,.166],.013,'ffb435');
          box(.159,.797,.194,.12,.112,.059,'e59321');
          cyl([.159,.797,.223],[.159,.797,.239],.04,ink,10);
          box(.159,.797,.238,.036,.02,.005,steel);
        }
      }
      group('Head');
      loft(0,0,c.skin,[[.014,syl?.065:.093,.084],[.039,syl?.112:.148,.137],
        [.092,.185,.172],[.16,shop?.221:.207,.177],[.284,.204,.174],[.35,.174,.159],[.39,.097,.105]],20);
      oval(0,.247,-.068,.219,.177,.159,c.hair,14);
      for(const s of sides){
        oval(s*.201,.168,0,.038,.058,.041,c.skin);
        oval(s*.214,.169,.028,.017,.036,.015,c.lip);
        oval(s*.19,.254,.059,.034,.079,.039,c.hair);
        oval(s*.134,.139,.137,.03,.012,.008,shop?'c77348':'e18564',8);
        if(syl){
          oval(s*.188,.131,-.065,.048,.134,.088,c.hair);
          oval(s*.222,.109,.035,.019,.025,.02,gold);
        }
      }
      oval(0,.156,.176,dede?.048:.031,boss?.046:.025,syl?.026:.038,shop?'bb6a45':dede?'d3784e':'e79272');
      if(syl){
        oval(.051,.417,-.128,.128,.107,.116,c.hair,14);
        oval(.032,.38,-.068,.16,.031,.113,'dc666a');
        for(let i=-2;i<=2;i++)oval(i*.067,.352+i*.011,.112-Math.abs(i)*.026,.085,.061,.092,i%2?'924430':c.hair);
      }else if(shop){
        for(let i=-2;i<=2;i++)oval(i*.074,.356,.088-Math.abs(i)*.024,.082,.078+(i%2)*.012,.094,c.hair);
        for(const s of sides)oval(s*.172,.313,-.05,.072,.089,.129,c.hair);
        oval(0,.038,.112,.075,.038,.041,c.hair);
      }else if(boss){
        oval(0,.32,.022,.197,.09,.158,c.skin,16);
        for(let i=-1;i<=1;i++)stroke(c.hair,.009,[.173,.327,.032+i*.017],[.099,.4,.06+i*.018],[-.093,.393,.06+i*.018]);
        for(const s of sides)oval(s*.045,.126,.177,.048,.014,.013,c.hair);
      }else if(c.officer){
        loft(0,-.013,c.hat,[[.281,.228,.201],[.34,.234,.21],[.419,.242,.213],[.444,.185,.163]],16);
        loft(0,-.013,'5b96b4',[[.306,.234,.207],[.344,.238,.212]],16);
        oval(0,.283,.167,.224,.017,.155,'122335',14);
        oval(0,.369,.203,.041,.048,.009,gold,7);
        if(id==='agent1')oval(0,.221,-.221,.103,.101,.078,c.hair);
        else for(const s of sides)oval(s*.04,.118,.181,.045,.011,.009,c.hair);
      }else if(c.hat){
        loft(0,0,c.hat,[[.276,.226,.194],[.39,.221,.191],[.466,.166,.146],[.49,.082,.077]],12);
        loft(0,0,c.trim,[[.276,.229,.197],[.314,.228,.2]],12);
        if(c.longHair)for(const d of sides)oval(d*.182,.097,-.037,.066,.148,.096,c.hair);
        if(c.bag)oval(.014,.502,-.026,.061,.061,.063,c.hat,8);
        else box(0,.299,.202,.095,.052,.016,ivory);
      }else{
        loft(0,-.019,'36505c',[[.28,.222,.202],[.334,.228,.2],[.405,.184,.174],[.437,.067,.07]],16);
        oval(0,.305,.154,.222,.022,.156,'27404e',16);
        box(0,.365,.171,.143,.05,.015,'e19734');
        for(const s of sides)oval(s*.146,.079,.083,.05,.068,.04,c.hair);
        oval(0,.034,.116,.127,.047,.044,c.hair);
        tube([-.203,.189,.054],[-.24,.311,-.128],.012,'ffd046');
      }
      if(syl||dede){
        const rim=syl?'67213b':'403941';
        for(const s of sides){
          stroke(rim,.008,[s*.017,.232,.203],[s*.15,.25,.201],[s*.14,.175,.202],[s*.037,.166,.201],[s*.017,.232,.203]);
          tube([s*.15,.25,.201],[s*.217,.192,.041],.007,rim);
        }
        tube([-.019,.224,.205],[.019,.224,.205],.008,rim);
      }
      for(const s of sides){
        group('Brow'+(s<0?'L':'R'));
        stroke(c.hair,syl?.008:.012,[s*.038,0,.175],[s*.078,.009,.168],[s*.126,-.002,.143]);
      }
      group('Mouth');
      stroke(c.lip,syl?.008:.006,[-.052,.101,.17],[-.021,.096,.178],[.022,.096,.178],[.054,shop?.114:dede?.093:.103,.17]);
    }
    if(c.hat&&!c.officer||shop||dede){
      group('Goods');
      if(dede){
        box(0,0,0,.209,.132,.125,'b97b4b');
        box(0,.006,0,.027,.134,.127,ivory);
      }else{
        oval(0,.048,0,.124,.038,.071,'c58038',8);
        oval(0,0,0,.121,.023,.068,'eea455',8);
        box(0,.019,0,.212,.013,.142,'8ea234');
        box(.013,.029,0,.191,.011,.147,'cc503b');
        box(.041,.032,0,.061,.093,.15,ivory);
      }
      group('Coin');
      cyl([0,-.004,0],[0,.005,0],.027,gold,10);
    }
    if(!jo&&(syl||boss)){
      group('Cup');
      loft(0,0,ivory,[[-.063,.041,.041],[.062,.056,.056]],9);
      cyl([0,.062,0],[0,.069,0],.051,'6a3821',9);
    }
    group('Cheeks');
    for(const s of sides)oval(s*.126,.129,.144,.038,.019,.012,c.skin==='ad603a'?'b86845':'e68c66',8);
    group('Eyes');
      for(const s of sides){
        oval(s*.08,0,.161,.046,.046,.021,ink,12);
        oval(s*.08,-.002,.164,.044,.042,.022,ivory,12);
        if(syl)stroke(ink,.006,[s*.035,.015,.176],[s*.08,.041,.175],[s*.117,.025,.169],[s*.139,.038,.155]);
      }
      group('Pupils');
      for(const s of sides){
        oval(s*.076,-.004,.182,.025,.03,.011,ink);
        oval(s*.076-.007,.008,.193,.007,.008,.004,ivory,7);
      }
    group('Jaw');
    oval(0,0,0,.047,.022,.01,'55242c',12);
    oval(0,-.012,.009,.029,.008,.004,'dc736c');
    group('Point');
    oval(0,0,.031,.064,.065,.077,c.skin);
    oval(.049,.024,.054,.029,.026,.044,c.skin);
    cyl([0,.025,.05],[0,.025,.176],.019,c.skin,10);
    oval(0,.025,.176,.019,.019,.019,c.skin);
    for(const y of [-.01,-.039])oval(0,y,.085,.046,.016,.025,c.skin);
    group('Palm');
    oval(0,.015,.032,.069,.081,.036,c.skin);
    for(let i=-1.5;i<2;i++)tube([i*.033,.051,.037],[i*.038,.172-.019*Math.abs(i),.047],.018,c.skin);
    tube([.051,.004,.032],[.107,.073,.043],.023,c.skin);
  }
}
