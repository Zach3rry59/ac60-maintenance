import {cabinetKeys,variant,localFace} from './hs-catalog.js';
import {cabinetPoint,cabinetPin} from './hs-cabinet.js';
import {panels} from './hs-plant-line.js';
import {connections} from './ac60-hardware.js';
import {terminalState} from './hs-wiring.js';

const grey='879c9c',ivory='f6efdb',dark='192f39',orange='f7962b',teal='137572';
const blue='265986',yellow='f2be27',red='a4382a',green='8ef89a';
const holders=['Q4','Q8'],cuts=['Q3','Q5','Q6'],coils=['KM1','KM2','KM3','KM4'];
const shiftX=(poles,i)=>(i-(poles-1)/2)*.092/poles;
const z=-2.126,tag=(id,key)=>'cab:'+id+':'+key;
const railKey=key=>key==='KM3'||key==='KM4';
const closed=m=>m.controlPowered&&m.armed&&m.safetyHealthy;
const intact=(m,...pins)=>pins.every(ref=>!m.service?.[ref]?.cut&&!m.service?.[ref]?.loose);
const plc=m=>m.controlPowered&&intact(m,'U2:+','U2:0 V')&&!m.appliances?.U2?.fault;
const processor=m=>plc(m)&&!m.appliances?.MOD0?.fault;
function command(m,kind,value){
  return processor(m)&&!m.appliances?.MOD3?.fault&&m[kind]===value;
}
// Voyants pédagogiques. Les ordres et les retours ne sont pas interchangeables.
const lamps={
  U1:[['24 V',m=>m.controlPowered]],U2:[['Alim.',plc]],U3:[['Secteur',m=>m.drivePowered],['Marche',m=>!!m.conveyor]],
  KA1:[['Alim.',m=>m.controlPowered&&intact(m,'KA1:A1+','KA1:A2−')],['Sorties',closed]],
  MOD0:[['CPU',processor]],
  MOD1:[['B5',m=>processor(m)&&!m.appliances?.MOD1?.fault&&m.underSensor&&intact(m,'MOD1:I0.1.8','X2:43','X2:44','X2:45')],
    ['B6',m=>processor(m)&&!m.appliances?.MOD1?.fault&&m.exitSensor&&intact(m,'MOD1:I0.1.9','X2:46','X2:47','X2:48')]],
  MOD3:[['6',m=>command(m,'commandedConveyor','feed')],['7',m=>command(m,'commandedConveyor','eject')],
    ['8',m=>command(m,'commandedLift','up')],['9',m=>command(m,'commandedLift','down')]]
};
const lightOffset=(n,i)=>-.039+i*.018;
const position=(key,id)=>{const [u,v]=localFace(key);return [u+panels[id],v];};
export function deviceSigns(label,id){
  const marks=[];
  for(const key of cabinetKeys){
    if(key==='Q1'||key==='X2')continue;
    const [u,v]=position(key,id),d=variant(key),group=tag(id,railKey(key)||key==='Q2'?key:'back');
    const text=key+(d.option?' *':'');
    marks.push(label(text,u,v+.048,-2.131,.079,.014,d.family==='safety'?'edbd2d':dark,d.family==='safety'?dark:ivory,0,group));
  }
  return marks;
}

export function buildDevices({box,cyl,group}){
  group('trim');
  for(const key of cabinetKeys){
    if(key==='Q1'||key==='X2')continue;
    const [x,y]=localFace(key);
    box(x,y+.048,-2.137,.085,.016,.009,grey);
    if(holders.includes(key)){
      const n=variant(key).poles;
      for(let i=0;i<n;i++){
        const u=x+shiftX(n,i);
        box(u,y,z-.007,.079/n,.043,.005,dark);
        for(const dir of [-1,1])box(u,y+dir*.016,z-.004,.013,.006,.003,'b48448');
      }
    }
    if(cuts.includes(key)){
      box(x,y,z-.004,.089,.036,.006,'364650');
      if(key==='Q3'){
        box(x-.032,y,z+.001,.021,.029,.006,ivory);
        cyl([x-.032,y,z+.004],[x-.032,y,z+.008],.007,yellow,9);
      }else{
        cyl([x+.032,y,z],[x+.032,y,z+.009],.011,grey,10);
        box(x+.032,y,z+.009,.003,.014,.002,dark);
      }
    }
    if(key==='KA1'){
      box(x,y,z+.002,.106,.039,.006,yellow);
      box(x+.012,y,z+.006,.061,.025,.004,dark);
      for(let i=0;i<5;i++)box(x-.009+i*.011,y,z+.008,.005,.014,.002,grey);
    }
    if(key==='U1'){
      for(let i=0;i<7;i++)box(x-.01+i*.008,y,z-.009,.003,.034,.019,dark);
      box(x-.024,y,z-.004,.006,.038,.016,teal);
    }
    if(key==='U3'){
      box(x,y,z-.005,.093,.027,.009,dark);
      box(x+.015,y,z,.041,.016,.003,'426b69');
    }
    if(key==='U2'||key.startsWith('MOD')){
      box(x,y,z-.007,.094,.035,.01,blue);
      if(key==='MOD0'||key==='MOD5'){
        const count=key==='MOD5'?5:1;
        for(let i=0;i<count;i++){
          const px=x+.034-i*.017;
          box(px,y-.002,z,.014,.017,.007,dark);
          box(px,y-.01,z+.002,.006,.004,.004,grey);
          for(let j=0;j<3;j++)box(px-.004+j*.004,y+.003,z+.004,.0015,.005,.002,'d1ac52');
        }
      }
    }
    if(['XR0','XR2','X1'].includes(key)){
      for(const pin of variant(key).pins){
        const [u,v]=pin.offset;
        box(x+u,y+v*.316,z-.005,.011,.014,.007,pin.name==='N'?'308ac2':'d3c3a9');
      }
    }
    if(key==='XP1'){
      cyl([x,y,z-.013],[x,y,z-.002],.023,ivory,12);
      for(const dir of [-1,1])cyl([x+.011*dir,y,z-.003],[x+.011*dir,y,z],.005,dark,8);
    }
    if(key==='XF1'||key==='XM1'){
      box(x,y,z-.005,.081,.037,.007,dark);
      box(x,y,z,.063,.029,.006,grey);
      for(const pin of variant(key).pins){
        const [u,v]=pin.offset;
        cyl([x+u*.653,y+v*.172,z],[x+u*.653,y+v*.172,z+.006],.0035,ivory,7);
      }
    }
    if(key==='R1'){
      cyl([x,y,z-.008],[x,y,z+.006],.024,dark,16);
      cyl([x,y,z+.006],[x,y,z+.013],.019,grey,12);
    }
    for(const [i] of (lamps[key]||[]).entries()){
      const u=x+lightOffset(lamps[key].length,i);
      cyl([u,y,z+.004],[u,y,z+.009],.0053,dark,8);
    }
  }
  for(const key of holders){
    const [x,y]=localFace(key),n=variant(key).poles;
    group('drawer'+key);
    box(x,y+.012,z+.003,.094,.013,.009,blue);
    for(let i=0;i<n;i++){
      const u=x+shiftX(n,i);
      box(u,y,z,.084/n,.039,.007,teal);
      box(u,y+.013,z+.008,.077/n,.003,.002,ivory);
    }
    for(let i=0;i<n;i++){
      const u=x+shiftX(n,i);
      group(key+'fuse'+i);
      cyl([u,y-.016,z],[u,y+.016,z],.006,ivory,10);
      for(const d of [-1,1])cyl([u,y+.012*d,z],[u,y+.017*d,z],.0067,grey,10);
      cyl([u,y+.003,z],[u,y+.007,z],.0062,orange,10);
    }
  }
  for(const key of cuts){
    const [x,y]=localFace(key);
    group('switch'+key);
    const u=x+(key==='Q3'?.013:-.012);
    box(u,y+.01,z+.003,.056,.012,.014,key==='Q3'?blue:dark);
    box(u,y+.012,z+.011,.047,.003,.003,ivory);
    group('trip'+key);
    box(u,y+.011,z+.003,.024,.007,.004,orange);
  }
  for(const key of coils){
    const [x,y]=localFace(key);
    group('plunger'+key);
    box(x-.011,y,z-.004,.029,.011,.005,'afc2be');
    box(x-.011,y,z,.023,.003,.003,red);
    if(railKey(key)){
      group('clip'+key);
      box(x,y-.045,z-.021,.023,.011,.014,orange);
      box(x,y-.045,z-.014,.015,.003,.002,dark);
    }
  }
  for(const [key,items] of Object.entries(lamps)){
    const [x,y]=localFace(key);
    for(const [i] of items.entries()){
      group(key+'Led'+i);
      const u=x+lightOffset(items.length,i);
      cyl([u,y,z+.009],[u,y,z+.012],.0042,green,8);
    }
  }
  const [x,y]=localFace('XM1');
  group('capXM1');box(x,y,z+.007,.051,.019,.011,teal);
  box(x+.017,y,z+.014,.008,.017,.003,yellow);
  group('dialR1');box(0,.01,0,.0036,.013,.003,ivory);
}

export function moveDevices(local,s,id,m,show){
  const x=panels[id];
  const visible=(key,value=true)=>{const p=local(key);p.visible=!!(show&&value);return p;};
  visible('trim');
  for(const key of holders){
    const p=m.appliances?.[key],n=variant(key).poles;
    visible('drawer'+key).shift=[x,p?.open?-.062:0,p?.open?.011:0];
    for(let i=0;i<n;i++)visible(key+'fuse'+i,p?.open&&p.fuses[i]);
  }
  for(const key of cuts){
    const p=key==='Q6'?m.reverser:m.appliances?.[key];
    visible('switch'+key).shift=[x,p?.tripped?-.01:p?.open?-.021:0,0];
    visible('trip'+key,p?.tripped);
  }
  for(const key of coils){
    const p=m.reverser?.[key],mounted=!railKey(key)||p?.mounted;
    const active=key==='KM1'?closed(m):m.reverser?.active===key;
    visible('plunger'+key,mounted).shift=[x,active?.009:0,0];
    if(railKey(key))visible('clip'+key,mounted).shift=[x,p?.latched?0:-.012,0];
  }
  for(const [key,items] of Object.entries(lamps))
    for(const [i,[,on]] of items.entries())visible(key+'Led'+i,show&&on(m)).glow=.67;
  const [u,y]=localFace('R1'),angle=(.5-(m.appliances?.R1?.setting??100)/100)*4.68;
  const c=Math.cos(angle),sn=Math.sin(angle);
  visible('dialR1').matrix=[c,sn,0,0,-sn,c,0,0,0,0,1,0,x+u,y,z+.015,1];
  visible('capXM1').shift=[x,m.appliances?.XM1?.open?-.054:0,0];
}

export function deviceStatus(m,key){
  const d=variant(key),p=key==='Q6'?m.reverser:m.appliances?.[key],contact=m.reverser?.[key];
  if(key==='Q1')return (m.q1Closed?'I':'O')+' · Poignée sur le flanc';
  if(holders.includes(key))return p?.open?'Tiroir ouvert · '+p.fuses.filter(Boolean).length+' / '+d.poles:'Tiroir fermé';
  if(cuts.includes(key))return p?.tripped?'Déclenché':p?.open?'Ouvert':'Fermé';
  if(railKey(key)&&!contact?.mounted)return 'Rail libre';
  if(coils.includes(key))return (key==='KM1'?closed(m):m.reverser?.active===key)?'Armature attirée':'Armature au repos';
  if(key==='R1')return 'Consigne '+(p?.setting??100)+' %';
  if(key==='XM1'||key==='XF1')return m.appliances?.XM1?.open?'Bouchon décroché':'Bouchon en place';
  return lamps[key]?.map(([name,on])=>name+' '+(on(m)?'●':'○')).join('  ')||d.label;
}

const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export function createDeviceGesture({host,s,station,component:key,plant,project,save,sound,notify,done}){
  const d=variant(key),point=cabinetPoint(station,key);
  const root=document.createElement('div');
  root.className='hs-handwork';root.dataset.component=key;root.dataset.station=station;
  root.innerHTML='<svg aria-hidden="true"><path/><path/></svg><output><span aria-live="polite"></span><button type="button" aria-label="Quitter le geste" data-leave-device>×</button></output>';
  const [lines,focus]=root.querySelectorAll('path'),caption=root.lastElementChild;
  caption.lastElementChild.onclick=done;
  host.append(root);
  const machine=()=>plant.machines[station];
  let grips=[],signature,drag,pinIndex=0,dead=false,captionText='';
  function hint(text){
    const value=key+' · '+text;
    if(value!==captionText){captionText=value;caption.firstElementChild.textContent=value;}
  }
  function inspect(){
    const m=machine(),pin=d.pins[pinIndex],ref=pin.name;
    const state=terminalState(m,key,ref),actual=connections(key,ref,m.q2,m.reverser);
    const wire=state.parked?'extrémité garée':state.loose?'vis libre':actual.length?'fil '+actual.map(l=>l.wire).join(' / '):'sans liaison au folio';
    const node=grips.find(g=>g.op==='inspect');
    if(node)node.p=cabinetPin(station,key,ref);
    hint(ref+' · '+pin.role+' · '+wire+' · folio '+(pin.page-1));
  }
  function add(op,x,y,p,label,description,direction,index){
    const b=document.createElement('button');
    b.type='button';b.dataset.handwork=op;
    if(index!=null)b.dataset.index=index;
    b.ariaLabel=key+' · '+description;
    b.textContent=label;
    const g={op,x,y,p,b,description,direction,index};
    b.onpointerdown=e=>{
      if(drag||e.button!==0||dead)return;
      e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);
      drag={g,id:e.pointerId,x:e.clientX,y:e.clientY};b.classList.add('hw-grab');
      if(op==='inspect')inspect();else hint(description);
    };
    b.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const delta=distance(e);
      b.classList.toggle('hw-ready',valid(delta));
      const amount=clamp(delta,-39,39)+'px';
      b.style.translate=direction===0?amount+' 0':'0 '+amount;
    };
    b.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const delta=distance(e),ready=valid(delta);
      cancel();
      if(op==='inspect'){
        pinIndex=(pinIndex+(delta<0?-1:1)+d.pins.length)%d.pins.length;
        inspect();return;
      }
      if(!ready){hint(description);return;}
      perform(g,delta);
    };
    b.onpointercancel=b.onlostpointercapture=cancel;
    b.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){
        e.stopPropagation();e.preventDefault();
        if(op==='inspect'){pinIndex=(pinIndex+1)%d.pins.length;inspect();}
        else perform(g,e.shiftKey?-1:1);
      }
    };
    b.onpointerenter=()=>{if(!drag)op==='inspect'?inspect():hint(description);};
    grips.push(g);root.append(b);
  }
  function distance(e){
    return drag.g.direction===0?e.clientX-drag.x:e.clientY-drag.y;
  }
  function valid(delta){
    const dir=drag.g.direction;
    return (dir===0?Math.abs(delta):delta*dir)>=26;
  }
  function perform(g,delta){
    if(dead)return;
    const r=plant.appliance(station,key,g.op,g.op==='dial'?delta:g.index);
    if(!r.ok){hint(r.text);return;}
    save();sound('click');notify(r.text);
    if(g.op==='holder'||g.op==='shut'||g.op==='insert'||g.op==='remove'){done();return;}
    signature='';draw();
  }
  function cancel(){
    if(!drag)return false;
    const {g:{b},id}=drag;drag=null;
    if(b.hasPointerCapture(id))b.releasePointerCapture(id);
    b.style.removeProperty('translate');b.classList.remove('hw-grab','hw-ready');
    return true;
  }
  function build(m){
    cancel();
    for(const g of grips)g.b.remove();
    grips=[];
    const p=key==='Q6'?m.reverser:m.appliances?.[key];
    const status=deviceStatus(m,key);
    let direction='';
    if(holders.includes(key)){
      const open=p.open;
      direction=open?'Tire une cartouche ou remonte le tiroir.':'Tire le tiroir vers le bas.';
      add(open?'shut':'pull',0,58,[point[0],point[1]+(open?-.05:.012),z+.009],open?'↑':'↓',direction,open?-1:1);
      if(open)p.fuses.forEach((f,i)=>{
        const title=d.contacts[i].join('–');
        add(f?'remove':'insert',(i-(d.poles-1)/2)*58,-52,[point[0]+shiftX(d.poles,i),point[1],z+.007],title,
          title+(f?' · '+f.rating+' · '+d.format+' · tirer vers le bas':' · logement vide · pousser la cartouche vers le haut'),f?1:-1,i);
      });
    }else if(cuts.includes(key)){
      const open=p.open&&!p.tripped;
      direction=open?'Remonte le levier.':'Abaisse le levier.';
      add(open?'on':'off',0,57,point,open?'↑':'↓',direction,open?-1:1);
    }else if(railKey(key)){
      const mounted=m.reverser[key].mounted;
      direction=mounted?'Pour déposer, gare les fils et libère le clip.':'Pousse le contacteur vers le rail.';
      add('holder',0,57,point,mounted?'↓':'↑',mounted?'Tire le contacteur vers le bas.':direction,mounted?1:-1);
    }else if(key==='XM1'||key==='XF1'){
      const open=m.appliances.XM1.open;
      direction=open?'Pousse le bouchon vers le haut.':'Tire le bouchon vers le bas.';
      add('plug',0,57,point,open?'↑':'↓',direction,open?-1:1);
    }else if(key==='R1'){
      direction='Glisse à gauche ou à droite.';
      add('dial',0,57,point,'↔',direction,0);
    }
    const p0=cabinetPin(station,key,d.pins[pinIndex].name);
    add('inspect',holders.includes(key)&&p.open?119:0,-58,p0,'↔','Parcourir les repères.',0);
    hint([d.rating,d.format,d.option?'Départ optionnel':null,status,direction||'Glisse pour suivre les bornes.'].filter(Boolean).join(' · '));
  }
  function draw(){
    if(dead)return;
    const origin=project(point),m=machine();
    if(!origin?.visible){cancel();root.hidden=true;return;}
    root.hidden=false;
    const now=deviceStatus(m,key);
    if(now!==signature){signature=now;build(m);}
    const w=host.clientWidth,h=host.clientHeight;
    const x=clamp(origin.x,147,w-147),y=clamp(origin.y,116,h-156);
    let path='',active='';
    for(const g of grips){
      const p=project(g.p),u=Math.round(x+g.x),v=Math.round(y+g.y);
      if(u!==g.u||v!==g.v){g.u=u;g.v=v;g.b.style.left=u+'px';g.b.style.top=v+'px';}
      if(!p)continue;
      const line='M'+Math.round(p.x)+' '+Math.round(p.y)+'L'+u+' '+v;
      if(g===drag?.g)active=line;else path+=line;
    }
    lines.setAttribute('d',path);focus.setAttribute('d',active);
    caption.style.top=(y+130<h-85?y+114:y-109)+'px';
    caption.style.left=clamp(x,Math.min(w/2,220),Math.max(w/2,w-220))+'px';
  }
  return {draw,cancel,destroy(){dead=true;cancel();root.remove();}};
}
