import {clipOffset,ductY,traceWire,wireRuns} from './hs-ducts.js';
import {cabinetMount} from './ac60-hardware-camera.js';
import {leads} from './ac60-q2.js';
import {kmLeads} from './ac60-contactors.js';
import {cabinetWire} from './hs-cabinet.js';
import {panels} from './hs-plant-line.js';

const local=(key,pin)=>{
  const [x,y,z]=cabinetWire('A',key,pin);
  return [x-panels.A,y,z];
};
const loom=leads.map(({id,pin,remote},i)=>{
  const lane=i<2?0:1,y=ductY[lane]+(i%2?.006:-.006),z=-2.144;
  const from=local(...remote.split(':')),end=local('Q2',pin);
  return {id,pin,remote,lane,y,z,from,end,color:['6e4837','354557','384449','475c6a'][i],
    run:lane?'Q2:'+pin+'/'+remote+'/'+id:remote+'/Q2:'+pin+'/'+id};
});
const detachable=Object.entries(kmLeads).flatMap(([key,leads])=>
  leads.map(({pin,id})=>({key,pin,id,group:'park:'+key+':'+id})));
const routes=['1','2','3','4'];

// Keep the dense static loom batched. One movable span per open passage uses
// the colour and the centre of its actual route, including the return leg.
const spans=ductY.map((y,i)=>{
  const byId=new Map(),colors=new Set();
  for(const run of wireRuns){
    if(!run.lanes.includes(i)||loom.some(w=>w.run===run.id))continue;
    const lane=v=>Math.abs(cabinetMount.y+v[1]-y)<.014;
    const horizontal=run.segments.find(({from,to})=>lane(from)&&lane(to)&&Math.abs(to[0]-from[0])>.001);
    const ref=horizontal||run.segments.find(({from,to})=>lane(from)||lane(to));
    if(!ref)continue;
    const {from,to}=ref;
    const width=horizontal?Math.min(.126,Math.max(.034,Math.abs(to[0]-from[0]))):.034;
    const center=horizontal?(from[0]+to[0])/2:(lane(from)?from:to)[0];
    const x=Math.max(width/2-.421,Math.min(.421-width/2,center));
    const matrix=[width/.126,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
    byId.set(run.id,{run,x,matrix});
    colors.add(run.insulation);
  }
  return {byId,colors};
});
const activeSpan=new WeakMap();
function moveSpan(local,i,id,m,dx){
  const lid=local('kitLid'+i),old=activeSpan.get(lid);
  if(old)old.visible=false;
  const span=id&&spans[i].byId.get(id);
  if(!span)return;
  const {run,x,matrix}=span;
  const {broken}=traceWire(m,run,i);
  const part=local((broken?'split:':'tug:')+i+':'+run.insulation);
  part.visible=true;part.shift=[dx+x,0,0];part.matrix=matrix;
  activeSpan.set(lid,part);
}
const segment=(g,a,b,c,r=.0026)=>{if(Math.hypot(...a.map((v,i)=>v-b[i]))>.0001)g.cyl(a,b,r,c,6);};
function cap(g,p,d){
  g.cyl(p,[p[0],p[1]+d*.013,p[2]],.0048,'dbd7c9',8);
  g.cyl([p[0],p[1]+d*.008,p[2]],[p[0],p[1]+d*.016,p[2]],.0054,'326a80',8);
}

// Four moving tails and their two real ends. Only the coloured insulation
// behind the lid changes when the interruption is inside the trunk.
export function makeTrunks(g){
  for(const [i,y] of ductY.entries()){
    for(const side of [1,2]){
      const x=side===1?-clipOffset:clipOffset;
      g.group('clip:'+i+':'+side);
      g.box(x,y,-2.129,.034,.038,.007,'314851');
      g.box(x,y,-2.124,.024,.021,.005,'d2e0d9');
      g.box(x,y,-2.121,.013,.004,.002,'36535e');
    }
    for(const color of spans[i].colors){
      g.group('tug:'+i+':'+color);
      for(const side of [-1,1])segment(g,[side*.063,y,-2.15],[0,y+.016,-2.117],color,.0025);
      g.box(0,y+.016,-2.117,.02,.008,.009,'f3e5b7');
      g.group('split:'+i+':'+color);
      for(const side of [-1,1]){
        const v=y+.016+side*.005;
        const tip=[side*.016,v,-2.117];
        segment(g,[side*.063,y,-2.15],tip,color,.0025);
        segment(g,tip,[side*.006,v,-2.117],'dd924a',.0018);
      }
    }
  }
  for(const {id,from,end,lane,y,z,color} of loom){
    const x0=from[0],x1=end[0],d=Math.sign(x1-x0),center=(x1+x0)*.5;
    const a=[x0,y,z],b=[x1,y,z];
    g.group('feed:'+id);
    segment(g,from,a,color);
    for(const mode of ['thread','fracture','lifted','exposed']){
      g.group(mode+':'+id);
      const raised=mode==='lifted'||mode==='exposed',cut=mode==='fracture'||mode==='exposed';
      const lift=raised?.038:0;
      const knot=[center,y+(raised?.013:0),z+lift];
      if(cut){
        for(const [p,sign] of [[a,-1],[b,1]]){
          const dx=sign*d,dy=sign*.004;
          const tip=[center+dx*.012,knot[1]+dy,knot[2]];
          segment(g,p,tip,color);
          segment(g,tip,[center+dx*.005,knot[1]+dy,knot[2]],'e49148',.002);
        }
      }else{
        segment(g,a,knot,color);segment(g,knot,b,color);
        g.box(...knot,.019,.008,.007,'e6d9ac');
      }
    }
    for(const pin of routes){
      g.group('route:'+id+':'+pin);
      const tip=local('Q2',pin),bend=[tip[0],tip[1]+(Number(pin)%2?.009:-.009),tip[2]-.004];
      segment(g,b,bend,color);segment(g,bend,tip,color);
    }
    const parked=[end[0]+(x1>-.32?.018:-.018),end[1],end[2]+.012];
    g.group('park:'+id);
    segment(g,b,parked,color);cap(g,parked,lane?1:-1);
  }
  for(const {key,pin,group} of detachable){
    g.group(group);
    const p=local(key,pin),q=[p[0],p[1],p[2]+.011];
    segment(g,p,q,'354557');cap(g,q,p[1]>1.46?-1:1);
  }
}

export function animateTrunks(local,s,k,m,show){
  const covers=s.cabinets?.[k]?.ducts,dx=panels[k];
  for(let i=0;i<ductY.length;i++){
    const d=covers?.[i],mounted=show&&!d?.removed;
    local('kitLid'+i).visible=mounted;
    for(const clip of [1,2]){
      const p=local('clip:'+i+':'+clip);
      p.visible=show;
      if(show)p.shift=[dx,(d?.clips&clip) ? .023 : 0,0];
    }
    moveSpan(local,i,show&&d?.removed&&d.raised,m,dx);
  }
  const q=m.q2,service=m.service;
  for(const {id,pin,run,lane} of loom){
    const dest=q?.positions[id];
    const severed=service?.['Q2:'+pin];
    const item=dest?service?.['Q2:'+dest]:severed;
    const cover=covers?.[lane],open=cover?.removed;
    const raised=open&&cover.raised===run;
    const broken=open&&item?.duct&&!item.hidden;
    const cut=!dest&&Object.keys(service||{}).some(key=>key.startsWith('Q2:')&&service[key].lead===id&&service[key].cut);
    local('feed:'+id).visible=show;
    local('thread:'+id).visible=show&&!broken&&!raised;
    local('fracture:'+id).visible=!!(show&&broken&&!raised);
    local('lifted:'+id).visible=!!(show&&!broken&&raised);
    local('exposed:'+id).visible=!!(show&&broken&&raised);
    for(const name of routes)local('route:'+id+':'+name).visible=show&&name===(dest||(cut&&pin));
    local('park:'+id).visible=!!(show&&!dest&&!cut);
  }
  for(const {key,id,group} of detachable){
    const part=m.reverser?.[key];
    local(group).visible=!!(show&&part&&!part.positions[id]&&!Object.keys(service||{}).some(tag=>
      tag.startsWith(key+':')&&service[tag].lead===id&&service[tag].cut));
  }
}
