import {selectorModes} from './ac60-selector.js';
import {machineName} from './ac60-stations.js';

// KE50 · output addresses from the M340 output folio (9/13). The layout is a
// teaching reconstruction. All orders still go through the machine's guards.
export const manualKeys=[
  ['feed','Amener','Q0.2.6'],['up','Monter','Q0.2.8'],['extend','Sortir taquets','Q0.2.0'],
  ['eject','Évacuer','Q0.2.7'],['down','Descendre','Q0.2.9'],['retract','Rentrer taquets','Q0.2.1']
];
const cycleKeys=[['start','▶  Marche cycle'],['trial','Cycle de validation']];
const pages=['Conduite','Manuel','État','Défauts'];
const switches=[
  ['stop','Arrêt',-2.304,1.04,.9],['estop','S4 · arrêt d’urgence',-2.503,1.212,.943],
  ['reset','S5 · réarmer',-2.304,1.212,.866],['power','Q1',-2.08,1.22,.9],
  ['s8','S8 · mode de levage',-2.53,1.04,.883]
];
const pageByMachine=new WeakMap();
const lastStart=new WeakMap();
const labelS8=mode=>selectorModes.find(([id])=>mode===id)?.[1]||'—';
const end=x=>x<=.000001||x>=.999999;
export function pulpitState(machine){
  const s=machine.sim.state,guard=machine.safety?.state;
  const power=!!(s.power&&s.controlPowered);
  const stopped=guard&&!['service','returned'].includes(guard.stage);
  const air=guard?.residualAir!==false&&!guard?.airIsolated;
  const alarm=s.estop?'Arrêt d’urgence S4':s.openGuards?.length?'Sécurité · '+s.openGuards.join(' / '):
    s.reverser?.tripped?'Déclenchement Q6':s.reverser?.open?'Q6 ouvert':!s.safetyHealthy?'Chaîne de sécurité ouverte':
    s.blockedCommand?'Aucun mouvement · '+s.phaseLabel:'';
  const selector=s.driveSelector!=='electric'?'S8 demandé / '+(s.driveSelector==='air'?'II':'I'):'';
  const block=!power?'Hors tension':stopped?'Intervention en cours':alarm||(!s.armed?'Réarmer avec S5':'');
  const role=machine.role||(s.cycleType==='stack'?'Empilage':'Dépilage');
  const mode=s.stepMode?'Pas à pas':s.auto||s.productionRequested?'Auto':'Manuel';
  const status=(block==='Réarmer avec S5'&&selector?selector:block)||(!air?'Manque d’air':selector)||(s.waitingForStep?'En attente · pas suivant':s.phaseLabel||'En attente');
  const reasons={};
  for(const [key] of [...manualKeys,...cycleKeys]){
    const cycle=key==='start'||key==='trial';
    let reason=block||(s.running?'Mouvement en cours':'');
    if(!reason&&!air&&(cycle||key==='extend'||key==='retract'))reason='Manque d’air';
    if(!reason&&selector&&(cycle||key==='up'||key==='down'))reason='Ramener S8 sur 0';
    if(!reason&&key==='trial'&&(!machine.order||guard?.stage!=='returned'))reason='Après intervention';
    if(!reason&&['up','down','feed','eject'].includes(key)&&!end(s.dogExtension))reason='Finir les taquets';
    if(!reason&&['feed','eject'].includes(key)&&s.height>.000001)reason='Plateau en hauteur';
    if(!reason&&key==='feed')reason=s.underSensor?'B5 occupé':!s.carried&&s.stack>=5?'Pile pleine':'';
    if(!reason&&key==='eject'&&!s.carried)reason='Pas de palette';
    if(!reason&&['up','down'].includes(key)&&s.carried&&Math.abs(s.position-1)>.000001&&s.position>.000001)reason='Finir le convoyage';
    if(!reason&&key==='up'&&s.carried&&s.position<=.000001&&s.extended&&s.stack>0&&s.height>=.499999)reason='Rentrer les taquets';
    if(!reason&&key==='down'&&!s.extended&&s.stack>0&&s.height<=(s.carried&&s.position<=.000001 ? .5 : 1)+.000001)reason='Sortir les taquets';
    if(!reason&&key==='extend'&&s.stockLift>.000001&&s.height<.999999)reason='Aligner la pile';
    if(!reason&&key==='up'&&s.height>=.999999)reason='Position haute';
    if(!reason&&key==='down'&&s.height<=.000001)reason='Position basse';
    if(!reason&&key==='extend'&&s.dogExtension>=.999999)reason='Déjà sortis';
    if(!reason&&key==='retract'&&s.dogExtension<=.000001)reason='Déjà rentrés';
    if(!reason&&key==='retract'&&s.stack>0&&s.extended){
      if(s.carried&&s.position>.000001)reason='Convoyeur occupé';
      else if(Math.abs(s.height-(s.carried ? .5 : 1))>.000001)reason='Pile sans appui';
    }
    reasons[key]=reason;
  }
  return {power,role,mode,alarm,air,selector,status,reasons,
    name:machine.name||machineName(machine.id||1),s8:labelS8(s.driveSelector),
    count:machine.cycles??s.cycles,stack:s.stack,step:s.stepIndex,total:s.stepTotal,
    tone:alarm?'alarm':!air||selector||block?'wait':s.running?'run':'ready'};
}

// Perspective divide in CSS uses the same camera depth as the renderer.
// The three corners define a 3D plane, so oblique taps follow its fourth corner.
export function glassTransform(project){
  const a=project([-2.537,1.709,.867]),b=project([-2.033,1.709,.867]),c=project([-2.537,1.455,.867]);
  if([a,b,c].some(p=>!p||p.depth<=.02))return null;
  const x=(b.depth??1)/(a.depth??1),y=(c.depth??1)/(a.depth??1);
  return [(b.x*x-a.x)/600,(b.y*x-a.y)/600,0,(x-1)/600,
    (c.x*y-a.x)/302,(c.y*y-a.y)/302,0,(y-1)/302,0,0,1,0,a.x,a.y,0,1];
}

export function consoleDistance(canvas){
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),tan=Math.tan((aspect<1?75:65)*Math.PI/360);
  // Leave the lower row of physical caps above the quick-access bar.
  const safeBottom=Math.max(.31,.5-96/Math.max(1,canvas.clientHeight));
  return .9+Math.max(.385/(2*safeBottom*tan),.308/(tan*aspect));
}

function setText(node,value){if(node.textContent!==value)node.textContent=value;}

// Only the contact is momentary. The PLC owns the commanded movement.
export function momentary(machine,notify){
  let active;
  function release(){
    if(!active)return;
    const {action,node,abort}=active;
    active=null;abort.abort();
    machine.sim.setControl(action,false,node);
    delete node.dataset.held;
  }
  function press(action,node,e){
    release();
    const abort=new AbortController(),opts={signal:abort.signal,capture:true};
    active={action,node,abort};node.dataset.held='';
    const releasePointer=ev=>{if(ev.pointerId===e?.pointerId)release();};
    if(e?.pointerId!=null){
      node.setPointerCapture(e.pointerId);
      node.addEventListener('lostpointercapture',releasePointer,opts);
      for(const type of ['pointerup','pointercancel'])window.addEventListener(type,releasePointer,opts);
      window.addEventListener('pointermove',ev=>{
        if(ev.pointerId===e.pointerId&&!node.contains(document.elementFromPoint(ev.clientX,ev.clientY)))release();
      },opts);
    }
    // Pointerdown precedes the previous tab's focus loss. Only a window
    // blur or leaving the pressed key should open this contact.
    window.addEventListener('blur',event=>{if(event.target===window)release();},opts);
    node.addEventListener('blur',release,opts);
    document.addEventListener('visibilitychange',release,opts);
    const ok=machine.sim.setControl(action,true,node);
    notify(ok?machine.sim.state.phaseLabel:'Commande refusée · vérifier l’état du poste');
  }
  return {press,release,get node(){return active?.node;}};
}

export function mountGlass(parent,machine,{world=false,lesson=false,legacy=false,notify=()=>{},action,zoom}={}){
  const face=document.createElement('div');
  face.className='ac-glass '+(world?'in-hall':lesson?'hs-glass':'ac-display');
  face.innerHTML='<header><strong></strong><span></span><i></i></header><nav></nav><section><b></b><small></small></section><div class="ac-surface"></div><footer>Reconstitution pédagogique</footer>';
  const get=sel=>face.querySelector(sel),nav=get('nav'),body=get('.ac-surface');
  const buttons=new Map(),tabs=[];
  const held=momentary(machine,notify);
  let page=lesson?0:pageByMachine.get(machine)||0,last='',status,tip='',expires=0;
  function hint(message){
    tip=message;expires=performance.now()+2100;
    setText(get('b'),message);notify(message);
  }
  function flip(index){
    held.release();page=index;last='';tip='';pageByMachine.set(machine,index);update();
  }
  for(const [i,title] of pages.entries()){
    const btn=document.createElement('button');btn.type='button';btn.textContent=title;
    btn.dataset.hmiPage=i;btn.onclick=()=>flip(i);
    nav.append(btn);tabs.push(btn);
  }
  function activate(key,node,event){
    const live=pulpitState(machine);
    if(!live.power)return false;
    const why=live.reasons[key];
    if(why){hint(why);return false;}
    if(key==='start'||key==='trial'){
      const now=performance.now();
      if(now-(lastStart.get(machine)??-Infinity)<500)return false;
      lastStart.set(machine,now);
      action?.(key);return true;
    }
    held.press(key,node,event);return true;
  }
  for(const [key,label,output] of [...cycleKeys,...manualKeys]){
    const button=document.createElement('button');
    button.type='button';button.dataset.hmi=key;button.ariaLabel=label.replace('▶  ','');
    button.innerHTML='<span>'+label+'</span><small></small>';
    if(lesson&&key==='start'){
      button.dataset.key='start';button.ariaLabel='Lancer le cycle';
    }
    if(!world&&!lesson){
      if(key!=='trial')button.dataset.cmd=key;
    }
    if(legacy&&(output||key==='start'))button.dataset.ac60Act=output?key:'cycle';
    if(!legacy){
      button.onpointerdown=e=>{
        if(e.button!==0)return;
        e.stopPropagation();
        if(output)activate(key,button,e);
      };
      button.onclick=e=>{
        if(output){
          e.stopPropagation();
          if(!e.detail&&activate(key,button))held.release();
        }else if(!activate(key,button)||action)e.stopPropagation();
      };
    }
    buttons.set(key,button);body.append(button);
  }
  if(legacy){
    // The historical workshop forwards these detents through mission.command.
    for(const [mode,label] of selectorModes){
      const key=document.createElement('button');key.type='button';
      key.dataset.detent=mode;key.textContent=label;body.append(key);
    }
    face.classList.add('training-console');
  }
  const info=document.createElement('div');body.append(info);
  if(world)face.onclick=e=>{if(!e.target.closest('button'))zoom();};
  parent.append(face);
  function update(){
    const m=machine.sim.state;
    if(!lesson&&pageByMachine.has(machine))page=pageByMachine.get(machine);
    const signature=[page,m.power,m.controlPowered,m.driveSelector,m.armed,m.estop,m.safetyHealthy,m.running,m.auto,
      m.stepMode,m.stepIndex,m.cycleType,m.phaseLabel,m.blockedCommand,m.waitingForStep,m.productionRequested,m.stack,
      m.carried,m.underSensor,m.exitSensor,m.extended,m.height,m.dogExtension,m.position,m.openGuards?.join(),m.reverser?.tripped,m.reverser?.open,
      machine.safety?.state.stage,machine.safety?.state.airIsolated,machine.safety?.state.residualAir,machine.cycles,m.cycles,
      !!machine.order,!!(tip&&performance.now()<expires)].join('|');
    if(last===signature)return;
    last=signature;status=pulpitState(machine);
    const s=status;
    face.dataset.power=String(s.power);
    if(!s.power){held.release();tip='';}
    face.dataset.glassPage=page;face.dataset.tone=s.tone;
    setText(get('strong'),s.name+' · '+s.role);
    setText(get('header span'),'KE50 · '+s.mode);
    setText(get('header i'),s.count!=null?'Cycles '+s.count:'Pile '+s.stack);
    setText(get('b'),tip&&performance.now()<expires?tip:s.status);
    setText(get('section small'),'S8 · '+s.s8);
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===page)));
    for(const [key,btn] of buttons){
      const cycle=key==='start'||key==='trial';
      btn.hidden=(cycle?page!==0:page!==1)||(legacy&&key==='trial');
      if(!world&&!lesson&&!legacy&&key==='trial'){
        if(s.power)btn.dataset.do='trial';else delete btn.dataset.do;
      }
      const reason=s.reasons[key];
      btn.dataset.blocked=String(!!reason);btn.title=reason||btn.ariaLabel;
      setText(btn.lastChild,reason||(cycle?(key==='start'?'Prêt':'Essai du poste'):''));
    }
    if(legacy)for(const button of body.querySelectorAll('[data-detent]'))button.hidden=page!==0;
    info.hidden=page<2;
    if(page>=2)setText(info,page===2?
      'KE50 électrique · '+s.stack+' en pile · Étape '+s.step+' / '+s.total+'\n'+(m.underSensor?'B5 occupé':'B5 libre')+' · '+(m.exitSensor?'B6 occupé':'B6 libre')+' · '+(m.extended?'Taquets sortis':'Taquets rentrés'):
      [s.alarm,!s.air?'Manque d’air':'',s.selector?'Kit demandé absent · KE50 installé':''].filter(Boolean).join('\n')||'Aucune alarme active');
  }
  function draw(project){
    const matrix=glassTransform(project);face.hidden=!matrix;
    if(!matrix){held.release();return;}
    face.style.transform='matrix3d('+matrix.join(',')+')';
    update();
  }
  update();
  return {face,draw,release:held.release,get held(){return held.node;},
    aim(node){
      const key=node.dataset.hmi;
      if(key)activate(key,node);
      else if(node.dataset.hmiPage!=null)node.click();
      else zoom?.();
    }};
}

export function mountPulpit(parent,machine,training=false){
  const display=mountGlass(parent,machine,{legacy:training});
  const held=momentary(machine,message=>{display.face.querySelector('b').textContent=message;});
  const caps=switches.filter(([key])=>!training||key!=='s8').map(([key,label])=>{
    const cap=document.createElement('button');cap.className='ac-switch';cap.dataset.cmd=key;
    cap.ariaLabel=cap.title=label;cap.textContent=label.split(' · ')[0];parent.append(cap);
    if(training)cap.dataset.ac60Act=key;
    else if(key==='stop'||key==='reset'){
      cap.onpointerdown=e=>{if(e.button===0){e.stopPropagation();held.press(key,cap,e);}};
      cap.onclick=e=>{if(e.detail)e.stopPropagation();};
    }
    return cap;
  });
  // An unpowered screen cannot issue a command. After a repair, an attempt
  // on the dark glass still records the failed functional check in the report.
  let attempt;
  if(!training){
    attempt=document.createElement('button');
    attempt.className='ac-dark-test';attempt.ariaLabel='Vérifier la réponse du pupitre éteint';
    display.face.append(attempt);
    attempt.hidden=true;
  }
  const draw=project=>{
    display.draw(project);
    if(attempt){
      attempt.hidden=display.face.dataset.power==='true'||!machine.order||machine.safety.state.stage!=='returned';
      if(attempt.hidden)delete attempt.dataset.do;else attempt.dataset.do='trial';
    }
    caps.forEach((cap,i)=>{
      const p=project(switches[i].slice(2));
      cap.style.left=p.x+'px';cap.style.top=p.y+'px';
    });
  };
  draw.release=()=>{display.release();held.release();};
  return draw;
}
