import {falling} from './hs-quai.js';
import {behindSolid,walkFps,fpsAim} from './ac60-fps-controls.js';

const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function face(eye,p){
  const [x,y,z]=p;
  return {yaw:Math.atan2(x-eye.x,eye.z-z),pitch:Math.atan2(y-eye.y,Math.hypot(x-eye.x,z-eye.z))};
}
// Find a position from which the actual reticle can hit the actual object.
// Reachability is tested with the same body, obstacles and camera as free walking.
export function approach(world,pose,target){
  const stride=.30,open=[],seen=new Set(),goal=target.p;
  const targetDistance=node=>Math.hypot(goal[0]-node.x,goal[2]-node.z);
  const from={...pose},path=[];
  const front=target.solid==='line4'||/^(?:rack[AB]|inputsB|sensor|sign|hanger|start[AB]|chainA|markerLeft|markerRight|lockA|bowPowerA|bowAirA|purgeA|restraintA|inlet|loading|fallenA|baseRack|cutA|airCutA|plateA|manometer|toolCase|door[AB]|cabinet[AB]|noticeA|socketA|plug[AB])$/.test(target.id);
  // Jo uses the front edge of the rack. Approach the free end from
  // receiving, so his walk across the aisle cannot change the action.
  const cabinet=/^door[AB]$|^cab(inet[AB]|\/)/.test(target.id);
  const loading=target.id==='palletStock'&&from.x>goal[0]+.65;
  let stop=null,limit=Infinity;
  function push(i,j,parent){
    const key=i+','+j;
    if(seen.has(key))return;
    const x=from.x+i*stride,z=from.z+j*stride;
    if(parent){
      const probe={...parent};
      walkFps(probe,x-probe.x,z-probe.z,world);
      if(Math.hypot(x-probe.x,z-probe.z)>.002)return;
    }
    const node={i,j,x,y:from.y,z,parent};
    node.d=targetDistance(node);node.g=parent?parent.g+Math.hypot(parent.x-x,parent.z-z):0;
    node.cost=node.g+node.d*1.12;
    seen.add(key);open.push(node);
  }
  push(0,0,null);
  while(open.length&&seen.size<9000){
    let best=0;
    for(let i=1;i<open.length;i++)if(open[i].cost<open[best].cost)best=i;
    const cur=open[best];open[best]=open.at(-1);open.pop();
    if(cur.cost>limit)break;
    if(cur.d<Math.min(1.65,target.range)&&cur.d>.38&&fpsAim({...cur,...face(cur,goal)},world)===target){
      const clear=loading?cur.x>goal[0]+.85&&cur.z<goal[2]+.02&&cur.z>goal[2]-.42:
        target.q1?cur.x<goal[0]-.82&&Math.abs(cur.z+2.23)<.28:
        target.solid==='energyA'?cur.x>goal[0]+1.02&&Math.abs(cur.z-.75)<.34:
        target.bench?cur.z<3.18&&cur.z>2.58&&Math.abs(cur.x-goal[0])<.2:
        target.id==='cupboard'?cur.z<goal[2]-1.12&&Math.abs(cur.x-goal[0])<.52:
        cabinet?cur.z>-.83&&Math.abs(cur.x-goal[0])<.6:!front||cur.z>goal[2]+.7&&Math.abs(cur.x-goal[0])<.7;
      if(clear){stop=cur;break;}
      // Preserve a reachable side view when the front is occupied.
      if(!stop){stop=cur;limit=cur.cost+3.4;}
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)push(cur.i+i,cur.j+j,cur);
  }
  for(let node=stop;node?.parent;node=node.parent)path.unshift(node);
  if(!path.length&&fpsAim({...from,...face(from,goal)},world)!==target)return null;
  let age=0;
  return dt=>{
    if(target.hidden||(age+=dt)>30)return false;
    let budget=dt*3.4;
    while(path.length&&budget>0){
      const {x,z}=path[0],distance=Math.hypot(x-pose.x,z-pose.z);
      const k=Math.min(1,budget/Math.max(.00001,distance));
      walkFps(pose,(x-pose.x)*k,(z-pose.z)*k,world);
      if(k===1)path.shift();
      budget-=distance;
    }
    const look=path.length>3?[path[3].x,1.52,path[3].z]:target.p;
    const {yaw,pitch}=face(pose,look);
    const turn=diff(yaw-pose.yaw),tilt=pitch-pose.pitch;
    pose.yaw+=clamp(turn,-dt*5.2,dt*5.2);
    pose.pitch+=clamp(tilt,-dt*3,dt*3);
    return path.length>0||Math.abs(turn)+Math.abs(tilt)>.012;
  };
}

export function looseObjects(inv,zone,world){
  const targets=world.targets,ground=[],flight=new Map();
  function sync(){
    for(const t of ground)if(targets.includes(t))targets.splice(targets.indexOf(t),1);
    ground.length=0;
    for(const o of inv.kit.items){
      if(!o.ground||o.ground.zone!==zone||!o.place.startsWith('sol/'))continue;
      const t={id:'lost/'+o.id,item:o,p:[o.ground.x,.1,o.ground.z],label:'Reprendre · '+o.ref,r:.21,range:2.55};
      ground.push(t);targets.push(t);
    }
  }
  function drop(pose,toss){
    const o=inv.at('main');if(!o)return false;
    const probe={...pose},dir=[Math.sin(pose.yaw),-Math.cos(pose.yaw)];
    let dist=0;
    for(let i=0;i<(toss?26:9);i++){
      const before={...probe};
      walkFps(probe,.11*dir[0],.11*dir[1],world);
      if(Math.hypot(before.x-probe.x,before.z-probe.z)<.106)break;
      dist+=.11;
    }
    if(dist<.24||behindSolid([pose.x,pose.y,pose.z],{p:[probe.x,.1,probe.z],r:.1},Math.hypot(dist,pose.y-.1),world))return false;
    if(!inv.drop(probe.x,probe.z,pose.yaw))return false;
    o.ground.zone=zone;
    flight.set(o.id,{x:pose.x+.2*dir[0],z:pose.z+.2*dir[1],elapsed:0,duration:toss?.73:.45,lift:toss?.72:.12});
    sync();return true;
  }
  function step(dt){
    for(const t of ground){
      const f=flight.get(t.item.id);if(!f)continue;
      const k=Math.min(1,(f.elapsed+=dt)/f.duration);
      const {x,z}=t.item.ground;
      t.p=[f.x+(x-f.x)*k,.1+1.12*(1-k*k)+4*f.lift*k*(1-k),f.z+(z-f.z)*k];
      t.hidden=k<1;
      if(k<1)falling.set(t.item,t.p);
      else {falling.delete(t.item);flight.delete(t.item.id);}
    }
  }
  sync();
  return {ground,step,drop,sync};
}
