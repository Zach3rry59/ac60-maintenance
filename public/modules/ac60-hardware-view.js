import {pairIds,kmLeads,stock as contactorStock} from './ac60-contactors.js';
import {leads,poles,ratings} from './ac60-q2.js';
import {device,devices,sections,connections,links,terminalPosition,hardwareShape,selectorModes} from './ac60-hardware.js';
import {ac60Observation,ac60ProbeForTerminal} from './ac60-workshop-state.js';

const make=(tag,cls,label)=>{const el=document.createElement(tag);el.className=cls||'';if(label)el.textContent=label;return el;};
function action(parent,label,fn){
  const el=make('button','',label);el.type='button';el.onclick=fn;parent.append(el);return el;
}

export function showHardware(host,zone,machine,{initial,initialPin,follow,showFolio,repairs,repair,changeMode,onProbe,meter,perform,worldCamera,layout,workQ2,releaseQ2,remember,equipment={tool:''}}){
  const items=devices.filter(item=>item.section===zone);
  const {rows,positions,width,height}=layout;
  let zoom=1,selected=items.find(d=>d.id===initial),angle=-.085,elevation=.08,tool='',pin=selected?.pins.some(p=>p.name===initialPin)?initialPin:'',dirty=true,previous='',drag=null,press=null,back=!!initialPin&&initial==='S8',stopped=false;
  const top=make('div','hw-top'),title=make('strong'),tools=make('div','hw-tools'),stage=make('div','hw-stage'),surface=stage,layer=make('div','hw-labels'),info=make('div','hw-info');
  stage.setAttribute('aria-label',sections[zone]+' en trois dimensions');stage.append(layer);top.append(title,tools);host.replaceChildren(top,stage,info);
  const pair=machine.sim.state.reverser,q2=machine.sim.state.q2,partQ2=device('Q2');
  let implement=equipment.tool,spare=ratings[0],message='';
  const qpos=pin=>terminalPosition(partQ2.pins.findIndex(p=>p.name===pin),4);
  const parkKm=i=>[(i%5-2)*.19,-.45-Math.floor(i/5)*.11,.25];
  const parking=i=>[(i-1.5)*.19,-.43,.25];
  const renderer=worldCamera(machine,zone,g=>{
    g.group('backplate');g.box(0,0,-.24,width,height,.16,'a4b2ad');
    for(const sy of [-1,1])g.box(0,sy*height/2,-.06,width+.12,.09,.38,'586e70');
    for(const sx of [-1,1])g.box(sx*width/2,0,-.06,.09,height,.38,'586e70');
    for(const row of rows){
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
      const [x,y,z]=positions.get(item.id);g.group(item.id);hardwareShape(g,item,x,y,z,1,item.id==='Q2'&&!!q2);
      if(pair&&pairIds.includes(item.id)){
        g.group(item.id+'-clip');g.box(x,y-.22,.2,.17,.069,.045,'c0b49a');g.box(x,y-.23,.231,.083,.012,.014,'4e5952');
        g.group(item.id+'-indicator');g.box(x-.12,y+.065,.232,.13,.025,.014,'edbe60');
        for(const lead of kmLeads[item.id]){
          g.group(item.id+'-wire-'+lead.id);g.rod([0,0,0],[.008,-.083,.015],.014,'533e35');g.rod([.008,-.083,.015],[.039,-.14,-.045],.014,'533e35');g.box(0,0,0,.031,.038,.03,'b7aa8e');
        }
        continue;
      }
      if(item.id==='Q2'&&q2){
        g.group('drawer-Q2');g.box(x,y+.045,.245,.47,.108,.073,'397598');
        g.group('clip-Q2');g.box(x,y-.265,.19,.16,.075,.05,'9caea9');
        for(const [i,l] of leads.entries()){
          g.group('lead-'+l.id);const c=i<2?'55413a':'343b43';
          g.rod([0,-.012,0],[.015,-.080,.025],.013,c);g.rod([.015,-.080,.025],[.037,-.14,-.045],.013,c);g.box(0,0,0,.032,.039,.028,'b5a789');
        }
        for(const i of [0,1]){g.group('cart-'+i);const xx=x+(i-.5)*.35;g.cyl([xx,y-.093,.24],[xx,y+.093,.24],.042,'dedbc9',14);
          for(const sy of [-1,1])g.cyl([xx,y+sy*.078,.24],[xx,y+sy*.104,.24],.045,'a6b0a9',12);}
        continue;
      }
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
      for(const [id,delta] of [['pressure',.08],['purged',-.08]]){
        g.group(id);g.rod([x+.22,y-.075,.222],[x+.22+delta,y+(id==='pressure'?.008:-.14),.222],.009,'273637');
      }
    }
    if(positions.has('S8')){
      const [x,y]=positions.get('S8');
      selectorModes.forEach(([mode],i)=>{
        const a=(i-1)*.84;g.group('handle-'+mode);
        g.rod([x-.073*Math.sin(a),y-.073*Math.cos(a),.24],[x+.169*Math.sin(a),y+.169*Math.cos(a),.24],.056,'273337');
        g.rod([x+.065*Math.sin(a),y+.065*Math.cos(a),.295],[x+.148*Math.sin(a),y+.148*Math.cos(a),.295],.012,'efefe4');
      });
    }
    return {};
  },parts=>{
    parts.backplate.visible=!back&&zone!=='pulpit'&&zone!=='field';
    for(const item of items)parts[item.id].visible=!back||item===selected;
    for(const id of pairIds)if(pair&&parts[id]){
      const [x,y]=positions.get(id),item=device(id),fitting=pair[id];parts[id].visible=fitting.mounted&&!back;
      const clip=parts[id+'-clip'];clip.visible=parts[id].visible;clip.shift=[0,fitting.latched?0:-.055,0];
      parts[id+'-indicator'].visible=parts[id].visible&&pair.active===id;
      kmLeads[id].forEach((l,i)=>{const wire=parts[id+'-wire-'+l.id],pin=fitting.positions[l.id];
        const [dx,dy,dz]=pin?terminalPosition(item.pins.findIndex(p=>p.name===pin),item.pins.length):parkKm(i);
        wire.shift=[x+dx,y+dy,dz+(pin&&!fitting.tight[pin] ? .035 : .006)];wire.visible=!back;});
    }
    if(q2&&parts.Q2){
      const [x,y]=positions.get('Q2');parts.Q2.visible=q2.mounted&&!back;
      const drawer=parts['drawer-Q2'],clip=parts['clip-Q2'];drawer.visible=clip.visible=parts.Q2.visible;
      drawer.shift=[0,q2.closed?0:-.19,q2.closed?0:.05];clip.shift=[0,q2.latched?0:-.055,0];
      leads.forEach((l,i)=>{const p=parts['lead-'+l.id],pin=q2.positions[l.id],[dx,dy,dz]=pin?qpos(pin):parking(i);
        p.shift=[x+dx,y+dy,dz+(pin&&!q2.tight[pin] ? .035 : .006)];p.visible=!back;});
      for(const i of [0,1])parts['cart-'+i].visible=!back&&q2.mounted&&!q2.closed&&!!q2.fuses[i];
    }
    if(parts.pressure){parts.pressure.visible=machine.safety.state.residualAir;parts.purged.visible=!parts.pressure.visible;}
    for(const [mode] of selectorModes)if(parts['handle-'+mode])parts['handle-'+mode].visible=machine.sim.state.driveSelector===mode;
  });
  let markers=[],zoomButton=null;
  function marker(label,p,fn,attr,value){
    const el=action(layer,label,fn);el.dataset[attr]=value;markers.push([el,p]);
    return el;
  }
  function refresh(){
    markers=[];layer.replaceChildren();info.replaceChildren();tools.replaceChildren();dirty=true;
    host.dataset.part=selected?.id||'';
    title.textContent=selected?selected.id+' · '+selected.label:sections[zone];
    action(tools,'↶',()=>{angle=Math.max(-.55,angle-.14);dirty=true;}).ariaLabel='Tourner à gauche';
    action(tools,'↷',()=>{angle=Math.min(.55,angle+.14);dirty=true;}).ariaLabel='Tourner à droite';
    if(selected?.id==='S8')action(tools,back?'Face avant':'Bloc de contacts',()=>{back=!back;angle=-.085;pin='';refresh();});
    if(selected)zoomButton=action(tools,zoom===1?'Agrandir':'Vue normale',()=>{renderer.travel();zoom=zoom===1?1.35:1;refresh();});
    if(selected)action(tools,'Vue d’ensemble',()=>choose(null));
    if(!selected){
      for(const item of items){const [x,y]=positions.get(item.id);marker(item.id,[x,y-.19,.28],()=>choose(item),'device',item.id);}
      info.textContent=(zone==='kh'||zone==='kp'?'Option du dossier constructeur · non montée sur ce KE50. ':'')+'Touche un repère pour examiner ses bornes. Glisse sur la platine pour tourner.';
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
            const nameplate=make('span','hw-nameplate',id);
            layer.append(nameplate);markers.push([nameplate,[px,py-.105,.24]]);
          }else{
            marker(id,[px,py-.105,.24],()=>choose(device(id)),'neighbour',id).classList.add('hw-nameplate');
          }
        }
      }
    }
    const desc=make('p','hw-state',ac60Observation(selected.id,state,selected.pages[0])||selected.label);info.append(desc);
    if(selected.id==='S8'&&!back){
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
    function gesture(op,arg=''){message=workQ2(op,arg,implement,spare,selected.id);refresh();}
    if(bench){
      const tray=make('div','hw-actions hw-toolbox');info.append(tray);
      for(const [key,label] of [['','Ranger l’outil · repérage'],['hand','Main'],['driver','Tournevis'],['pliers','Pince']]){
        const b=action(tray,label,()=>{implement=equipment.tool=key;tool='';message='';refresh();});b.dataset.tool=key;b.setAttribute('aria-pressed',String(implement===key));
      }
      if(implement){
        function part(label,dx,dy,op,arg=''){if(km&&op==='lead'){const b=action(tray,'Fil '+arg,()=>gesture(op,arg));b.dataset.operation='lead-'+arg;return b;}const b=marker(label,[x+dx,y+dy,.31],()=>gesture(op,arg),'operation',op+(arg?'-'+arg:''));return b;}
        if(bench.mounted){if(!km)part(q2.closed?'Tiroir fermé':'Tiroir ouvert',0,.12,'handle');
          part(bench.latched?'Clip verrouillé':'Clip libéré',0,-.17,'latch');}
        part(bench.mounted?'Corps '+selected.id:bench.inHand?'Reposer':'Monter sur rail',0,km?0:-.30,'holder');
        if(km&&bench.inHand)part('Bac de dépose',0,.19,'bin');
        if(!km&&q2.mounted&&!q2.closed)poles.forEach((pair,i)=>part(pair.join('–')+' · '+(q2.fuses[i]||'vide'),(i-.5)*.46,0,'fuse',String(i)));
        conductors.forEach((l,i)=>{if(!bench.positions[l.id]){const [dx,dy]=km?parkKm(i):parking(i);part(l.id,dx,dy,'lead',l.id).setAttribute('aria-pressed',String(bench.selectedLead===l.id));}});
        const stock=make('select');stock.ariaLabel='Pièce au magasin';
        if(km){for(const [key,item] of Object.entries(contactorStock))stock.append(new Option(item.label,key));if(!contactorStock[spare])spare='24 DC';}
        else for(const name of [...ratings,'holder'])stock.append(new Option(name==='holder'?'Support bipolaire · rail DIN':'Cartouche 10 × 38 · '+name,name));
        stock.value=spare;stock.onchange=()=>{spare=stock.value;};tray.append(stock);
        action(tray,'Libérer la zone pour essai',()=>{message=releaseQ2();refresh();}).dataset.releaseQ2='';
        info.append(make('output','hw-reading',message||'Choisis un outil, puis touche la borne ou la pièce sur le rail.'));
      }
    }
    const detail=make('div','hw-actions');info.append(detail);
    for(const page of selected.pages)action(detail,(page>15?'Pneu. '+(page-15):'Élec. '+(page-1)),()=>showFolio(page,selected.id,pin));
    for(const part of repairs(selected.id))action(detail,'Intervenir · '+part.name,()=>repair(part.id));
    if(perform?.has(selected.id))action(detail,perform.get(selected.id)[0],()=>{perform.get(selected.id)[1]();refresh();});
    const probeTools=make('div','hw-actions');
    const mayProbe=selected.pins.some(p=>resolve(p));
    if((!bench||!implement)&&mayProbe&&(selected.id!=='S8'||back)&&!['kh','kp'].includes(zone)){info.append(probeTools);for(const [id,label] of [['','Repérage'],['red','Pointe rouge'],['black','Pointe noire']]){
      const b=action(probeTools,label,()=>{tool=id;refresh();});b.setAttribute('aria-pressed',String(tool===id));
    }}
    if(probeTools.isConnected){
      const dial=make('select');dial.ariaLabel='Calibre du multimètre';
      for(const mode of ['VDC','VAC','Ω'])dial.append(new Option(mode,mode));dial.value=meter.range();
      dial.onchange=()=>{meter.setRange(dial.value);refresh();};probeTools.append(dial,make('output','hw-reading',meter.reading()));
    }
    const sel=make('select');sel.setAttribute('aria-label','Borne ou orifice');sel.append(new Option('Choisir une borne ou un orifice',''));
    function resolve(p){return ac60ProbeForTerminal(p.page,/^[IQ]0\./.test(p.name)?p.name:selected.id+':'+p.name);}
    function pick(p){pin=p.name;remember?.(selected.id,pin);const node=resolve(p);if(node&&tool&&!['kh','kp'].includes(zone))onProbe(tool,node);refresh();}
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
      if(!implement)b.classList.add('hw-terminal-mark');
      b.ariaLabel=selected.id+' · '+p.name;b.title=selected.id+' · '+p.name+(lead?' · fil '+lead.id:'');b.setAttribute('aria-pressed',String(pin===p.name));
    });
    if(bench&&implement&&pin&&bench.mounted){
      const wire=conductors.find(l=>bench.positions[l.id]===pin);
      info.append(make('p','hw-route',selected.id+':'+pin+' · '+(wire?'fil '+wire.id:'borne libre')+' · '+(bench.tight[pin]?'serrée':'desserrée')));
    }
    if(available.length&&(selected.id!=='S8'||back)){sel.value=pin;sel.onchange=()=>{const p=available.find(v=>v.name===sel.value);if(p)pick(p);};info.append(sel);}
    if(pin&&bench&&implement){
      const label=implement==='driver'?(bench.tight[pin]?'Desserrer':'Serrer'):implement==='pliers'?(Object.values(bench.positions).includes(pin)?'Retirer le fil':'Raccorder '+(bench.selectedLead||'le fil')):'Examiner';
      if(implement!=='hand')action(info,label+' · '+selected.id+':'+pin,()=>gesture('terminal',pin)).dataset.applyPin=pin;
    }
    if(selected.id==='Q6'&&pair){
      if(pair.tripped)action(info,'Réarmer Q6',()=>{message=workQ2('breaker','','hand','','KM3');refresh();});
      if(message)info.append(make('output','hw-reading',message));
    }
    if(pin){
      const attached=connections(selected.id,pin,q2,pair);const p=available.find(v=>v.name===pin);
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
  function choose(item){renderer.travel();selected=item;implement=equipment.tool;remember?.(item?.id||'','');back=false;pin='';tool='';angle=-.085;elevation=.08;zoom=1;refresh();}
  let wasMoving=false;
  function frame(){
    if(stopped)return;
    const state=machine.sim.state,sig=[stage.clientWidth,stage.clientHeight,state.driveSelector,machine.safety.state.residualAir,state.power,state.running,state.lift,state.dogs,state.reverser?.active].join('|');
    if(dirty||sig!==previous||renderer.moving||wasMoving){
      const moving=renderer.moving;
      if(wasMoving!==moving||!stage.hasAttribute('aria-busy'))stage.setAttribute('aria-busy',String(moving));
      wasMoving=moving;
      if(previous&&sig!==previous&&selected){const status=info.querySelector('.hw-state');if(status)status.textContent=ac60Observation(selected.id,state,selected.pages[0])||selected.label;}
      previous=sig;dirty=false;
      const [x,y]=selected?positions.get(selected.id):[0,0],aspect=stage.clientWidth/(stage.clientHeight||1);
      const tan=Math.tan((aspect<1?75:65)*Math.PI/360);
      const spanY=selected?((selected.id==='S8'||implement) ? .65 : .52):height*.55;
      const spanX=selected?(selected.id==='S8'?.81:.54):width*.54;
      // Frame the part between the HUD controls, including loose leads below the rail.
      const viewportHeight=stage.clientHeight||1;
      const topEdge=top.offsetTop+top.offsetHeight+6,bottomEdge=info.offsetHeight+15;
      const usable=Math.max(.4,1-(topEdge+bottomEdge)/viewportHeight);
      const radius=.26+Math.max(spanY/(tan*usable),spanX/(tan*aspect));
      const d=radius/zoom*Math.cos(elevation);
      const yaw=angle+(back?Math.PI:0);
      const pose={x:x+d*Math.sin(yaw),y:y+radius/zoom*Math.sin(elevation),z:d*Math.cos(yaw),yaw:-yaw,pitch:-elevation};
      pose.y+=(topEdge-bottomEdge)*d*tan/viewportHeight;
      renderer.draw(pose,state);for(const [el,p] of markers){const pt=renderer.project(p);el.hidden=!pt.visible;el.style.left=pt.x+'px';el.style.top=pt.y+'px';}
    }
    raf=requestAnimationFrame(frame);
  }
  function magnify(ratio){
    if(!selected)return;
    zoom=Math.max(1,Math.min(1.7,zoom*ratio));dirty=true;
    if(zoomButton)zoomButton.textContent=zoom===1?'Agrandir':'Vue normale';
  }
  surface.addEventListener('wheel',e=>{
    if(!selected)return;
    e.preventDefault();magnify(Math.exp(-Math.sign(e.deltaY)*.11));
  },{passive:false});
  const fingers=new Map();
  function spread(){
    const [a,b]=fingers.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;
  }
  surface.onpointerdown=e=>{if(e.target!==surface&&e.target!==layer)return;press=drag=[e.clientX,e.clientY];fingers.set(e.pointerId,drag);surface.setPointerCapture(e.pointerId);if(fingers.size>1)press=null;};
  surface.onpointermove=e=>{if(!drag)return;
    if(fingers.size===2&&fingers.has(e.pointerId)){
      const before=spread();fingers.set(e.pointerId,[e.clientX,e.clientY]);
      if(before>8)magnify(spread()/before);
      return;
    }
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);
    angle=Math.max(-.62,Math.min(.62,angle-(e.clientX-drag[0])*.009));elevation=Math.max(-.30,Math.min(.42,elevation+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];dirty=true;};
  surface.onpointerup=e=>{
    fingers.delete(e.pointerId);drag=fingers.values().next().value||null;if(drag)return;if(e.target!==surface&&e.target!==layer)return;if(!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5)return;
    const rect=surface.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top;
    if(!selected){
      for(const item of items){
        const [x,y]=positions.get(item.id),a=renderer.project([x-.45,y+.34,.15]),b=renderer.project([x+.45,y-.34,.15]);
        if(px>=a.x&&px<=b.x&&py>=a.y&&py<=b.y){choose(item);break;}
      }
    }else{
      const nearest=markers.filter(([el])=>el.tagName==='BUTTON'&&!el.hidden).map(([el,p])=>{const t=renderer.project(p);return [el,Math.hypot(t.x-px,t.y-py)];}).sort((a,b)=>a[1]-b[1])[0];
      if(nearest&&nearest[1]<32)nearest[0].click();
    }
  };
  surface.onpointercancel=()=>{fingers.clear();drag=press=null;};
  refresh();let raf=requestAnimationFrame(frame);
  const close=()=>{stopped=true;cancelAnimationFrame(raf);renderer.destroy();};
  close.back=()=>{if(!selected)return false;choose(null);return true;};
  return close;
}
