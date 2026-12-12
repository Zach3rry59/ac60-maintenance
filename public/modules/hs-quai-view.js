import {boardSize,dock,dockSignal,moving} from './hs-quai.js';

const dark='203235',iron='465557',alum='a5ada6',yellow='f2b533',teal='21645e';
const supportHeight=1.682;

export function mountSigns(label,site=dock()){
  const [x,,z]=site.sensor.p,[,hanger]=site.mounts;
  return [
    label('QUA-1',x,1.349,z+.03,.29,.097),
    label('SUPPORT',hanger.p[0],supportHeight,-2.083,.69,.14,teal),
    ...site.mounts.map(({p:[x,y,z],group})=>
      label('MERCI DE LAISSER\nLA ZONE LIBRE',x,y,z+.051,.74,.29,'e1bc7f',dark,0,group))
  ];
}

export function buildMount({group,box,rod},site=dock()){
  const [sx]=site.sensor.p;
  const [[x,y,z],[rx,ry,rz]]=site.beam;
  group('dockSensor');
  box(sx,1.151,-2.23,.18,.276,.218,dark);
  box(sx,1.349,-2.112,.32,.121,.049,dark);
  box(sx,1.142,-2.106,.094,.092,.048,'162125');
  // Optical head and return reflector. The amber signal lamp is on the
  // accessible side of the bracket, to the right of the removable sign.
  box(rx,ry*.5,rz-.033,.054,ry,.064,iron);
  box(rx,ry,rz-.018,.12,.117,.034,alum);
  box(rx,ry,rz,.083,.086,.005,'e7efe6');
  rod([sx,1.03,-2.16],[sx,1.012,z+.04],.012,dark);
  rod([sx,1.012,z+.04],[x,1.012,z+.04],.012,dark);
  rod([x,1.012,z+.04],[x,y,z+.04],.013,dark);
  box(x,y,z+.022,.051,.056,.046,iron);
  group('sensorOn');box(sx,1.142,-2.071,.068,.071,.023,'ff9226');
  for(const seat of site.mounts){
    const [u,v,w]=seat.p,old=seat.key==='sign',hook=u+(old?-.123:0);
    group(seat.group+'Hook');
    if(old){
      rod([u-.185,2.52,-2.4],[hook,v+.304,w-.043],.014,iron);
      rod([u-.278,v+.27,w-.044],[u+.08,v+.326,w-.044],.027,yellow);
    }else{
      box(u,1.218,-2.228,.797,.765,.118,iron);
      box(u,v+.272,w-.049,.386,.092,.045,teal);
      box(u,supportHeight,-2.113,.725,.174,.046,teal);
      for(const d of [-1,1])rod([u+d*.233,1.581,-2.22],[u+d*.233,supportHeight-.06,-2.118],.014,alum);
    }
    rod([hook,v+.306,w-.074],[hook,v+.24,w+.011],.017,alum);
    rod([hook,v+.24,w+.011],[hook,v+.286,w+.026],.017,yellow);
    group(seat.group);
    box(u,v,w,...boardSize,'aa8048');
    for(const d of [-1,1])rod([u+.296*d,v+.143,w],[hook,v+.245,w+.011],.009,'deb870');
    group(seat.group+'Preview');
    for(const a of [-1,1])for(const b of [-1,1]){
      box(u+a*.326,v+b*.161,w,.114,.01,.012,'8ff4dc');
      box(u+a*.382,v+b*.124,w,.01,.084,.012,'8ff4dc');
    }
  }
}

export function animateMount(parts,s,inv,pose=s.pose,site=dock()){
  const held=inv.at('main')?.id===site.target('sign');
  let best=.55,preview;
  for(const seat of site.mounts){
    const [x,,z]=seat.p;
    parts[seat.group].visible=inv.at(seat.place)?.id===site.target('sign');
    const corners=parts[seat.group+'Preview'];
    corners.visible=false;
    if(!held||!pose||inv.at(seat.place)||moving(s.line))continue;
    const dx=x-pose.x,dz=z-pose.z,d=Math.hypot(dx,dz);
    const score=(dx*Math.sin(pose.yaw)-dz*Math.cos(pose.yaw))/d;
    if(d<2.1&&score>best){best=score;preview=corners;}
  }
  if(preview){preview.visible=true;preview.glow=.23;}
  parts.sensorOn.visible=dockSignal(s.line,inv,site).detected;
  parts.sensorOn.glow=.58;
}
