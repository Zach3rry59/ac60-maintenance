import {cast} from './hs-actors-models.js';
export {buildActors} from './hs-actors-models.js';
export {createVoices} from './hs-actors-voices.js';

const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
const {sin,cos,hypot}=Math;
const plus=(a,b)=>a.map((v,i)=>v+b[i]),minus=(a,b)=>a.map((v,i)=>v-b[i]);
const times=(a,k)=>a.map(v=>v*k),mix=(a,b,k)=>a.map((v,i)=>v+k*(b[i]-v));
const unit=a=>times(a,1/(hypot(...a)||1));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const move=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const yaw=a=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,0,0,0,1];
const pitch=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1];
const roll=a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1];
const scale=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
function multiply(a,b){
  const m=new Float32Array(16);
  for(let i=0;i<16;i+=4)for(let j=0;j<4;j++)m[i+j]=
    a[j]*b[i]+a[j+4]*b[i+1]+a[j+8]*b[i+2]+a[j+12]*b[i+3];
  return m;
}
const chain=(...matrices)=>matrices.reduce(multiply);
const at=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
function bone(a,b){
  const d=minus(b,a),axis=unit(d);
  const x=unit(cross(axis,Math.abs(axis[2])>.94?[1,0,0]:[0,0,1]));
  return [...x,0,...d,0,...cross(x,axis),0,...a,1];
}
function elbow(a,b,side){
  const d=minus(b,a),axis=unit(d),pole=[side*.72,-1,-.38];
  const normal=unit(minus(pole,times(axis,dot(pole,axis))));
  return plus(mix(a,b,.5),times(normal,Math.sqrt(Math.max(.001,.322**2-dot(d,d)/4))));
}

// Only animate groups owned by this rig. Missing actors leave no floating props.
// The caller owns contact time and all world objects, including carried stock.
const rigs=new WeakMap(),gaits=new WeakMap();
// The stance half of each stride retracts by exactly the distance travelled.
// Standing still settles both soles even if a stale "walk" flag is present.
function gait(rig,a,h,dt){
  const {x=0,z=0}=a,carrying=a.gesture==='carry',length=(carrying?.36:.49)*h;
  const g=gaits.get(rig)??{x,z,phase:0},distance=hypot(g.x-x,g.z-z);
  const walk=distance>.0001&&distance<1.6;
  if(walk)g.phase=(g.phase+distance/(length*2))%1;
  let angle=a.yaw||0;
  if(a.facePlayer||g.turn!==undefined){
    if(walk||a.busy||carrying||a.handTarget||a.alarm)delete g.turn;
    else{
      const from=g.turn??angle;
      const toward=a.facePlayer?Math.atan2(a.lookTarget[0]-x,a.lookTarget[2]-z):angle;
      const delta=Math.atan2(sin(toward-from),cos(toward-from)),limit=dt*5.7;
      angle=from+clamp(delta,-limit,limit);
      if(a.facePlayer||Math.abs(delta)>limit)g.turn=angle;
      else delete g.turn;
    }
  }
  g.x=x;g.z=z;gaits.set(rig,g);
  function foot(side){
    const u=((g.phase+(side<0?.5:0))%1)*2,swing=u>1;
    const arc=swing?sin(Math.PI*(u-1)):0;
    const offset=swing?-.5*cos((u-1)*Math.PI):.5-u;
    return walk?{stride:length*offset/h,
      lift:(carrying?.071:.104)*arc,rock:arc*(u-1.6)}:{stride:0,lift:0,rock:0};
  }
  return {walk,foot,angle,phase:g.phase*Math.PI*2};
}
function inView(cam,a){
  if(!cam||a.distance<3)return true;
  const [x,y,z]=cam.local([a.x,.95,a.z]);
  // A sphere covers the outstretched arms, hat, and the step on either side.
  const r=1.38;
  return z>=-r&&Math.abs(x*cam.fx)<=z+r*hypot(1,cam.fx)&&Math.abs(y*cam.fy)<=z+r*hypot(1,cam.fy);
}
export function animateActors(parts,frame={},actors=[],cam){
  let byId=rigs.get(parts);
  if(!byId){
    byId={};
    for(const [name,part] of parts instanceof Map?parts:Object.entries(parts)){
      if(!name.startsWith('hs:'))continue;
      const [,id,piece]=name.split(':');
      if(Object.hasOwn(cast,id)||id.startsWith('resident'))(byId[id]??={})[piece]=part;
    }
    rigs.set(parts,byId);
  }
  for(const [id,rig] of Object.entries(byId)){
    const actor=actors.find(a=>a.id===id);
    for(const part of Object.values(rig))part.visible=false;
    if(actor&&inView(cam,actor))animate(rig,actor,frame,cam);
  }
}

function animate(rig,a,frame,cam){
  const distant=!!(cam&&rig.FarBody&&a.distance>(frame.low?6:8)&&!a.talk);
  function set(name,m){
    const part=(distant&&rig['Far'+name])||rig[name];
    if(part){part.visible=true;part.matrix=m;}
  }
  const {id,x=0,z=0,gesture='idle',handTarget,lookTarget}=a;
  const {height:h,tempo}=cast[id]??a.profile,jo=id==='jo',syl=id==='sylvie',boss=id==='bernard',shop=id==='momo',dede=id==='dede';
  const t=frame.t||0,reduced=frame.reduced||a.reduced,clock=reduced?0:t*tempo;
  const {walk,foot,phase,angle}=gait(rig,a,h,frame.dt??1/60),talk=clamp(a.talk||0),speed=clock*8;
  const p=clamp(a.progress??1),k=p*p*(3-2*p),weight=name=>gesture===name?k:0;
  const reach=weight('point')+weight('press')+weight('unplug')+weight('staple')+weight('offer')+weight('stamp')+weight('stub')+weight('empty');
  const shrug=weight('shrug'),wave=weight('wave'),sip=weight('sip'),check=weight('check');
  const phone=Number(syl&&(a.receiver??(gesture==='phone'))),tie=weight('tie');
  const carrying=gesture==='carry',beer=jo&&a.beer&&!carrying,smoke=jo&&a.smoke&&!carrying;
  const coffee=!carrying&&!beer&&!smoke&&(a.coffee??(jo&&gesture==='sip'));
  const breath=sin(clock*2.7),bob=walk&&!reduced?Math.abs(sin(phase))*(carrying?.012:.024):0;
  const base=chain(move(x,a.y||0,z),yaw(angle),scale(h));
  function local([u,v,w]){
    return [((u-x)*cos(angle)-(w-z)*sin(angle))/h,(v-(a.y||0))/h,((w-z)*cos(angle)+(u-x)*sin(angle))/h];
  }
  const target=handTarget&&local(handTarget);
  const shift=walk&&!reduced?.031*sin(phase):0;
  const torso=chain(move(shift,.71+bob,0),pitch(.11*reach+.013*breath+.055*walk+.09*carrying+.105*weight('inspect')),
    roll(.63*shift-.036*shrug-.041*phone+.15*weight('lean')),move(0,-.71,0));
  const body=chain(base,torso);
  set('Body',body);
  if(!distant&&jo)set('Patch',body);
  if(!distant&&boss)set('Tie',chain(body,move(0,1.203+tie*.02,.152),roll(-.066+tie*.08+shift*2.2)));
  const gaze=lookTarget?local(lookTarget):target;
  const look=gaze?clamp(Math.atan2(gaze[0],gaze[2]),-1.11,1.11):.064*sin(clock*1.6)+.58*weight('glance');
  const tilt=gaze?clamp(Math.atan2(1.51-gaze[1],hypot(gaze[0],gaze[2])),-.38,.49):.32*check+.26*weight('inspect');
  const alert=Number(!!a.alarm);
  const nod=weight('nod')*(.13+.075*cos(speed))+.025*talk+.34*weight('watch')+.21*weight('wash')-.078*alert;
  const head=chain(body,move(0,1.31+shrug*.024+breath*.004,0),yaw(look*.89),
    pitch(tilt+nod-.135*sip-.047*wave-(boss?.054:0)),roll(-.13*shrug-.158*phone+.083*wave+.043*weight('glance')));
  set('Head',head);
  if(!distant&&jo)set('Helmet',head);
  const blinkPhase=(t*tempo+.46*sin(t*tempo*.87)+tempo*2)%3.82;
  const blink=distant?1:clamp(Math.abs(blinkPhase-3.68)*12,.08,1);
  const eyes=chain(head,move(0,.211-.004*tilt,0),scale(1,blink*(alert?1.12:jo?.61+.24*talk+.11*shrug:1),1));
  if(!distant){
    set('Eyes',eyes);
    set('Pupils',chain(eyes,move(.013*look,-.018*tilt,0)));
    set('Cheeks',chain(head,move(0,.007*talk,.005*shrug)));
    if(jo)set('Stubble',chain(head,move(0,-.012*talk,0)));
  }
  const mouth=talk*(dede?.66:shop?1.13:1);
  if(mouth>.01)set('Jaw',chain(head,move(0,.096-.014*mouth,.178),scale(.75+.25*mouth,mouth,.7)));
  if(!distant)set('Mouth',chain(head,move(0,-.032*mouth,.003),roll(shop?.028*talk:0)));
  if(jo&&!reduced&&!carrying&&!a.atControl&&!alert&&!distant){
    const burp=(a.near||a.distance<2.8)&&talk>.09;
    const time=burp?(t%1.14)/1.14:(t%9.42)/1.45;
    if(time<1)for(let i=0;i<3;i++){
      const u=(time+i*.167)%1,r=(burp?.037:.021)*sin(Math.PI*u);
      set('Puff'+i,chain(burp?head:body,move((burp?.07:.206)+.051*sin(8*u+i),burp?.087+.134*u:1.217+.297*u,burp?.202+.21*u:.143),scale(r,r*1.14,r)));
    }
  }
  const grip=[.176-.16*sip,1.021+.314*sip+bob,.34-.083*sip];
  const cup=target?mix(grip,target,gesture==='collect'?1-k:weight('leaveCup')+weight('empty')):grip;
  if(coffee||beer){
    set(beer?'Can':'Cup',chain(base,move(...cup),pitch(-sip*.56),roll(beer?-.17:0)));
    if(jo&&coffee&&!reduced&&sip<.3)for(let i=0;i<3;i++){
      const u=(t*.78+i/3)%1;
      set('Steam'+i,chain(base,move(cup[0]+sin(7*u)*.027,cup[1]+.093+u*.181,cup[2]),
        scale(.008+.009*u,.018*sin(Math.PI*u)+.001,.008)));
    }
  }
  if(phone)set('Receiver',chain(body,move(.238,1.399,.073),roll(.165),pitch(-.46)));
  for(const side of [-1,1]){
    const lead=side===-1,suffix=lead?'L':'R';
    const brow=(alert?.291:jo?.25:.269)+(lead?.008:.026)*shrug+talk*(shop?.029:syl?.016:.01)+(lead?.018:0)*weight('glance');
    if(!distant)set('Brow'+suffix,chain(head,move(0,brow,0),roll(side*(.086*wave+.106*shrug+(dede?.089:-.015)-alert*.148))));
    const {stride,lift,rock}=foot(side),step=stride*4;
    const ankle=[side*(carrying?.153:.125),.139+lift,.012*side+stride];
    const hip=at(torso,side*.125,.657,0);
    const knee=mix(hip,ankle,.5);
    knee[2]+=.032+1.6*lift;
    set('Leg'+suffix,chain(base,move(...ankle),yaw(side*.069),pitch(rock),move(0,-.139,0)));
    set('Shin'+suffix,chain(base,bone(ankle,knee)));
    set('Thigh'+suffix,chain(base,bone(knee,hip)));
    const shoulder=at(torso,side*(boss?.273:syl?.219:.246),1.165+.058*shrug+(!lead?.047*phone:0),0);
    const emphasis=walk?0:talk*.035;
    let wrist=at(torso,side*(syl?.272:.307),.682+Math.abs(step)*.066+emphasis,.087-.193*step+emphasis);
    let bend=.91,turn=0,twist=0,piece='Hand'+suffix;
    function reachTo(pos,amount,b=.03,r=0,w=0){
      wrist=mix(wrist,pos,amount);
      bend+=(b-bend)*amount;turn+=(r-turn)*amount;twist+=(w-twist)*amount;
    }
    if(shrug)reachTo([side*.461,1.109,.199],shrug,-.28,-side*.41,side*1.3);
    if(gesture==='clasp'){
      reachTo([side*.062,.869+(lead?0:.061),.289],k,-.11,-side*.98,side*.52);
    }else if(gesture==='hide'){
      reachTo([side*.116,.814,-.274],k,.42,-side*1.17);
    }else if(gesture==='carry'){
      const center=target||[0,1.02,.44];
      reachTo(plus(center,[side*.29,-.042,-.067]),k,-.11,-side*.15,side*1.34);
    }else if(!lead&&(coffee||beer)){
      reachTo(plus(cup,[.074,-.021,-.044]),1,-.16-sip*.42,-.75);
    }else if(!lead&&smoke){
      reachTo(mix([.289,1.004,.296],[.116,1.383,.232],sip),1,-.81,-.74);
      if(target&&gesture==='stub')reachTo(minus(target,[0,.052,.11]),k,-.36,-.35);
      set('Stub',chain(base,move(...wrist),move(-.057,.032,.011),yaw(-1.28*sip)));
    }else if(!lead&&a.goods){
      reachTo([.169,1.008+bob,.345],1,-.12,-.33,1.21);
      set('Goods',chain(base,move(...wrist),move(-.053,.079,.077)));
    }else if(lead&&a.coin){
      reachTo([-.147,1.075,.508],1,-.09,.21,-1.426);
      set('Coin',chain(base,move(...wrist),move(.009,.051,.081)));
    }else if(gesture==='wash'||gesture==='rub'){
      const wash=gesture==='wash';
      reachTo([side*.055,(wash?.873:1.04)+side*.047*sin(speed*1.69),wash?.425:.314],k,-.34,-side*.41);
    }else if(lead&&gesture==='watch'){
      reachTo([.041,1.128,.311],k,-.9,1.15);
    }else if(!lead&&gesture==='search'){
      reachTo([.212,1.377,.119],k,-.88,-1.24);
    }else if(lead&&gesture==='stop'){
      reachTo([-.282,1.311,.522],k,-.096,0,.19);
      piece='Palm';
    }else if(lead&&wave){
      reachTo([-.403+.087*sin(speed),1.54+.022*cos(speed),.21],wave,0,0,.4*sin(speed));
      piece='Palm';
    }else if(!lead&&gesture==='unplug'&&target){
      reachTo(minus(target,[0,.02,.065]),k,.04,-.15,1.42);
    }else if(lead&&['point','press'].includes(gesture)){
      const point=gesture==='point',spot=target||[-.231,1.22,.582];
      // The top of the extended fingertip or front of the palm is at spot at k=1.
      reachTo(minus(spot,point?[0,.025,.195]:[0,.015,.068]),k,0);
      if(k>.025)piece=point?'Point':'Palm';
    }else if(lead&&(gesture==='staple'||gesture==='check')){
      const spot=target&&gesture==='staple'?minus(target,[0,.056,.175]):[-.25,1.298,.314];
      reachTo(mix(spot,[-.14,1.064,.362],check),gesture==='check'?1:k,0);
      set('Stapler',chain(base,move(...wrist)));
      set('Lid',chain(base,move(...wrist),move(0,.08,0),pitch(-check*1.14)));
    }else if(lead&&gesture==='stamp'&&syl){
      reachTo(plus(target||[-.134,.893,.397],[0,.089,-.067]),k,0);
      set('Stamp',chain(base,move(...wrist),move(0,0,.067)));
    }else if(lead&&gesture==='tie'){
      reachTo(at(torso,0,1.162+.025*k,.214),k,-.641,1.41);
    }else if(lead&&gesture==='offer'){
      reachTo(plus(target||[-.123,1.06,.573],[0,-.039,-.093]),k,-.09,.21,-1.426);
      if(syl&&a.prop==='receiver')set('Receiver',chain(base,move(...wrist),move(.052,.094,.069),roll(1.31)));
      if(syl&&a.prop==='card')set('Card',chain(base,move(...wrist),move(.015,.102,.107),roll(-.16)));
      if(syl&&a.prop==='drink')set('Drink',chain(base,move(...wrist),move(.063,.094,.086)));
      if(boss&&a.prop==='bottle')set('Bottle',chain(base,move(...wrist),move(.059,.026,.09),roll(.132)));
      if(a.prop==='goods')set('Goods',chain(base,move(...wrist),move(.023,.078,.099)));
    }else if(lead&&gesture==='inspect'){
      reachTo(plus(target||[-.104,1.161,.347],[0,-.039,-.065]),k,-.19,.461,-1.39);
    }else if(lead&&phone){
      reachTo([-.219,.997+.012*sin(clock*16),.321],1,.46);
    }
    const joint=elbow(shoulder,wrist,side);
    set('Upper'+suffix,chain(base,bone(shoulder,joint)));
    set('Fore'+suffix,chain(base,bone(joint,wrist)));
    set(piece,chain(base,move(...wrist),yaw(turn),pitch(bend),roll(twist)));
  }
}
