import {buildDevices,moveDevices,deviceSigns} from './hs-device-view.js';
import {cabinetLocations,connections,device,hardwareShape} from './ac60-hardware.js';
import {cabinetMount,hardwareLayout} from './ac60-hardware-camera.js';
import {channels,harness,mountedLoom} from './ac60-loom.js';
import {panels} from './hs-plant-line.js';
import {cabinetOrigin,cabinetKeys,cabinetPins,cabinetPoint,cabinetPin,cabinetWire,cabinetFuse,cabinetHandle,carrierTravel,doorTransform} from './hs-cabinet.js';
import {terminalState} from './hs-wiring.js';
import {makeTrunks,animateTrunks} from './hs-duct-view.js';

const layout=hardwareLayout('cabinet'),lanes=channels(layout),scale=cabinetMount.scale;
const steel='b7c1bd',dark='293b40',rubber='182b30',yellow='ffbe35';
const groupName=(id,key)=>'cab:'+id+':'+key;
const fitted=['Q2','KM3','KM4'];
const keyX=key=>cabinetLocations.get(key)[0]-cabinetMount.x;
const [,oy,oz]=cabinetOrigin('A'),routes=new Map();
for(const {a,b,wire,insulation,route} of harness(layout)){
  for(const [end,tail] of [[a,route[0]],[b,route.at(-1)]]){
    if(!end||routes.has(end.ref))continue;
    const [x,y,z]=tail;
    routes.set(end.ref,{wire,insulation,entry:[x*scale,oy+y*scale,oz+z*scale]});
  }
}
// Q1 is absent from the shared DIN layout. Bring its eight leads from
// the top cable entry and the first channel to their serviceable ends.
const [qx,qy]=cabinetPoint('A','Q1'),qu=qx-panels.A;
for(const [i,{name}] of cabinetPins('Q1').entries()){
  const [x]=cabinetPin('A','Q1',name);
  const [{wire}]=connections('Q1',name);
  const insulation=['398bd1','684434','263338','677984'][i%4];
  routes.set('Q1:'+name,{wire,insulation,entry:[x-panels.A,i<4?1.914:1.75,-2.173]});
}
const terminals=[];
for(const key of cabinetKeys){
  for(const {name:pin} of device(key).pins){
    const ref=key+':'+pin;
    const link=routes.get(ref),wired=!!link||connections(key,pin).length>0;
    terminals.push({key,pin,ref,link,wired});
  }
}

export function cabinetSigns(label,id){
  const [x,y]=cabinetOrigin(id),visible=groupName(id,'back');
  const signs=[...deviceSigns(label,id),
    label('Q1',x+qu-.022,qy,-2.114,.105,.032,dark,'fff1c6',0,visible),
    label('I',x+qu+.055,qy,-2.114,.036,.032,'b53529','ffffff',0,groupName(id,'Q1closed')),
    label('O',x+qu+.055,qy,-2.114,.036,.032,'21645e','ffffff',0,groupName(id,'Q1open')),
    label(id+'    •    PLATINE AC60',x+.08,1.839,-2.14,.563,.071,dark,'fff1c6',0,visible),
    label('ARMOIRE  '+id,x-.39,.986,-2.088,.154,.038,dark,'fff1c6',0,'closed'+id)
  ];
  // Print the device names directly on the same trunking used by the loom.
  for(const [i,row] of layout.rows.entries()){
    const tag=label('',x,y+lanes[i]*scale,-2.131,.855,.033,'c2cbc5',dark,0,groupName(id,'kitLid'+i));
    tag.paint=(ctx,w,h)=>{
      ctx.font='bold '+Math.floor(h*.87)+'px Arial, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const key of row){
        // Leave the two end clips clear of U1 and KM4 on the seven-device row.
        const edge=Math.abs(keyX(key))>.37,half=edge?.04:.066;
        const mid=(.5+Math.max(-.347,Math.min(.347,keyX(key)))/tag.width)*w;
        ctx.fillStyle='#233940';ctx.fillRect(mid-half*w,0,2*half*w,h);
        ctx.fillStyle='#f9f4d9';ctx.fillText(key,mid,h*.55,w*half*1.77);
      }
    };
    signs.push(tag);
  }
  // The number strips are glued to the devices, so they disappear with
  // their socket when a removable part is lifted off the DIN rail.
  for(const key of cabinetKeys){
    const pins=cabinetPins(key),strip=key==='X2',q1=key==='Q1';
    if(!strip&&(!/^[QKX]/.test(key)||pins.length>16))continue;
    const [u,v]=cabinetPoint(id,key),columns=strip?25:Math.ceil(pins.length/2);
    const dimensions=strip?[-2.136,.78,.012]:q1?[-2.119,.16,.014]:[-2.133,.107,.0115];
    for(let i=0;i<pins.length;i+=columns){
      const row=pins.slice(i,i+columns),ax=strip?(1-i/columns)*.553*scale:(i?-.024:.024);
      const tag=label('',u,v+ax,...dimensions,'f4f0d7',dark,0,fitted.includes(key)?groupName(id,key):visible);
      tag.paint=(ctx,w,h)=>{
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#14232b';
        ctx.font='bold '+Math.floor(h*.93)+'px Arial, sans-serif';
        for(const pin of row){
          const dx=cabinetPin(id,key,pin.name)[0]-u;
          ctx.fillText(pin.name,(.5+dx/tag.width)*w,h*.55,w*.91/columns);
        }
      };
      signs.push(tag);
    }
  }
  // Number sleeves follow the actual ferrule, including a crossed pair.
  for(const wire of ['106','107','119','120'])for(const pin of '1234'){
    const [u,v]=cabinetWire(id,'Q2',pin),dir=pin==='1'||pin==='3'?1:-1;
    signs.push(label(wire,u+(pin==='3'||pin==='4'?.008:-.008),v+dir*.007,-2.116,
      .039,.014,'f2e8bc','1a2e33',0,groupName(id,'route:'+wire+':'+pin)));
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

// Only the final few millimetres of a conductor can change. Keep the trunk
// in the common mesh and instance the ferrules and screw heads by colour.
function terminals3D({group,cyl,box}){
  const ox=panels.A,templates=new Map();
  function instance(name,style,shift,draw){
    const part=group(name),base=templates.get(style);
    part.shift=shift;
    if(base){part.vertices=base.vertices;part.faces=base.faces;}
    else{draw();templates.set(style,part);}
  }
  group('tails');
  for(const {key,pin,link} of terminals){
    if(!link||key==='Q2'||key==='Q1'&&['T1','T2'].includes(pin))continue;
    const [x,y,z]=cabinetWire('A',key,pin),u=x-ox;
    const p=[u,y,z],q=link.entry;
    const inset=key==='X2'||device(key).pins.length>16;
    const bend=inset?[u,y,oz+.009]:[u+.003,y+Math.sign(q[1]-y)*.011,z-.002];
    const r=Number(link.wire)<300?.00235:.00175;
    cyl(q,bend,r,link.insulation,6);
    cyl(bend,p,r,link.insulation,6);
  }
  for(const {key,pin,ref,link,wired} of terminals){
    const tip=cabinetPin('A',key,pin),[x,y,z]=cabinetWire('A',key,pin);
    const dy=y-tip[1],dense=Math.abs(dy)<.009;
    instance('loose:'+ref,'screw'+dense,tip,()=>{
      const r=dense?.0042:.0068;
      cyl([0,0,-.001],[0,0,.006],r*.72,'996339',8);
      cyl([0,0,.003],[0,0,.007],r,'e88e32',10);
      cyl([0,0,.007],[0,0,.009],r*.8,'fff1bd',10);
      box(0,0,.009, .0017,r*1.25,.0013,rubber);
    });
    if(!wired)continue;
    const color=link?.insulation??'476472',r=dense?.0017:.0025;
    const profile=color+':'+Math.round(dy*1000),shift=[x,y,z];
    instance('lead:'+ref,'lead'+profile,shift,()=>{
      cyl([0,0,0],[0,-dy*.71,-.001],r,color,6);
      cyl([0,-dy*.38,0],[0,-dy*.67,0],r*1.32,'e6d9ac',7);
    });
    instance('cut:'+ref,'cut'+profile,shift,()=>{
      const end=[.006,-dy*.13,.008];
      cyl([0,0,0],end,r,color,6);
      cyl(end,[.010,-dy*.25,.011],r*.79,'ff9c45',6);
      cyl([0,-dy*.63,-.001],[-.003,-dy*.55,.005],r,'ad5c2a',6);
    });
  }
}

function mainSwitch({group,box,cyl}){
  group('Q1');
  box(qu,qy,-2.164,.167,.112,.059,dark);
  for(const [i,{name}] of cabinetPins('Q1').entries()){
    const [u,y,z]=cabinetPin('A','Q1',name),x=u-panels.A;
    if(i<4)box(x,qy,-2.132,.039,.109,.022,i===0?'94bed4':'d6dad1');
    cyl([x,y,z-.003],[x,y,z-.001],.0105,rubber,10);
    cyl([x,y,z-.001],[x,y,z],.0078,steel,10);
    box(x,y,z+.0005,.011,.002,.001,dark);
  }
  box(qu,qy,-2.119,.16,.033,.006,rubber);
  for(const closed of [true,false]){
    group(closed?'Q1closed':'Q1open');
    box(qu+.055,qy,-2.116,.038,.033,.002,closed?'b53529':'21645e');
  }
}

function backplate(g){
  const {group,box,cyl}=g;
  const [,y,z]=cabinetOrigin('A');
  group('back');
  box(0,1.051,-2.23,.936,1.739,.027,'647577');
  box(0,1.19,-2.206,.925,1.406,.024,'a9b5b2');
  box(.08,1.838,-2.171,.61,.087,.054,steel);
  for(const d of [-1,1]){
    for(const v of [.519,1.861])cyl([d*.43,v,-2.204],[d*.43,v,-2.179],.012,dark,6);
    box(d*.322,.447,-2.177,.179,.039,.043,rubber);
    for(let i=0;i<6;i++)cyl([d*(.263+i*.022),.199,-2.172],[d*(.263+i*.022),.675,-2.172],.009,i===2?'37799e':'354549',7);
  }
  // The generic loom includes permanently connected ferrules. Retain its
  // buried runs only, replacing the exposed ends with the serviceable ones.
  mountedLoom({...g,cyl(a,b,...rest){
    if(Math.max(a[2],b[2])<z+.14*scale)cyl(a,b,...rest);
  }},layout,[0,y,z],scale,({a,b})=>a?.id!=='Q2'&&b?.id!=='Q2');
  makeTrunks(g);
  mainSwitch(g);
  terminals3D(g);
  group('devices');
  for(const [key,[,v]] of cabinetLocations){
    if(!fitted.includes(key))hardwareShape(g,device(key),keyX(key),v,z,scale,key.startsWith('Q'));
  }
  for(const key of fitted){
    group(key);
    hardwareShape(g,device(key),keyX(key),cabinetLocations.get(key)[1],z,scale,key==='Q2');
  }
  const [,v]=cabinetPoint('A','Q2'),u=keyX('Q2');
  group('carrier');
  for(const d of [-1,1]){
    const cx=u+d*.178*scale;
    box(cx,v+.004,z+.033,.039,.025,.011,'456e89');
    box(cx,v+.009,z+.039,.035,.011,.003,'d2ded5');
    for(let j=0;j<3;j++)box(cx,v-.007+j*.003,z+.041,.026,.001,.002,'7e9ca4');
  }
  const [,hy,hz]=cabinetHandle('A',false);
  box(u,hy,hz-.0055,.079,.008,.011,'306684');
  box(u,hy+.002,hz,.077,.0018,.001,'89b7c7');
  group('carrierArms');
  const [,openY,openZ]=cabinetHandle('A',true);
  for(const d of [-1,1]){
    const side=u+d*.044;
    cyl([side,v-.016,z+.026],[side,openY-.008,openZ-.008],.0035,'617e87',8);
    cyl([side,openY-.008,openZ-.008],[side-d*.009,openY-.008,openZ-.008],.004,steel,8);
  }
  for(const i of [0,1]){
    group('fuse'+i);
    const [fx,fy,fz]=cabinetFuse('A',i),cx=fx-panels.A,cz=fz-.0056;
    cyl([cx,fy-.012,cz],[cx,fy+.012,cz],.0056,'fffae5',12);
    for(const d of [-1,1])cyl([cx,fy+d*.009,cz],[cx,fy+d*.014,cz],.006,'b9c9c7',12);
    cyl([cx,fy+.003,cz],[cx,fy+.006,cz],.0058,'31897f',12);
  }
  buildDevices(g);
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
    const [x,y,z]=base.shift;
    part.faces=base.faces;part.vertices=base.vertices;part.visible=false;part.shift=[panels.B+(x-panels.A),y,z];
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
  for(const key of ['back','kitLoom','devices','tails'])local(key).visible=show;
  animateTrunks(local,s,id,m,show);
  const closed=m.q1Closed??!s.line?.['isolated'+id];
  local('Q1').visible=show;
  local('Q1closed').visible=show&&closed;
  local('Q1open').visible=show&&!closed;
  const q=m.q2,pair=m.reverser;
  local('Q2').visible=local('carrier').visible=show&&!!q?.mounted;
  local('carrierArms').visible=show&&!!q?.mounted&&!q.closed;
  local('carrier').shift=[panels[id],q?.closed?0:carrierTravel[1],q?.closed?0:carrierTravel[2]];
  for(const i of [0,1])local('fuse'+i).visible=show&&!!q?.mounted&&!q.closed&&!!q.fuses[i];
  moveDevices(local,s,id,m,show);
  for(const key of ['KM3','KM4']){
    local(key).visible=show&&!!pair?.[key]?.mounted;
    local(key+'Lamp').visible=local(key).visible&&pair.active===key;
  }
  for(const {key,pin,ref,wired} of terminals){
    const state=show&&terminalState(m,key,pin);
    local('loose:'+ref).visible=show&&state.loose&&(!fitted.includes(key)||local(key).visible);
    if(!wired)continue;
    const severed=state.cut&&!state.duct;
    local('lead:'+ref).visible=show&&!severed&&!state.parked&&(!fitted.includes(key)||local(key).visible);
    local('cut:'+ref).visible=show&&severed;
  }
}
