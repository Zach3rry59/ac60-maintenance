// A route records the remaining waypoints, the current gesture and the time
// spent there. Only crossing a door switches coordinate systems.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const walk=(x,z,props)=>({x,z,...props});
export const wait=(action,seconds,yaw,props)=>({action,seconds,yaw,...props});
export const doorway=(zone,x,z,yaw)=>({zone,x,z,yaw});
export const employee=(id,x,z,yaw=0,zone='plant')=>({id,x,z,yaw,zone,plan:[],elapsed:0,speed:0});
export function assign(actor,task,plan){
  actor.task=task;actor.plan=plan;actor.elapsed=actor.speed=0;
}
function turn(actor,angle,dt){
  if(angle===undefined)return;
  const delta=angle-actor.yaw,short=Math.atan2(Math.sin(delta),Math.cos(delta));
  actor.yaw+=clamp(short,-dt*5.7,dt*5.7);
}
export function step(actor,dt,pace=1.48){
  const next=actor.plan[0];
  if(!next)return;
  if(next.zone){
    Object.assign(actor,next);
  }else if(next.seconds){
    turn(actor,next.yaw,dt);
    actor.elapsed+=dt;
    if(actor.elapsed+1e-8<next.seconds)return;
  }else{
    const dx=next.x-actor.x,dz=next.z-actor.z,angle=Math.atan2(dx,dz);
    const length=Math.hypot(dx,dz);
    turn(actor,angle,dt);
    const stop=actor.plan[1]?.seconds||!actor.plan[1];
    const face=Math.max(.15,Math.cos(angle-actor.yaw));
    actor.speed=Math.min(actor.speed+dt*4,pace,stop?Math.sqrt(9*length):pace);
    const k=length<.001?1:Math.min(1,dt*actor.speed*face/length);
    actor.x+=dx*k;actor.z+=dz*k;
    if(k<1)return;
    if(!stop)return actor.plan.shift();
  }
  actor.elapsed=actor.speed=0;
  return actor.plan.shift();
}
export function poseOf(actor){
  const {id,x,z,yaw,profile,plan,elapsed}=actor;
  const next=plan[0];
  const result={id,x,z,yaw,profile,gesture:'idle'};
  if(!next)return result;
  const {action,seconds,handTarget,lookTarget,gesture,beer,smoke,coffee,coin,goods,prop,receiver}=next;
  const timed=['sip','collect','leaveCup','empty','stub'].includes(action);
  const u=seconds?Math.min(elapsed/seconds,1):1;
  const progress=timed?(action==='sip'?Math.min(1,Math.sin(Math.PI*u)*1.48):u):Math.min(elapsed*3,1);
  return {...result,gesture:gesture||action||'idle',progress,
    handTarget,lookTarget,beer,smoke,coffee,coin,goods,prop,receiver};
}
