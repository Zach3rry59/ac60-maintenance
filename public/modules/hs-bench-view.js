import {point,benchPoint,rail,offsets,capacities,supports,supportPoint,drawers,drawerTravel,drawerY,drawerSlot} from './hs-bench.js';
import {lockModel,testProbe,driverModel,pliersModel,fuseModel,meterModel} from './ac60-tool-models.js';
import {cone,chain,tag,keyRing} from './hs-toolkit-models.js';

const iron='354548',dark='16262a',gold='fcb833',blue='438eb2',chalk='edead7',tint='328573';
const pins=['F1:1','F1:2','F2:1','F2:2','F2:3','F2:4','X:1','X:2','TRAY:1','TRAY:2'];
const mark=(text,p,width,height,bg=dark,fg=chalk)=>({text,p,width,height,bg:'#'+bg,fg:'#'+fg,yaw:Math.PI});
export function benchSigns(b){
  const badges=[mark('04    /    BANC HORS TENSION      •      MÉCATÉLÉ',point(0,1.823,4.49),1.46,.096),
    mark('K    3 NO   +   1 NF',point(.16,1.476,4.375),.405,.058,tint),
    mark('X',point(.51,1.728,4.439),.105,.056),
    mark('TEST',point(.51,1.372,4.404),.183,.049),
    mark('ESSAI     ALÉA',point(-.43,1.159,4.421),.40,.064),
    mark('FICHE  DE  JO',point(.27,1.08,4.386),.32,.081,'ebe4c8',dark),
    mark('SERVANTE',point(-1.07,.812,4.044),.648,.086),mark('BAC',point(1.11,.812,4.044),.435,.086)];
  for(const name of drawers)badges.push(mark(name.at(-1),point(-1.419,drawerY(name),4.043),.047,.062,gold,dark));
  for(const [name,list] of Object.entries(offsets)){
    badges.push(mark(name+' • '+list.length+'P',point(rail[name],1.731,4.43),list.length===1?.161:.241,.055),
      mark('10 × 38',point(rail[name],1.675,4.43),list.length===1?.161:.241,.049,chalk,dark));
  }
  for(const ref of [...pins,...b.definition.pins.map(n=>'K:'+n)]){
    const [x,y,z]=benchPoint(ref);
    badges.push(mark(ref.split(':')[1],[x,y+(y>1.5?.046:-.046),z-.009],.068,.039,chalk,dark));
  }
  return badges;
}
function screw(g,p){
  const [x,y,z]=p;
  g.cyl([x,y,z+.04],[x,y,z+.014],.032,dark,10);
  g.cyl([x,y,z+.014],[x,y,z],.022,'adb9ac',12);
  for(const width of [.033,.006])g.box(x,y,z-.001,width,.039-width,.002,iron);
}
function cartridge(g,x,y,z){
  g.cyl([x,y-.068,z],[x,y+.068,z],.024,chalk,12);
  for(const d of [-1,1])g.cyl([x,y+d*.042,z],[x,y+d*.073,z],.025,'bbc1b7',12);
  g.cyl([x,y-.019,z],[x,y+.006,z],.025,'4188a7',12);
}
export function buildBench(g,b){
  g.group('banc004');
  const box=(u,y,z,...args)=>g.box(...point(u,y,z),...args);
  box(0,.943,4.496,3.015,.072,.894,'a98357');
  box(0,1.401,4.677,1.63,.982,.088,iron);
  box(0,1.412,4.62,1.54,.889,.038,'8b9b97');
  for(const y of [1.32,1.56])box(0,y,4.575,1.49,.065,.09,'bac4bd');
  for(const u of [-1.396,-.732,.732,1.396]){
    for(const z of [4.118,4.83]){
      box(u,.526,z,.065,.847,.073,iron);
      const [x,y]=point(u,.118);
      g.cyl([x-.043,y,z],[x+.043,y,z],.106,dark,12);
    }
  }
  // Le bac a une paroi fixe. Les seules poignées de rangement sont celles de la servante.
  box(1.08,.544,4.47,.734,.782,.758,tint);
  for(let i=0;i<4;i++)box(1.08,.254+i*.057,4.086,.558,.018,.024,iron);
  const red='a83e2d';
  box(-1.08,.544,4.78,.734,.782,.14,red);
  for(const edge of [-1,1]){
    box(-1.08+edge*.34,.544,4.396,.055,.782,.688,red);
    box(-1.08+edge*.303,.061,3.825,.06,.058,.555,iron);
    box(-1.08+edge*.303,.062,3.559,.064,.06,.035,gold);
  }
  box(-1.08,.835,4.392,.654,.158,.679,red);
  box(-1.08,.169,4.389,.654,.036,.665,iron);
  for(const name of drawers){
    const y=drawerY(name);
    box(-1.08,y,4.678,.628,.18,.053,dark);
    for(const dir of [-1,1])box(-1.08+dir*.313,y-.038,4.392,.013,.043,.571,'b7bcb7');
  }
  for(const name of drawers){
    const y=drawerY(name);
    g.group(name);
    box(-1.08,y,4.089,.625,.17,.041,iron);
    box(-1.08,y+.013,4.061,.446,.068,.017,dark);
    box(-1.08,y+.022,4.043,.455,.027,.039,'c0c6bd');
    box(-1.08,y-.065,4.367,.62,.019,.514,dark);
    for(const dir of [-1,1])box(-1.08+dir*.306,y-.019,4.367,.012,.102,.514,red);
    box(-1.08,y-.016,4.617,.6,.1,.019,red);
    for(let i=0;i<6;i++){
      const [x,,z]=drawerSlot(name,i,0);
      g.box(x,y-.05,z,.192,.011,.199,'536562');
    }
  }
  g.group('banc004-outils');
  for(const name of supports)for(let i=0;i<capacities[name];i++){
    const [x,,z]=supportPoint(name,i);
    g.box(x,.984,z,.17,.011,.251,dark);g.box(x,.991,z-.112,.102,.005,.012,gold);
  }
  for(const [name,list] of Object.entries(offsets)){
    const u=rail[name],w=list.length*.119+.035;
    box(u,1.442,4.516,w,.476,.16,chalk);
    for(const dx of list)box(u+dx,1.425,4.421,.087,.199,.037,dark);
  }
  box(.16,1.43,4.497,.493,.472,.136,iron);
  box(.16,1.43,4.424,.466,.424,.026,'e1dec9');
  box(.16,1.424,4.382,.438,.189,.049,dark);
  box(.16,1.389,4.348,.135,.075,.037,'0d1e23');
  for(const y of [1.602,1.244])box(.51,y,4.47,.219,.156,.095,'d89e40');
  for(const ref of [...pins,...b.definition.pins.map(n=>'K:'+n)])screw(g,benchPoint(ref));
  for(const [u,c] of [[-.53,dark],[-.317,gold]]){
    g.cyl(point(u,1.068,4.58),point(u,1.068,4.399),.069,iron,14);
    g.cyl(point(u,1.068,4.396),point(u,1.068,4.353),.051,c,14);
    box(u,1.103,4.35,.009,.031,.009,chalk);
  }
  for(const [name,list] of Object.entries(offsets)){
    const u=rail[name];
    g.group('drawer'+name);box(u,1.425,4.349,list.length*.119+.018,.196,.059,'cee0d5');
    box(u,1.47,4.305,list.length*.119+.015,.056,.044,blue);
    for(const [i,dx] of list.entries()){
      g.group(name+'bay'+i);cartridge(g,...point(u+dx,1.43,4.384));
    }
  }
  g.group('benchK');box(.16,1.39,4.318,.116,.06,.044,gold);
  g.group('benchTray');
  const [x,y,z]=point(.51,1.244,4.363);
  g.cyl([x-.05,y,z],[x+.05,y,z],.019,chalk,12);
  for(const dir of [-1,1])g.cyl([x+dir*.035,y,z],[x+dir*.062,y,z],.02,'bfc4b9',12);
}
export function moveBench(p,b){
  // La sécurité mécanique laisse rentrer le tiroir précédent avant le suivant.
  let closing=false;
  for(const name of drawers)if(name!==b.openDrawer){
    const d=p[name];
    d.pull=Math.max(0,(d.pull||0)-.17);
    closing||=d.pull>0;
  }
  for(const name of drawers){
    const d=p[name];
    if(name===b.openDrawer)d.pull=closing?0:Math.min(1,(d.pull??1)+.17);
    d.shift=[0,0,-drawerTravel*d.pull];
  }
  for(const [name,h] of Object.entries(b.holders)){
    const door=p['drawer'+name];
    const dest=h.open?1:0;
    door.pull=(door.pull??dest)*.67+dest*.33;
    door.shift=[0,-.165*door.pull,-.053*door.pull];
    h.ids.forEach((id,i)=>p[name+'bay'+i].visible=!!id&&door.pull>.3);
  }
  p.benchK.shift=[0,0,b.actuated&&!b.stuck?.04:0];
  p.benchTray.visible=!!b.tray;
}
const article={
  meter:meterModel,driver:driverModel,pliers:pliersModel,vat:g=>testProbe(g,true),fuse:fuseModel,
  lock:g=>lockModel(g),key:keyRing,tag,marker:cone,chain,warning:g=>tag(g,true),
  parcel:g=>{
    g.box(0,0,0,.142,.19,.085,'b78248');
    g.box(0,0,.043,.039,.19,.003,'e8c584');
    g.box(.022,-.031,.046,.073,.047,.003,chalk);
    for(let i=0;i<5;i++)g.box(.002+i*.009,-.032,.048,.005,.028,.002,iron);
  },
  insert:g=>{
    g.box(0,0,0,.104,.128,.057,chalk);
    g.box(0,0,.03,.096,.054,.012,iron);
    g.box(0,0,.037,.058,.013,.004,gold);
    for(const d of [-1,1])for(const x of [-.023,.023])g.cyl([x,d*.046,.027],[x,d*.046,.032],.008,iron,8);
  },
  contactor:g=>{
    g.box(0,0,0,.118,.158,.068,iron);
    g.box(0,0,.04,.109,.074,.021,dark);
    g.box(0,.005,.053,.04,.028,.008,gold);
    for(const d of [-1,1])for(const x of [-.038,0,.038]){
      g.box(x,d*.057,.039,.034,.036,.012,chalk);
      g.cyl([x,d*.057,.044],[x,d*.057,.047],.01,iron,8);
    }
  },
  case:g=>{g.box(0,0,0,.175,.209,.073,'c64c26');g.box(0,0,.04,.142,.08,.008,dark);g.box(0,.115,0,.079,.023,.024,iron);},
  cover:g=>{g.box(0,0,0,.048,.82,.015,'97aaa1');for(const d of [-1,1])g.box(0,.33*d,.009,.051,.035,.01,iron);}
};
export function buildLoose(g){
  g.group('loose/preview');
  for(const u of [-.062,.062])g.box(u,0,0,.006,.185,.004,'ffce57');
  for(const y of [-.092,.092])g.box(0,y,0,.13,.006,.004,'ffce57');
  for(const d of [-1,1])g.rod([0,.071,0],[.028*d,.024,0],.006,'ffce57');
  for(const [kind,model] of Object.entries(article)){
    const count=kind==='fuse'?24:kind==='cover'?12:kind==='parcel'?16:kind==='lock'||kind==='marker'?2:kind==='contactor'?6:kind==='insert'?12:1;
    for(let n=0;n<count;n++){g.group('loose/'+kind+n);model(g);}
    if(['case','cover','contactor','insert'].includes(kind)){
      Object.assign(g.group('view:'+kind),{viewModel:true,castsShadow:false,visible:false});model(g);
    }
  }
}
export function animateLoose(parts,inv,ground,plant,aim){
  const counts={};parts['loose/preview'].visible=false;
  const put=(o,p,angle,preview=false)=>{
    if(!o)return;
    const k=preview?'preview':article[o.kind]?o.kind:'parcel',n=counts[k]||0;
    const obj=parts['loose/'+k+(preview?'':n)];
    if(!obj)return;
    counts[k]=n+1;
    const c=Math.cos(angle),v=Math.sin(angle);
    obj.visible=true;obj.matrix=[c,0,-v,0,-v,0,-c,0,0,1,0,0,...p,1];obj.glow=preview?.48:0;
  };
  for(const t of ground)if(article[t.item.kind])put(t.item,t.p,t.item.angle||0);
  if(plant)for(const name of supports){
    const grid=inv.grid(name);
    for(let i=0;i<capacities[name];i++){
      const point=supportPoint(name,i),o=grid[i]?.[0];
      point[1]+=.024;
      if(o)put(o,point,o.angle||0);
      else if(aim?.support===name&&aim.index===i)put(inv.at('main'),point,aim.yaw||0,true);
    }
  }
  if(plant)for(const name of drawers){
    const pull=parts[name]?.pull;
    if(!(pull>.2))continue;
    for(const [i,[o]] of inv.grid(name).entries()){
      if(o)put(o,drawerSlot(name,i,pull),o.angle||0);
    }
  }
  for(const name of Object.keys(article)){
    let i=counts[name]||0;
    while(parts['loose/'+name+i])parts['loose/'+name+i++].visible=false;
  }
}
export const isDetailed=kind=>!!article[kind];
