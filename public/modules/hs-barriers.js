// Équipement local de l’atelier fictif. La scène ne décide ni de la sécurité
// ni des mesures. Chaque groupe suit exclusivement le matériel prêté ou posé.
const ink='1c2b32', iron='405359', steel='a7bab4', ivory='fff0d9', red='d34031';
const orange='e97727', yellow='ffcc41', blue='2374af', green='79eb8b';
const xs=[-5.90,-3.88], zLine=-.14, centre=-4.89;
const plate=(text,x,y,z,width,height,bg=ink,fg=ivory,visibleGroup,yaw=0)=>
  ({text,p:[x,y,z],width,height,bg:'#'+bg,fg:'#'+fg,visibleGroup,yaw});

export function barrierSigns(){
  return [
    plate('INTERVENTION • A',centre,.585,-.087,.646,.13,'a62523',ivory,'hsSafeChainSign'),
    plate('INTERVENTION • A',-4.65,2.095,-1.982,.741,.145,'a62523',ivory,'hsSafeMachineSign'),
    plate('Q2  •  OK',-6.282,2.053,-1.966,.494,.114,'234f51',ivory,'hsSafeQ2'),
    plate('Q2  •  FONDUE',-6.282,2.053,-1.966,.494,.114,'a62523',ivory,'hsSafeBlown'),
    plate('FICHE TORDUE',-5.033,.601,-1.946,.443,.087,'a62523',ivory,'hsSafeBent'),
    plate('COUPURE D’URGENCE',-6.22,2.257,-1.964,.86,.132,'a62523',ivory,'hsSafeShock'),
    plate('A   •   ÉNERGIES',-6.22,1.81,-1.996,.818,.153,'234f51'),
    plate('PUISSANCE',-6.43,1.614,-1.989,.358,.072),
    plate('AIR',-6,1.614,-1.989,.276,.072,blue),
    plate('VERROU',-6.485,1.105,-1.997,.236,.062),
    plate('CONDAMNÉ\n004',-6.003,1.081,-1.902,.194,.124,'a62523',ivory,'hsSafeTag'),
    plate('BANC VAT',-6.238,.879,-1.96,.367,.07,yellow,ink),
    plate('TEST A',-5.29,.835,-2.015,.217,.06,yellow,ink),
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
  for(const [x,c] of [[-6.43,yellow],[-6,blue]]){
    disc(x,1.41,-2.008,.143,.024,c);
    disc(x,1.41,-1.985,.106,.027,ink);
    box(x,1.533,-1.979,.013,.028,.009,ivory);
    box(x-.123,1.41,-1.979,.028,.012,.009,ivory);
  }
  box(-6.21,1.11,-1.984,.199,.168,.044,iron);
  box(-6.21,1.11,-1.957,.057,.098,.018,steel);
  disc(-6.21,1.129,-1.95,.016,.008,ink);
  box(-6.222,.759,-1.993,.797,.323,.061,ink);
  box(-6.221,.734,-1.959,.669,.184,.022,iron);
  for(const x of [-6.459,-6.342]) {
    disc(x,.72,-1.957,.042,.026,yellow);
    disc(x,.72,-1.934,.024,.009,ink);
  }
  box(-6.187,.72,-1.945,.118,.049,.011,ink);
  for(let i=0;i<5;i++)box(-6.232+i*.023,.72,-1.936,.013,.026,.01,ivory);
  disc(-5.993,.72,-1.954,.05,.019,ink);
  // Le témoin reste lisible par sa forme et son texte, sans flash.
  box(-6.22,2.015,-2.085,.836,.316,.171,ink);
  box(-6.22,2.053,-1.992,.784,.185,.035,steel);
  disc(-5.947,2.053,-1.981,.077,.022,iron);
  group('hsSafeQ2');
  disc(-5.947,2.053,-1.963,.06,.021,green);
  group('hsSafeBlown');
  disc(-5.947,2.053,-1.963,.06,.021,red);
  for(const d of [-1,1])rod([-5.981,2.053-.033*d,-1.939],[-5.913,2.053+.033*d,-1.939],.008,ivory);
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
  group('hsSafeProof');
  disc(-5.993,.72,-1.938,.039,.018,green);

  for(const [name,c] of [['hsSafePower',orange],['hsSafeAir',blue]]){
    group(name);
    box(0,0,0,.051,.186,.067,c);
    box(0,.056,.036,.028,.046,.006,ivory);
  }
  group('hsSafeLock');
  for(const [x,c] of [[-6.269,red],[-6.146,blue]]){
    rod([x-.027,1.055,-1.911],[x-.027,1.147,-1.911],.009,steel);
    rod([x-.027,1.147,-1.911],[x+.027,1.147,-1.911],.009,steel);
    rod([x+.027,1.147,-1.911],[x+.027,1.055,-1.911],.009,steel);
    box(x,1.035,-1.911,.098,.109,.063,c);
    disc(x,1.035,-1.88,.016,.005,ink);
  }
  group('hsSafeTag');
  rod([-6.169,1.125,-1.904],[-6.087,1.153,-1.91],.006,ink);
  box(-6.003,1.081,-1.916,.22,.161,.021,ivory);
  group('hsSafeSockets');
  box(-5.29,.938,-2.057,.363,.281,.065,iron);
  for(const x of [-5.367,-5.213]){
    disc(x,.95,-2.027,.058,.041,yellow);
    disc(x,.95,-1.987,.034,.01,ink);
  }
}

// Les deux manches et leur cordon sont une seule paire. Leurs extrémités
// partent des centres des plots du jeu, jamais du raccord constructeur.
function probes({group,cyl,box}){
  group('hsSafeVAT');
  const lead=[];
  for(const d of [-1,1]){
    const x=-5.29+d*.077, c=d===1?red:ink;
    const point=t=>[x+t*d*.077,.95-t*.177,-1.98+t*.34];
    const section=(a,b,r,col)=>cyl(point(a),point(b),r,col,8);
    section(0,.2,.009,steel);
    section(.2,.41,.018,c);
    section(.4,.45,.048,c);
    section(.45,.99,.032,c);
    section(.65,.75,.033,ivory);
    lead.push(point(1));
  }
  box(-5.125,.758,-1.663,.086,.073,.064,ink);
  for(let j=0;j<3;j++)box(-5.149+j*.024,.764,-1.628,.009,.023,.005,ivory);
  let prev=lead[0];
  for(let i=1;i<=10;i++){
    const t=i/10;
    const p=[lead[0][0]+(lead[1][0]-lead[0][0])*t,.773-.338*Math.sin(Math.PI*t),-1.64+.03*Math.sin(Math.PI*t)];
    cyl(prev,p,.008,ink,5);
    prev=p;
  }
}

export function buildBarriers(g){
  posts(g);
  panel(g);
  probes(g);
  caseAt(g,true);
  caseAt(g,false);
}

function turn(part,x,off,frame){
  const dest=off?1:0;
  const t=frame.reduced||!frame.dt?1:Math.min(1,frame.dt*9);
  const a=part.turn??dest;
  part.turn=a+(dest-a)*t;
  const angle=part.turn*Math.PI/2, c=Math.cos(angle),s=Math.sin(angle);
  part.matrix=[c,s,0,0,-s,c,0,0,0,0,1,0,x,1.41,-1.934,1];
}

export function animateBarriers(parts,s,pose,frame={}){
  const b=s.safety||{}, loan=!!b.loan;
  for(let i=0;i<2;i++){
    const placed=!!b.posts?.[i];
    parts['hsSafePost'+i].visible=placed;
    parts['hsSafeTarget'+i].visible=loan&&!placed;
  }
  parts.hsSafeChain.visible=!!(b.posts?.[0]&&b.posts?.[1]);
  parts.hsSafeChainSign.visible=b.notice==='chain'&&parts.hsSafeChain.visible;
  parts.hsSafeMachineSign.visible=b.notice==='machine';
  parts.hsSafeReturn.visible=loan;
  parts.hsSafeCaseRack.visible=!loan;
  parts.hsSafeCaseA.visible=loan;
  turn(parts.hsSafePower,-6.43,b.separated,frame);
  turn(parts.hsSafeAir,-6,b.air,frame);
  parts.hsSafeLock.visible=!!b.locked;
  parts.hsSafeTag.visible=!!b.tagged;
  parts.hsSafeQ2.visible=!b.blown;
  parts.hsSafeBlown.visible=!!b.blown;
  parts.hsSafeBent.visible=parts.hsSafeBentPin.visible=!!b.bent;
  parts.hsSafeBentPin.shift=parts.plugA?.shift;
  parts.hsSafeShock.visible=b.alert?.kind==='shock';
  parts.hsSafeProof.visible=b.proof>=1;
  parts.hsSafeProof.glow=.69;
  parts.hsSafeVAT.visible=b.proof===1&&!!b.tested;
}

// Adaptateur en lecture pour les gants de la caméra. Le VAT du prêt ne va
// jamais dans le sac du joueur et ne s’affiche pas deux fois sur les plots.
export function barrierInventory(s,inv){
  return {kit:inv.kit,at(location){
    const b=s.safety;
    if(location==='main'&&b?.loan&&b.proof===1){
      if(b.tested)return;
      const tester=b.kit.find(o=>o.kind==='vat'&&o.place==='main');
      if(tester)return tester;
    }
    return inv.at(location);
  }};
}
