import {stations,beltZ,stockX,stockZ,feedZ,dockX,clamp,mix} from './hs-plant-line.js';
import {porterPose,basePose} from './hs-porter.js';

const ease=v=>clamp(v)**2*(3-2*clamp(v));
const phase=(t,a,b)=>ease((t-a)/(b-a));
export const shelfZ=-4.8,deck=.8,alignX=5.56;
export const shelfY=i=>deck+.352*i;
// The truck is open at its left end. First fill the three deepest stops.
// The lateral movement finishes on the table *outside* the vehicle.
export const truckSlot=i=>[9.55-Math.floor(i/3)*1.269,deck,beltZ+((i%3)-1)*.84];

function shipment(l){
  const t=l.progress,i=l.manifest.length;
  const [end,,lane]=truckSlot(i);
  const x=mix(dockX,alignX,phase(t,.29,.46))+(end-alignX)*phase(t,.61,1);
  const aisle=shelfZ+.87;
  const z=mix(shelfZ,aisle,phase(t,.08,.15))+(beltZ-aisle)*phase(t,.24,.29)
    +(lane-beltZ)*phase(t,.5,.61);
  const y=mix(shelfY(i),deck,phase(t,.15,.24));
  return [x,y,z];
}
export function cargoX(l){
  return l.stage==='loading'?shipment(l)[0]:l.received?truckSlot(Math.max(0,l.manifest.length-1))[0]:dockX;
}

export function cargoPose(l,m){
  const positions=new Map(),assign=(id,x,y,z,yaw=0)=>{if(id)positions.set(id,{x,y,z,yaw});};
  l.stock.forEach((id,i)=>{
    const skew=id===l.skew;
    assign(id,stockX+(skew?.23:0),.92+.14*(l.stock.length-i-1),stockZ+(skew?.21:0),skew?-.41:0);
  });
  if(l.joLoad.length){
    const actor=porterPose(l);
    const [x,y,z]=actor?.handTarget||[stockX,1.04,stockZ];
    l.joLoad.forEach((id,i)=>assign(id,x,y+i*.14,z,(actor?.yaw??0)-Math.PI));
  }
  const mid=(stations.A+stations.B)/2,base=.67,lift=.37;
  const a=m.A,b=m.B;
  const raise=ease(l.raiseA||0),lower=ease(l.lowerA||0),shift=raise+lower;
  // The new arrival pushes the waiting pallets up together. Unstack in
  // reverse, keeping the lowest board on its dogs as the rest settle.
  assign(l.inlet,stations.A,1.04+.228*raise,mix(feedZ,beltZ,ease(l.inletProgress||0)));
  const stack=l.stackA||[];
  const pitch=l.trial?.site==='verrerie'?.404:.14;
  stack.forEach((id,i)=>assign(id,stations.A,1.268+pitch*(stack.length-1-i+shift),beltZ));
  assign(l.inA,mix(stations.A,mid,a.position/1.6),a.carried?base+lift*a.height:1.04+.228*lower,beltZ);
  const fallen=l.fallen||[];
  fallen.forEach((id,index)=>{
    const i=index+Math.max(0,(l.fallLevels?.length||0)-fallen.length);
    const t=clamp(((l.fallTime??1)-i*.026)/.78);
    const y=l.fallLevels?.[i]??1.04+.14*i;
    const ground=.078+.14*Math.floor(i/4);
    const flight=clamp((t-.48)/.42);
    const drop=mix(y,ground,flight*flight)+.052*Math.sin(Math.PI*phase(t,.9,1));
    assign(id,stations.A+((i%2)-.5)*.64*phase(t,.35,.77),drop,
      mix(beltZ,-.98+.843*Math.floor(i%4/2),phase(t,0,.68)),.04*(i%2?1:-1)*t);
  });
  assign(l.buffer,mid,base,beltZ);
  const forkSlot=dockX+(l.units>0?.3:-.3);
  const top=1.04+.21*phase(l.fork,0,.13)-.31*phase(l.fork,.53,.68)
    +.31*phase(l.fork,.68,.76)-.21*phase(l.fork,.91,1);
  const fork=[mix(stations.B,forkSlot,phase(l.fork,.13,.53)-phase(l.fork,.76,1)),top,beltZ];
  if(l.inB){
    if(l.fork)assign(l.inB,...fork);
    else assign(l.inB,mix(stations.B,mid,b.position),b.carried?base+lift*b.height:1.04,beltZ);
  }
  const departing=l.stage==='truck'||l.stage==='gone';
  const truckX=mix(13.5,0,ease(l.dock))+(departing?19*phase(l.progress,.27,1):0);
  const bases=[];
  const place=(pair,x,y,z)=>{
    bases.push([x,y,z]);
    pair.forEach((id,i)=>assign(id,x+(i?.3:-.3),y+.14,z));
  };
  const parked=l.trial?.parked;
  if(parked){
    const t=ease(parked.progress);
    assign(l.trial.id,mix(dockX+(parked.slot?.3:-.3),4.45,t),mix(deck+.14,deck,t),beltZ);
  }
  const carried=basePose(l);
  if(carried)bases.push([carried.x,carried.y,carried.z,carried.yaw]);
  const t=l.baseTransfer||0;
  const level=shelfY(l.output.length);
  const storeY=mix(deck,level,phase(t,0,.38)),storeZ=mix(beltZ,shelfZ,phase(t,.38,.76));
  // Back a half-built load onto its own entry rollers before the first
  // outbound transfer and bring it back when the last load has cleared B.
  if(l.baseB||l.load.length){
    const parked=l.stage==='loading'&&l.output.length?
      (l.manifest.length?1:phase(l.progress,0,.1))-(l.output.length===1?phase(l.progress,.65,.92):0):0;
    place(l.load,mix(dockX,3.60,parked),storeY,mix(storeZ,-2.53,parked));
  }
  let shuttle=[dockX,mix(storeY,deck,phase(t,.76,1)),mix(storeZ,beltZ,phase(t,.76,1))];
  l.output.forEach((pair,i)=>{
    const slot=i+l.manifest.length;
    if(l.stage==='loading'&&!i){
      const [x,y,z]=shipment(l),level=shelfY(slot);
      place(pair,x,y,z);
      const u=l.progress;
      if(u<.08){
        const pickup=phase(u,0,.08);
        shuttle=[dockX,mix(deck,level,pickup),mix(beltZ,shelfZ,pickup)];
      }else{
        const reset=phase(u,.46,.60);
        shuttle=[mix(x,dockX,reset),mix(y,deck,reset),u<.50?z:beltZ];
      }
    }else place(pair,dockX,shelfY(slot),shelfZ);
  });
  l.manifest.forEach((pair,i)=>{
    const [x,y,z]=truckSlot(i);
    place(pair,x+truckX,y,z);
  });
  return {positions,fork,truckX,bases,shuttle,shift};
}
