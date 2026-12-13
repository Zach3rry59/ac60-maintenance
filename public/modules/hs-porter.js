import {packet,openPacket,deliveredAt,truckGoneAt,inboundTruck} from './hs-delivery.js';
import {joAway} from './hs-actors-availability.js';
import {prankDue,startPrank,prankPose,prankStep} from './hs-sabotage.js';

export const entrance=[6.23,.76],rack=[2.63,-1.82],feed=[-3.35,-1.85];
const stand=[-2.85,-.87,0],store=[rack[0],rack[1]+.65,Math.PI];
const pick=[entrance[0]-.67,entrance[1],Math.PI/2],supply=[feed[0],feed[1]+.65,Math.PI];
export const baseRack=[4.88,-1.64],baseDock=[3.35,-3.48];
const basePick=[baseRack[0],baseRack[1]+.65,Math.PI];
const destination={inbound:pick,open:pick,stock:store,collect:store,feed:supply,return:stand,basePick};
const slideTime=3.24;
function ease(v){
  const k=Math.max(0,Math.min(1,v));
  return k*k*(3-2*k);
}
// The magazine brings up a new stack only after the third base has cleared it.
export function reserveCount(l){
  const n=l.baseSerial||0;
  return n&&n%3===0&&(l.joBase||l.manualBase)?0:3-n%3;
}
function takeBase(l){
  l.baseSerial=(l.baseSerial||0)+1;
  return 'socle/'+l.baseSerial;
}
const rackHeight=n=>.8+.14*n;
const stockTop=l=>.92+.14*Math.min(6,Math.max(0,l.stock.length-1));
const baseFree=l=>!l.baseB&&!l.baseTransfer&&!l.joBase&&!l.manualBase;
export function stageBase(s){
  const l=s.line;
  if(!baseFree(l))return 'Une grande palette est déjà en place ou en mouvement.';
  l.manualBase={id:takeBase(l),time:0};
  return 'Grande palette engagée sur les rouleaux de B.';
}
// Jo steps sideways facing the line, lowers the base, then lets the rollers
// handle the final metre. A manual push uses this same path and reservation.
export function basePose(l){
  if(!l.joBase&&!l.manualBase)return null;
  const t=l.manualBase?.time??l.porter.hold;
  const lift=ease(t/.4),step=ease((t-.36)/1.16),release=ease((t-1.52)/.51);
  const x=baseRack[0]+(3.60-baseRack[0])*step+(baseDock[0]-3.60)*ease((t-2.64)/.6);
  const y=rackHeight(reserveCount(l))*(1-lift)+1.15*(lift-release)+.8*release;
  const z=baseRack[1]+(baseDock[1]-baseRack[1])*ease((t-1.7)/(slideTime-1.7));
  return {x,y,z,yaw:0};
}
const limited=(v,max)=>Math.min(max,Math.max(-max,v));
const travelSpeed=1.58;
function point(p,[x,z,yaw],dt,loaded){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  const target=d<.09?yaw:Math.atan2(dx,dz),da=target-p.yaw;
  const turn=Math.atan2(Math.sin(da),Math.cos(da));
  p.yaw+=limited(turn,dt*4.8);
  p.walk=0;
  if(d<.09){
    p.x=x;p.z=z;
    if(Math.abs(turn)>=.09)return false;
    p.yaw=yaw;
    return true;
  }
  if(Math.abs(turn)<.9){
    const step=Math.min(d,dt*(loaded?1.19:travelSpeed));
    p.x+=dx*step/d;p.z+=dz*step/d;p.walk=1;
  }
  return false;
}
function recoverable(s){
  // Jo may pick up a forgotten stack only in the open pedestrian aisle.
  // A fresh drop remains available at its exact pose while the player works.
  return s.line.floor.find(o=>o.zone==='plant'&&o.x>=-5.3&&o.x<=5.2&&o.z>=-.18&&o.z<=2.26&&
    (o.day<s.day||s.minute-o.minute>=8));
}
function retrieve(p,pile){
  const side=pile.x<0?-1:1;
  p.path=[[p.x,.56,0],[pile.x-.59*side,pile.z,side*Math.PI/2]];
  p.goal='recover';p.hold=0;p.recover=pile.ids[0];
}
function route(p,goal){
  // Turn out onto the painted aisle before crossing either pallet stand.
  const [x,z]=destination[goal];
  p.goal=goal;p.hold=0;p.path=[];
  if(Math.abs(p.x-x)>1.3){
    if(p.z<-.5)p.path.push([p.x,-.4,0]);
    if(z<-.5)p.path.push([x,-.4,Math.PI]);
  }
  p.path.push(destination[goal]);
}
export function porterPose(l){
  const p=l.porter;
  if(!p)return null;
  const {x,z,yaw,goal}=p;
  const actor={id:'jo',x,y:0,z,yaw,walk:p.walk,busy:!!goal||!!l.joLoad.length||!!l.joBase};
  if(goal==='prank'){
    prankPose(l,actor);
  }else if(l.joBase||goal==='basePick'&&p.hold>0){
    const base=basePose(l);
    const y=base?.y??rackHeight(reserveCount(l)-1);
    actor.gesture='carry';
    actor.progress=base?1-ease((p.hold-2.09)/.34):ease(p.hold/.46);
    actor.handTarget=[x,y,Math.max(z-.75,base?.z??baseRack[1])];
    if(base)actor.lookTarget=[base.x,y,base.z];
  }else if(l.joLoad.length||p.hold>0&&['inbound','collect'].includes(goal)){
    actor.gesture='carry';
    actor.progress=l.joLoad.length?1:Math.min(1,p.hold/.46);
    const offset=.65;
    let height=.99+.07*(l.joLoad.length>1);
    if(goal==='collect'&&p.hold)height=stockTop(l);
    if(p.pickup){
      const {time,top}=p.pickup;
      height=top+.09*ease(time/.26)+(height-top-.09)*ease((time-.54)/.49);
    }
    if(goal==='feed')height+=.05*ease(p.hold/.68);
    actor.handTarget=[x+Math.sin(yaw)*offset,height,z+Math.cos(yaw)*offset];
  }else if(goal==='open'&&p.hold){
    actor.gesture='press';actor.progress=Math.min(1,p.hold/.4);actor.handTarget=[entrance[0]-.29,1.14,entrance[1]];
  }else if(goal==='done'||goal==='surprised'){
    actor.gesture=goal==='done'?'rub':'inspect';actor.progress=1;
  }
  return actor;
}

function truck(s,dt,{sound,notify,checkpoint}){
  const l=s.line,d=inboundTruck(l);
  if(!d)return;
  const prev=d.t;
  d.t=Math.min(truckGoneAt,d.t+dt);
  if(prev<=0&&d.t>0){sound('truck');notify('Moteur au quai d’entrée. Regarde derrière le stock.');}
  if(d.t>1&&d.t<6&&Math.floor(prev)!==Math.floor(d.t))sound('reverse');
  if(prev<deliveredAt&&d.t>=deliveredAt){
    sound('step');
    s.messages.push({day:d.day,minute:Math.floor(d.minute+deliveredAt/2),from:'Chauffeur',
      text:'Bordereau '+d.id+' · 4 petites palettes · '+(packet(l)!==d?'file d’attente au quai':'quai d’entrée')+'.'});
    checkpoint();
  }
  if(prev<16&&d.t>=16)sound('truck');
}

export function porterStep(s,dt,callbacks){
  const l=s.line,{say,sound,checkpoint}=callbacks;
  truck(s,dt,callbacks);
  if(l.manualBase){
    l.manualBase.time+=dt;
    if(l.manualBase.time>=slideTime){
      l.baseB=l.manualBase.id;l.manualBase=null;sound('step');checkpoint();
    }
  }
  if(joAway(s)||l.jo>0&&l.jo<6.12)return;
  if(l.porter?.goal==='prank'){
    const p=l.porter;
    prankStep(s,dt,callbacks,point,()=>{
      route(p,'return');
      // Retrace the narrow passage along A, clear of the player's sightline.
      if(p.x<-4.2&&p.z<-.96)p.path=[[p.x,-.96,Math.PI/2],stand];
    });
    return;
  }
  const parcel=packet(l);
  const forgotten=recoverable(s);
  if(s.facts.beerId&&!l.joLoad.length&&!l.joBase){
    if(l.porter)Object.assign(l.porter,{goal:null,walk:0,hold:0,path:[]});
    return;
  }
  const staged=Number(!!l.inA)+Number(!!l.buffer)+Number(!!l.inB)+(l.stackA?.length||0);
  const quota=l.halfStop?1:l.lastLot?2-l.load.length:Infinity;
  const canFeed=(l.runA??l.running)&&l.stage==='production'&&!l.inlet&&!l.skew&&staged<quota;
  const needsBase=l.runB&&l.stage==='production'&&baseFree(l);
  const prank=!l.porter?.goal&&!parcel&&!forgotten&&!needsBase&&!inboundTruck(l)&&prankDue(s,callbacks);
  if(!prank&&!l.porter&&!parcel&&!forgotten&&!l.joLoad.length&&!l.joBase&&!needsBase&&!(canFeed&&l.stock.length))return;
  const p=l.porter??={x:stand[0],z:stand[1],yaw:0,walk:0,goal:null,hold:0};
  if(prank)return startPrank(s,p,callbacks);
  const choose=()=>{
    if(l.joLoad.length)return route(p,l.joFeed&&!l.inlet?'feed':'stock');
    if(needsBase)return route(p,'basePick');
    if(canFeed&&l.stock.length)return route(p,'collect');
    if(parcel)return route(p,parcel.open?'inbound':'open');
    if(forgotten)return retrieve(p,forgotten);
    if(!l.incident)return route(p,'return');
    p.goal=null;p.walk=0;p.hold=0;
  };
  if(!p.goal||p.goal==='return'&&(needsBase||canFeed&&l.stock.length))choose();
  if(!p.goal)return;
  if(p.goal==='recover'&&p.recover!==forgotten?.ids[0]){
    p.goal='surprised';p.hold=0;p.walk=0;p.path=[];
  }else if((p.goal==='inbound'||p.goal==='open')&&!parcel){
    p.goal='surprised';p.hold=0;p.walk=0;p.path=[];
    if(l.hands.length)l.shared=s.day;
  }else if((p.goal==='collect'&&(!canFeed||!l.stock.length))||(p.goal==='basePick'&&!needsBase)){
    p.goal=null;p.walk=0;p.hold=0;
    return;
  }
  if(p.pickup){
    // Step back before lowering the pallet to keep it clear of the stack.
    const t=p.pickup.time+=dt;
    p.z=store[1]+(-.4-store[1])*ease((t-.18)/.77);
    p.walk=+(t>.18&&t<.95);
    if(t>=1.03)delete p.pickup;
    return;
  }
  if(p.path.length){
    if(point(p,p.path[0],dt,l.joLoad.length))p.path.shift();
    return;
  }
  p.walk=0;p.hold+=dt;
  if(p.goal==='basePlace'){
    const base=basePose(l);
    p.walk=+(p.hold>.36&&p.hold<1.52);
    p.x=Math.max(3.60,base.x);
    p.z=basePick[1]-.30*ease((p.hold-1.7)/.6);
  }
  const wait={basePick:.56,basePlace:slideTime,recover:1.05,open:1.55,inbound:1.06,stock:.68,done:1.8,surprised:1.12,collect:.56,feed:.74,return:0};
  if(p.hold<wait[p.goal])return;
  switch(p.goal){
    case 'basePick':
      l.joBase=takeBase(l);
      p.goal='basePlace';p.hold=0;sound('step');
      break;
    case 'basePlace':
      l.baseB=l.joBase;l.joBase=null;
      p.goal=null;p.hold=0;sound('step');
      break;
    case 'open':
      if(openPacket(s,parcel))sound('paper');
      route(p,'inbound');break;
    case 'inbound':
      // There is no advance reservation. The first hand at the package
      // actually removes its IDs, so simultaneous grabs cannot duplicate them.
      if(!parcel?.ids.length)break;
      l.joLoad.push(...parcel.ids.splice(0,2));l.joFeed=false;
      if(l.hands.length)l.shared=s.day;
      route(p,'stock');sound('step');break;
    case 'recover':
      l.joLoad.push(...forgotten.ids.splice(0));
      l.floor.splice(l.floor.indexOf(forgotten),1);l.joFeed=false;
      route(p,'stock');sound('step');
      break;
    case 'stock':
      if(l.plan?.kind==='skew'&&!l.joFeed&&!l.skew&&!s.facts.beerId){
        l.skew=l.joLoad.at(-1);
        l.running=l.runA=l.runB=false;
      }
      l.stored??=[];
      for(const id of l.joLoad)if(!l.stored.includes(id))l.stored.push(id);
      l.stock.push(...l.joLoad.splice(0));sound('step');
      if(!l.joFeed)l.trips=(l.trips||0)+1;
      if(s.facts.beerId){p.goal=null;p.hold=0;p.walk=0;}
      else if(parcel)route(p,parcel.open?'inbound':'open');
      else{
        p.goal='done';p.hold=0;p.path=[];
        say('Un travail bien fait.');
      }
      break;
    case 'collect':
      if(l.stock.length){
        p.pickup={time:0,top:stockTop(l)};
        l.joLoad.push(l.stock.shift());l.joFeed=true;
        route(p,'feed');
      }else p.goal=null;
      break;
    case 'feed':
      if(l.inlet){route(p,'stock');break;}
      l.inlet=l.joLoad.shift();l.joFeed=false;l.trip=0;l.inletProgress=0;
      p.goal=null;p.hold=0;sound('step');
      break;
    case 'done':
    case 'surprised':
      choose();break;
    case 'return':
      l.porter=null;break;
  }
  checkpoint();
}
