import {energyGrip,eyeX,flankPoint,q1Point} from './hs-energy.js';
// Équipement local de l’atelier fictif. La scène ne décide ni de la sécurité
// ni des mesures. Chaque groupe suit exclusivement le matériel prêté ou posé.
const ink='1c2b32', iron='405359', steel='a7bab4', ivory='fff0d9', red='d34031';
const orange='e97727', yellow='ffcc41', blue='2374af';
const xs=[-5.90,-3.88], zLine=-.14, centre=-4.89;
const plate=(text,x,y,z,width,height,bg=ink,fg=ivory,visibleGroup,yaw=0)=>
  ({text,p:[x,y,z],width,height,bg:'#'+bg,fg:'#'+fg,visibleGroup,yaw});

const gaugeAngle=bar=>5*Math.PI/4-Math.max(0,Math.min(8,bar))*3*Math.PI/16;
const stations=['A','B'];
const suffix=id=>id==='B'?'B':'';
const side=(text,x,y,z,...style)=>({...plate(text,...flankPoint([x,y,z]),...style),yaw:Math.PI/2});

function q1Signs(id){
  const sign=(text,x,y,z,...style)=>({...plate(text,...q1Point(id,[x,y,z]),...style),yaw:-Math.PI/2});
  const x=eyeX.power;
  return [
    sign('Q1 • '+id,x,1.81,-1.966,.396,.127,ink,yellow),
    sign('SECTIONNEUR GÉNÉRAL',x,1.638,-1.953,.427,.068,yellow,ink),
    sign('0',x-.145,1.41,-1.945,.054,.054),
    sign('I',x,1.552,-1.952,.05,.054),
    sign('ÉTIQUETTE',-6.22,1.055,-1.972,.186,.043,iron,ivory,'hsSafeHook'+suffix(id)),
    sign('CONDAMNÉ\n004',-6.22,1.124,-1.901,.179,.104,'a62523',ivory,'hsSafeTag'+suffix(id))
  ];
}

export function barrierSigns(){
  return [
    ...stations.flatMap(q1Signs),
    plate('INTERVENTION • A',centre,.585,-.087,.646,.13,'a62523',ivory,'hsSafeChainSign'),
    plate('INTERVENTION • A',-4.65,2.095,-1.982,.741,.145,'a62523',ivory,'hsSafeMachineSign'),
    plate('FICHE TORDUE',-5.033,.601,-1.946,.443,.087,'a62523',ivory,'hsSafeBent'),
    plate('COUPURE D’URGENCE',-5.046,2.259,-2.047,.847,.132,'a62523',ivory,'hsSafeShock'),
    side('COMPRESSEUR • A',-6.22,1.81,-1.996,.818,.153,'234f51'),
    side('AIR',-6,1.614,-1.989,.276,.072,blue),
    side('0',-6.145,1.41,-1.945,.054,.054),
    side('I',-6,1.552,-1.952,.05,.054),
    side('PURGE',-6.536,.882,-1.976,.219,.06,orange,ink),
    side('bar',-6.22,.67,-1.923,.07,.032,'f5f0d7',ink),
    ...[0,2,4,6,8].map(n=>{
      const a=gaugeAngle(n);
      return side(String(n),-6.22+.099*Math.cos(a),.74+.099*Math.sin(a),-1.923,.032,.034,'f5f0d7',ink);
    }),
    side('RETENUE',-5.895,.882,-1.976,.219,.06,yellow,ink),
    plate('RETOUR 004',-6.042,.933,2.2,.371,.095,orange,ink,'hsSafeReturn',Math.PI/2),
    plate('PRÊT 004',-6.043,.934,2.2,.272,.087,ink,ivory,'hsSafeCaseRack',Math.PI/2),
    side('PRÊT 004',-6.219,.379,-1.759,.272,.087,ink,ivory,'hsSafeCaseA')
  ];
}

function posts({group,box,cyl,rod}){
  xs.forEach((x,i)=>{
    group('hsSafeTarget'+i);
    for(const d of [-1,1]){
      box(x+d*.187,.016,zLine,.036,.008,.407,yellow);
      box(x,.016,zLine+d*.187,.339,.008,.036,yellow);
      box(x,.016,zLine+d*.057,.15,.008,.025,ivory);
    }
    group('hsSafePost'+i);
    const tube=(lo,hi,r,c)=>cyl([x,lo,zLine],[x,hi,zLine],r,c,10);
    tube(.019,.094,.204,ink);
    tube(.094,.13,.166,iron);
    tube(.13,.171,.089,ink);
    for(let n=0;n<5;n++)tube(.17+n*.129,.299+n*.129,.055,n%2?ivory:red);
    tube(.807,.839,.067,iron);
    tube(.839,.883,.063,red);
    for(const d of [-1,1])rod([x+d*.06,.798,zLine],[x+d*.087,.798,zLine],.021,steel);
  });
  group('hsSafeChain');
  // Une flèche de huit centimètres, des maillons croisés et deux agrafes.
  const length=xs[1]-xs[0]-.12, count=23;
  for(let i=0;i<count;i++){
    const u=(i+.5)/count;
    const x=xs[0]+.06+length*u,y=.8-.32*u*(1-u);
    const c=Math.floor(i/3)%2?ivory:red;
    const tilt=i%2 ? 1.16 : -.29;
    const p=(a,b)=>[x+a,y+b*Math.cos(tilt)+a*.32*(2*u-1)/length,zLine+b*Math.sin(tilt)];
    const rim=[p(-.036,.022),p(.036,.022),p(.053,0),p(.036,-.022),p(-.036,-.022),p(-.053,0)];
    rim.forEach((pt,j)=>cyl(pt,rim[(j+1)%rim.length],.009,c,5));
  }
  rod([centre,.753,-.147],[centre,.669,-.115],.018,steel);
  group('hsSafeChainSign');
  box(centre,.585,-.112,.679,.175,.038,ivory);
  group('hsSafeMachineSign');
  for(const d of [-1,1])box(-4.65+d*.29,2.017,-2.064,.033,.184,.131,iron);
  box(-4.65,2.095,-2.014,.772,.184,.047,ivory);
}

function caseAt({group,box},locker){
  const [x,y,z]=locker?[-6.168,.939,2.2]:[-6.219,.384,-1.884];
  const local=(u,v,w,a,b,d,c)=>locker?box(x+w,y+v,z-u,d,b,a,c):box(x+u,y+v,z+w,a,b,d,c);
  group(locker?'hsSafeRack':'hsSafeShelf');
  local(0,-.146,-.015,.754,.049,.374,iron);
  for(const d of [-1,1])local(d*.265,-.228,-.051,.045,.147,.276,steel);
  if(locker){
    group('hsSafeReturn');
    local(0,-.077,.106,.483,.14,.026,orange);
    local(0,-.006,.106,.483,.103,.028,ink);
    for(const d of [-1,1])local(d*.215,-.006,.124,.027,.118,.016,yellow);
  }
  group(locker?'hsSafeCaseRack':'hsSafeCaseA');
  local(0,-.023,0,.527,.196,.221,orange);
  local(0,.068,0,.54,.028,.239,ink);
  local(0,.105,0,.54,.053,.235,'fd9b2b');
  local(0,.187,.016,.195,.026,.043,ink);
  for(const d of [-1,1]){
    local(d*.083,.15,.016,.028,.06,.043,ink);
    local(d*.189,.051,.115,.057,.091,.026,iron);
    local(d*.189,.071,.129,.054,.03,.017,steel);
    local(d*.252,-.085,.106,.04,.071,.024,ink);
  }
  local(0,0,.114,.286,.104,.012,ink);
}

// La géométrie fixe est orientée une seule fois à la construction. Les
// pièces animées sont centrées sur leur axe puis orientées à chaque geste.
function flank(g,point=flankPoint){
  return {
    group:g.group,
    box:(x,y,z,w,h,d,...style)=>g.box(...point([x,y,z]),d,h,w,...style),
    cyl:(a,b,...style)=>g.cyl(point(a),point(b),...style),
    rod:(a,b,...style)=>g.rod(point(a),point(b),...style)
  };
}
function lockSet({group,box,cyl,rod},key,id='A'){
  const power=key==='power', x=eyeX[key], c=power?yellow:blue;
  const disc=(x,y,z,r,d,c)=>cyl([x,y,z],[x,y,z+d],r,c,12);
  const end=suffix(id);
  disc(x,1.41,-2.008,.152,.054,c);
  disc(x,1.41,-1.956,.111,.012,ink);
  for(let n=1;n<6;n++){
    const a=n*Math.PI/12;
    disc(x-.131*Math.sin(a),1.41+.131*Math.cos(a),-1.955,.005,.01,ivory);
  }
  box(x,1.223,-1.987,.14,.071,.047,iron);
  box(x,1.223,-1.96,.122,.045,.02,ink);
  group('hsSafeEye'+key+end);
  // Chaque anse coulisse séparément et reste engagée dans son cadenas.
  for(const d of [-1,1])rod([x+d*.038,1.224,-1.948],[x+d*.038,1.165,-1.939],.011,steel);
  rod([x-.038,1.165,-1.939],[x+.038,1.165,-1.939],.011,steel);
  box(x,1.166,-1.938,.049,.027,.026,c);
  group('hsSafeHousing'+key+end);
  box(x,1.235,-1.926,.122,.044,.022,iron);
  for(const d of [-1,1])rod([x+d*.015,1.242,-1.912],[x,1.228,-1.912],.004,c);
  for(const dx of [-.045,.045])disc(x+dx,1.235,-1.915,.007,.004,steel);
  group(power?'hsSafeLock'+end:'hsSafeAirLock');
  const loop=a=>[x,1.129+.03*Math.sin(a),-1.936+.03*Math.cos(a)];
  for(let i=0;i<8;i++)rod(loop(Math.PI*i/8),loop(Math.PI*(i+1)/8),.008,steel);
  for(const z of [-1.906,-1.966])rod([x,1.069,z],[x,1.129,z],.008,steel);
  box(x,1.035,-1.936,.117,.121,.092,power?red:blue);
  box(x,1.068,-1.888,.084,.028,.004,ivory);
  for(const d of [-1,1])box(x+d*.026,1.068,-1.885,.011,.021,.004,power?red:blue);
  disc(x,1.017,-1.893,.024,.011,'efb655');
  box(x,1.017,-1.88,.006,.029,.005,ink);
}

function sectionneur(world,id){
  const g=flank(world,p=>q1Point(id,p));
  const {group,box,cyl,rod}=g;
  const x=eyeX.power,end=suffix(id);
  const disc=(x,y,z,r,d,c)=>cyl([x,y,z],[x,y,z+d],r,c,12);
  group('hsSafeQ1'+id);
  // L'embase s'appuie directement sur la joue fixe du pupitre.
  box(x,1.426,-1.993,.446,.559,.031,iron);
  box(x,1.426,-1.975,.431,.543,.019,ink);
  box(x,1.423,-1.965,.398,.364,.02,yellow);
  box(x,1.638,-1.964,.432,.076,.015,steel);
  box(x,1.81,-1.987,.429,.152,.036,steel);
  for(const d of [-1,1])for(const e of [-1,1]){
    disc(x+d*.174,1.423+e*.155,-1.956,.012,.008,steel);
    box(x+d*.174,1.423+e*.155,-1.947,.012,.002,.003,iron);
  }
  // Les deux crochets restent fixés au flanc, avec ou sans clés et étiquette.
  box(-6.22,1.093,-1.996,.199,.212,.03,iron);
  disc(-6.22,1.16,-1.987,.012,.075,steel);
  disc(-6.22,1.02,-1.987,.012,.057,steel);
  lockSet(g,'power',id);
  group('hsSafePower'+end);
  world.cyl([0,0,-.038],[0,0,.009],.062,'9e351d',16);
  world.box(0,.006,0,.067,.212,.064,red);
  world.box(0,.065,.033,.031,.051,.005,ivory);
  for(let i=0;i<4;i++)world.box(0,-.032-i*.012,.034,.044,.004,.005,'953a1a');
  group('hsSafeHook'+end);
  box(-6.22,1.055,-1.978,.189,.047,.01,iron);
  group('hsSafeKeys'+end);
  disc(-6.22,.996,-1.944,.034,.009,steel);
  disc(-6.22,.996,-1.936,.023,.009,ink);
  for(const d of [-1,1]){
    const x=-6.22+d*.022;
    disc(x,.975,-1.931,.017,.008,yellow);
    disc(x,.975,-1.922,.008,.003,iron);
    rod([x,.966,-1.925],[x+d*.033,.918,-1.925],.008,'ffcc41');
    for(const n of [0,1])box(x+d*(.037-.008*n),.923+.012*n,-1.926,.02,.008,.012,yellow);
  }
  group('hsSafeTag'+end);
  rod([-6.22,1.175,-1.905],[-6.22,1.192,-1.94],.005,ink);
  rod([-6.22,1.192,-1.94],[-6.22,1.16,-1.94],.005,ink);
  box(-6.22,1.124,-1.916,.194,.124,.021,ivory);
}

function compressor(g,world){
  const {group,box,cyl,rod}=g;
  const disc=(x,y,z,r,d,c)=>cyl([x,y,z],[x,y,z+d],r,c,12);
  const x=eyeX.air;
  group('hsSafeCompressor');
  // Réservoir horizontal, deux berceaux et arceau de protection.
  const tank=(a,b,r,c)=>cyl([a,.333,-2.302],[b,.333,-2.302],r,c,18);
  tank(-6.626,-5.814,.238,blue);
  for(const d of [-1,1]){
    const u=-6.22+d*.405;
    tank(u,u+d*.039,.221,blue);
    tank(u+d*.038,u+d*.067,.178,'1e6395');
    tank(u-d*.083,u-d*.058,.244,steel);
    box(u-d*.07,.094,-2.302,.104,.158,.393,iron);
    box(u-d*.07,.025,-2.302,.122,.05,.444,ink);
    box(u,.977,-2.26,.051,.568,.047,iron);
    rod([u,.957,-2.26],[u,1.81,-2.26],.025,iron);
    rod([u,1.81,-2.26],[u,1.81,-2.031],.025,iron);
  }
  box(-6.22,1.81,-2.026,.86,.178,.048,iron);
  box(-6.22,.75,-2.235,.909,.426,.443,iron);
  box(-6.22,.755,-2.009,.901,.405,.022,'d6d3bc');
  // Moteur à ailettes, grille de ventilation et culasse.
  box(-6.444,1.027,-2.256,.336,.143,.299,ink);
  disc(-6.444,1.239,-2.483,.174,.412,'295773');
  for(let i=0;i<6;i++)disc(-6.444,1.239,-2.449+i*.063,.19,.018,iron);
  disc(-6.444,1.239,-2.075,.185,.049,steel);
  disc(-6.444,1.239,-2.028,.153,.015,ink);
  for(let i=-3;i<=3;i++)box(-6.444,1.239+i*.04,-2.008,.31-i*i*.012,.013,.012,iron);
  box(-6.444,1.464,-2.214,.197,.167,.217,iron);
  for(let i=0;i<4;i++)box(-6.444,1.426+i*.04,-2.214,.246,.017,.259,steel);
  box(-6.444,1.591,-2.214,.217,.071,.237,ink);
  rod([-6.334,1.591,-2.214],[-6.19,1.591,-2.214],.023,'ce8746');
  rod([-6.19,1.591,-2.214],[-6.19,1.41,-2.214],.023,'ce8746');
  rod([-6.19,1.41,-2.214],[-6.19,1.41,-1.988],.023,'ce8746');
  rod([-5.805,1.41,-1.988],[-5.805,.957,-2.195],.026,blue);
  box(x,1.413,-2.058,.29,.492,.115,iron);
  box(x,1.614,-2.029,.302,.093,.069,ink);
  for(const d of [-1,1]){
    cyl([x+d*.108,1.41,-1.988],[x+d*.205,1.41,-1.988],.021,iron,10);
    cyl([x+d*.124,1.41,-1.988],[x+d*.164,1.41,-1.988],.034,'dba54c',6);
  }
  lockSet(g,'air');
  group('hsSafePurgeHousing');
  disc(-6.536,.755,-2.007,.086,.055,iron);
  disc(-6.536,.755,-1.953,.068,.015,steel);
  group('hsSafeVent');
  disc(-6.536,.755,-1.941,.053,.054,orange);
  for(const y of [.738,.755,.772])box(-6.536,y,-1.885,.067,.006,.003,ink);
  // Le cadran est relié à la purge, y compris si l’on quitte le geste en cours.
  group('hsSafeGauge');
  const x0=-6.22,y0=.74;
  disc(x0,y0,-2.009,.181,.052,iron);
  disc(x0,y0,-1.957,.164,.022,steel);
  disc(x0,y0,-1.936,.15,.009,'f5f0d7');
  for(let i=0;i<=16;i++){
    const a=gaugeAngle(i/2);
    const mark=r=>[x0+r*Math.cos(a),y0+r*Math.sin(a),-1.924];
    rod(mark(i%2?.13:.116),mark(.144),.003,i>12?red:ink);
  }
  group('hsSafeNeedle');
  world.box(.051,0,0,.135,.009,.006,red);
  world.cyl([0,0,0],[0,0,.005],.019,ink);
  group('hsSafeAir');
  const hub=(z,r,d,c)=>world.cyl([0,0,z],[0,0,z+d],r,c,16);
  hub(-.034,.058,.052,'214364');
  world.box(0,.034,.009,.048,.128,.045,blue);
  world.box(0,.089,.009,.091,.042,.049,blue);
  world.box(0,.092,.035,.038,.009,.004,ivory);
  hub(.032,.024,.01,steel);
  hub(.042,.014,.006,iron);
  group('hsSafeSlide');
  box(-5.895,.755,-1.986,.215,.106,.039,iron);
  box(-5.895,.755,-1.961,.183,.034,.016,ink);
  group('hsSafeRestraint');
  world.box(0,0,0,.049,.104,.071,yellow);
  for(const x of [-.013,0,.013])world.box(.026,0,-x,.005,.072,.004,iron);
}

export function buildBarriers(g){
  posts(g);
  for(const id of stations)sectionneur(g,id);
  const local=flank(g);
  compressor(local,g);
  caseAt(g,true);
  caseAt(local,false);
  const {group,box,rod}=g;
  group('hsSafeShock');
  box(-5.046,2.069,-2.207,.085,.29,.089,iron);
  box(-5.046,2.259,-2.113,.899,.182,.119,yellow);
  for(const d of [-1,1])box(-5.046+d*.436,2.259,-2.051,.019,.163,.01,ink);
  group('hsSafeBent');
  box(-5.032,.601,-2.008,.477,.121,.106,ivory);
  rod([-5.269,.594,-1.962],[-5.343,.653,-1.969],.015,red);
  // Même translation que la fiche de la ligne, y compris à la reprise.
  group('hsSafeBentPin');
  rod([-5.402,.738,-1.907],[-5.426,.738,-1.853],.012,orange);
  rod([-5.426,.738,-1.853],[-5.473,.689,-1.84],.012,orange);
  box(-5.381,.69,-1.901,.113,.025,.025,red);
}

function pivot(x,y,z,angle,id){
  const c=Math.cos(angle),s=Math.sin(angle);
  const dir=id?-1:1, p=id?q1Point(id,[x,y,z]):flankPoint([x,y,z]);
  return [0,s,-dir*c,0,0,c,dir*s,0,dir,0,0,0,...p,1];
}
function turn(part,x,off,frame,drag,id){
  const dest=drag??Number(!!off);
  const t=frame.reduced||!frame.dt?1:Math.min(1,frame.dt*9);
  const a=part.turn??dest;
  part.turn=drag??(a+(dest-a)*t);
  part.matrix=pivot(x,1.41,-1.934,part.turn*Math.PI/2,id);
}

export function animateBarriers(parts,s,pose,frame={}){
  const b=s.safety||{}, loan=!!b.loan;
  for(let i=0;i<2;i++){
    const placed=!!b.posts?.[i];
    parts['hsSafePost'+i].visible=placed;
    parts['hsSafeTarget'+i].visible=loan&&!placed&&!b.notice;
  }
  parts.hsSafeChain.visible=!!(b.posts?.[0]&&b.posts?.[1]);
  parts.hsSafeChainSign.visible=b.notice==='chain'&&parts.hsSafeChain.visible;
  parts.hsSafeMachineSign.visible=b.notice==='machine';
  parts.hsSafeReturn.visible=loan;
  parts.hsSafeCaseRack.visible=!loan;
  parts.hsSafeCaseA.visible=loan&&(!b.kit||b.kit.some(o=>o.kind==='case'&&o.place==='poste A'));
  const grip=energyGrip.get(b);
  const placed=(k,site)=>b.kit?.some(o=>o.id==='A004/'+k&&o.place===site);
  const bow=(key,locked)=>{
    const raised=grip?.[key+'Bow']??Number(!!b.bows?.[key]||locked);
    parts['hsSafeEye'+key].shift=[0,.036-.069*raised,0];
  };
  for(const id of stations){
    const end=suffix(id),key='power'+end;
    const isolated=s.line?.['isolated'+id]??(id==='A'&&b.separated);
    turn(parts['hsSafePower'+end],eyeX.power,isolated,frame,grip?.[key],id);
    const locked=b.kit?!!placed('power','coupure '+id):id==='A'&&!!b.locked;
    const tagged=b.kit?!!placed('tag','coupure '+id):id==='A'&&!!b.tagged;
    parts['hsSafeLock'+end].visible=locked;
    parts['hsSafeTag'+end].visible=tagged;
    parts['hsSafeHook'+end].visible=!tagged;
    parts['hsSafeKeys'+end].visible=!!placed('keys','serrure '+id);
    bow(key,locked);
  }
  turn(parts.hsSafeAir,eyeX.air,b.valveClosed||b.air,frame,grip?.valve);
  parts.hsSafeRestraint.shift=flankPoint([-5.95+.11*(grip?.retain??Number(!!b.restraint)),.755,-1.93]);
  parts.hsSafeVent.shift=[grip?.vent?-.025:0,0,0];
  parts.hsSafeAirLock.visible=b.kit?!!placed('air','air A'):!!b.locked;
  bow('air',parts.hsSafeAirLock.visible);
  parts.hsSafeBent.visible=parts.hsSafeBentPin.visible=!!b.bent;
  parts.hsSafeBentPin.shift=parts.plugA?.shift;
  parts.hsSafeShock.visible=b.alert?.kind==='shock';
  const a=gaugeAngle(b.pressure??(b.air?0:6));
  parts.hsSafeNeedle.matrix=pivot(-6.22,.74,-1.914,a);
}
