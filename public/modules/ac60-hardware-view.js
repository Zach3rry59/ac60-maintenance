import {lockSlide,operateBreaker} from './ac60-mechanisms.js';
import {lockModel} from './ac60-tool-models.js';
import {channels,buildLoom,buildLid,tails} from './ac60-loom.js';
import {ranges,probePair} from './ac60-instruments.js';
import {grip,rotary,downstreamBar} from './ac60-gestures.js';
import {workMotion} from './ac60-view-motion.js';
import {atelierIcon} from './ac60-icons.js';
import {bindToolTaps} from './ac60-play-input.js';
import {attachLeads} from './ac60-probe-leads.js';
import {pairIds,kmLeads,stock as contactorStock} from './ac60-contactors.js';
import {leads,poles,ratings} from './ac60-q2.js';
import {device,devices,sections,connections,links,terminalPosition,hardwareShape,selectorModes} from './ac60-hardware.js';
import {ac60Observation,ac60ProbeForTerminal} from './ac60-workshop-state.js';

const make=(tag,cls,label)=>{const el=document.createElement(tag);el.className=cls||'';if(label)el.textContent=label;return el;};
function action(parent,label,fn){
  const el=make('button','',label);el.type='button';el.onclick=fn;parent.append(el);return el;
}

export function showHardware(host,zone,machine,{initial,initialPin,view,tester,handMeter,follow,showFolio,repairs,repair,changeMode,onProbe,meter,perform,worldCamera,layout,workQ2,releaseQ2,remember,inventory,onChange,equipment={tool:''}}){
  const docs=['kp','kh'].includes(zone),plant=machine.installation;
  const items=docs||!plant?devices.filter(item=>item.section===zone):plant.section(zone);
  const {rows,positions,width,height}=layout;
  let zoom=1,selected=items.find(d=>d.id===initial),angle=-.085,elevation=.08,tool='',pin=selected?.pins.some(p=>p.name===initialPin)?initialPin:'',dirty=true,previous='',panX=view?.panX||0,panY=view?.panY||0,back=!!initialPin&&initial==='S8',stopped=false;
  const top=make('div','hw-top'),title=make('strong'),tools=make('div','hw-tools'),stage=make('div','hw-stage'),surface=stage,layer=make('div','hw-labels'),info=make('div','hw-info');
  stage.setAttribute('aria-label',sections[zone]+' en trois dimensions');stage.append(layer);top.append(title,tools);host.replaceChildren(top,stage,info);
  const pair=machine.sim.state.reverser,q2=machine.sim.state.q2,partQ2=device('Q2');
  let implement=equipment.tool,spare=ratings[0],message='';
  const cables=attachLeads(host);
  let selectorAngle=null,drawerTravel=null,flipped=0;
  const brands=['Q1','KM3','KM4','Q2','KA1','S8','0V11'];
  const probes=probePair();
  let projectedAt=0,frames=0,nextReading=0;
  let vatTimer=0;
  if(view)({zoom,angle,elevation,spare,back}=view);
  const heldKind=()=>inventory?inventory.at('main')?.kind:handMeter?'meter':equipment.tool;
  function syncTool(){
    const kind=heldKind();
    tool=tester?tester.next():kind==='meter'?probes.active:'';
    implement=tool?'':['driver','pliers'].includes(kind)?kind:kind==='part'||!kind&&equipment.tool==='hand'?'hand':'';
  }
  function blank(){
    projectedAt=frames=0;
    probes.suspend();
    meter.clear?.();
    host.dataset.measured='false';
    const lcd=host.querySelector('.hw-instrument .hw-reading');
    if(lcd)lcd.textContent='— — —';
  }
  function clear(){probes.clear();blank();}
  function selectTool(kind,color){
    if(inventory&&!inventory.equip(kind)){
      message='Outil hors de portée · vérifie son emplacement.';refresh();return;
    }
    if(kind!=='meter'||!color)clear();
    if(color)probes.arm(color);
    equipment.tool=kind==='meter'?'':kind;
    syncTool();
    if(!inventory){tool=kind==='meter'?probes.active:'';implement=equipment.tool;}
    message='';onChange?.();refresh();
  }
  function place(ref,node){
    if(!tool||tester||docs)return;
    if(!probes.place(ref,node)){
      probes.remove(tool);message='Point hors du modèle de mesure.';
    }else message='';
    blank();tool=probes.active;
  }
  function resolvePin(item,p){
    return ac60ProbeForTerminal(p.page,/^[IQ]0\./.test(p.name)?p.name:item.id+':'+p.name);
  }
  function instrument(){
    const box=make('div','hw-actions hw-instrument');
    info.append(box);
    for(const [id,label] of [['','Repérage'],['red','Pointe rouge'],['black','Pointe noire']]){
      const b=action(box,label,()=>{
        if(id)return selectTool('meter',id);
        if(heldKind()==='meter')inventory?.stow();
        clear();tool='';equipment.tool=implement='';onChange?.();refresh();
      });
      b.ariaLabel=b.title=label;
      if(id){b.dataset.probeKey=id;bindToolTaps(b,7);}
      b.textContent=id==='red'?'V Ω':id==='black'?'COM':'Ranger';
      b.setAttribute('aria-pressed',String(tool===id));
    }
    const dial=make('select');dial.ariaLabel='Calibre du multimètre';
    for(const mode of ranges)dial.append(new Option(mode,mode));dial.value=meter.range();
    dial.onchange=()=>{meter.setRange(dial.value);refresh();};
    box.prepend(dial);box.prepend(make('output','hw-reading',probes.reported?meter.reading():'— — —'));
    const dialKey=action(box,'',()=>{dial.selectedIndex=(dial.selectedIndex+1)%ranges.length;dial.onchange();});
    dialKey.title=dialKey.ariaLabel='Tourner le sélecteur';dialKey.className='dial-knob';
    rotary(dialKey,{start:(dial.selectedIndex-1)*46,min:-46,max:92,
      commit:v=>{dial.selectedIndex=Math.round(v/46)+1;dial.onchange();}});
    return box;
  }
  syncTool();
  if(!tester)blank();
  const qpos=pin=>terminalPosition(partQ2.pins.findIndex(p=>p.name===pin),4);
  const parkKm=i=>[(i%5-2)*.19,-.395-Math.floor(i/5)*.112,.25];
  const parking=i=>[(i-1.5)*.19,-.43,.25];
  const cabinet=zone==='cabinet';
  const ways=cabinet?channels(layout):[];
  const covers=machine.ducts??={};
  const lidMotion=new Map();
  const travel={},wireEnds=new Map();
  let until=0;
  function animate(seconds=.34){until=performance.now()+seconds*1000;dirty=true;}
  const interpolate=(key,value,speed=.24)=>{
    const target=Number(value),now=performance.now();
    const previous=travel[key]??{value:target,at:now};
    const amount=Math.max(0,Math.min(1,(now-previous.at)/1000/speed));
    const delta=target-previous.value;
    const pos=previous.value+Math.sign(delta)*Math.min(amount,Math.abs(delta));
    travel[key]={value:pos,at:now};
    if(Math.abs(target-pos)>.001)until=Math.max(now+100,until);
    return pos;
  };
  // Geometry is cached by the camera. Rebuild only endpoint metadata for
  // each live inspection, including after a visit to the schematic.
  if(cabinet)for(const item of items){
    for(const lead of item.id==='Q2'?leads:kmLeads[item.id]||[])
      wireEnds.set(item.id+'-wire-'+lead.id,tails(layout,item,lead));
  }
  const wireShape=(g,item,l,color)=>{
    const key=item.id+'-wire-'+l.id;

    g.group(key);
    g.box(0,0,0,.026,.046,.026,'dfd6ae');
    g.box(0,0,.017,.024,.013,.008,'667571');
    g.group(key+'-tail');g.cyl([0,0,0],[0,1,0],.014,color,7);
  };
  const positionWire=(parts,key,end)=>{
    const wire=parts[key],tail=parts[key+'-tail'];
    const pos=end.map((v,i)=>interpolate(key+'@'+i,v,.24));
    wire.shift=pos;wire.visible=tail.visible=!back;tail.link=[pos,wireEnds.get(key)];
  };
  const renderer=worldCamera(machine,zone,g=>{
    g.group('backplate');g.box(0,0,-.24,width,height,.16,'a4b2ad');
    for(const sy of [-1,1])g.box(0,sy*height/2,-.06,width+.12,.09,.38,'586e70');
    for(const sx of [-1,1])g.box(sx*width/2,0,-.06,.09,height,.38,'586e70');
    if(cabinet){
      buildLoom(g,layout);
      for(const [i] of ways.entries()){g.group('lid'+i);buildLid(g,layout,i);}
    }else for(const row of rows){
      const y=positions.get(row[0])[1];g.box(0,y,-.101,width-.25,.12,.15,'d9e3de');
      g.box(0,y-.44,-.06,width-.18,.11,.15,zone==='air'?'597f8d':'738983');
      for(let x=-width/2+.21;x<width/2-.14;x+=.19)g.box(x,y-.41,.026,.027,.063,.024,'495d5e');
    }
    const airCircuit=zone==='air'||zone==='kp';
    if(airCircuit){
      const endpoints=new Map();
      for(const item of items)item.pins.forEach((pin,i)=>{
        const [x,y]=positions.get(item.id),[dx,dy]=terminalPosition(i,item.pins.length);
        endpoints.set(item.id+':'+pin.name,[x+dx,y+dy,.216]);
      });
      g.group('tubes');
      let lane=0;
      for(const link of links.filter(l=>l.page===(zone==='air'?16:17))){
        const a=endpoints.get(link.a),b=endpoints.get(link.b);
        if(!a||!b||a[0]===b[0]&&a[1]===b[1])continue;
        const bend=Math.min(a[1],b[1])-.16-(lane++%4)*.036;
        const route=[a,[a[0],a[1]-.072,.27],[a[0]+.06,bend,.28],[b[0]-.06,bend,.28],[b[0],b[1]-.072,.27],b];
        for(let j=1;j<route.length;j++)g.rod(route[j-1],route[j],.014,'39799a');
      }
    }
    for(const item of items){
      const [x,y,z]=positions.get(item.id);g.group(item.id);hardwareShape(g,item,x,y,z,1,item.id==='Q2'&&!!q2||item.id==='Q1'||item.id==='0V11'||item.id==='Q6');
      if(item.id==='Q6'&&pair){
        g.group('breaker-toggle');
        g.box(x,y+.05,.247,.626,.096,.088,'244f73');
        for(let i=0;i<4;i++)g.box(x,y+.018+i*.02,.292,.59,.007,.012,'537b98');
        g.group('breaker-lug');lockSlide(g,x+.25,y-.14,.253);
        g.group('breaker-lock');lockModel(g,x+.25,y-.239,.288,1.21);
      }
      if(['Q1','0V11'].includes(item.id)){
        g.group('turn-'+item.id);
        const yy=y+(item.id==='Q1'?0:.205);
        g.box(x,yy,.197,.09,.43,.09,'8a271f');
        g.box(x,yy,.244,.082,.415,.038,'d3482d');
        g.box(x,yy+.126,.266,.016,.111,.008,'f8df99');
      }
      if(pair&&pairIds.includes(item.id)){
        g.group(item.id+'-clip');g.box(x+.088,y-.162,.23,.17,.054,.045,'c0b49a');g.box(x+.088,y-.172,.257,.083,.012,.014,'4e5952');
        g.group(item.id+'-indicator');g.box(x-.12,y+.065,.232,.13,.025,.014,'edbe60');
        for(const lead of kmLeads[item.id]){
          wireShape(g,item,lead,Number(lead.id)>999?'3a678d':'484544');
        }
        continue;
      }
      if(item.id==='Q2'&&q2){
        g.group('drawer-Q2');
        for(const side of [-1,1]){
          const center=x+.178*side;
          g.box(center,y+.023,.245,.292,.203,.082,'456e89');
          g.box(center,y+.065,.291,.263,.082,.023,'d2ded5');
          g.box(center,y-.021,.287,.226,.058,.018,'254556');
          for(let n=0;n<3;n++)g.box(center,y-.037+n*.018,.305,.178,.007,.015,'7e9ca4');
        }
        g.box(x,y+.122,.276,.59,.032,.078,'386278');
        g.box(x,y+.135,.306,.56,.009,.022,'8eafb8');
        g.group('clip-Q2');g.box(x,y-.265,.19,.16,.075,.05,'9caea9');
        for(const [i,l] of leads.entries()){
          wireShape(g,item,l,i<2?'55413a':'343b43');
        }
        for(const i of [0,1]){g.group('cart-'+i);const xx=x+(i-.5)*.35;g.cyl([xx,y-.093,.24],[xx,y+.093,.24],.042,'dedbc9',14);
          for(const sy of [-1,1])g.cyl([xx,y+sy*.078,.24],[xx,y+sy*.104,.24],.045,'a6b0a9',12);}
        continue;
      }
      if(cabinet)continue;
      const air=zone==='air'||zone==='kp';
      for(const [i,p] of item.pins.entries()){
        if(air||!connections(item.id,p.name).length||i>7||item.id==='S8')continue;
        const [dx,dy]=terminalPosition(i,item.pins.length),sg=dy<0?-1:1;
        const col=air?'397da3':(/^Q|^KM/.test(item.id)?['51403b','3f4245','777773']:['447b9a','815443','476778'])[i%3];
        g.rod([x+dx,y+dy,.155],[x+dx,y+sg*.36,.08],.012,col);
        g.rod([x+dx,y+sg*.36,.08],[x+dx+.044,y+sg*.42,0],.012,col);
      }
    }
    if(positions.has('0Z10')){
      const [x,y]=positions.get('0Z10');
      g.group('needle');
      g.rod([x+.22,y-.075,.225],[x+.22,y+.013,.225],.006,'ae3323');
      g.cyl([x+.22,y-.075,.222],[x+.22,y-.075,.234],.013,'394549',10);
    }
    if(positions.has('S8')){
      const [x,y]=positions.get('S8');
      g.group('handle-S8');
      g.box(x,y+.036,.234,.095,.284,.064,'1d272c');
      g.rod([x,y-.073,.24],[x,y+.169,.24],.056,'273337');
      g.rod([x,y+.065,.298],[x,y+.148,.298],.012,'efefe4');
    }
    return {};
  },parts=>{
    for(const [i] of ways.entries()){
      const lid=parts['lid'+i],v=lidMotion.get(i)??interpolate('lid'+i,!!covers[i],.44);
      lid.visible=v<.999;
      lid.shift=[0,-v*v*height*1.14,Math.sin(v*Math.PI/2)*.94];
    }
    if(parts['breaker-toggle']){
      const off=interpolate('breaker',pair.open||pair.tripped,.16);
      const tab=interpolate('breakerTab',!!pair.tab);
      const locked=interpolate('breakerLock',!!inventory?.mounted(machine,'Q6'),.32);
      parts['breaker-toggle'].shift=[0,-off*.11,0];
      parts['breaker-lug'].shift=[0,.091*(1-tab),-.065*(1-tab)];
      parts['breaker-lock'].shift=[0,.043*(1-locked),.26*(1-locked)];
      parts['breaker-lock'].visible=locked>.001;
    }
    parts.backplate.visible=!back&&zone!=='pulpit'&&zone!=='field';
    for(const item of items)parts[item.id].visible=!back||item===selected;
    for(const id of ['Q1','0V11'])if(positions.has(id)){
      const [x,y]=positions.get(id),handle=parts['turn-'+id],powered=id==='Q1'?machine.sim.state.power:!machine.safety.state.airIsolated;
      handle.visible=!back;
      handle.pivot=[x,y+(id==='Q1'?0:.205),-interpolate('turned'+id,powered)*Math.PI/2];
    }
    function inHand(part,bench,x){
      part.flip=null;
      if(!bench.mounted&&bench.inHand&&!back){
        part.visible=true;part.shift=[0,0,.148*interpolate('hand'+x,true)];part.flip=[x,.05,flipped];
      }else part.shift=[0,0,.148*interpolate('hand'+x,false)];
    }
    for(const id of pairIds)if(pair&&parts[id]){
      const [x,y]=positions.get(id),item=device(id),fitting=pair[id];parts[id].visible=fitting.mounted&&!back;
      const clip=parts[id+'-clip'];clip.visible=parts[id].visible;clip.shift=[0,-interpolate(id+'clip',!fitting.latched,.14)*.019,0];
      parts[id+'-indicator'].visible=parts[id].visible&&pair.active===id;
      inHand(parts[id],fitting,x);
      kmLeads[id].forEach((l,i)=>{const pin=fitting.positions[l.id];
        const [dx,dy,dz]=pin?terminalPosition(item.pins.findIndex(p=>p.name===pin),item.pins.length):parkKm(i);
        positionWire(parts,id+'-wire-'+l.id,[x+dx,y+dy,dz+(pin&&!fitting.tight[pin] ? .048 : .016)]);});
    }
    if(q2&&parts.Q2){
      const [x,y]=positions.get('Q2');parts.Q2.visible=q2.mounted&&!back;
      const drawer=parts['drawer-Q2'],clip=parts['clip-Q2'];drawer.visible=clip.visible=parts.Q2.visible;
      inHand(parts.Q2,q2,x);
      const pulled=drawerTravel??interpolate('drawer',!q2.closed);
      if(drawerTravel!=null)travel.drawer={value:pulled,at:performance.now()};
      drawer.shift=[0,-.235*pulled,.05*pulled];clip.shift=[0,-interpolate('qclip',!q2.latched,.14)*.055,0];
      leads.forEach((l,i)=>{const pin=q2.positions[l.id],[dx,dy,dz]=pin?qpos(pin):parking(i);
        positionWire(parts,'Q2-wire-'+l.id,[x+dx,y+dy,dz+(pin&&!q2.tight[pin] ? .048 : .016)]);});
      for(const i of [0,1]){
        const v=interpolate('cartridge'+i,!q2.fuses[i],.2);
        parts['cart-'+i].visible=!back&&q2.mounted&&pulled>.08&&v<.999;
        parts['cart-'+i].shift=[0,-.219*v,.44*v];
      }
    }
    if(parts.needle){
      const [x,y]=positions.get('0Z10');
      parts.needle.pivot=[x+.22,y-.075,-2+.5*downstreamBar(machine.safety.state)];
    }
    if(parts['handle-S8']){
      const [x,y]=positions.get('S8');
      const i=selectorModes.findIndex(([mode])=>machine.sim.state.driveSelector===mode);
      parts['handle-S8'].visible=!back;
      parts['handle-S8'].pivot=[x,y,selectorAngle??(i-1)*.84];
    }
  });
  let markers=[],zoomButton=null;
  function marker(label,p,fn,attr,value){
    const el=action(layer,label,fn);
    // A hit target becomes actionable only when its final projection is known.
    el.hidden=true;el.dataset[attr]=value;markers.push([el,p]);
    return el;
  }
  function vatControls(){
    const deck=make('div','hw-actions hw-toolbox vat-controls');
    deck.dataset.vatProbes='';deck.dataset.need=tester.missing()||'';
    const target=tester.missing();
    const text=tester.message||(target?'Zone '+tester.id+' · '+target.split(':')[1]:'VAT');
    const lcd=make('output','hw-reading',text);deck.append(lcd);info.append(deck);
    for(const [color,label] of [['black','COM'],['red','+']]){
      const lead=action(deck,label,()=>{tool=color;refresh();});
      lead.ariaLabel=color==='black'?'Pointe noire du VAT':'Pointe rouge du VAT';
      lead.dataset.probeKey=color;lead.setAttribute('aria-pressed',String(color===tool));
    }
    const parts=selected?[selected]:items;
    for(const item of parts){
      const [x,y]=positions.get(item.id);
      if(!selected)marker(item.id,[x,y-.08,.31],()=>choose(item),'device',item.id);
      for(const [i,p] of item.pins.entries()){
        const ref=item.id+':'+p.name,node=ac60ProbeForTerminal(p.page,ref);
        if(!node)continue;
        const [dx,dy,dz]=terminalPosition(i,item.pins.length);
        const el=marker(p.name,[x+dx,y+dy,dz+.015],()=>{
          if(tester.closing)return;
          if(tester.place(tool,ref,node))vatTimer=setTimeout(tester.complete,610);
          tool=tester.next();refresh();
        },selected?'port':'railPort',selected?p.name:ref);
        el.dataset.vatPin=ref;el.dataset.contact=tester.contacts(ref);el.ariaLabel=ref;
        if(!selected)el.dataset.density=String(Math.ceil(item.pins.length/2));
        if(target===ref)el.classList.add('vat-target');
      }
    }
  }
  function refresh(){
    animate(.26);markers=[];layer.replaceChildren();info.replaceChildren();tools.replaceChildren();dirty=true;
    host.dataset.part=selected?.id||'';
    host.dataset.heldTool=tool||implement||'';
    info.classList.toggle('bench-info',!!selected);
    title.textContent=selected?selected.id+' · '+selected.label:sections[zone];
    action(tools,'↶',()=>{angle=Math.max(-.55,angle-.14);dirty=true;}).ariaLabel='Tourner à gauche';
    action(tools,'↷',()=>{angle=Math.min(.55,angle+.14);dirty=true;}).ariaLabel='Tourner à droite';
    if(selected?.id==='S8')action(tools,back?'Face avant':'Bloc de contacts',()=>{clear();back=!back;angle=-.085;pin='';refresh();});
    action(tools,'⌖',center).ariaLabel='Recentrer (F)';
    zoomButton=action(tools,zoom===1?'Agrandir':'Vue normale',()=>{if(zoom===1)magnify(1.35);else center();});
    if(selected)action(tools,'Vue d’ensemble',()=>choose(null)).dataset.overview='';
    if(tester){vatControls();return;}
    if(!selected){
      for(const [i,y] of ways.entries()){
        const opening=!covers[i];
        const toggle=()=>{
          if(!machine.safety.canRepair()||machine.safety.state.repaired){
            message='Goulotte verrouillée · termine la mise en sécurité du poste.';refresh();return;
          }
          covers[i]=opening;onChange?.();animate(.5);message='';refresh();
        };
        const lug=marker(opening?'↧':'↥',[-(width-.398)*.433,y,.256],toggle,'duct',i);
        lug.ariaLabel=lug.title=(opening?'Enlever':'Clipser')+' le cache de goulotte '+(i+1);
        lug.dataset.open=String(!opening);
        const reset=()=>{lidMotion.delete(i);animate();};
        grip(lug,{move(dx,dy){
          if(!machine.safety.canRepair()||machine.safety.state.repaired)return;
          lidMotion.set(i,Math.max(0,Math.min(1,(opening?0:1)+dy/115)));dirty=true;
        },finish(){
          const v=lidMotion.get(i);reset();
          if(v==null)return toggle();
          travel['lid'+i]={at:performance.now(),value:v};
          if(opening?v>.34:v<.66)toggle();
        },cancel:reset});
      }
      for(const item of items){const [x,y]=positions.get(item.id);marker(item.id,[x,y-.19,.28],()=>choose(item),'device',item.id);}
      for(const item of items)if(perform?.has(item.id)){
        const [x,y]=positions.get(item.id);
        const [label,run]=perform.get(item.id);
        const b=marker('',[x,y+(item.id==='0V11'?.205:.05),.28],run,'direct',item.id);
        b.ariaLabel=b.title=label;
      }
      if(zone==='cabinet'){
        const deck=make('div','hw-actions hw-toolbox');info.append(deck);
        if(machine.safety.canRepair()&&!machine.safety.state.repaired&&machine.order&&
          !machine.sim.hiddenFaults().length&&Object.keys(machine.order.progress).length)
          action(deck,'Libérer la zone',()=>{message=releaseQ2();refresh();}).dataset.finishInstall='';
        for(const [code,label] of [['red','V Ω'],['black','COM'],['driver','Tournevis'],['pliers','Pince']]){
          const probe=['red','black'].includes(code);
          const hot=action(deck,label,()=>selectTool(probe?'meter':code,probe?code:''));
          hot.dataset.railTool=code;hot.setAttribute('aria-pressed',String((tool||implement)===code));
        }
        if(tool)instrument();
        for(const item of items){
          const bench=item.id==='Q2'?q2:pairIds.includes(item.id)?pair?.[item.id]:null;
          if(bench&&!bench.mounted)continue;
          const [x,y]=positions.get(item.id);
          item.pins.forEach((p,i)=>{
            const node=resolvePin(item,p);
            if(tool?!node:!bench||!['driver','pliers'].includes(implement))return;
            const [dx,dy,dz]=terminalPosition(i,item.pins.length);
            const el=marker(p.name,[x+dx,y+dy,dz+.015],()=>{
              if(tool)place(item.id+':'+p.name,node);
              else message=workQ2('terminal',p.name,implement,spare,item.id);
              refresh();
            },'railPort',item.id+':'+p.name);
            el.title=el.ariaLabel=item.id+' · '+p.name;
            el.dataset.density=String(Math.ceil(item.pins.length/2));
            if(tool)el.dataset.contact=probes.color(item.id+':'+p.name);
            else el.dataset.tight=String(bench.tight[p.name]);
          });
        }
        if(message)info.append(make('output','hw-reading',message));
      }
      info.append(make('small','hw-hint',(zone==='kh'||zone==='kp'?'Option non montée · ':'')+(matchMedia('(pointer:coarse)').matches?'Pince pour agrandir · Glisse pour déplacer':'ZQSD · Molette sur la pièce · F pour recentrer')));
      return;
    }
    const [x,y]=positions.get(selected.id),state=machine.sim.state;
    if(!back){
      for(const row of rows){
        const index=row.indexOf(selected.id);
        if(index<0)continue;
        for(const id of row.slice(Math.max(0,index-1),index+2)){
          const [px,py]=positions.get(id);
          if(id===selected.id){
            if(id==='X2')continue;
            const nameplate=make('span','hw-nameplate',id==='Q2'?'Q2  ·  10 × 38':id);
            layer.append(nameplate);markers.push([nameplate,[px,py-.116,.24]]);
            if(id==='Q2'&&q2?.closed&&q2.mounted&&!implement){
              for(const [index,caption] of ['1 – 2','3 – 4'].entries()){
                const tag=make('span','hw-id-band',caption);layer.append(tag);
                markers.push([tag,[px+(index-.5)*.356,py+.065,.305]]);
              }
            }
          }else{
            marker(id,[px,py-.105,.24],()=>choose(plant?.get(id)||device(id)),'neighbour',id).classList.add('hw-nameplate');
          }
        }
      }
    }
    const desc=make('p','hw-state',ac60Observation(selected.id,state,selected.pages[0])||selected.label);info.append(desc);
    if(selected.id==='0Z10'){
      for(let i=0;i<=8;i+=2){
        const a=-2+i*.5,digit=make('span','gauge-mark',String(i));
        layer.append(digit);markers.push([digit,[x+.22+.089*Math.sin(a),y-.075+.089*Math.cos(a),.226]]);
      }
      const unit=make('span','gauge-mark','bar');layer.append(unit);markers.push([unit,[x+.22,y-.132,.225]]);
      info.prepend(make('output','hw-reading',downstreamBar(machine.safety.state)+' bar · aval'));
    }
    if(brands.includes(selected.id)&&!back){
      const tag=make('span','hw-brand','MécaTélé');
      layer.append(tag);markers.push([tag,[x-.267,y-.172,.257]]);
    }
    if(selected.id==='S8'&&!back){
      const handle=marker('',[x,y,.296],()=>{},'turn','S8');
      handle.className='ac-rotary-hit';handle.ariaLabel=handle.title='Tourner S8';
      const index=selectorModes.findIndex(([id])=>id===state.driveSelector);
      rotary(handle,{start:(index-1)*48,min:-48,max:48,
        preview:v=>{selectorAngle=v*Math.PI/180;dirty=true;},
        commit:v=>{selectorAngle=null;changeMode(selectorModes[Math.round(v/48)+1][0]);refresh();}});
      selectorModes.forEach(([mode,label],i)=>{const a=(i-1)*.87;
        const el=marker(label,[x+.41*Math.sin(a),y+.41*Math.cos(a),.29],()=>{
          changeMode(mode);refresh();
        },'detent',mode);el.setAttribute('aria-pressed',String(mode===state.driveSelector));
      });
    }
    const km=pair&&pairIds.includes(selected.id),bench=km?pair[selected.id]:selected.id==='Q2'?q2:null;
    const conductors=km?kmLeads[selected.id]:leads;
    const touch=matchMedia('(pointer:coarse)').matches;
    if(km)info.append(make('p','hw-state',bench.mounted?'Monté · '+contactorStock[bench.ref].label:bench.inHand?'Contacteur en main':'Rail libre'));
    function gesture(op,arg=''){
      animate();const wasTight=bench.tight[arg];
      message=workQ2(op,arg,implement,spare,selected.id);
      if(op==='holder'||op==='bin')flipped=0;
      refresh();
      if(op==='terminal'&&bench.tight[arg]!==wasTight){
        const el=layer.querySelector('[data-port="'+CSS.escape(arg)+'"]');
        el?.classList.add(bench.tight[arg]?'fastened':'loosened');
      }
    }
    if(bench){
      const inPocket=inventory?.at('main');
      if(inPocket?.kind==='part'&&!inPocket.origin&&(km?contactorStock[inPocket.ref]:ratings.includes(inPocket.ref)))spare=inPocket.ref;
      const tray=make('div','hw-actions hw-toolbox');info.append(tray);
      for(const [key,label] of [['','Mesure'],['hand','Main'],['driver','Tournevis'],['pliers','Pince']]){
        const kind=key||'meter';
        const slot=inventory?.kit.slots.findIndex((s,i)=>(inventory.quick?.(i+1)?.kind||s)===kind)??-1;
        const b=action(tray,label,()=>selectTool(kind));
        b.dataset.tool=key;b.ariaLabel=label;b.title=label+(slot<0?'':' ('+(slot+1)+')');
        b.innerHTML=(slot<0?'':'<kbd>'+(slot+1)+'</kbd>')+atelierIcon(kind)+'<span>'+label+'</span>';
        b.setAttribute('aria-pressed',String(key?implement===key:!!tool));
      }
      if(implement){
        function part(label,dx,dy,op,arg=''){const b=marker(label,[x+dx,y+dy,.31],()=>gesture(op,arg),'operation',op+(arg?'-'+arg:''));
          b.title=b.ariaLabel=op==='lead'?'Fil '+arg:label;return b;}
        function pull(node,down,fn){
          let travel=0;const reset=()=>{node.style.translate='';travel=0;};
          grip(node,{move(dx,dy){travel=dy;node.style.translate='0 '+Math.max(-72,Math.min(72,dy))+'px';},
            finish:()=>{const moved=down?travel:-travel;reset();if(moved>25)fn();
            },cancel:reset});
        }
        if(bench.mounted){if(!km){
          const handle=part(q2.closed?'Tiroir fermé':'Tiroir ouvert',0,q2.closed?.105:-.116,'handle');
          handle.classList.add('drawer-hit');
          handle.textContent='';
          const start=q2.closed?0:1;
          const reset=()=>{drawerTravel=null;dirty=true;};
          grip(handle,{move(dx,dy){
              drawerTravel=Math.min(1,Math.max(0,start+dy/74));dirty=true;
              handle.style.translate='0 '+((drawerTravel-start)*55)+'px';
            },finish(){
              const pulled=Math.abs(drawerTravel-start)>.46;
              reset();handle.style.translate='';
              if(pulled)gesture('handle');
            },cancel(){reset();handle.style.translate='';}});
        }
          const clip=part(bench.latched?'Clip verrouillé':'Clip libéré',km?.088:0,bench.latched?-.162:-.181,'latch');
          clip.classList.add('clip-hit');clip.textContent=bench.latched?'⌄':'⌃';
          pull(clip,bench.latched,()=>gesture('latch'));}
        const body=part(bench.mounted?'Corps '+selected.id:bench.inHand?'Reposer':'Monter sur rail',0,km?0:-.30,'holder');
        if(bench.mounted){body.textContent='';body.classList.add('body-hit');if(!km)body.classList.add('holder-base');}
        if(!bench.mounted||km)pull(body,bench.mounted,()=>gesture('holder'));
        if(bench.inHand){
          part('Bac de dépose',.32,.19,'bin');
          const flip=part('↻',-.32,.19,'flip');
          flip.ariaLabel=flip.title='Retourner la pièce';
          flip.onclick=()=>{flipped=flipped?0:Math.PI;dirty=true;};
          const start=flipped;
          grip(flip,{move(dx){flipped=start+dx*.022;dirty=true;},finish(){dirty=true;},cancel(){flipped=start;dirty=true;}});
        }
        if(!km&&q2.mounted&&!q2.closed)poles.forEach((pair,i)=>{
          const cartridge=part(pair.join('–')+' · '+(q2.fuses[i]||'vide'),(i-.5)*.35,0,'fuse',String(i));
          cartridge.classList.add('fuse-hit');cartridge.textContent=q2.fuses[i]||'+';
          pull(cartridge,!!q2.fuses[i],()=>gesture('fuse',String(i)));
        });
        conductors.forEach((l,i)=>{if(!bench.positions[l.id]){const [dx,dy]=km?parkKm(i):parking(i);part(l.id,dx,dy,'lead',l.id).setAttribute('aria-pressed',String(bench.selectedLead===l.id));}});
        if(!km&&inventory&&bench.mounted&&!bench.closed){
          const pocket=make('div','ac-pouch');
          const inHand=inventory.at('main');
          const choices=inventory.fuses().sort((a,b)=>Number(b.place==='main')-Number(a.place==='main'));
          for(const o of choices){
            const held=o===inHand;
            const key=action(pocket,'',()=>{
              if(inventory.pocket(o.id)){
                message=held?'Cartouche dans la poche.':o.ref+' · en main';
                onChange?.();refresh();
              }
            });
            key.dataset.removed=String(!!o.used);key.dataset.pocket=o.id;key.dataset.rating=o.ref;
            key.dataset.state=held?'held':o.used?'used':'new';
            key.ariaLabel=(held?'Ranger ': 'Prendre ')+o.ref+' · '+o.id;
            key.title=key.ariaLabel;
            key.append(make('i'),make('span','',held?'Ranger':(o.used?'Retirée ': '')+o.ref));
          }
          if(!choices.length)message='Tiroir bas de la servante · ou magasin de pièces.';
          tray.append(pocket);
        }
        const stock=make('select');stock.ariaLabel='Pièce au magasin';
        if(km){for(const [key,item] of Object.entries(contactorStock))stock.append(new Option(item.label,key));if(!contactorStock[spare])spare='24 DC';}
        else for(const name of ['holder'])stock.append(new Option(name==='holder'?'Support bipolaire · rail DIN':'Cartouche 10 × 38 · '+name,name));
        stock.value=spare;stock.onchange=()=>{
          spare=stock.value;
          const part=inventory?.kit.items.find(o=>o.place==='réserve'&&o.ref===spare);
          if(part&&!bench.inHand){inventory.hold(part);onChange?.();}
        };if(!bench.mounted)tray.append(stock);
        action(tray,'Libérer la zone pour essai',()=>{message=releaseQ2();refresh();}).dataset.releaseQ2='';
        if(message)info.append(make('output','hw-reading',message));
      }
    }
    const detail=make('div','hw-actions hw-links');info.append(detail);
    for(const page of selected.pages)action(detail,(page>15?'Pneu. '+(page-15):'Élec. '+(page-1)),()=>showFolio(page,selected.id,pin));
    for(const part of repairs(selected.id))action(detail,'Intervenir · '+part.name,()=>repair(part.id));
    if(perform?.has(selected.id)){
      const [label,run]=perform.get(selected.id);
      const b=marker('',[x,y+(selected.id==='0V11'?.205:0),.26],()=>{run();if(!stopped)refresh();},'actuator',selected.id);
      b.className='ac-rotary-hit';b.ariaLabel=b.title=label;
    }
    const mayProbe=selected.pins.some(p=>resolve(p));
    const probeTools=(!inventory||inventory.available('meter'))&&(!bench||!implement)&&mayProbe&&(selected.id!=='S8'||back)&&!docs?instrument():null;
    const sel=make('select');sel.setAttribute('aria-label','Borne ou orifice');sel.append(new Option('Choisir une borne ou un orifice',''));
    function resolve(p){return resolvePin(selected,p);}
    function pick(p){
      pin=p.name;remember?.(selected.id,pin);
      if(tool)place(selected.id+':'+pin,resolve(p));
      refresh();
    }
    const available=selected.pins;
    available.forEach((p,i)=>{
      sel.append(new Option(p.name,p.name));const [dx,dy,dz]=terminalPosition(i,available.length);
      if(selected.id==='S8'&&!back)return;
      const pos=back?[x+dx*.72,y+dy*.78,-.447]:[x+dx,y+dy,dz+.014];
      if(bench&&!bench.mounted)return;
      const lead=bench&&conductors.find(l=>bench.positions[l.id]===p.name);
      const b=marker(bench&&implement?p.name+' · '+(lead?.id||'libre')+(bench.tight[p.name]?' ▪':' ◇'):p.name,pos,
        ()=>bench&&implement&&!touch?gesture('terminal',p.name):pick(p),'port',p.name);
      if(bench&&implement){b.classList.add('q2-terminal');if(km){b.textContent=p.name;b.classList.add('km-terminal');}}
      if(!bench||!implement)b.classList.add('hw-terminal-mark');
      const terminal=resolve(p);
      if(terminal&&probeTools)b.dataset.contact=probes.color(selected.id+':'+p.name);
      if(bench&&implement){
        if(implement==='pliers'&&lead){
          grip(b,{move(dx,dy){b.style.translate=dx+'px '+dy+'px';},
            finish:e=>{const distance=Math.hypot(...b.style.translate.split(' ').map(v=>parseFloat(v)));
              b.style.translate='';if(distance>28)gesture('terminal',p.name);},
            cancel:()=>{b.style.translate='';}});
        }
        b.dataset.tight=String(!!bench.tight[p.name]);b.dataset.occupied=String(!!lead);
        if(implement==='driver'){
          // A short circular stroke around a screw is an alternative to a tap.
          b.onpointerdown=e=>{
            if(e.button!==0)return;
            const rect=b.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
            let previousAngle=null,turn=0;
            b.setPointerCapture(e.pointerId);
            b.dataset.gripped='';
            b.cancelGrip=()=>{
              b.onpointermove=b.onpointerup=null;b.classList.remove('turning');delete b.dataset.gripped;
              b.addEventListener('click',ev=>{ev.preventDefault();ev.stopImmediatePropagation();},{once:true,capture:true});
            };
            b.onpointermove=move=>{
              const dx=move.clientX-cx,dy=move.clientY-cy;
              if(Math.hypot(dx,dy)<8)return;
              const a=Math.atan2(dy,dx);
              if(previousAngle!==null)turn+=Math.atan2(Math.sin(a-previousAngle),Math.cos(a-previousAngle));
              previousAngle=a;
              b.style.setProperty('--turn',Math.min(1,Math.abs(turn)/Math.PI)+'turn');
              b.classList.add('turning');
            };
            b.onpointercancel=b.onlostpointercapture=()=>{delete b.dataset.gripped;b.onpointermove=b.onpointerup=null;b.classList.remove('turning');};
            b.onpointerup=()=>{
              delete b.dataset.gripped;b.onpointermove=null;b.classList.remove('turning');
              if(Math.abs(turn)<.4)return;
              b.addEventListener('click',ev=>{ev.preventDefault();ev.stopImmediatePropagation();},{once:true,capture:true,signal:AbortSignal.timeout(350)});
              const correct=bench.tight[p.name]?turn<0:turn>0;
              if(Math.abs(turn)>=Math.PI&&correct)gesture('terminal',p.name);
              else{message=correct?'Continue jusqu’au demi-tour.':'La vis est déjà en butée dans ce sens.';refresh();}
            };
          };
        }
      }
      b.ariaLabel=selected.id+' · '+p.name;b.title=selected.id+' · '+p.name+(lead?' · fil '+lead.id:'');b.setAttribute('aria-pressed',String(pin===p.name));
    });
    if(bench&&implement&&pin&&bench.mounted){
      const wire=conductors.find(l=>bench.positions[l.id]===pin);
      info.append(make('p','hw-route',selected.id+':'+pin+' · '+(wire?'fil '+wire.id:'borne libre')+' · '+(bench.tight[pin]?'serrée':'desserrée')));
    }
    if(available.length>12&&(selected.id!=='S8'||back)){sel.value=pin;sel.onchange=()=>{const p=available.find(v=>v.name===sel.value);if(p)pick(p);};info.append(sel);}
    if(pin&&bench&&implement&&touch){
      const label=implement==='driver'?(bench.tight[pin]?'Desserrer':'Serrer'):implement==='pliers'?(Object.values(bench.positions).includes(pin)?'Retirer le fil':'Raccorder '+(bench.selectedLead||'le fil')):'Examiner';
      if(implement!=='hand')action(info,label+' · '+selected.id+':'+pin,()=>gesture('terminal',pin)).dataset.applyPin=pin;
    }
    if(selected.id==='Q6'&&pair){
      if(inventory&&!tool){
        const lock=inventory.mounted(machine,'Q6');
        function control(id,glyph,caption,dx,dy){
          const press=()=>{message=operateBreaker(machine,inventory,id);onChange?.();animate(.38);refresh();};
          const el=marker(glyph,[x+dx,y+dy,.312],press,'breaker',id);
          el.ariaLabel=el.title=caption;
          let drag=0;
          grip(el,{move(_,dy){drag=dy;el.style.translate='0 '+Math.max(-30,Math.min(30,dy))+'px';},
            finish(){el.style.translate='';if(!drag||Math.abs(drag)>14)press();drag=0;},
            cancel(){el.style.translate='';drag=0;}});
        }
        control('toggle',pair.open?'↑':'↓',pair.open?'Fermer Q6':'Ouvrir Q6',0,pair.open?-.06:.05);
        if(lock)control('unlock','↻','Tourner la clé de '+lock.id,.25,-.226);
        else if(pair.open){
          control('tab',pair.tab?'↑':'↓',pair.tab?'Rentrer la languette':'Sortir la languette',.25,pair.tab?-.14:-.054);
          if(pair.tab)control('lock','+','Poser un cadenas sur Q6',.15,-.171);
        }
      }
      if(pair.tripped)action(info,'Réarmer Q6',()=>{message=workQ2('breaker','','hand','','KM3');refresh();});
      if(message)info.append(make('output','hw-reading',message));
    }
    if(pin&&!implement){
      const attached=selected.connections?.(pin)??connections(selected.id,pin,q2,pair);const p=available.find(v=>v.name===pin);
      const label=selected.id+' · '+pin;
      info.append(make('p','hw-route',label+(tool&&!resolve(p)?' · point hors du modèle de mesure':'')+(attached.length?' — '+[...new Set(attached.map(l=>(l.wire?l.wire+' → ':'')+l.other))].join(' / '):'')));
      const destinations=new Set(),routes=make('div','hw-actions');
      for(const {other} of attached){
        const [id,...rest]=other.split(':'),channel=/^[IQ]0\./.test(id),otherId=channel?(id[0]==='I'?'MOD1':'MOD3'):id;
        if(!device(otherId)||destinations.has(other)||otherId===selected.id)continue;
        destinations.add(other);action(routes,'Suivre → '+other,()=>follow(otherId,channel?id:rest.join(':')));
      }
      if(routes.childNodes.length)info.append(routes);
    }
  }
  const limit=(v,n)=>Math.min(n,Math.max(-n,v));
  let units=.001,axisY=0;
  function pan(dx,dy){
    const pos=selected?positions.get(selected.id):[0,0];
    panX=limit(pos[0]+panX+dx*units*(back?-1:1),width/2)-pos[0];
    panY=limit(pos[1]+panY+dy*units,height/2)-pos[1];dirty=true;
  }
  function orbit(dx,dy){angle=limit(angle+dx,.65);elevation=limit(elevation+dy,.44);dirty=true;}
  function center(){motion.reset();panX=panY=0;angle=-.085;elevation=.08;zoom=1;dirty=true;zoomButton.textContent='Agrandir';}
  function choose(item){
    renderer.travel();center();selected=item;
    if(!tester)clear();
    message='';syncTool();remember?.(item?.id||'','');back=false;pin='';refresh();
  }
  let wasMoving=false,lastContacts='';
  function frame(now){
    motion.frame(now);
    if(stopped)return;
    // Observe the live circuit without registering a second measurement in the report.
    if(probes.reported&&meter.live&&now>=nextReading){
      nextReading=now+100;
      const lcd=info.querySelector('.hw-instrument .hw-reading'),reading=meter.live();
      if(lcd&&lcd.textContent!==reading)lcd.textContent=reading||'— — —';
    }
    const state=machine.sim.state,sig=[stage.clientWidth,stage.clientHeight,state.driveSelector,machine.safety.state.residualAir,state.power,state.running,state.lift,state.dogs,state.reverser?.active].join('|');
    if(dirty||sig!==previous||renderer.moving||wasMoving||host.leadPoint||tester&&tester.closing||now<until){
      const moving=renderer.moving;
      if(wasMoving!==moving||!stage.hasAttribute('aria-busy'))stage.setAttribute('aria-busy',String(moving));
      wasMoving=moving;
      if(previous&&sig!==previous&&selected){const status=info.querySelector('.hw-state');if(status)status.textContent=ac60Observation(selected.id,state,selected.pages[0])||selected.label;}
      previous=sig;dirty=false;
      const [x,y]=selected?positions.get(selected.id):[0,0],aspect=stage.clientWidth/(stage.clientHeight||1);
      const tan=Math.tan((aspect<1?75:65)*Math.PI/360);
      const spanY=selected?.id==='X2'?1.09:selected?((selected.id==='S8'||implement) ? .70 : .52):height*.55;
      const spanX=selected?.id==='X2'?3.19:selected?(selected.id==='S8'?.81:.54):width*.54;
      // Frame the part between the HUD controls, including loose leads below the rail.
      const viewportHeight=stage.clientHeight||1;
      const topEdge=top.offsetTop+top.offsetHeight+6;
      const bottomEdge=viewportHeight-info.offsetTop+16;
      const usable=Math.max(.4,1-(topEdge+bottomEdge)/viewportHeight);
      const radius=.26+Math.max(spanY/(tan*usable),spanX/(tan*aspect));
      const reach=.26+(radius-.26)/zoom,d=reach*Math.cos(elevation);
      units=(reach-.21)*tan*2/viewportHeight;
      axisY=(viewportHeight+topEdge-bottomEdge)*.5;
      stage.dataset.zoomed=String(zoom>1);
      stage.dataset.camera=[panX,panY,angle,elevation,zoom].map(n=>n.toFixed(3)).join(',');
      const yaw=angle+(back?Math.PI:0);
      const pose={x:x+panX+d*Math.sin(yaw),y:y+panY+reach*Math.sin(elevation),z:d*Math.cos(yaw),yaw:-yaw,pitch:-elevation};
      pose.y+=(topEdge-bottomEdge)*d*tan/viewportHeight;
      renderer.draw(pose,state);for(const [el,p] of markers){const pt=renderer.project(p);if(el.dataset.turn==='S8'){
          // Match the projected collar, including the end of the handle
          // when it is on a side detent. A miss would pan the work plane.
          const side=renderer.project([p[0]+.25,p[1],p[2]]);
          const diameter=Math.max(68,Math.abs(side.x-pt.x)*2.12);
          el.style.height=el.style.width=diameter+'px';
        }
        const n=Number(el.dataset.density)||0;
        const tooSmall=selected?.id==='X2'&&el.dataset.port&&units>.011&&el.dataset.port!==pin||n>0&&.74/(n*units)<(matchMedia('(pointer:coarse)').matches?32:17);
        el.hidden=moving||!pt.visible||tooSmall;el.style.left=pt.x+'px';el.style.top=pt.y+'px';}
      // After projection the hands can read the screen coordinates of seated
      // probes. Keep drawing until the wrist reaches that final position.
      const contacts=markers.filter(([b])=>b.dataset.contact&&!b.hidden)
        .map(([b])=>b.dataset.contact+b.style.left+b.style.top).join();
      if(lastContacts!==contacts){
        lastContacts=contacts;animate(.23);
        if(!tester&&probes.any)blank();
      }
      if(!tester&&probes.complete){
        if(!contacts.includes('red')||!contacts.includes('black')||host.leadPoint){
          if(projectedAt)blank();
        }else{
          if(!projectedAt)projectedAt=now;
          const seated=host.probeSeated?.every(Boolean)??(now-projectedAt>=180);
          if(++frames>1&&seated){
            probes.seat(true,(red,black)=>{
              onProbe('red',red);onProbe('black',black);
              const lcd=info.querySelector('.hw-instrument .hw-reading');
              if(lcd)lcd.textContent=meter.reading();
              host.dataset.measured='true';
            });
          }
          if(!probes.reported)dirty=true;
        }
      }
      cables.refresh();
    }
    raf=requestAnimationFrame(frame);
  }
  function magnify(ratio,px=stage.clientWidth/2,py=axisY){
    const before=zoom;
    zoom=Math.max(1,Math.min(selected&&selected.id!=='X2'?2.45:9,zoom*ratio));dirty=true;
    if(zoom===1)panX=panY=0;
    else if(before!==zoom)pan((px-stage.clientWidth/2)*(1-before/zoom),(axisY-py)*(1-before/zoom));
    if(zoomButton)zoomButton.textContent=zoom===1?'Agrandir':'Vue normale';
  }
  const motion=workMotion(surface,{initial:t=>t===surface||t===layer,enabled:()=>!renderer.moving,
    pan,orbit,scale:magnify,center,tap(px,py){
    if(!selected){
      for(const item of items){
        const [x,y]=positions.get(item.id),a=renderer.project([x-.45,y+.34,.15]),b=renderer.project([x+.45,y-.34,.15]);
        if(px>=a.x&&px<=b.x&&py>=a.y&&py<=b.y){choose(item);break;}
      }
    }else{
      const nearest=markers.filter(([el])=>el.tagName==='BUTTON'&&!el.hidden).map(([el,p])=>{const t=renderer.project(p);return [el,Math.hypot(t.x-px,t.y-py)];}).sort((a,b)=>a[1]-b[1])[0];
      if(nearest&&nearest[1]<32)nearest[0].click();
    }
  }});
  refresh();let raf=requestAnimationFrame(frame);
  const close=()=>{if(!tester)clear();clearTimeout(vatTimer);stopped=true;motion.destroy();cancelAnimationFrame(raf);cables.destroy();renderer.destroy();};
  close.applyContact=({id,pin:target})=>{
    if(selected?.id!==id||(!tool&&!['driver','pliers'].includes(implement)))return false;
    const hit=layer.querySelector('[data-port="'+CSS.escape(target)+'"]');
    if(!hit)return false;
    hit.click();
    return true;
  };
  close.snapshot=()=>({id:selected?.id,pin,zoom,panX,panY,angle,elevation,tool,spare,implement,back});
  close.shortcut=code=>{
    if(motion.shortcut(code))return true;
    const digit=Number(/^Digit([1-8])$/.exec(code)?.[1]);
    if(digit&&inventory?.equipSlot&&!tester){
      if(!inventory.equipSlot(digit))message='Case vide ou outil inaccessible.';
      else{message='';clear();syncTool();onChange?.();}
      refresh();return true;
    }
    const key={KeyM:'red',KeyR:'red',KeyN:'black',Digit1:'red',Digit3:'driver',Digit4:'pliers'}[code];
    if(key&&!tester){
      const el=info.querySelector('[data-rail-tool="'+key+'"]')||
        (code==='KeyM'?info.querySelector('[data-tool=""]'):null)||
        info.querySelector('[data-probe-key="'+key+'"],[data-tool="'+key+'"]');
      if(el){el.click();return true;}
    }
    if(code==='Digit2'&&!tester){
      const hand=info.querySelector('[data-tool="hand"]');
      if(hand){hand.click();return true;}
    }
    const lead=code==='KeyR'?'red':code==='KeyN'?'black':'';
    if(lead){const b=info.querySelector('[data-probe-key="'+lead+'"]');if(b){b.click();return true;}}
    return false;
  };
  close.back=()=>{
    if(motion.cancel()||cables.cancel())return true;
    if(zoom!==1||panX||panY){center();return true;}
    if(!tester&&probes.any){
      probes.remove(probes.complete?probes.active==='red'?'black':'red':probes.color(selected?.id+':'+pin)|| (probes.active==='red'?'black':'red'));
      blank();tool=probes.active;pin='';refresh();return true;
    }
    if(!selected)return false;
    if(pin){pin='';remember?.(selected.id,'');refresh();return true;}
    if(tool&&!tester){inventory?.stow();tool='';equipment.tool='';onChange?.();refresh();return true;}
    if(back){back=false;refresh();return true;}
    choose(null);return true;
  };
  return close;
}
