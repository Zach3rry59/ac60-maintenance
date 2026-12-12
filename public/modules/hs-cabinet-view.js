import {cabinetLocations,device,hardwareShape} from './ac60-hardware.js';
import {cabinetMount,hardwareLayout} from './ac60-hardware-camera.js';
import {channels,mountedLoom} from './ac60-loom.js';
import {panels} from './hs-plant-line.js';
import {cabinetOrigin,cabinetPoint,doorTransform} from './hs-cabinet.js';

const layout=hardwareLayout('cabinet'),lanes=channels(layout),scale=cabinetMount.scale;
const steel='b7c1bd',dark='293b40',rubber='182b30',yellow='ffbe35';
const groupName=(id,key)=>'cab:'+id+':'+key;
const fitted=['Q2','KM3','KM4'];
const keyX=key=>cabinetLocations.get(key)[0]-cabinetMount.x;

export function cabinetSigns(label,id){
  const [x,y]=cabinetOrigin(id),visible=groupName(id,'back');
  const signs=[
    label(id+'    •    PLATINE AC60',x,1.839,-2.14,.563,.071,dark,'fff1c6',0,visible),
    label('ARMOIRE  '+id,x-.39,.986,-2.088,.154,.038,dark,'fff1c6',0,'closed'+id)
  ];
  // Print the device names directly on the same trunking used by the loom.
  for(const [i,row] of layout.rows.entries()){
    const tag=label('',x,y+lanes[i]*scale,-2.129,.855,.028,'e8e9d8',dark,0,visible);
    tag.paint=(ctx,w,h)=>{
      ctx.font='bold '+Math.floor(h*.8)+'px Arial, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#182b30';
      for(const key of row)ctx.fillText(key,(.5+keyX(key)/tag.width)*w,h*.54,w*.124);
    };
    signs.push(tag);
  }
  return signs;
}

export function buildShell({group,box,cyl,rod},id,x){
  group('control'+id);
  // The left compartment remains fixed, including air and the detachable lead.
  box(x-.225,.981,-2.479,1.451,1.962,.46,'74837e');
  box(x-.706,1.03,-2.214,.487,1.858,.174,'778881');
  box(x-.692,1.052,-2.117,.43,1.763,.051,steel);
  for(const d of [-1,1]){
    box(x+d*.478,1.058,-2.199,.035,1.77,.155,steel);
    box(x,1.054+d*.886,-2.199,.987,.033,.155,steel);
  }
  for(const y of [.425,1.652]){
    box(x+.47,y,-2.119,.05,.157,.055,dark);
    cyl([x+.47,y-.064,-2.085],[x+.47,y+.064,-2.085],.021,steel,10);
  }
  group('closed'+id);
  group('leaf'+id);
  box(x,1.052,-2.122,.965,1.761,.046,'d9d8bd');
  const h=x-.39;
  box(h,1.165,-2.09,.08,.28,.027,dark);
  for(const d of [-1,1]){
    box(h,1.165+d*.09,-2.048,.042,.052,.09,steel);
    box(h,1.165+d*.095,-2.014,.055,.022,.051,yellow);
    cyl([h,1.165+d*.117,-2.09],[h,1.165+d*.117,-2.072],.008,steel,8);
  }
  cyl([h,1.078,-2.015],[h,1.252,-2.015],.026,rubber,12);
  for(let i=0;i<8;i++)box(h,1.106+.017*i,-1.989,.019,.005,.004,steel);
  // Rear of the HMI and contacts, visible once the leaf moves away.
  box(x,1.56,-2.158,.73,.365,.028,dark);
  for(let i=0;i<13;i++)box(x-.29+i*.026,1.625,-2.175,.009,.071,.008,'687479');
  for(const dx of [-.15,.215]){
    box(x+dx,1.18,-2.179,.104,.119,.065,rubber);
    for(const d of [-1,1]){
      const u=x+dx+d*.023;
      box(u,1.18,-2.216,.035,.075,.016,d===1?'689e85':'af6e59');
      rod([u,1.21,-2.226],[u,1.315,-2.178],.005,'496379');
    }
  }
  for(const y of [1.32,1.339])rod([x-.25,y,-2.174],[x+.45,y,-2.174],.008,dark);
  box(h,1.165,-2.16,.093,.135,.03,steel);
  box(h-.046,1.165,-2.179,.102,.038,.016,dark);
  box(h-.074,1.165,-2.189,.026,.037,.006,yellow);
}

function backplate(g){
  const {group,box,cyl}=g;
  const [,y,z]=cabinetOrigin('A');
  group('back');
  box(0,1.051,-2.23,.936,1.739,.027,'647577');
  box(0,1.19,-2.206,.925,1.406,.024,'a9b5b2');
  box(0,1.838,-2.171,.61,.087,.054,steel);
  for(const d of [-1,1]){
    for(const v of [.519,1.861])cyl([d*.43,v,-2.204],[d*.43,v,-2.179],.012,dark,6);
    box(d*.322,.447,-2.177,.179,.039,.043,rubber);
    for(let i=0;i<6;i++)cyl([d*(.263+i*.022),.199,-2.172],[d*(.263+i*.022),.675,-2.172],.009,i===2?'37799e':'354549',7);
  }
  mountedLoom(g,layout,[0,y,z],scale);
  group('devices');
  for(const [key,[,v]] of cabinetLocations){
    if(!fitted.includes(key))hardwareShape(g,device(key),keyX(key),v,z,scale,key==='Q6');
  }
  for(const key of fitted){
    group(key);
    hardwareShape(g,device(key),keyX(key),cabinetLocations.get(key)[1],z,scale,key==='Q2');
  }
  const [,v]=cabinetPoint('A','Q2'),u=keyX('Q2');
  group('carrier');
  for(const d of [-1,1]){
    const cx=u+d*.178*scale;
    box(cx,v+.003,z+.033,.039,.027,.011,'456e89');
    box(cx,v+.009,z+.039,.035,.011,.003,'d2ded5');
    for(let j=0;j<3;j++)box(cx,v-.007+j*.003,z+.041,.026,.001,.002,'7e9ca4');
  }
  box(u,v+.016,z+.037,.079,.005,.011,'386278');
  for(const i of [0,1]){
    group('fuse'+i);
    const cx=u+(i-.5)*.35*scale;
    cyl([cx,v-.012,z+.032],[cx,v+.012,z+.032],.0056,'dedbc9',10);
    for(const d of [-1,1])cyl([cx,v+d*.01,z+.032],[cx,v+d*.014,z+.032],.006,steel,10);
  }
  group('breaker');
  box(keyX('Q6'),v+.006,z+.033,.084,.013,.012,'244f73');
  for(const key of ['KM3','KM4']){
    group(key+'Lamp');
    box(keyX(key)-.016,cabinetLocations.get(key)[1]+.009,z+.032,.017,.004,.002,yellow);
  }
}

export function buildCabinets(g){
  // Both bays share one set of local coordinates and faces. Presentation state
  // (mounting, drawer, cartridge occupancy, interlock) stays instance-specific.
  const models=[];
  backplate({...g,group(key){
    const part=g.group(groupName('A',key));
    part.visible=false;part.shift=[panels.A,0,0];models.push([key,part]);
    return part;
  }});
  for(const [key,base] of models){
    const part=g.group(groupName('B',key));
    part.faces=base.faces;part.vertices=base.vertices;part.visible=false;part.shift=[panels.B,0,0];
  }
}

export function moveCabinet(parts,s,id,m,statuses){
  const p=s.cabinets?.[id]?.progress??0,show=p>0;
  const matrix=show?doorTransform(id,p):null;
  const moving=['leaf','front','book','estop','push','on'];
  for(const key of moving)parts[key+id].matrix=matrix;
  parts['closed'+id].visible=!show;
  if(show){
    for(const key of statuses)parts[id+key].visible=false;
    parts['on'+id].visible=false;
    if(id==='B')parts.shipping.visible=parts.validated.visible=parts.wrongOrder.visible=false;
  }
  const local=key=>parts[groupName(id,key)];
  if(!show&&!local('back').visible)return;
  for(const key of ['back','kitLoom','devices'])local(key).visible=show;
  for(const [i] of lanes.entries())local('kitLid'+i).visible=show;
  const q=m.q2,pair=m.reverser;
  local('Q2').visible=local('carrier').visible=show&&!!q?.mounted;
  local('carrier').shift=[panels[id],q?.closed?0:-.0315,q?.closed?0:.0067];
  for(const i of [0,1])local('fuse'+i).visible=show&&!!q?.mounted&&!q.closed&&!!q.fuses[i];
  local('breaker').visible=show;
  local('breaker').shift=[panels[id],pair?.open||pair?.tripped?-.015:0,0];
  for(const key of ['KM3','KM4']){
    local(key).visible=show&&!!pair?.[key]?.mounted;
    local(key+'Lamp').visible=local(key).visible&&pair.active===key;
  }
}
