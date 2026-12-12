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
const rigs=new WeakMap();
export function animateActors(parts,frame={},actors=[]){
  let byId=rigs.get(parts);
  if(!byId){
    byId={};
    for(const [name,part] of parts instanceof Map?parts:Object.entries(parts)){
      if(!name.startsWith('hs:'))continue;
      const [,id,piece]=name.split(':');
      if(Object.hasOwn(cast,id))(byId[id]??={})[piece]=part;
    }
    rigs.set(parts,byId);
  }
  for(const [id,rig] of Object.entries(byId)){
    const actor=actors.find(a=>a.id===id);
    for(const part of Object.values(rig))part.visible=false;
    if(actor)animate(rig,actor,frame);
  }
}

function animate(rig,a,frame){
  function set(name,m){
    const part=rig[name];
    if(part){part.visible=true;part.matrix=m;}
  }
  const {id,x=0,z=0,yaw:angle=0,gesture='idle',handTarget,lookTarget}=a;
  const {height:h,tempo}=cast[id],jo=id==='jo',syl=id==='sylvie',boss=id==='bernard',shop=id==='momo',dede=id==='dede';
  const t=frame.t||0,reduced=frame.reduced||a.reduced,clock=reduced?0:t*tempo;
  const walk=reduced?0:clamp(a.walk||0),talk=clamp(a.talk||0),speed=clock*8;
  const p=clamp(a.progress??1),k=p*p*(3-2*p),weight=name=>gesture===name?k:0;
  const reach=weight('point')+weight('press')+weight('staple')+weight('offer')+weight('stamp');
  const shrug=weight('shrug'),wave=weight('wave'),sip=weight('sip'),check=weight('check');
  const phone=Number(syl&&(a.receiver??(gesture==='phone'))),tie=weight('tie');
  const coffee=jo&&(a.coffee??['sip','staple','check'].includes(gesture));
  const breath=sin(clock*2.7),bob=walk*Math.abs(sin(speed))*.036;
  const base=chain(move(x,a.y||0,z),yaw(angle),scale(h));
  function local([u,v,w]){
    return [((u-x)*cos(angle)-(w-z)*sin(angle))/h,(v-(a.y||0))/h,((w-z)*cos(angle)+(u-x)*sin(angle))/h];
  }
  const target=handTarget&&local(handTarget);
  const torso=chain(move(0,.71+bob,0),pitch(.11*reach+.013*breath+.055*walk+.053*weight('inspect')),
    roll(.02*walk*sin(speed)-.036*shrug-.041*phone),move(0,-.71,0));
  const body=chain(base,torso);
  set('Body',body);set('Patch',body);
  if(boss)set('Tie',chain(body,move(0,1.203+tie*.02,.152),roll(-.066+tie*.08+.076*walk*sin(speed))));
  const gaze=lookTarget?local(lookTarget):target;
  const look=gaze?clamp(Math.atan2(gaze[0],gaze[2]),-1.11,1.11):.064*sin(clock*1.6)+.58*weight('glance');
  const tilt=gaze?clamp(Math.atan2(1.51-gaze[1],hypot(gaze[0],gaze[2])),-.38,.49):.32*check+.26*weight('inspect');
  const nod=weight('nod')*(.13+.075*cos(speed))+.025*talk;
  const head=chain(body,move(0,1.31+shrug*.024+breath*.004,0),yaw(look*.89),
    pitch(tilt+nod-.135*sip-.047*wave-(boss?.054:0)),roll(-.13*shrug-.158*phone+.083*wave+.043*weight('glance')));
  set('Head',head);set('Helmet',head);
  const blink=reduced?1:clamp(Math.abs((clock+tempo*2)%3.82-3.68)*12,.08,1);
  const eyes=chain(head,move(0,.211-.004*tilt,0),scale(1,blink,1));
  set('Eyes',eyes);
  if(!jo)set('Pupils',chain(eyes,move(.011*look,-.009*tilt,0)));
  const mouth=talk*(dede?.66:shop?1.13:1);
  if(mouth>.01)set('Jaw',chain(head,move(0,.096-.014*mouth,.178),scale(.75+.25*mouth,mouth,.7)));
  set('Mouth',chain(head,move(0,-.032*mouth,.003),roll(shop?.028*talk:0)));
  const cup=[.176-.16*sip,1.021+.314*sip+bob,.34-.083*sip];
  if(coffee){
    set('Cup',chain(base,move(...cup),pitch(-sip*.56)));
    if(!reduced&&sip<.3)for(let i=0;i<3;i++){
      const u=(t*.78+i/3)%1;
      set('Steam'+i,chain(base,move(cup[0]+sin(7*u)*.027,cup[1]+.093+u*.181,cup[2]),
        scale(.008+.009*u,.018*sin(Math.PI*u)+.001,.008)));
    }
  }
  if(phone)set('Receiver',chain(body,move(.238,1.399,.073),roll(.165),pitch(-.46)));
  for(const side of [-1,1]){
    const lead=side===-1,suffix=lead?'L':'R';
    const brow=.269+(lead?.008:.026)*shrug+talk*(shop?.029:syl?.016:.01)+(lead?.018:0)*weight('glance');
    set('Brow'+suffix,chain(head,move(0,brow,0),roll(side*(.086*wave+.106*shrug+(dede?.089:-.015)))));
    const step=side*walk*sin(speed),lift=Math.max(0,side*cos(speed))*walk;
    set('Leg'+suffix,chain(base,move(side*.125,.079*lift,.025*side+.157*step),yaw(side*.069),pitch(-.16*step)));
    const shoulder=at(torso,side*(boss?.273:syl?.219:.246),1.165+.058*shrug+(!lead?.047*phone:0),0);
    const emphasis=walk?0:talk*.035;
    let wrist=at(torso,side*(syl?.272:.307),.682+Math.abs(step)*.066+emphasis,.087-.193*step+emphasis);
    let bend=.91,turn=0,twist=0,piece='Hand'+suffix;
    function reachTo(pos,amount,b=.03,r=0,w=0){
      wrist=mix(wrist,pos,amount);
      bend+=(b-bend)*amount;turn+=(r-turn)*amount;twist+=(w-twist)*amount;
    }
    if(shrug)reachTo([side*.461,1.109,.199],shrug,-.28,-side*.41,side*1.3);
    if(gesture==='hide'){
      reachTo([side*.116,.814,-.274],k,.42,-side*1.17);
    }else if(gesture==='carry'){
      const center=target||[0,1.02,.44];
      reachTo(plus(center,[side*.29,-.042,-.067]),k,-.11,-side*.15,side*1.34);
    }else if(!lead&&coffee){
      reachTo(plus(cup,[.074,-.021,-.044]),1,-.16-sip*.42,-.75);
    }else if(lead&&wave){
      reachTo([-.403+.087*sin(speed),1.54+.022*cos(speed),.21],wave,0,0,.4*sin(speed));
      piece='Palm';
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
