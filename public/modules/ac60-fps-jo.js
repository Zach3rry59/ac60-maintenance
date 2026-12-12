// The operator is a rigged, moulded figurine. Every rigid piece is uploaded
// once. His fingertips and the HMI use the same world-space contact point.
export const JO={
  position:[-2.95,0,1.65],head:[-2.95,1.61,1.65],
  bubble:[-2.95,2.01,1.65],button:[-2.323,1.567,.884],
};
const blockedLine='J’ai appuyé sur Amener. Elle est au courant, la palette ?';
const successLine='Ah bah voilà. Elle attendait le technicien.';
const standardColors={ink:'293537',orange:'e96819',gold:'ffd079',shell:'ffac17',stripes:'ffca31',
  teal:'156374',deep:'13304a',turquoise:'28959b',pants:'243857',seam:'446571',
  dark:'25343c',boot:'4a342d',rubber:'342d2a',sole:'906c4d',
  skin:'f4aa72',blush:'bc7653',hair:'572e25',brow:'392334',eye:'252b2b',white:'fff8dc'};
const tau=Math.PI*2;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const scale=(a,k)=>a.map(v=>v*k),mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>Math.hypot(...a);
const unit=a=>scale(a,1/(norm(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t);}
const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a));
const rotation=(a,b,t)=>a+wrapped(b-a)*t;

export function buildFpsJo({group,box,cyl,face},uniform={}){
  const c={...standardColors,...uniform};
  // Rounded profiles keep the silhouette crisp at a distance. Side normals
  // on the head and hat give continuous highlights, even on a phone.
  function profile(x,z,rings,col,segments=22,shine=.30){
    const vertex=(ring,j)=>{const [y,rx,rz]=ring,a=j*tau/segments;return [x+Math.cos(a)*rx,y,z+Math.sin(a)*rz];};
    for(let i=0;i<rings.length-1;i++){
      const bottom=rings[i],top=rings[i+1];
      for(let j=0;j<segments;j++){
        const points=[vertex(bottom,j),vertex(top,j),vertex(top,j+1),vertex(bottom,j+1)];
        const normals=[j,j,j+1,j+1].map(k=>{
          const a=k*tau/segments;
          return unit([Math.cos(a),-(top[1]-bottom[1])/Math.max(.0005,top[0]-bottom[0]),Math.sin(a)*bottom[1]/Math.max(.0001,bottom[2])]);
        });
        face(points,col,normals,shine);
      }
    }
    for(const i of [0,rings.length-1]){
      const ring=Array.from({length:segments},(_,j)=>vertex(rings[i],j));
      face(i===0?ring:ring.reverse(),col,null,shine);
    }
  }
  function ellipsoid(x,y,z,rx,ry,rz,col,segments=14){
    const rings=[];
    for(let i=0;i<=7;i++){const a=-Math.PI*.5+i*Math.PI/7;
      rings.push([y+Math.sin(a)*ry,Math.max(.0001,Math.cos(a)*rx),Math.max(.0001,Math.cos(a)*rz)]);}
    profile(x,z,rings,col,segments);
  }
  // Chamfered little blocks avoid cube corners through the rounded overalls.
  function block(x,y,z,w,h,d,r,col){
    const outline=[[-w/2+r,-d/2],[w/2-r,-d/2],[w/2,-d/2+r],[w/2,d/2-r],
      [w/2-r,d/2],[-w/2+r,d/2],[-w/2,d/2-r],[-w/2,-d/2+r]];
    const verts=(v,k)=>outline.map(([a,b])=>[x+a*k,v,z+b*k]);
    const rings=[verts(y-h/2,.92),verts(y-h/2+r,1),verts(y+h/2-r,1),verts(y+h/2,.92)];
    for(let i=0;i<3;i++)for(let j=0;j<8;j++){
      const a=rings[i],b=rings[i+1],k=(j+1)%8;face([a[j],b[j],b[k],a[k]],col,null,.32);
    }
    face(rings[0],col);face(rings[3].slice().reverse(),col);
  }
  const tube=(a,b,r,col)=>cyl(a,b,r,col,10);
  const stroke=(points,r,col)=>{for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,col);};

  for(const side of [-1,1]){
    group(side<0?'joLegL':'joLegR');
    block(0,.085,.043,.206,.15,.316,.025,c.rubber);
    block(0,.106,.051,.208,.04,.312,.014,c.sole);
    block(0,.189,.031,.20,.153,.285,.032,c.boot);
    for(const y of [.196,.219])tube([-.056,y,.156],[.059,y,.151],.008,c.sole);
    block(0,.408,-.005,.217,.43,.222,.036,c.pants);
    block(0,.343,.105,.148,.135,.029,.012,c.seam);
    box(0,.282,.112,.12,.02,.012,c.orange);
    block(side*.105,.51,.008,.042,.142,.135,.012,c.deep);
    block(side*.119,.553,.012,.026,.037,.14,.012,c.seam);
  }
  group('joBody');
  block(0,.69,0,.485,.194,.29,.042,c.pants);
  const slender=!!c.tail;
  profile(0,0,slender?[[.731,.213,.143],[.775,.25,.159],[.91,.222,.158],[1.13,.263,.165],[1.212,.233,.137],[1.253,.175,.112]]:[[.731,.218,.14],[.75,.252,.157],[1.13,.279,.164],[1.223,.235,.14],[1.253,.187,.116]],c.teal,20);
  // Flared jacket hem, high visibility tapes and two-tone collar.
  profile(0,0,[[.756,.252,.157],[.795,.256,.16]],c.deep,20);
  profile(0,0,[[.801,.257,.16],[.83,.259,.162]],c.stripes,20);
  cyl([0,1.209,0],[0,1.343,0],.086,c.skin,16);
  cyl([0,1.225,0],[0,1.264,0],.113,c.deep,16);
  for(const s of [-1,1]){
    const a=s*.126;
    face([[a-.021,1.217,.139],[a+.018,1.217,.139],[a+.021,1.02,.165],[a-.021,1.02,.165]],c.stripes);
    block(a,1.131,.156,.047,.021,.015,.003,c.ink);
    block(s*.131,.978,.147,.117,.090,.032,.011,c.deep);
    tube([s*.18,.998,.165],[s*.085,.998,.165],.004,c.turquoise);
  }
  tube([0,.83,.163],[0,1.195,.145],.008,c.ink);
  box(0,1.173,.159,.024,.048,.014,c.orange);
  // "JO" is cast on his breast badge and stays readable at arm's length.
  block(-.119,1.097,.157,.102,.056,.016,.006,c.white);
  if(!uniform.genericBadge)stroke([[-.144,1.111,.169],[-.144,1.089,.169],[-.151,1.084,.169],[-.157,1.089,.169]],.004,c.ink);
  if(!uniform.genericBadge)stroke([[-.125,1.109,.169],[-.111,1.109,.169],[-.109,1.086,.169],[-.125,1.086,.169],[-.125,1.109,.169]],.004,c.ink);

  group('joHead');
  if(slender){
    ellipsoid(0,.176,-.167,.22,.187,.136,c.hair);
    for(const s of [-1,1]){
      ellipsoid(s*.174,.116,-.081,.059,.19,.094,c.hair);
      ellipsoid(s*.181,.199,.035,.042,.131,.054,c.hair);
      ellipsoid(s*.168,.067,.017,.041,.082,.041,c.hair);
    }
    ellipsoid(.075,.124,-.265,.096,.07,.092,c.stripes);
    for(let i=0;i<5;i++)ellipsoid(.076+.019*i,.091-i*.069,-.332-i*.009,.091-i*.005,.09,.08,c.hair);
  }
  profile(0,0,slender?[[.019,.067,.079],[.054,.129,.135],[.124,.186,.167],[.23,.206,.179],[.316,.21,.17],[.39,.14,.12]]:[[.01,.115,.098],[.025,.17,.138],[.055,.201,.160],[.10,.214,.173],[.305,.216,.174],[.357,.20,.158],[.39,.14,.12]],c.skin,32,.34);
  // Hair wraps the nape and temples without covering his face.
  ellipsoid(0,.217,-.075,.212,.159,.129,c.hair);
  for(const s of [-1,1]){
    ellipsoid(s*.205,.172,-.003,.042,.061,.041,c.skin);
    ellipsoid(s*.202,.248,.037,.030,.070,.034,c.hair);
    for(const [x,y,z] of [[.135,.130,.136],[.150,.139,.125],[.143,.118,.128]]){
      ellipsoid(s*x,y,z,.005,.004,.004,c.blush,8);
    }
  }
  ellipsoid(0,.158,.176,slender?.026:.041,.028,slender?.025:.043,c.nose||'ee9767');
  if(c.beard)profile(0,0,[[.001,.127,.11],[.026,.176,.143],[.06,.204,.167],[.083,.212,.17]],c.hair,18);
  if(c.specs){
    for(const d of [-1,1]){
      const x=d*.085;
      stroke([[x-.069,.264,.198],[x+.069,.264,.198],[x+.060,.16,.193],[x-.057,.16,.193],[x-.069,.264,.198]],.006,c.ink);
      tube([x+.065*d,.253,.194],[d*.218,.209,.029],.005,c.ink);
    }
    tube([-.019,.239,.2],[.019,.239,.2],.006,c.ink);
  }
  for(const s of [-1,1]){
    ellipsoid(s*.137,.148,.135,.026,.014,.009,'f18d68');
    // Scuffed defenders and rubber seals on the hard hat.
    ellipsoid(s*.216,.18,-.007,.043,.081,.075,c.ink);
    ellipsoid(s*.241,.186,-.008,.036,.067,.061,c.orange);
    tube([s*.238,.212,0],[s*.21,.336,-.009],.013,c.ink);
    if(!slender&&!c.beard)for(let i=0;i<5;i++){
      const x=.023+i*.021,z=.166*Math.sqrt(1-(x/.207)**2);
      tube([s*x,.059+i*.004,z],[s*(x+.004),.069+i*.004,z+.003],.0025,c.blush);
    }
  }
  if(c.worker)group('joMouth');
  if(slender)stroke([[-.049,.109,.168],[-.016,.098,.173],[.015,.098,.173],[.046,.108,.166]],.007,'8c4135');
  else stroke([[-.054,.103,.17],[-.025,.094,.176],[.017,.095,.177],[.049,.111,.168]],.008,c.hair);
  group('joEyes');
  for(const s of [-1,1]){
    ellipsoid(s*.079,0,.159,.048,.048,.021,c.ink,20);
    ellipsoid(s*.079,-.002,.163,.046,.044,.022,c.white,20);
    ellipsoid(s*.074,-.005,.183,.026,.032,.011,c.eye,18);
    ellipsoid(s*.074-.008,.005,.193,.008,.008,.004,c.white,10);
    ellipsoid(s*.074+.009,-.016,.193,.0035,.0035,.002,c.white,8);
  }
  for(const s of [-1,1]){
    group(s<0?'joBrowL':'joBrowR');
    stroke([[s*.038,0,.174],[s*.074,.009,.169],[s*.126,-.002,.145]],.011,c.brow);
  }
  if(c.worker){
    group('joCup');
    if(c.smoker){
      cyl([-.01,.043,.005],[.009,.084,.162],.006,'ebe6d7',8);
      cyl([.009,.084,.162],[.01,.088,.172],.006,'c35f34',8);
      for(let j=0;j<3;j++){
        group('joWisp'+j);ellipsoid(0,0,0,1,1,1,'c1cacc',7);
      }
    }else{
      profile(0,0,[[-.064,.044,.044],[.062,.056,.056],[.075,.058,.058]],'f3e7d0',14);
      cyl([0,-.041,0],[0,.031,0],.055,c.teal,14);
      cyl([0,.072,0],[0,.076,0],.052,'623e32',16);
      cyl([0,.067,0],[0,.071,0],.061,'fff4d2',16);
    }
  }
  group('joHelmet');
  profile(0,-.007,[[.30,.218,.19],[.325,.236,.205],[.376,.224,.197],[.427,.207,.185],[.473,.163,.15],[.499,.103,.096],[.507,.035,.037]],c.shell,32,.52);
  profile(0,.026,[[.294,.223,.201],[.304,.251,.235],[.319,.250,.233],[.329,.216,.19]],c.orange,32,.38);
  for(const s of [-1,1])stroke([[s*.062,.362,.185],[s*.062,.434,.143],[s*.061,.481,.091],[s*.058,.50,.006],[s*.060,.477,-.109]],.012,c.gold);
  block(0,.374,.193,.077,.057,.016,.006,c.deep);
  stroke([[.009,.397,.206],[-.012,.374,.206],[.01,.374,.206],[-.01,.352,.206]],.0048,'ffde56');
  for(const side of [-1,1]){
    tube([side*.15,.328,.15],[side*.115,.355,.166],.008,c.gold);
    tube([side*.162,.328,.14],[side*.135,.35,.15],.006,c.gold);
  }

  for(const s of ['L','R']){
    group('joUpper'+s);
    profile(0,0,[[0,.087,.089],[.14,.109,.109],[.70,.094,.093],[1,.084,.085]],c.teal,16);
    profile(0,0,[[.679,.096,.095],[.775,.094,.095]],c.stripes,16);
    group('joFore'+s);
    profile(0,0,[[0,.081,.082],[.14,.091,.092],[.82,.078,.080],[1,.07,.07]],c.turquoise,16);
    profile(0,0,[[.791,.080,.082],[.99,.074,.074]],c.deep,16);
    group('joHand'+s);
    ellipsoid(0,-.005,.039,.068,.07,.084,c.skin);
    ellipsoid(s==='L'?.049:-.049,.025,.060,.036,.034,.052,c.skin);
    ellipsoid(0,.013,.106,.029,.028,.044,c.skin);
    for(const h of [-.028,-.008])stroke([[-.046,h,.086],[-.014,h-.002,.113]],.0033,c.blush);
  }
}

const translation=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const yaw=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];};
const pitch=a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];};
const roll=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];};
function product(a,b){
  const m=new Float32Array(16);
  for(let col=0;col<4;col++)for(let row=0;row<4;row++)m[col*4+row]=
    a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3];
  return m;
}
const chain=(...m)=>m.reduce(product);
function point(m,v){
  const [x,y,z]=v;
  return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
}
function bone(a,b){
  const d=sub(b,a),axis=unit(d),x=unit(cross(axis,Math.abs(axis[2])>.94?[1,0,0]:[0,0,1])),z=cross(x,axis);
  return [...x,0,...d,0,...z,0,...a,1];
}
function elbowAt(shoulder,wrist,pole){
  const line=sub(wrist,shoulder),axis=unit(line),side=unit(sub(pole,scale(axis,dot(pole,axis))));
  const d=norm(line),bend=Math.sqrt(Math.max(.003,.328*.328-(d*.50)**2));
  return add(mix(shoulder,wrist,.50),scale(side,bend));
}
const contactOffset=[0,.013,.15];
export function animateFpsJo(parts,pose={}){
  const set=(name,matrix)=>{
    const item=parts instanceof Map?parts.get(name):parts[name];if(item)item.matrix=matrix;
  };
  const {age=0,turn=0,reach=0,wave=0,watch=0,shrug=0,playerYaw=0,playerPitch=0,lookPalette=1.96,
    happy=0,depth=0,cup=0,sip=0,chat=0,facing,fetch=0,smoker=false}=pose;
  const breathe=Math.sin(age*2.7),greet=Math.sin(age*8.6);
  const bodyYaw=facing??rotation(clamp(playerYaw,-.77,.77),1.25,turn);
  const [x,,z]=JO.position;
  const hips=chain(translation(x+turn*.14,0,z-turn*.17),yaw(bodyYaw));
  const torso=chain(hips,translation(0,.71,0),pitch(.12*reach+.014*breathe),roll(.035*wave-.048*shrug),translation(0,-.71,0));
  set('joBody',torso);
  for(const side of [-1,1]){
    const step=side===1?.085*turn:0,foot=point(hips,[side*.127,0,.032*side+step]);
    // Keep his stance near the pulpit and lead with the right boot.
    set(side<0?'joLegL':'joLegR',chain(translation(...foot),yaw(bodyYaw*.70+side*.11)));
  }
  const gaze=facing??rotation(rotation(playerYaw,2.52,turn),lookPalette,watch);
  const head=chain(torso,translation(0,1.31+shrug*.028+breathe*.006,0),
    yaw(clamp(wrapped(gaze-bodyYaw),-1.42,1.42)),pitch(-playerPitch*(1-turn)*(1-watch)+.135*watch+.103*reach+.05*shrug-.09*happy-.145*sip),
    roll(-.17*shrug+.065*wave+.105*happy));
  set('joHead',head);set('joHelmet',head);
  set('joMouth',chain(head,translation(0,-chat*.013*(.6+.4*Math.sin(age*23)),.002)));
  const mug=point(torso,[.186-.142*sip,1.016+.331*sip,.33-.092*sip]);
  const cupPoint=mix(mug,pose.cupSource||mug,fetch);
  set('joCup',chain(translation(...cupPoint),yaw(bodyYaw),pitch(-sip*.64)));
  let blink=1;
  const eyePhase=age%3.73;
  if(eyePhase>3.56)blink=.17+.83*Math.abs((eyePhase-3.645)/.085);
  const eyeScale=[1,0,0,0,0,blink,0,0,0,0,1,0,0,0,0,1];
  set('joEyes',chain(head,translation(0,.214,0),eyeScale));
  for(const side of [-1,1]){
    const suffix=side<0?'L':'R';
    set('joBrow'+suffix,chain(head,translation(0,.268+shrug*(side>0?.033:.008)+happy*.014,0),roll(side*(.073*wave+.16*shrug))));
    const shoulder=point(torso,[side*.244,1.163+.058*shrug,0]);
    const restingPalm=point(torso,[side*.292,.694,.09]);
    let palm=restingPalm,handYaw=bodyYaw,handPitch=.78,handRoll=0;
    if(side>0){
      const greetPalm=point(torso,[.316+.078*greet,1.63+.021*Math.cos(age*8.6),.149]);
      palm=mix(palm,greetPalm,wave);
      handPitch=lerp(.78,-1.0,wave);handRoll=wave*greet*.52;
      const horizontal=rotation(bodyYaw,Math.PI,reach);
      handYaw=horizontal;handPitch=lerp(handPitch,-.025,reach);handRoll*=1-reach;
      const offset=point(chain(yaw(handYaw),pitch(handPitch),roll(handRoll)),contactOffset);
      const hit=[JO.button[0],JO.button[1],JO.button[2]-depth*.015];
      palm=mix(palm,sub(hit,offset),reach);
      if(cup){
        const grip=point(yaw(bodyYaw),[smoker?.028:.077,-.026,-.036]);
        palm=mix(palm,add(cupPoint,grip),cup);
        handPitch=lerp(handPitch,-.21-sip*.57,cup);
        handYaw-=cup*.71;
      }
    }
    if(shrug){
      palm=mix(palm,point(torso,[side*.450,1.077,.167]),shrug);
      handRoll+=side*shrug*.86;
    }
    const elbow=elbowAt(shoulder,palm,unit(sub(point(torso,[side*.65,.58,-.06]),shoulder)));
    set('joUpper'+suffix,bone(shoulder,elbow));set('joFore'+suffix,bone(elbow,palm));
    set('joHand'+suffix,chain(translation(...palm),yaw(handYaw),pitch(handPitch),roll(handRoll)));
  }
  return point(head,[0,.64,0]);
}

// Only the gesture clock is owned here. The electrical controller owns every
// command, interlock, 24 V measurement and pallet position.
export function createJoEncounter({onPress,onLine,onPhase}={}){
  let age=0,time=0,phase='greeting',pressed=false,reply=null,outcome='',said=false,
    reactionTime=0,trackedYaw=.06,trackedPitch=0,startWave=0;
  let pose={age:0,wave:.4,phase:'greeting',buttonDepth:0,depth:0};
  function change(next){if(phase!==next){phase=next;onPhase?.(next);}}
  function line(text,kind){said=true;outcome=kind;onLine?.(text,kind);}
  function start(){
    if(phase==='acting'&&!said)return false;
    startWave=pose.wave||0;time=0;pressed=false;reply=null;outcome='';said=false;reactionTime=0;
    change('acting');return true;
  }
  function tick(dt,{camera={},machine={},stage}={}){
    dt=clamp(Number(dt)||0,0,.25);age+=dt;
    const px=camera.x??camera.position?.[0]??camera[0]??JO.position[0],
      py=camera.y??camera.position?.[1]??camera[1]??1.62,
      pz=camera.z??camera.position?.[2]??camera[2]??4.9;
    const dx=px-JO.position[0],dz=pz-JO.position[2],distance=Math.hypot(dx,dz);
    trackedYaw=rotation(trackedYaw,Math.atan2(dx,dz),1-Math.exp(-dt*5.2));
    trackedPitch=lerp(trackedPitch,clamp(Math.atan2(py-JO.head[1],distance||.01),-.36,.36),1-Math.exp(-dt*4));
    let turn=0,reach=0,wave=0,watch=0,shrug=0,happy=0,depth=0;
    if(phase==='greeting'){
      const period=(age+.45)%9.8;
      wave=smooth(.03,.46,period)*(1-smooth(2.85,3.55,period)); 
    }else if(phase==='acting'){
      time+=dt;
      wave=startWave*(1-smooth(0,.53,time));
      turn=smooth(.02,.85,time);reach=smooth(.35,1.32,time)*(1-smooth(1.72,2.39,time));
      depth=smooth(1.32,1.42,time)*(1-smooth(1.64,1.72,time));
      if(!pressed&&time>=1.42){
        // A dropped frame must still draw (and actuate) one fully depressed
        // frame. The hand and cap are updated from this exact same depth.
        reach=1;depth=1;pressed=true;
        reply=onPress?.()??{ok:false,message:'Le pupitre attend une autorisation.'};
      }
      watch=smooth(1.54,2.36,time);
      if(!outcome&&pressed){
        if(!reply.ok)outcome='blocked';
        else if((stage==='reussi'||stage==='essai')&&machine.underSensor&&!machine.conveyor)outcome='success';
        else if(stage==='diagnostic'&&!machine.conveyor&&machine.commandedConveyor==='feed')outcome='fault';
        else if(stage==='repare'&&!machine.conveyor&&time>2.65)outcome='blocked';
      }
      if(outcome&&time>2.64)reactionTime+=dt;
      if(outcome){
        const back=smooth(.33,1.05,reactionTime);
        watch*=1-back;turn*=1-.88*back;
        if(outcome==='fault')shrug=smooth(.50,.96,reactionTime)*(1-smooth(1.60,2.41,reactionTime));
        if(outcome==='success')happy=smooth(.42,1,reactionTime)*(1-smooth(2.05,2.8,reactionTime));
        if(!said&&reactionTime>=1.02)line(outcome==='success'?successLine:outcome==='fault'?blockedLine:
          (reply?.ok===false?reply.message:'L’essai s’est interrompu. Je te laisse vérifier le pupitre.'),outcome);
        if(reactionTime>=2.85)change('idle');
      }
    }
    // position=0 is under the magazine; positive values move towards the infeed.
    const lookPalette=Math.atan2(lerp(-.78,1.7,clamp(machine.position??1))-JO.position[0],-JO.position[2]);
    pose={age,phase,turn,reach,wave,watch,shrug,happy,depth,buttonDepth:depth,playerYaw:trackedYaw,playerPitch:trackedPitch,lookPalette};
    return pose;
  }
  return {start,tick,get pose(){return pose;},get busy(){return phase==='acting';},
    skip(){if(said&&phase==='acting')change('idle');},
    reset(){age=0;pressed=false;said=false;change('greeting');},
  };
}

export function mountJoBubble(host,{onSkip,speaker='Jo'}={}){
  const doc=host.ownerDocument,bubble=doc.createElement('button');
  bubble.type='button';bubble.className='fps-jo-bubble';bubble.hidden=true;
  const who=doc.createElement('small');who.textContent=speaker;
  const text=doc.createElement('span'),cue=doc.createElement('i');
  cue.textContent='›';cue.setAttribute('aria-hidden','true');
  bubble.append(who,text,cue);bubble.setAttribute('aria-live','polite');
  host.append(bubble);
  let visible=false,width=210,height=70,last=null,elapsed=0;
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{
    for(const entry of entries){
      if(entry.target!==bubble)continue;
      const box=entry.borderBoxSize?.[0];
      width=box?.inlineSize||bubble.offsetWidth||width;height=box?.blockSize||bubble.offsetHeight||height;
    }
    if(visible)place(last);
  });
  resize?.observe(bubble);
  function place(p){
    last=p;if(!visible)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const x=p?.x??p?.[0],y=p?.y??p?.[1],front=p!=null&&p.visible!==false&&(p.depth??p?.[2]??1)>0;
    const near=front&&x>=0&&x<=w&&y>=0&&y<h*.91;
    const pad=w<520?12:20;
    const left=near?clamp(x-width*.46,pad,Math.max(pad,w-width-pad)):pad;
    const top=near?clamp(y-height-18,pad,Math.max(pad,h-height-pad)):Math.min(h*.18,82);
    bubble.classList.toggle('fps-jo-away',!near);
    bubble.style.left=Math.round(left)+'px';bubble.style.top=Math.round(top)+'px';
    bubble.style.setProperty('--fps-jo-tail',Math.round(clamp((x||0)-left,18,width-18))+'px');
  }
  function skip(){visible=false;bubble.hidden=true;bubble.classList.remove('fps-jo-pop');}
  bubble.onclick=()=>{skip();onSkip?.();};
  function say(message,kind='fault',name=speaker){
    who.textContent=name;
    if(!message){skip();return;}
    text.textContent=message;
    bubble.setAttribute('aria-label',name+' · '+message+' · Passer la réplique');
    bubble.dataset.tone=kind;bubble.classList.remove('fps-jo-pop');bubble.hidden=false;
    visible=true;elapsed=0;
    width=bubble.offsetWidth||width;height=bubble.offsetHeight||height;
    place(last);bubble.classList.add('fps-jo-pop');
  }
  return {say,position:place,skip,get visible(){return visible;},
    tick(dt){if(visible){elapsed+=dt;if(elapsed>11)skip();}},
    destroy(){resize?.disconnect();bubble.remove();}
  };
}
