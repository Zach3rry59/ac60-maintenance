import {fpsDirection} from './ac60-fps-controls.js';
import {currentIssue} from './hs-line-issues.js';
import {serviceFault} from './hs-wiring.js';

// One opportunity every two shifts (deliveries in free play). A saved
// approach, interrupted attempt or successful unplug all spend the same slot.
const delivery=s=>s.mode==='free'?s.line.resupply||0:s.day-1;
const contact=.84;
function clear(s){
  const l=s.line,h=s.safety,a=s.machines?.A?.state,door=s.cabinets?.A;
  return s.zone==='plant'&&s.scene==='walk'&&s.shift==='active'&&s.facts.dressed&&!s.finale&&
    h?.complete&&(s.mode==='free'||!h.loan)&&!h.held&&!h.alert&&!h.notice&&!h.tagged&&!h.valveClosed&&!h.bent&&!h.blown&&
    !s.facts.beerId&&!(s.mentor?.pending&&s.mentor.day===s.day)&&!door?.open&&!door?.progress&&
    l.connected&&!l.connecting&&!l.isolatedA&&l.incident&&l.passed>0&&
    !l.hands.length&&!l.joLoad.length&&!l.joBase&&!l.inlet&&!l.inA&&!l.stackA.length&&!l.fallen.length&&
    !l.plan&&!currentIssue(l)&&!l.jam&&!l.nextJam&&!l.pickup&&!l.skew&&
    a?.power&&a.controlPowered&&!a.estop&&!a.running&&!serviceFault(a);
}

export function prankDue(s,{unplugA,plugPoint,seesA,pose}){
  if(s.canal||s.training&&s.day>=3&&!s.training.verified)return false;
  const slot=delivery(s),last=s.line.sabotage;
  if(!unplugA||!plugPoint||!pose||slot<1||!((s.seed^slot)&1)||last?.delivery===slot)return false;
  if(!clear(s)||!seesA?.())return false;
  // Leave the player's position in front of the cabinet free.
  const x=plugPoint[0]+.39;
  return Math.hypot(pose.x-x,pose.z-plugPoint[2]-.5)>.65&&
    !(pose.x>x-.41&&pose.x<-2.44&&Math.abs(pose.z+.95)<.41);
}

export function startPrank(s,p,{say,checkpoint,plugPoint}){
  const [x,,z]=plugPoint;
  s.line.sabotage={actor:'jo',day:s.day,delivery:delivery(s),phase:'approach',target:plugPoint};
  p.goal='prank';p.hold=p.walk=0;
  p.path=[];
  if(p.x>-2.85){
    p.path.push([p.x,-.4,0],[-2.85,-.4,-Math.PI/2]);
  }
  p.path.push([x+.39,-.96,-Math.PI/2],[x+.39,z+.5,-Math.PI+.34]);
  say('Deux secondes. Je vais voir si ça marche en sans-fil.');
  checkpoint();
}

export function prankPose(l,actor){
  const t=l.porter.hold,point=l.sabotage.target;
  actor.lookTarget=point;
  if(t>0){
    actor.gesture='unplug';
    actor.handTarget=point;
    actor.progress=Math.max(0,Math.min(1,t/.58,1-(t-contact)/.53));
  }
}

// Jo can lose the race to the player. Recheck the actual station before
// contact and use the exact same physical command as a player at the socket.
export function prankStep(s,dt,{pose,unplugA,say,sound,checkpoint},point,leave){
  const l=s.line,p=l.porter,event=l.sabotage;
  if(event.phase==='approach'){
    const [x,y,z]=event.target;
    const v=pose&&[x-pose.x,y-pose.y,z-pose.z],dir=pose&&fpsDirection(pose);
    if(!unplugA||!pose||!clear(s)||event.day!==s.day||event.delivery!==delivery(s)||
      Math.hypot(pose.x-x-.39,pose.z-z-.5)<.46||
      (p.hold+dt>=contact&&v.reduce((n,k,i)=>n+k*dir[i],0)<Math.hypot(...v)*.68)){
      event.phase='interrupted';
      leave();checkpoint();return;
    }
    if(p.path.length){
      if(point(p,p.path[0],dt,false))p.path.shift();
      return;
    }
  }
  p.hold+=dt;
  if(event.phase==='approach'&&p.hold>=contact){
    event.phase='done';event.minute=Math.floor(s.minute);
    if(unplugA()){
      const text='J’ai débranché A. Bon, le sans-fil, c’est pas pour aujourd’hui.';
      s.messages.push({day:s.day,minute:event.minute,from:'Jo',text});
      sound('click');say(text);
    }else event.phase='interrupted';
    checkpoint();
  }
  if(p.hold>=contact+.66)leave();
}
