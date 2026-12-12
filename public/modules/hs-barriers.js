import {energyGrip,eyeX,keysOnPanel} from './hs-energy.js';
// Équipement local de l’atelier fictif. La scène ne décide ni de la sécurité
// ni des mesures. Chaque groupe suit exclusivement le matériel prêté ou posé.
const ink='1c2b32', iron='405359', steel='a7bab4', ivory='fff0d9', red='d34031';
const orange='e97727', yellow='ffcc41', blue='2374af';
const xs=[-5.90,-3.88], zLine=-.14, centre=-4.89;
const plate=(text,x,y,z,width,height,bg=ink,fg=ivory,visibleGroup,yaw=0)=>
  ({text,p:[x,y,z],width,height,bg:'#'+bg,fg:'#'+fg,visibleGroup,yaw});

export function barrierSigns(){
  return [
    plate('INTERVENTION • A',centre,.585,-.087,.646,.13,'a62523',ivory,'hsSafeChainSign'),
    plate('INTERVENTION • A',-4.65,2.095,-1.982,.741,.145,'a62523',ivory,'hsSafeMachineSign'),
    plate('A   •   SECTIONNEUR GÉNÉRAL',-6.22,2.053,-1.966,.771,.113,'234f51'),
    plate('FICHE TORDUE',-5.033,.601,-1.946,.443,.087,'a62523',ivory,'hsSafeBent'),
    plate('COUPURE D’URGENCE',-6.22,2.257,-1.964,.86,.132,'a62523',ivory,'hsSafeShock'),
    plate('A   •   ÉNERGIES',-6.22,1.81,-1.996,.818,.153,'234f51'),
    plate('PUISSANCE',-6.43,1.614,-1.989,.358,.072),
    plate('AIR',-6,1.614,-1.989,.276,.072,blue),
    plate('PURGE',-6.536,.882,-1.976,.219,.06,orange,ink),
    plate('ÉTIQUETTE',-6.22,1.055,-1.972,.186,.043,iron,ivory,'hsSafeHook'),
    ...[-6.43,-6].flatMap(x=>[plate('0',x-.139,1.41,-1.948,.043,.045),plate('I',x,1.543,-1.976,.043,.045)]),
    plate('CONDAMNÉ\n004',-6.22,1.124,-1.901,.179,.104,'a62523',ivory,'hsSafeTag'),
    plate('bar',-6.22,.67,-1.923,.07,.032,'f5f0d7',ink),
    plate('0',-6.304,.68,-1.923,.031,.033,'f5f0d7',ink),
    plate('4',-6.22,.82,-1.923,.032,.034,'f5f0d7',ink),
    plate('6',-6.1,.775,-1.923,.032,.034,'f5f0d7',ink),
    plate('RETENUE',-5.895,.882,-1.976,.219,.06,yellow,ink),
    plate('RETOUR 004',-6.042,.933,2.2,.371,.095,orange,ink,'hsSafeReturn',Math.PI/2),
    plate('PRÊT 004',-6.043,.934,2.2,.272,.087,ink,ivory,'hsSafeCaseRack',Math.PI/2),
    plate('PRÊT 004',-6.219,.379,-1.759,.272,.087,ink,ivory,'hsSafeCaseA')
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

function panel(g){
  const {group,box,cyl,rod}=g;
  const disc=(x,y,z,r,d,c)=>cyl([x,y,z],[x,y,z+d],r,c,12);
  group('hsSafePanel');
  box(-6.22,.975,-2.215,.946,1.95,.36,iron);
  box(-6.22,1.144,-2.026,.918,1.535,.039,'d6d3bc');
  box(-6.22,.083,-2.19,.978,.166,.423,ink);
  box(-6.22,1.81,-2.005,.839,.17,.016,iron);
  for(const x of [-6.65,-5.79]){
    for(const y of [.425,1.885])disc(x,y,-2.007,.014,.018,steel);
  }
  for(const [key,c] of [['power',yellow],['air',blue]]){
    const x=eyeX[key];
    if(key==='air'){
      for(const d of [-1,1]){
        cyl([x+d*.108,1.41,-1.988],[x+d*.205,1.41,-1.988],.021,iron,10);
        cyl([x+d*.124,1.41,-1.988],[x+d*.164,1.41,-1.988],.034,'dba54c',6);
      }
    }
    disc(x,1.41,-2.008,.152,.025,c);
    disc(x,1.41,-1.984,.111,.025,ink);
    for(let n=1;n<6;n++){
      const a=n*Math.PI/12;
      disc(x-.131*Math.sin(a),1.41+.131*Math.cos(a),-1.984,.005,.01,ivory);
    }
    box(x,1.223,-1.987,.14,.071,.047,iron);
    box(x,1.223,-1.96,.122,.045,.02,ink);
    group('hsSafeEye'+key);
    // Chaque anse coulisse séparément et reste engagée dans son cadenas.
    for(const d of [-1,1])rod([x+d*.038,1.224,-1.948],[x+d*.038,1.165,-1.939],.011,steel);
    rod([x-.038,1.165,-1.939],[x+.038,1.165,-1.939],.011,steel);
    box(x,1.166,-1.938,.049,.027,.026,c);
    group('hsSafeHousing'+key);
    box(x,1.235,-1.926,.122,.044,.022,iron);
    for(const d of [-1,1])rod([x+d*.015,1.242,-1.912],[x,1.228,-1.912],.004,c);
    for(const dx of [-.045,.045])disc(x+dx,1.235,-1.915,.007,.004,steel);
  }
  group('hsSafeHook');
  box(-6.22,1.11,-1.994,.199,.168,.044,iron);
  disc(-6.22,1.147,-1.977,.016,.063,steel);
  group('hsSafePurgeHousing');
  disc(-6.536,.755,-2.007,.086,.055,iron);
  disc(-6.536,.755,-1.953,.068,.015,steel);
  group('hsSafeVent');
  disc(-6.536,.755,-1.941,.053,.054,orange);
  for(const y of [.738,.755,.772])box(-6.536,y,-1.885,.067,.006,.003,ink);
  // Le cadran est relié à la purge, y compris si l’on quitte le geste en cours.
  const x0=-6.22,y0=.74;
  disc(x0,y0,-2.009,.181,.052,iron);
  disc(x0,y0,-1.957,.164,.022,steel);
  disc(x0,y0,-1.936,.15,.009,'f5f0d7');
  for(let i=0;i<=16;i++){
    const a=5*Math.PI/4-i*(Math.PI*1.5/16);
    const mark=r=>[x0+r*Math.cos(a),y0+r*Math.sin(a),-1.924];
    rod(mark(i%2?.13:.116),mark(.144),.003,i>12?red:ink);
  }
  group('hsSafeNeedle');
  box(.051,0,0,.135,.009,.006,red);
  disc(0,0,0,.019,.005,ink);
  group('hsSafeTitle');
  box(-6.22,2.015,-2.085,.836,.316,.171,ink);
  box(-6.22,2.053,-1.992,.784,.185,.035,steel);
  group('hsSafeShock');
  box(-6.22,2.257,-2.033,.943,.184,.122,yellow);
  for(const d of [-1,1])box(-6.22+d*.451,2.257,-1.967,.023,.163,.01,ink);
  group('hsSafeBent');
  box(-5.032,.601,-2.008,.477,.121,.106,ivory);
  rod([-5.269,.594,-1.962],[-5.343,.653,-1.969],.015,red);
  // Même translation que la fiche de la ligne, y compris à la reprise.
  group('hsSafeBentPin');
  rod([-5.402,.738,-1.907],[-5.426,.738,-1.853],.012,orange);
  rod([-5.426,.738,-1.853],[-5.473,.689,-1.84],.012,orange);
  box(-5.381,.69,-1.901,.113,.025,.025,red);

  group('hsSafePower');
  disc(0,0,-.038,.056,.042,'9e351d');
  box(0,.006,0,.057,.198,.064,orange);
  box(0,.065,.033,.031,.051,.005,ivory);
  for(let i=0;i<4;i++)box(0,-.032-i*.012,.034,.044,.004,.005,'953a1a');
  group('hsSafeAir');
  disc(0,0,-.034,.058,.052,'214364');
  box(0,.034,.009,.048,.128,.045,blue);
  box(0,.089,.009,.091,.042,.049,blue);
  box(0,.092,.035,.038,.009,.004,ivory);
  disc(0,0,.032,.024,.01,steel);
  disc(0,0,.042,.014,.006,iron);
  for(const [key,c,n] of [['power',red,'hsSafeLock'],['air',blue,'hsSafeAirLock']]){
    const x=eyeX[key];
    group(n);
    const loop=a=>[x,1.129+.03*Math.sin(a),-1.936+.03*Math.cos(a)];
    for(let i=0;i<8;i++)rod(loop(Math.PI*i/8),loop(Math.PI*(i+1)/8),.008,steel);
    for(const z of [-1.906,-1.966])rod([x,1.069,z],[x,1.129,z],.008,steel);
    box(x,1.035,-1.936,.117,.121,.092,c);
    box(x,1.068,-1.888,.084,.028,.004,ivory);
    for(const d of [-1,1])box(x+d*.026,1.068,-1.885,.011,.021,.004,c);
    disc(x,1.017,-1.893,.024,.011,'efb655');
    box(x,1.017,-1.88,.006,.029,.005,ink);
  }
  group('hsSafeKeys');
  disc(-6.22,.996,-1.944,.034,.009,steel);
  disc(-6.22,.996,-1.936,.023,.009,ink);
  for(const d of [-1,1]){
    const x=-6.22+d*.022;
    disc(x,.975,-1.931,.017,.008,yellow);
    disc(x,.975,-1.922,.008,.003,iron);
    rod([x,.966,-1.925],[x+d*.033,.918,-1.925],.008,'ffcc41');
    for(const n of [0,1])box(x+d*(.037-.008*n),.923+.012*n,-1.926,.02,.008,.012,yellow);
  }
  group('hsSafeTag');
  rod([-6.22,1.175,-1.905],[-6.22,1.227,-1.947],.005,ink);
  box(-6.22,1.124,-1.916,.194,.124,.021,ivory);
  group('hsSafeSlide');
  box(-5.895,.755,-1.986,.215,.106,.039,iron);
  box(-5.895,.755,-1.961,.183,.034,.016,ink);
  group('hsSafeRestraint');
  box(0,0,0,.071,.104,.049,yellow);
  for(const x of [-.013,0,.013])box(x,0,.026,.004,.072,.005,iron);
}

export function buildBarriers(g){
  posts(g);
  panel(g);
  caseAt(g,true);
  caseAt(g,false);
}

function turn(part,x,off,frame,drag){
  const dest=drag??Number(!!off);
  const t=frame.reduced||!frame.dt?1:Math.min(1,frame.dt*9);
  const a=part.turn??dest;
  part.turn=drag??(a+(dest-a)*t);
  const angle=part.turn*Math.PI/2, c=Math.cos(angle),s=Math.sin(angle);
  part.matrix=[c,s,0,0,-s,c,0,0,0,0,1,0,x,1.41,-1.934,1];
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
  parts.hsSafeCaseA.visible=loan;
  const grip=energyGrip.get(b);
  turn(parts.hsSafePower,eyeX.power,b.separated,frame,grip?.power);
  turn(parts.hsSafeAir,eyeX.air,b.valveClosed||b.air,frame,grip?.valve);
  parts.hsSafeRestraint.shift=[-5.95+.11*(grip?.retain??Number(!!b.restraint)),.755,-1.93];
  parts.hsSafeVent.shift=[0,0,grip?.vent?-.025:0];
  const placed=(k,site)=>b.kit?.some(o=>o.id==='A004/'+k&&o.place===site);
  parts.hsSafeLock.visible=b.kit?!!placed('power','coupure A'):!!b.locked;
  parts.hsSafeAirLock.visible=b.kit?!!placed('air','air A'):!!b.locked;
  parts.hsSafeTag.visible=b.kit?!!placed('tag','coupure A'):!!b.tagged;
  parts.hsSafeHook.visible=!parts.hsSafeTag.visible;
  parts.hsSafeKeys.visible=keysOnPanel(b);
  for(const [key,locked] of [['power',parts.hsSafeLock.visible],['air',parts.hsSafeAirLock.visible]]){
    const raised=grip?.[key+'Bow']??Number(!!b.bows?.[key]||locked);
    parts['hsSafeEye'+key].shift=[0,.036-.069*raised,0];
  }
  parts.hsSafeBent.visible=parts.hsSafeBentPin.visible=!!b.bent;
  parts.hsSafeBentPin.shift=parts.plugA?.shift;
  parts.hsSafeShock.visible=b.alert?.kind==='shock';
  const a=5*Math.PI/4-Math.max(0,Math.min(8,b.pressure??(b.air?0:6)))*3*Math.PI/16;
  const c=Math.cos(a),v=Math.sin(a);
  parts.hsSafeNeedle.matrix=[c,v,0,0,-v,c,0,0,0,0,1,0,-6.22,.74,-1.914,1];
}
