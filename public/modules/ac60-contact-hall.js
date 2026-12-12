import {mountGlass} from './ac60-pulpit.js';
import {cabinetLocations,terminalPosition} from './ac60-hardware.js';
import {cabinetMount} from './ac60-hardware-camera.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';

// A loose marker is never a terminal. Reuse the fitted part, its mounting
// scale and its exact pin name, including terminals sharing a circuit node.
export function hallPins(machine){
  const result=[];
  for(const item of machine.installation.section('cabinet')){
    const base=cabinetLocations.get(item.id);
    if(!base)continue;
    item.pins.forEach((pin,index)=>{
      const ref=item.id+':'+pin.name;
      const node=ac60ProbeForTerminal(pin.page,/^[IQ]0\./.test(pin.name)?pin.name:ref);
      const bench=['Q2','KM3','KM4'].includes(item.id);
      if(!node&&!bench)return;
      const [x,y,z]=terminalPosition(index,item.pins.length),k=cabinetMount.scale;
      result.push({item,node,ref,bench,pin:pin.name,p:[base[0]+x*k,base[1]+y*k,cabinetMount.z+z*k]});
    });
  }
  return result;
}

export function mountHallControls({host,layer,machines,inventory,markers,onUse}){
  const canvas=host.querySelector('canvas'),points=new Map();
  const stations=machines.map(m=>{
    const station={m};
    for(const [target,marker] of markers){
      if(target.m!==m)continue;
      if(target.key==='test'){station.screen=target;marker.classList.add('glass-zoom');}
      if(target.key==='cabinet')station.cabinet=target;
      if(target.key==='cycle')station.cycle=target;
    }
    const emit=(action,message)=>onUse({m,key:'pulpit-action',action,message});
    station.glass=mountGlass(layer,m,{world:true,action:emit,notify:msg=>emit('',msg),zoom:()=>onUse(station.screen)});
    station.glass.face.hidden=true;
    station.glass.face.dataset.station=m.id;
    return station;
  });
  function pinButton(m,target){
    const el=document.createElement('button');el.type='button';
    el.className='ac-hall-pin';el.ariaLabel=target.ref;el.dataset.hallPin=target.ref;el.dataset.station=m.id;
    el.onclick=()=>{
      if(!m.door||el.hidden)return;
      onUse({m,key:'cabinet',contact:{id:target.item.id,pin:target.pin}});
    };
    layer.append(el);points.set(target,el);return el;
  }
  function draw(project,enabled,looking){
    const kind=inventory.at('main')?.kind,probe=kind==='meter',work=['driver','pliers'].includes(kind);
    for(const station of stations){
      const {m,glass,screen,cabinet}=station;
      if(enabled&&screen&&!screen.hidden&&!m.door){
        glass.draw(p=>project(m,p));
        if(looking&&glass.held&&!glass.held.contains(atCenter()))glass.release();
      }else if(!glass.face.hidden){
        glass.face.hidden=true;glass.release();
      }
      const show=enabled&&(probe||work)&&m.door&&cabinet&&!cabinet.hidden;
      if(!show&&!station.showing)continue;
      station.showing=show;
      station.pins??=hallPins(m);
      for(const pin of station.pins){
        const valid=show&&(probe?pin.node:pin.bench)&&pin.item.state?.mounted!==false;
        const pos=valid&&project(m,pin.p);
        if(!pos?.visible){
          const el=points.get(pin);if(el)el.hidden=true;continue;
        }
        const el=points.get(pin)||pinButton(m,pin);
        const adjacent=project(m,[pin.p[0]+.018,pin.p[1],pin.p[2]]);
        const width=Math.max(5,Math.min(18,Math.abs(adjacent.x-pos.x)*1.25));
        el.hidden=false;
        Object.assign(el.style,{left:pos.x+'px',top:pos.y+'px',width:width+'px',height:width+'px'});
      }
    }
  }
  function atCenter(){
    const rect=canvas.getBoundingClientRect();
    return document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  }
  function aim(){
    const hit=atCenter();
    if(!hit||!layer.contains(hit))return false;
    const pin=hit.closest('[data-hall-pin]');
    if(pin){pin.click();return true;}
    const station=stations.find(s=>!s.glass.face.hidden&&s.glass.face.contains(hit));
    if(!station)return false;
    station.glass.aim(hit.closest('button')||hit);return true;
  }
  function release(){for(const {glass} of stations)glass.release();}
  function destroy(){
    release();
    for(const {glass} of stations)glass.face.remove();
    for(const button of points.values())button.remove();
    points.clear();
  }
  return {draw,aim,release,destroy};
}
