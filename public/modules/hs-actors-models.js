// Figurines made in the workshop's native model format. Local +Z faces the player.
import {buildFpsJo} from './ac60-fps-jo.js';

export const cast={
  jo:{height:1,skin:'f4aa72',hair:'572e25',lip:'994635',tempo:1},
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

export function buildActors(g,ids=Object.keys(cast)){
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
    if(!Object.hasOwn(cast,id))continue;
    const c=cast[id],jo=id==='jo',syl=id==='sylvie',boss=id==='bernard',shop=id==='momo',dede=id==='dede';
    const group=name=>g.group(key(id,name));
    if(jo){
      buildFpsJo({...g,group:name=>group(name.slice(2))},{worker:true});
      group('Patch');
      // Sewn patch and a seam repaired in contrasting thread.
      oval(-.184,.885,.117,.049,.043,.018,'497981');
      for(const x of [-.208,-.19,-.172,-.154])tube([x,.908,.134],[x+.009,.92,.135],.003,ivory);
      stroke('669396',.006,[.164,.851,.131],[.184,.885,.125],[.169,.905,.13]);
      cyl([.204,.727,-.149],[.204,1.022,-.149],.059,'b8442d',12);
      for(const y of [.739,.963,1.008])cyl([.204,y,-.149],[.204,y+.017,-.149],.063,steel,12);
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
      const width=boss?.29:syl?.235:shop?.286:.269;
      for(const s of sides){
        const suffix=s===1?'R':'L';
        group('Leg'+suffix);
        loft(0,.047,'231f25',[[.006,.095,.15],[.043,.108,.166]],12);
        loft(0,.049,c.shoe,[[.045,.109,.166],[.107,.11,.165],[.142,.092,.146],[.193,.08,.08]],12,boss?.83:.25);
        if(boss)tube([-.056,.125,.186],[.046,.125,.187],.004,'bea6a1');
        else for(const y of [.129,.151])tube([-.041,y,.169],[.041,y,.169],.007,syl?'cc6869':'d29b58');
        const leg=syl?.084:.11;
        loft(0,0,c.pants,[[.146,leg,.108],[.195,leg+.005,.118],[.53,leg-.003,.115],[.69,leg,.124]]);
        if(boss)tube([0,.17,.118],[0,.64,.121],.004,c.trim);
        if(dede)box(s*.099,.469,0,.051,.172,.151,'526270');
        group('Upper'+suffix);
        const r=syl?.085:boss?.111:.096;
        loft(0,0,c.coat,[[0,r*.78,r*.78],[.16,r,r],[.96,r*.81,r*.81],[1,r*.75,r*.75]]);
        if(shop||dede)for(const y of [.43,.66])loft(0,0,c.trim,[[y,.093,.093],[y+.08,.092,.092]]);
        group('Fore'+suffix);
        loft(0,0,shop?c.skin:c.coat,[[0,.079,.079],[.17,.085,.085],[1,.062,.062]]);
        const y=shop?.14:.82;
        loft(0,0,boss?ivory:c.trim,[[y,.081,.081],[y+.16,.075,.075]]);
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
      for(const s of sides){
        group('Brow'+(s<0?'L':'R'));
        stroke(c.hair,syl?.008:.012,[s*.038,0,.175],[s*.078,.009,.168],[s*.126,-.002,.143]);
      }
      group('Mouth');
      stroke(c.lip,syl?.008:.006,[-.052,.101,.17],[-.021,.096,.178],[.022,.096,.178],[.054,shop?.114:dede?.093:.103,.17]);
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
