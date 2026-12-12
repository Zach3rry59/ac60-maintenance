import {layoutRows,cabinetLocations} from './ac60-hardware.js';
import {blendCamera} from './ac60-camera.js';

export const cabinetMount={x:-2.285,y:1.67-(layoutRows('cabinet').length-1)*.103,z:.685,scale:.134};
const mounts={
  cabinet:cabinetMount, pulpit:{x:-2.3,y:1.36,z:.885,scale:.123},
  air:{x:.69,y:1.38,z:1.095,scale:.119}, field:{x:1.65,y:.79,z:1.09,scale:.14},
  kp:{x:1.32,y:1.60,z:1.12,scale:.12}, kh:{x:1.32,y:1.60,z:1.12,scale:.12}
};

export function hardwareLayout(zone,controls,external){
  const mount=mounts[zone]||mounts.field;
  const rows=layoutRows(zone),points=new Map();
  const fitted=zone==='cabinet'?cabinetLocations:new Map(Object.entries(zone==='pulpit'?{
    H1:[-2.51,1.81],H2:[-2.31,1.81],H3:[-2.11,1.81],
    'MOD.2':controls.test,S1:controls.stop,S8:controls.s8,S4:controls.s4,S5:controls.reset,Q1:controls.q1
  }:zone==='field'?{S9:external['up-limit'],S11:external['down-limit'],S6:controls.s6,S7:controls.s7}:zone==='air'?{
    P2:[.20,1.55],'0Z10':[.75,1.55],'0V11':controls.valve,'0V10':[.96,1.55],YV10:[1.18,1.55],D1:[1.40,1.55],
    YV0:external['extend-coil'],'0V0':[.07,.82],YV1:external['retract-coil'],YV7:[.75,.64]
  }:{}));
  for(const [r,row] of rows.entries()){
    for(const [i,id] of row.entries()){
      const p=fitted.get(id);
      const x=p?(p[0]-mount.x)/mount.scale:(i-(row.length-1)/2)*1.13;
      const y=p?(p[1]-mount.y)/mount.scale:((rows.length-1)/2-r)*1.02;
      points.set(id,[x,y,0]);
    }
  }
  const coords=[...points.values()];
  return {rows,positions:points,width:2*Math.max(...coords.map(p=>Math.abs(p[0])))+1.12,
    height:2*Math.max(...coords.map(p=>Math.abs(p[1])))+(zone==='cabinet'?2.29:1.04)};
}

// Keep one detailed mesh per section. Selecting another part only moves the camera.
export function createHardwareCamera(renderer,{eye,draw,leave}){
  const cache=new Map();
  return function mount(machine,zone,bay,assembly,animate){
    const mount=mounts[zone]||mounts.field,scale=mount.scale;
    const origin=[mount.x+bay.x,mount.y,mount.z+bay.z];
    const point=p=>origin.map((v,i)=>v+p[i]*scale);
    if(!cache.has(zone))cache.set(zone,renderer.addAssembly(assembly));
    const meshes=cache.get(zone);
    const entries=Object.entries(meshes).map(([name,mesh])=>[name,mesh,{visible:true,shift:[0,0,0]}]);
    const local=Object.fromEntries(entries.map(([name,,part])=>[name,part]));
    const transform=new Float32Array([scale,0,0,0,0,scale,0,0,0,0,scale,0,...origin,1]);
    let from,start,until;
    function travel(){
      from={...eye()};start=performance.now();
      until=start+(matchMedia('(prefers-reduced-motion: reduce)').matches?0:420);
    }
    travel();
    return {
      get moving(){return performance.now()<until;},
      travel,
      draw(pose,state){
        animate(local);
        for(const [,mesh,part] of entries){
          mesh.visible=part.visible;
          if(!mesh.visible)continue;
          mesh.matrix=transform;
          if(part.pivot){
            const [x,y,a]=part.pivot,c=Math.cos(a),s=Math.sin(a);
            mesh.matrix=[scale*c,-scale*s,0,0,scale*s,scale*c,0,0,0,0,scale,0,
              origin[0]+scale*(x-c*x-s*y),origin[1]+scale*(y+s*x-c*y),origin[2],1];
          }
          if(part.flip){
            const [x,z,a]=part.flip,c=Math.cos(a),s=Math.sin(a);
            mesh.matrix=[scale*c,0,-scale*s,0,0,scale,0,0,scale*s,0,scale*c,0,
              origin[0]+scale*(x-c*x-s*z),origin[1],origin[2]+scale*(z+s*x-c*z),1];
          }
          if(part.link){
            const [a,b]=part.link;
            const [dx,dy,dz]=b.map((v,i)=>v-a[i]);
            const h=Math.hypot(dx,dy)||1,d=Math.hypot(dx,dy,dz)||1;
            const u=dy/h,v=-dx/h;
            mesh.matrix=[u*scale,v*scale,0,0,dx*scale,dy*scale,dz*scale,0,
              v*dz*scale/d,-u*dz*scale/d,h*scale/d,0,...point(a),1];
          }
          mesh.shift[0]=part.shift[0]*scale;mesh.shift[1]=part.shift[1]*scale;mesh.shift[2]=part.shift[2]*scale;
        }
        const [x,y,z]=point([pose.x,pose.y,pose.z]);
        const end={...pose,x,y,z},now=performance.now();
        draw(machine,zone,now<until?blendCamera(from,end,(now-start)/(until-start)):end,state);
      },
      project:p=>renderer.project(point(p)),
      destroy(){
        for(const [,mesh] of entries)mesh.visible=false;
        leave();
      }
    };
  };
}
