import {floorSlots} from './hs-delivery.js';

export function pallet({box},large=false){
  const w=large?1.2:.592,n=large?8:4;
  for(let i=0;i<n;i++)box((i-(n-1)*.5)*w/n,.056,0,w/n-.013,.028,.797,i%2?'d39755':'d9ab70');
  for(const d of [-1,0,1]){
    box(d*(w/2-.055),-.055,0,.105,.03,.792,'ae754a');
    for(const v of [-1,0,1])box(d*(w/2-.055),0,v*.327,.095,.089,.123,'b47a3e');
  }
  if(!large){
    box(.239,0,.391,.078,.051,.003,'e8d7af');
    for(let i=0;i<5;i++)box(.213+.012*i,0,.394,.004,.032,.002,'54392f');
    for(const d of [-1,1])for(const v of [-1,1])box(.214*d,.0701,.332*v,.015,.001,.015,'71665a');
  }
}

export function buildLoad(g){
  for(let i=0;i<floorSlots*2;i++){g.group('loosePallet'+i);pallet(g);}
  const cameraPart=id=>Object.assign(g.group(id),{viewModel:true,castsShadow:false,visible:false});
  for(let i=0;i<2;i++){cameraPart('heldPallet'+i);pallet(g);}
  cameraPart('loadSleeves');
  for(const side of [-1,1]){
    const tube=(a,b,r,c)=>g.cyl([side*a[0],a[1],a[2]],[side*b[0],b[1],b[2]],r,c,9);
    tube([.33,-.073,.245],[.5,-.4,.57],.082,'134760');
    tube([.345,-.106,.277],[.373,-.145,.322],.084,'d79425');
    tube([.307,-.045,.179],[.339,-.094,.268],.065,'263643');
    tube([.327,-.035,.188],[.32,.014,.093],.044,'354958');
    tube([.335,.012,.162],[.302,.067,.109],.023,'445970');
    tube([.302,.067,.109],[.262,.076,.085],.021,'243340');
    for(let j=0;j<4;j++){
      const z=.062+j*.033;
      tube([.324,-.022,z],[.294,-.067,z],.016,'263643');
      tube([.294,-.067,z],[.25,-.084,z],.015,'142431');
    }
  }
}

const poseMatrix=(x,y,z,scale=1,yaw=0)=>{
  const c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale;
  return [c,0,-s,0,0,scale,0,0,s,0,c,0,x,y,z,1];
};
export function animateLoad(parts,s,frame,pose,world,cam){
  const l=s.line,held=l.hands.length,state=parts.loadSleeves;
  const piles=l.floor.filter(p=>p.zone===s.zone);
  const stamp=piles.map(p=>p.ids.join('|')+'@'+p.x+','+p.z).join(' ');
  if(stamp!==state.stamp||state.held!==held){
    state.stamp=stamp;
    for(let j=world.targets.length-1;j>=0;j--)if(world.targets[j].loadPile)world.targets.splice(j,1);
    let i=0;
    for(const p of piles){
      world.targets.push({id:'floorLoad/'+p.ids[0],loadPile:true,p:[p.x,.14*p.ids.length,p.z],r:.37,range:2.55,
        label:held===2?'En mains · 2/2':'Reprendre une palette · '+p.ids.length+' au sol'});
      p.ids.forEach((id,j)=>{
        const mesh=parts['loosePallet'+i++];
        mesh.visible=true;mesh.matrix=poseMatrix(p.x,.075+j*.14,p.z,1,p.yaw);
      });
    }
    while(i<floorSlots*2)parts['loosePallet'+i++].visible=false;
  }
  if(state.held!==held)state.since=frame.t;
  state.held=held;
  const distance=state.eye?Math.min(.2,Math.hypot(pose.x-state.eye.x,pose.z-state.eye.z)):0;
  state.eye={x:pose.x,z:pose.z};state.stride=(state.stride||0)+distance*5;
  const t=frame.reduced?1:Math.min(1,(frame.t-state.since)/.38);
  const sway=frame.reduced?0:Math.min(1,distance*24)*Math.sin(state.stride)*.014;
  const portrait=cam?.w<cam?.h;
  const size=portrait?.49:.84;
  const y=(portrait?-.34:-.321)+sway-(1-t)**2*.17;
  state.visible=!!held;
  state.matrix=poseMatrix(sway,y,-.77,size);
  for(let i=0;i<2;i++){
    const mesh=parts['heldPallet'+i];mesh.visible=i<held;
    mesh.matrix=poseMatrix(sway,y+i*size*.14,-.77,size);
  }
}
