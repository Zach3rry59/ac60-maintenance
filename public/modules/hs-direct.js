import {createDeviceGesture} from './hs-device-view.js';
import {benchProbe,operateBench} from './hs-bench.js';
import {behindSolid} from './ac60-fps-controls.js';
import {createCoupler} from './hs-coupler.js';
import {createHandles} from './hs-handles.js';
import {recordCall} from './hs-calls.js';
import {canFitFuse} from './hs-fuse-shift.js';
import {createEnergy} from './hs-energy.js';
import {createProbes} from './hs-probes.js';
import {createHandwork} from './hs-handwork.js';
import {heldTool} from './hs-toolkit.js';

// Les surfaces sous le curseur suivent les pièces du hall. Le réticule et
// le pointeur appellent la même interaction, même pendant un autotest.
export function direct({s,inv,scene,plant,pose,free,save,sound,notify,incident,safety,grip,use}){
  let panel,energy,coupler,handles,focus,host,selected;
  const h=s.safety;
  const project=p=>scene().renderer.project(p);
  const reach=t=>{
    if(!t||t.hidden)return false;
    const {x,y,z}=pose(),d=Math.hypot(t.p[0]-x,t.p[1]-y,t.p[2]-z);
    const facing=t.bench?z<t.p[2]:t.q1?x<t.p[0]-.13:t.solid==='energyA'?x>t.p[0]+.13:
      t.id==='cupboard'||t.id.startsWith('spare/')?z<t.p[2]:z>t.p[2]-.1;
    return d<=t.range&&facing&&!behindSolid([x,y,z],t,d,scene().world);
  };
  function end(){
    focus?.destroy();focus=selected=null;
    host?.classList.remove('in-use');
  }
  function cancel(){coupler?.cancel();handles?.cancel();energy?.cancel();end();}
  function destroy(){cancel();energy?.destroy();energy=handles=coupler=null;host?.remove();host=panel=null;}
  function action(station,component,op,pin){
    const machine=plant(),q=machine.machines[station].q2;
    if(['turn','cut','repair'].includes(op)){
      const r=machine.service(station,component,pin,op);
      if(r.ok&&r.live){
        safety.shock(station,op==='cut'?'wire':'live',component==='Q1'&&/^L[123]$/.test(pin));incident();
      }else notify(r.text);
      return r.ok;
    }
    if(op==='detach'||op==='move'){
      const step=(what,arg)=>machine.terminal(what,arg,'pliers',station,component);
      let r=op==='detach'?step('terminal',pin):step('lead',pin.id);
      if(op==='move'&&r.ok)r=step('terminal',pin.pin);
      notify(r.text);return r.ok;
    }
    if(component!=='Q2')return false;
    const ok=machine.cartridge(op,pin,station);
    if(!ok){
      if(machine.machines[station].power)notify('Le tiroir reste verrouillé sous tension.');
      else if(op==='insert'&&!canFitFuse(s,station,pin))notify('Sélectionne une cartouche 10 × 38 dans ta barre.');
      else if(op!=='remove')notify('Vérifie les quatre fils et les vis de Q2.');
      return false;
    }
    if(op==='shut'&&station==='A'&&h.blown&&q.fuses.every(Boolean)&&!q.blown.some(Boolean))safety.use('cab/A/Q2');
    else notify(({pull:'Tiroir ouvert.',remove:'Cartouche en main · I pour la ranger.',insert:'Cartouche en place.',shut:'Tiroir refermé.'})[op]);
    return true;
  }
  function select(t){
    if(!reach(t))return;
    const carried=inv.at('main');
    const manual=t.component!=='Q2'&&(!carried||['contactor','fuse'].includes(carried.kind));
    if((!h.loan&&!manual)||s.line.hands.length)return notify(t.label+' · '+(s.line.hands.length?'Pose ta charge.':'Emprunte la trousse 004.'));
    const tool=heldTool(h)?.kind;
    const probe=tool==='meter'||tool==='vat';
    if(probe&&selected?.station===t.station&&focus?.change?.(t.component)){
      selected=t;return;
    }
    if(!manual&&!probe&&!['driver','pliers'].includes(tool)&&(tool||t.component!=='Q2')){
      end();return notify(t.label+' · O pour choisir un outil.');
    }
    if(!host)mount();
    end();free();energy.cancel();selected=t;host.classList.add('in-use');
    const {station,component}=t;
    const options={host,plant:plant(),s,station,component,project,save,sound,notify,done:end};
    focus=manual?createDeviceGesture({...options,inv}):probe?createProbes({...options,result:r=>{
      if(r.tool==='tester'&&r.status==='value'&&!r.zero)scene().hands.signal?.();
      recordCall(s,r);return safety.measurement(r);
    }}):createHandwork({...options,act:(op,pin)=>action(station,component,op,pin)});
    focus?.draw();
  }
  function benchUse(t){
    if(!reach(t))return;
    if(t.part&&heldTool(h)?.kind==='meter'){
      if(selected?.bench&&focus?.change?.(t.part)){selected=t;return;}
      if(!host)mount();
      end();free();energy.cancel();selected=t;host.classList.add('in-use');
      const bench=benchProbe(s,inv,notify,save);
      focus=createProbes({host,s,plant:plant(),station:'Banc',component:t.part,project,save,sound,notify,done:end,bench,result:r=>bench.record(r)});
      focus.draw();return;
    }
    end();
    notify(operateBench(s,inv,t));save();sound('click');
  }
  function mount(){
    host=document.createElement('div');host.className='hs-direct';
    scene().canvas.parentElement.append(host);
    panel=document.createElement('div');panel.className='hs-picks';host.append(panel);
    const byId=new Map(scene().world.targets.map(t=>[t.id,t]));
    energy=createEnergy({host:panel,s,project,notify,sound,reachable:id=>reach(byId.get(id)),act:(op,key)=>{
      end();
      const ok=safety.energy(op,key);
      if(h.alert)incident();
      return ok;
    }});
    const actions={host:panel,s,project,notify,sound,world:scene().world,reach,use:t=>{end();use(t);}};
    coupler=createCoupler(actions);
    handles=createHandles(actions);
    for(const t of scene().world.targets){
      const door=/^door[AB]$/.test(t.id);
      if(!door&&!t.duct&&!t.bench&&!t.component&&!t.id.startsWith('spare/')&&!['plateA','plateB','plugB','toolCase'].includes(t.id))continue;
      const b=document.createElement('button');
      b.type='button';b.dataset.cab=t.id;b.hidden=true;
      if(t.component)b.dataset.component=t.component;
      if(t.duct){b.dataset.duct=t.duct;b.dataset.clip=t.clip;}
      if(door)b.onpointerdown=e=>{end();grip(e,t.id.at(-1),b);};
      b.onclick=e=>{
        if(e.detail&&door||!reach(t))return;
        if(!t.component&&!t.bench)end();
        use(t);
      };
      t.pick=b;panel.append(b);
    }
  }
  function draw(active,looking){
    if(!active){
      if(host&&!host.hidden){cancel();host.hidden=true;}
      return;
    }
    if(!host)mount();
    host.hidden=false;
    if(focus){
      if(looking||!reach(selected)||!project(selected.p)?.visible)end();
      else focus.draw();
    }
    panel.hidden=looking;
    if(looking){coupler.cancel();handles.cancel();energy.cancel();return;}
    const world=scene().world;
    const controls=panel.firstElementChild;
    if(!focus)energy.draw();
    else if(!controls.hidden){energy.cancel();controls.hidden=true;}
    handles.draw(!focus);coupler.draw();
    for(const t of world.targets){
      const b=t.pick;
      if(!b)continue;
      if(b.matches(':active')&&t.id.startsWith('door'))continue;
      b.hidden=t===selected||!reach(t);
      if(b.hidden)continue;
      const p=project(t.p);
      if(!p?.visible){b.hidden=true;continue;}
      const side=project(t.q1||t.solid==='energyA'?[t.p[0],t.p[1],t.p[2]+t.r]:[t.p[0]+t.r,t.p[1],t.p[2]]);
      const size=Math.max(t.duct?23:15,Math.hypot(side.x-p.x,side.y-p.y)*(t.component?1.66:1.9));
      b.ariaLabel=b.dataset.hint=t.label;
      b.style.cssText='left:'+p.x+'px;top:'+p.y+'px;width:'+size+'px;height:'+(t.component==='X2'?size*.5:size)+'px';
    }
  }
  return {draw,select,benchUse,cancel,destroy,energy(id){
    if(!host)mount();
    return energy.use(id);
  },back(){
    if(coupler?.cancel()||handles?.cancel())return true;
    if(!focus)return energy?.cancel();
    if(!focus.cancel())end();
    return true;
  }};
}
