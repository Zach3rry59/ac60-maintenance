import {packet,openPacket,deliveredAt,truckGoneAt,inboundTruck} from './hs-delivery.js';
import {joAway} from './hs-actors-availability.js';

export const entrance=[6.23,.76],rack=[2.63,-1.82],feed=[-3.35,-1.85];
const stand=[-2.85,-.87,0],store=[rack[0],rack[1]+.65,Math.PI];
const pick=[entrance[0]-.67,entrance[1],Math.PI/2],supply=[feed[0],feed[1]+.65,Math.PI];
const destination={inbound:pick,open:pick,stock:store,collect:store,feed:supply,return:stand};
const limited=(v,max)=>Math.min(max,Math.max(-max,v));
const travelSpeed=1.58;
function point(p,[x,z,yaw],dt,loaded){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  const target=d<.09?yaw:Math.atan2(dx,dz),da=target-p.yaw;
  const turn=Math.atan2(Math.sin(da),Math.cos(da));
  p.yaw+=limited(turn,dt*4.8);
  p.walk=0;
  if(d<.09)return Math.abs(turn)<.09;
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
  const actor={id:'jo',x,y:0,z,yaw,walk:p.walk,busy:!!goal||!!l.joLoad.length};
  if(l.joLoad.length||p.hold>0&&['inbound','collect'].includes(goal)){
    actor.gesture='carry';
    actor.progress=l.joLoad.length?1:Math.min(1,p.hold/.46);
    const offset=.63,height=.99+.07*(l.joLoad.length>1);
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
  if(joAway(s)||l.jo>0&&l.jo<6.12)return;
  const parcel=packet(l);
  const forgotten=recoverable(s);
  if(s.facts.beerId&&!l.joLoad.length){
    if(l.porter)Object.assign(l.porter,{goal:null,walk:0,hold:0,path:[]});
    return;
  }
  if(!l.porter&&!parcel&&!forgotten&&!l.joLoad.length&&(!l.running||!l.stock.length||l.stage!=='production'))return;
  const p=l.porter??={x:stand[0],z:stand[1],yaw:0,walk:0,goal:null,hold:0};
  const staged=l.load.length+Number(!!l.inB);
  const canFeed=l.running&&l.stage==='production'&&!l.inA&&!l.inlet&&!l.buffer&&staged<(l.halfStop?1:2);
  const choose=()=>{
    if(l.joLoad.length)return route(p,l.joFeed&&!l.inlet?'feed':'stock');
    if(parcel)return route(p,parcel.open?'inbound':'open');
    if(canFeed&&l.stock.length&&!l.skew)return route(p,'collect');
    if(forgotten)return retrieve(p,forgotten);
    if(!l.incident)return route(p,'return');
    p.goal=null;p.walk=0;p.hold=0;
  };
  if(!p.goal)choose();
  if(!p.goal)return;
  if(p.goal==='recover'&&p.recover!==forgotten?.ids[0]){
    p.goal='surprised';p.hold=0;p.walk=0;p.path=[];
  }else if((p.goal==='inbound'||p.goal==='open')&&!parcel){
    p.goal='surprised';p.hold=0;p.walk=0;p.path=[];
    if(l.hands.length)l.shared=s.day;
  }else if(p.goal==='collect'&&(!canFeed||!l.stock.length)){
    p.goal=null;p.walk=0;p.hold=0;
    return;
  }
  if(p.path.length){
    if(point(p,p.path[0],dt,l.joLoad.length))p.path.shift();
    return;
  }
  p.walk=0;p.hold+=dt;
  const wait={recover:1.05,open:1.55,inbound:1.06,stock:.68,done:1.8,surprised:1.12,collect:.56,feed:.74,return:0};
  if(p.hold<wait[p.goal])return;
  switch(p.goal){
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
        l.running=false;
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
        l.joLoad.push(l.stock.shift());l.joFeed=true;
        route(p,'feed');
      }else p.goal=null;
      break;
    case 'feed':
      if(l.inlet||l.inA){route(p,'stock');break;}
      l.inlet=l.joLoad.shift();l.joFeed=false;l.trip=0;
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
