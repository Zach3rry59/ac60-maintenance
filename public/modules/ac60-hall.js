import {createFpsRenderer} from './ac60-fps-renderer.js';
import {createFpsControls,walkFps} from './ac60-fps-controls.js';
import {applyAc60Pose} from './ac60-machine.js';
import {buildFpsJo,animateFpsJo,JO} from './ac60-fps-jo.js';
import {cabinetParts} from './ac60-inspect.js';
import {machineName,equipment} from './ac60-factory.js';

export const bay=id=>({x:(id%2?-4:4),z:-5.5*Math.floor((id-1)/2)});
export const exitPoint=[0,1.35,6.85];
const coffee=[4,0,4.95];
const offset=(p,b)=>[p[0]+b.x,p[1],p[2]+b.z];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const serviceObjects={
  plate:[-2.29,1.94,.83,'Plaque AC60'],stop:[-2.5,1.22,.91,'Arrêt du pupitre'],door:[-1.91,1.21,.86,'Poignée de l’armoire'],
  load:[-.75,.97,1.04,'Retenue mécanique'],q1:[-2.08,1.22,.9,'Q1 · sectionneur'],rack:[-3.18,1.54,.9,'Râtelier à cadenas'],
  valve:[.55,1.15,1.07,'0V11 · vanne d’isolement'],vent:[.82,1.02,1.07,'Échappement'],gauge:[.77,1.38,1.07,'Manomètre aval'],
  prover:[-3.17,1.12,.91,'Unité de contrôle VAT'],vat:[-2.28,.74,.85,'Bornes de vérification'],reset:[-2.304,1.22,.9,'S5 · réarmement'],
  test:[-2.3,1.57,.9,'Écran · essai de cycle']
};
const deviceMap={'feed-wire':'U3','eject-wire':'U3','up-wire':'X2','down-wire':'X2','up-supply-wire':'X2','down-supply-wire':'X2','up-coil':'KM3','down-coil':'KM4','up-interlock':'KM4','down-interlock':'KM3','q2-fuse':'Q2','q4-fuse':'Q4'};
const outside={'s4-contact':[-2.5,1.22,.91],'s6-contact':[2.7,1.32,1.01],'s7-contact':[-1.58,1.35,1.01],'up-limit':[-.18,2.50,1.01],'down-limit':[-.18,1.09,1.01],'extend-coil':[.32,.82,1.04],'retract-coil':[.58,.82,1.04]};
export function componentPosition(id){return outside[id]||cabinetParts.find(c=>c.id===deviceMap[id]).p;}
export function operatorPoint(m){
  const b=bay(m.id),start=[b.x-2.93,0,b.z+1.55],queue=[coffee[0]-1.6+(m.id%3)*.65,0,coffee[2]-.65-Math.floor((m.id-1)/3)*.5];
  const path=[start,[start[0],0,b.z+2.25],[0,0,b.z+2.25],[0,0,3.8],[queue[0],0,3.8],queue];
  const lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[2]-path[i][2]));
  let d=m.coffee*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){if(d<=lengths[i]&&lengths[i])return path[i].map((n,j)=>n+(path[i+1][j]-n)*d/lengths[i]);d-=lengths[i];}
  return queue;
}
function workshop(g,depth){
  g.group('fpsFloor');g.box(0,-.09,(7-depth)/2,17,.18,depth+7,'9ba99e');
  g.group('fpsWalls');g.box(0,2.7,-depth,17,5.4,.16,'b8c5bb');g.box(0,2.7,7,17,5.4,.16,'a9b5b2');
  for(const x of [-8.45,8.45]){g.box(x,2.7,(7-depth)/2,.12,5.4,depth+7,'bdc9c4');
    for(let z=4;z>-depth;z-=5.5){g.box(x*.992,3.45,z,.04,1.35,3.85,'88b8c9');
      g.box(x*.98,2.7,z-2.3,.19,5.4,.20,'465a5d');g.box(0,5.29,z-2.3,16.9,.18,.2,'55686a');}}
  g.group('hallFit');for(const x of [-.65,.65])g.box(x,.01,(4-depth)/2,.055,.014,depth+4,'f7c74d');
  for(let z=3;z>-depth;z-=2)g.box(0,.013,z,.07,.015,.6,'f6ecb3');
  g.box(0,1.18,6.89,1.4,2.36,.09,'316856');g.box(.46,1.04,6.81,.32,.05,.06,'d3dad4');
  g.box(4,.86,4.97,.83,1.72,.72,'354448');g.box(4,1.36,4.59,.55,.3,.04,'9abbbb');g.box(4,.86,4.58,.46,.32,.04,'192d32');g.box(4,.76,4.53,.14,.12,.1,'eadbc3');
}
const servicePins={screwA:[-.085,.07,.07],leadA:[-.085,.15,.06],screwB:[.085,-.068,.07],leadB:[.085,-.15,.06],piece:[0,0,.065],bin:[-.17,-.12,.06],spare:[.17,.12,.06],other:[.17,.035,.06]};
function distantModel(g){
  g.group('farFrame');g.box(.55,.78,0,4.6,.24,1.58,'7b8b8e');
  for(const x of [-1.76,.2,2.77])for(const z of [-.82,.82])g.box(x,x>.5?.52:1.55,z,.10,x>.5?1:3.1,.1,'a2adae');
  for(const z of [-.82,.82]){g.box(-.78,2.98,z,2.05,.14,.11,'a2adae');g.box(-.78,2.42,z,1.87,.09,.07,'e5b533');g.box(-.78,1.30,z,1.87,.09,.07,'e5b533');}
  for(let i=0;i<11;i++)g.box(-1.5+i*.38,.95,0,.1,.085,1.52,'c4ccca');
  g.box(-2.28,1.12,.36,.95,1.55,.72,'b4c3c0');g.box(-2.28,1.54,.742,.59,.32,.035,'364f54');
  g.group('farLoad');for(let j=0;j<3;j++)g.box(-.78,1.13+j*.22,0,1.18,.13,1.05,'b39160');
  g.group('farJo');g.box(0,.98,0,.44,.53,.26,'427e82');g.box(0,1.47,0,.23,.30,.21,'bf926d');g.box(0,1.63,0,.31,.095,.27,'eab252');for(const x of [-.12,.12])g.box(x,.43,0,.17,.80,.19,'374e5a');
}
function servicePart(g){
  for(const [name,[x,y,z]] of Object.entries(servicePins)){
    g.group('detail:'+name);
    if(name==='bin'){g.box(x,y,z,.065,.09,.055,'795a45');g.box(x,y+.045,z,.077,.012,.06,'393c39');}
    else if(name==='spare'||name==='other'){g.box(x,y,z,.064,.061,.041,name==='spare'?'9caea1':'788da0');g.box(x,y+.01,z+.022,.036,.012,.006,'f3e7c7');}
    else if(name.startsWith('screw')){
      g.cyl([x,y,.039],[x,y,z],.024,'a8b5b3',14);g.box(x,y,z+.004,.036,.005,.006,'364744');
    }else if(name.startsWith('lead')){
      g.rod([x,y*.55,z],[x,y,z],.012,name==='leadA'?'354751':'648bac');g.box(x,y*.60,z,.021,.036,.021,'d7bc88');
    }else{g.box(0,0,.024,.22,.21,.045,'d6d8c6');g.box(0,0,z,.1,.085,.044,'385153');}
  }
}
function fittings(g){
  g.group('kitFixed');g.box(-3.17,1.29,.74,.53,.85,.16,'718781');
  g.box(-3.17,1.12,.85,.35,.17,.08,'d0a840');g.box(.68,1.11,.94,.52,.78,.13,'546a70');
  g.box(-.75,.9,1.0,.38,.07,.15,'69746c');
  for(const [x,y,z] of [[-2.08,1.07,.91],[.55,1.03,1.10]]){
    g.cyl([x,y,z-.02],[x,y,z],.032,'656e6e',12);g.cyl([x,y,z],[x,y,z+.004],.014,'24383a',10);
  }
  g.box(.55,1.13,1.03,.22,.11,.08,'b49b48');g.box(.81,1.01,1.05,.10,.08,.08,'b68555');
  g.cyl([.77,1.38,1.0],[.77,1.38,1.09],.107,'e7e5cd',18);
  for(const [id,p] of Object.entries(outside)){if(id==='s4-contact')continue;
    g.box(...p,.13,.11,.06,id.startsWith('s')?'bd4535':'607d84');}
  g.group('kitValve');g.box(.55,1.18,1.085,.18,.04,.05,'df5846');
  g.group('kitValveShut');g.box(.55,1.18,1.085,.04,.18,.05,'df5846');
  g.group('kitGauge');g.rod([.77,1.38,1.10],[.83,1.42,1.10],.009,'2e3738');
  g.group('kitGaugeZero');g.rod([.77,1.38,1.10],[.71,1.35,1.10],.009,'2e3738');
  g.group('kitChock');g.box(-.75,.97,1.03,.33,.13,.17,'f1bc35');
  for(const [id,x,y,z] of [['Q1',-2.08,1.07,.91],['Air',.55,1.03,1.10],['Rack',-3.17,1.52,.88]]){
    g.group('kitLock'+id);g.box(x,y,z,.11,.105,.05,'ce4437');g.rod([x-.035,y+.04,z],[x-.035,y+.10,z],.011,'d5dad6');g.rod([x-.035,y+.10,z],[x+.035,y+.10,z],.011,'d5dad6');g.rod([x+.035,y+.1,z],[x+.035,y+.04,z],.011,'d5dad6');
  }
  g.group('kitDoorOpen');g.box(-2.81,1.20,1.25,.04,1.36,.92,'a9b7ac');
}
export function createHall(host,factory,{saved,onUse,onPose}){
  const canvas=host.querySelector('canvas'),stick=host.querySelector('.v2-stick'),layer=host.querySelector('.v2-picks');
  const machines=factory.machines,depth=5.5*Math.floor((machines.length-1)/2)+3.3;
  const world={spawn:{x:0,y:1.55,z:4.15,yaw:-.32,pitch:-.09},bounds:[-8.3,8.3,-depth+.1,6.85],targets:[],solids:[]};
  const signs=[{p:[0,2.64,6.81],yaw:Math.PI,width:1.35,height:.34,text:'SORTIE',bg:'#267057',fg:'#ffffff'},{p:[4,1.98,4.57],yaw:Math.PI,width:1.2,height:.25,text:'PAUSE CAFÉ'}];
  const groups=[],interior=['cabinetCutaway',...cabinetParts.map(c=>'cabinet:'+c.id)];
  const target=(key,p,label,m,r=.14,range=2.35)=>{
    const t={key,p,label,m,r,range,id:(m?.id||0)+'-'+key};world.targets.push(t);return t;
  };
  target('exit',exitPoint,'Sortie · terminer le quart',null,.65,2.65);
  for(const m of machines){
    const b=bay(m.id);world.solids.push({box:[b.x-2.80,b.x+2.88,0,2.9,b.z-.91,b.z+.94],occludes:false});
    signs.push({p:offset([-.79,3.23,.86],b),width:1.6,height:.38,text:machineName(m.id),sub:m.operator,kind:'machine'});
    for(const [key,[x,y,z,label]] of Object.entries(serviceObjects))target(key,offset([x,y,z],b),label,m,key==='plate'?.19:.115);
    const pos=operatorPoint(m);target('operator',[pos[0],1.53,pos[2]],m.operator,m,.32,2.8);
    const seen=new Set();
    for(const part of equipment){
      const label=deviceMap[part.id]||part.name, key='part/'+label;
      if(seen.has(key))continue;seen.add(key);target(key,offset(componentPosition(part.id),b),label,m,.075,2.1);
    }
  }
  const renderer=createFpsRenderer(canvas,{signs,buildWorld(g){workshop(g,depth);fittings(g);servicePart(g);distantModel(g);buildFpsJo(g,{genericBadge:true});},
    populate(parts){
      const fixed=parts.filter(p=>['fpsWalls','fpsFloor','hallFit'].includes(p.name)),model=parts.filter(p=>!fixed.includes(p));
      parts.length=0;parts.push(...fixed);
      for(const m of machines){
        const group={};for(const p of model){const clone={...p,shift:[0,0,0],caster:false};group[p.name]=clone;parts.push(clone);}
        groups.push(group);
      }
    },
    animate(_,frame,camera){
      for(const [i,m] of machines.entries()){
        const g=groups[i],b=bay(m.id),s=m.safety.state,open=m.door,op=operatorPoint(m);
        applyAc60Pose(g,m.sim.state,open);for(const n of interior)g[n].visible=open;
        g.cabinetShell.visible=!open;g.kitDoorOpen.visible=open;g.pneumaticLiftOption.visible=g.hydraulicLiftOption.visible=false;
        g.kitValve.visible=!s.airIsolated;g.kitValveShut.visible=s.airIsolated;g.kitGauge.visible=s.residualAir;g.kitGaugeZero.visible=!s.residualAir;g.kitLockQ1.visible=s.electricLocked;
        g.kitLockAir.visible=s.airLocked;g.kitLockRack.visible=!s.airLocked||!s.electricLocked;g.kitChock.visible=s.loadSecured;
        const stride=m.coffee>0&&m.coffee<1?Math.sin(frame.t*8):0;
        animateFpsJo(g,{age:frame.t+i,shrug:m.order?.remarks===1?.65:0,wave:m.order&&!m.coffee?.2:0});
        const near=Math.hypot(camera.x-b.x,camera.z-b.z)<6.8||inspected?.m===m;
        const actorNear=Math.hypot(camera.x-op[0],camera.z-op[2])<5.2;
        for(const [name,p] of Object.entries(g)){
          if(name.startsWith('far')){
            p.visible=name==='farJo'?!actorNear:!near;
            p.shift=name==='farJo'?[op[0],Math.abs(stride)*.04,op[2]]:[b.x,name==='farLoad'?m.sim.state.height*.55:0,b.z];continue;
          }
          if(name.startsWith('jo'))p.visible=actorNear;
          else if(!near){p.visible=false;continue;}
          else if(!name.startsWith('detail:')&&!['screen','mushroom','resetCap','selector','switchOn','switchOff','cabinetShell','underSignal','exitSignal','pneumaticLiftOption','hydraulicLiftOption','movingPallet'].includes(name)&&!name.startsWith('stored')&&!name.startsWith('kit')&&!interior.includes(name))p.visible=true;
          if(name==='kitFixed')p.visible=true;
          if(name.startsWith('detail:')){
            const item=name.slice(7),active=inspected?.m===m;p.visible=active;
            if(active){
              const pt=inspected.p,k=m.order?.progress[inspected.id]||0;
              const loose=(item.endsWith('A')&&k>=2&&k<9)||(item.endsWith('B')&&k>=4&&k<11);
              p.shift=[pt[0]+(loose&&item.startsWith('lead')?.05:0),pt[1],pt[2]+.105];
              const fuse=equipment.find(e=>e.id===inspected.id)?.type==='fuse';
              if(item==='piece'&&k>=(fuse?2:5)&&k<(fuse?5:8))p.visible=false;
              p.glow=k>=(fuse?5:8)&&item==='piece'?.16:0;
            }
          }else if(name.startsWith('jo'))p.shift=[op[0]-JO.position[0],Math.abs(stride)*.025,op[2]-JO.position[2]+(name==='joLegL'?stride*.12:name==='joLegR'?-stride*.12:0)];
          else{
            const delta=['platform','rollerMarks','movingPallet','dogNear','dogFar','mushroom'].includes(name)||name.startsWith('stored')?p.shift:[0,0,0];
            p.shift=[b.x+delta[0],delta[1],b.z+delta[2]];
          }
        }
      }
    }
  });
  let route=[],tracked=0,suspended=false,aim=null,inspected=null;
  const controls=createFpsControls({surface:canvas,stick,stickKnob:stick.firstElementChild,world,allowPointerLock:false,
    onUse:t=>onUse(t),onAim:t=>aim=t,onPause(){if(!suspended)controls.resume({lock:false});}});
  controls.resume({lock:false});if(saved)controls.restore(saved);
  // Only actionable, reachable surfaces receive a projected pick marker.
  const names=machines.map(m=>{const el=document.createElement('span');el.className='v2-person';el.textContent=m.operator;layer.append(el);return el;});
  const markers=new Map();for(const t of world.targets){
    const button=document.createElement('button');button.type='button';button.className='v2-pick';button.title=t.label;button.setAttribute('aria-label',t.label);
    button.dataset.object=t.key;button.dataset.post=t.m?.id||0;button.hidden=true;button.textContent='•';
    button.onclick=()=>{if(!suspended&&!t.hidden)onUse(t);};layer.append(button);markers.set(t,button);
  }
  function guide(id,object='door'){
    const dest=id?bay(id):{x:0,z:4.25},p=controls.pose;
    const rows=Math.floor((machines.length-1)/2);
    const row=clamp(Math.round((2.25-p.z)/5.5),0,rows);
    const lane=p.z>3?3.7:2.25-5.5*row;
    const local=serviceObjects[object]||serviceObjects.door;
    const end=id?[dest.x+local[0],dest.z+2.25]:[0,5.42];
    route=Math.abs(lane-end[1])<.15?[[p.x,lane],end]:[[p.x,lane],[0,lane],[0,end[1]],end];tracked=id;setActive(true);
  }
  function setActive(active){suspended=!active;if(active)controls.resume({lock:false});else{route=[];controls.suspend();}}
  function tick(dt,time,paint){
    const p=controls.pose;
    if(route.length&&!suspended){
      const [x,z]=route[0],dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz);
      if(len<.08){route.shift();if(!route.length){p.yaw=tracked?0:Math.PI;p.pitch=-.17;}}
      else{const step=Math.min(len,dt*3.1);walkFps(p,dx/len*step,dz/len*step,world);p.yaw=Math.atan2(dx,-dz);}
    }else controls.update(dt);
    if(!paint)return;
    for(const t of world.targets){
      if(t.key==='operator'){const pos=operatorPoint(t.m);t.p=[pos[0],1.5,pos[2]];}
      const m=t.m,part=t.key.startsWith('part/'),inside=part&&Object.values(deviceMap).includes(t.key.slice(5));
      const near=Math.hypot(t.p[0]-p.x,t.p[2]-p.z)<=t.range;
      t.hidden=!!inspected||!near||(m&&t.key!=='operator'&&p.z<bay(m.id).z+.94)||(part&&(!m.order||!['service','isolated'].includes(m.safety.state.stage)||inside&&!m.door))||
        (t.key==='vat'&&!m.door)||(t.key==='reset'||t.key==='test'||t.key==='stop'||t.key==='q1')&&m.door;
    }
    const camera=inspected?{x:inspected.p[0],y:inspected.p[1]+.025,z:inspected.p[2]+.57,pitch:-.05,yaw:0}:p;
    renderer.draw(camera,{}, {t:time});
    if(inspected)for(const button of layer.querySelectorAll('[data-gesture]')){
      const local=servicePins[button.dataset.gesture],point=inspected.p.map((n,i)=>n+local[i]+(i===2?.107:0));
      const projected=renderer.project(point);button.style.left=projected.x+'px';button.style.top=projected.y+'px';
    }
    machines.forEach((m,i)=>{
      const [x,,z]=operatorPoint(m),pt=renderer.project([x,1.98,z]),el=names[i];
      el.hidden=!!inspected||!pt.visible||pt.depth>13;
      if(!el.hidden){el.style.left=pt.x+'px';el.style.top=pt.y+'px';}
    });
    for(const [t,el] of markers){
      const proj=t.hidden||suspended?null:renderer.project(t.p);
      el.hidden=!proj?.visible;if(el.hidden)continue;
      el.style.left=proj.x+'px';el.style.top=proj.y+'px';el.classList.toggle('aimed',t===aim);
    }
    const display=host.querySelector('.v2-focus');display.textContent=route.length?'Trajet en cours':aim&&!aim.hidden?aim.label+' · E':'';
    onPose?.(p);
  }
  const cancel=()=>route=[];canvas.addEventListener('pointerdown',cancel);stick.addEventListener('pointerdown',cancel);
  const manual=e=>{if(/^(Key[WAZQSD]|Arrow)/.test(e.code))cancel();};window.addEventListener('keydown',manual);
  function inspect(m,id,gesture){
    closeInspection();setActive(false);inspected={m,id,p:offset(componentPosition(id),bay(m.id))};
    const labels={screwA:'Vis amont',leadA:'Conducteur amont',screwB:'Vis aval',leadB:'Conducteur aval',piece:'Corps de la pièce',bin:'Bac des pièces déposées',spare:'Rechange · '+equipment.find(e=>e.id===id).name,other:'Rechange incompatible'};
    for(const [key,label] of Object.entries(labels)){
      const button=document.createElement('button');button.type='button';button.className='v2-pick detail-pick';button.dataset.gesture=key;
      button.textContent='+';button.title=button.ariaLabel=label;button.onclick=()=>gesture(key);layer.append(button);
    }
  }
  function closeInspection(){inspected=null;layer.querySelectorAll('[data-gesture]').forEach(n=>n.remove());}
  return {tick,guide,setActive,inspect,closeInspection,interact(){controls.interact();controls.release();},pose:controls.pose,
    devices:key=>equipment.filter(p=>(deviceMap[p.id]||p.name)===key),
    destroy(){window.removeEventListener('keydown',manual);controls.destroy();renderer.destroy();}};
}
