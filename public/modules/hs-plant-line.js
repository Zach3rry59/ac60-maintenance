import {installOrder} from './hs-canal.js';
import {recordPractice} from './hs-training.js';
import {prepareTrial,checkTrial,trialCommand,followTrial} from './hs-trial.js';
import {prepareAppliances,operateAppliance,damageAppliance} from './hs-appliances.js';
import {serviceAction,serviceFault} from './hs-wiring.js';
import {startFuseShift,exchangeFuse,supplyStore,syncFuses,finishFuseShift} from './hs-fuse-shift.js';
import {installCall} from './hs-calls.js';
import {manipulateQ2,leads} from './ac60-q2.js';
import {createSimulation} from './ac60-simulation.js';
import {installKE50} from './ac60-installation.js';
import {createMissionSafety} from './ac60-mission-safety.js';
import {fpsDirection,behindSolid} from './ac60-fps-controls.js';

import {prepareLine,inletSignal,restock,handCount,inletFree,packet,openPacket,takeLoad,takeGround,storeLoad} from './hs-delivery.js';
import {stepIssues,inspectIssue,currentIssue,delegatedB} from './hs-line-issues.js';
import {heldTool} from './hs-toolkit.js';
import {stream,ready} from './hs-stream.js';
import {porterPose,porterStep,stageBase} from './hs-porter.js';
import {joAway} from './hs-actors-availability.js';
import {dockSignal,useMount} from './hs-quai.js';
import {trainingBench,practiceVat} from './hs-training.js';
import {fitContactor,kmLeads} from './ac60-contactors.js';
import {ductOpen} from './hs-ducts.js';

export const panels={A:-4.6,B:-.48},stations={A:-3.35,B:.77};
export const beltZ=-3.48,stockX=2.63,stockZ=-1.82,feedZ=-1.85,dockX=3.35,beamX=4.57;
export const clamp=v=>Math.min(1,Math.max(0,v));
export const mix=(a,b,t)=>a+(b-a)*clamp(t);
const ease=v=>clamp(v)**2*(3-2*clamp(v));
const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const cap=(x,pressed)=>[x+.215,1.18,pressed?-2.024:-1.986];
export const screen=x=>[x,1.452,-2.085];
export const coupler=(x,p)=>[x-.64-.14*(1-p),.71+.53*p,-1.993+.13*Math.sin(p*Math.PI)];
const standby=[-2.85,0,-.87],press=[-3.98,0,-1.65];
export const joContact=3.55;

function joGesture(l){
  const t=l.jo,spot=interpolate(standby,press,ease(t/1.48)-ease((t-4.8)/1.32));
  const actor={id:'jo',x:spot[0],y:0,z:spot[2],yaw:-2.06*ease(t/.86)*(1-ease((t-4.22)/1.65)),walk:+(t>0&&t<1.46||t>4.8&&t<6.12)};
  if(t>1.3&&t<3.19){
    actor.gesture='point';actor.progress=clamp((t-1.3)/.95)-.45*ease((t-2.83)/.36);
    actor.handTarget=[panels.A,1.452,-1.992];
  }else if(t>=3.19&&t<4.2){
    actor.gesture='press';actor.progress=clamp((t-3.19)/.36)-clamp((t-3.79)/.41);
    actor.handTarget=cap(panels.A,l.incident);
  }else if(t>=4.2&&t<5.15){
    actor.gesture='inspect';actor.lookTarget=cap(panels.A,true);
  }
  return actor;
}

export function joActor(s){
  const l=s.line;
  return porterPose(l)||{...joGesture(l),busy:l.jo>0&&l.jo<6.12};
}

export {cargoPose,cargoX} from './hs-flow-view.js';
export function dockOccupied(l,inv){return dockSignal(l,inv).input;}

// En amont de Q1, seule la fiche fait foi. L’aval peut aussi être
// indisponible pendant la prise en charge du poste par la maintenance.
function feed(l,id,m){
  m.supplyConnected=!!(id==='A'?l.connected:l.connectedB);
  m.q1Closed=!l['isolated'+id];
  return m.supplyConnected&&m.q1Closed&&!(id==='B'&&delegatedB(l));
}
function station(id,s,dirty){
  const sim=createSimulation(dirty);
  const powered=feed(s.line,id,sim.state);
  let saved=s.machines?.[id];
  // Une sauvegarde antérieure ne doit pas appliquer de tension, même
  // pendant le calcul initial des protections, si la source est coupée.
  if(saved?.state&&!powered)saved={...saved,state:{...saved.state,power:false,armed:false,
    productionRequested:false,auto:false,waitingForStep:false,conveyor:null,lift:null,dogs:null,blockedCommand:null}};
  if(!sim.restore(saved)){
    sim.state.stack=0;
    if(id==='B')sim.dispatch('stack');
    if(!powered)sim.dispatch('power');
  }
  feed(s.line,id,sim.state);
  installKE50(id,sim);
  createMissionSafety({simulation:sim,stationId:id,scope:'factory'});
  return sim;
}

export function createLine({s,inv,notify,save,work,speak,sound=()=>{},canUse=()=>true,warn=()=>{}},world){
  let l,A,B,changed,line;
  function snapshot(){
    if(changed){
      checkTrial(s,A,B);
      syncFuses(s,inv,'A',A.state.q2);syncFuses(s,inv,'B',B.state.q2);
      feed(l,'A',A.state);feed(l,'B',B.state);
      s.machines={A:A.snapshot(),B:B.snapshot()};
      changed=false;
    }
  }
  function ensure(){
    if(l===s.line)return;
    l=prepareLine(s);
    const touch=()=>{changed=true;};
    A=station('A',s,touch);B=station('B',s,touch);
    prepareAppliances(s,inv,A.state,'A');prepareAppliances(s,inv,B.state,'B');
    supplyStore(s,inv);
    if(l.call&&!l.call.installed){syncFuses(s,inv,'A',A.state.q2);installCall(s,inv,A);}
    installOrder(s,A,B);
    prepareTrial(s,A);
    line=stream({s,inv,A,B,pulse,notify,sound,checkpoint,jo,fact,count});
    if(l.runA&&!ready(A.state))line.hold('A');
    if(l.runB&&!ready(B.state))line.hold('B');
    changed=true;snapshot();
  }
  function pulse(sim,action){
    const ok=sim.setControl(action,true,'plant');
    sim.setControl(action,false,'plant');
    return ok;
  }
  function checkpoint(){snapshot();save();}
  const active=()=>s.shift==='active'&&s.minute<1020&&s.contract&&s.facts.dressed;
  const jo=text=>speak('jo',text);
  const count=()=>String(l.order).padStart(6,'0');
  const fact=name=>work('order/'+l.order+'/'+s.day+'/'+name);
  const sight=pose=>{
    if(!pose||s.zone!=='plant')return false;
    const eye=[pose.x,pose.y,pose.z],dir=fpsDirection(pose),p=cap(panels.A,false);
    const v=p.map((n,i)=>n-eye[i]),d=Math.hypot(...v);
    return d<4.8&&v.reduce((sum,n,i)=>sum+n*dir[i],0)>d*.83&&!behindSolid(eye,{p,r:.1,solid:'deskA'},d,world);
  };
  function emergency(id,byJo=false){
    const sim=id==='A'?A:B;
    if(byJo&&sim.state.estop)return;
    if(sim.state.estop&&(!active()||id==='A'&&l.jo>=joContact&&l.jo<4.18))return notify('S4 verrouillé. Attends que la commande soit libre.');
    if(!pulse(sim,'estop'))return;
    line.hold(id);
    if(!byJo)notify(sim.state.estop?'Arrêt d’urgence '+id+' enclenché.':'S4 libéré. Réarmement S5 requis.');
  }
  function incident(dt,pose){
    if(l.porter||joAway(s)||l.joLoad.length)return;
    if(!l.connected||!l.incident&&!ready(A.state)&&!A.state.estop)return;
    if(!l.incident&&!sight(pose))return;
    if(!l.incident&&A.state.estop){
      l.incident=true;l.jo=l.jo?4.8:0;
      jo('Ah, tu l’as déjà enclenché. Je ne touche à rien.');
      checkpoint();return;
    }
    if(!l.jo&&!l.incident)jo('Bon, maintenant, laisse faire. Le départ cycle, je sais où c’est.');
    if(l.incident&&(!l.jo||l.jo>=6.12))return;
    const prev=l.jo;
    l.jo=Math.min(6.12,l.jo+dt);
    if(!l.incident&&l.jo>=joContact){
      emergency('A',true);
      l.incident=A.state.estop;l.jo=joContact;
      sound('stop');checkpoint();
    }
    if(prev<4.27&&l.jo>=4.27)jo('D’accord. Celui-là, je le connaissais dans l’autre sens.');
  }
  function inspect(id){
    const text=inspectIssue(s,inv,B,id,work);
    if(!text)return false;
    notify(text);checkpoint();return true;
  }
  function switchFeed(id,field,value){
    const sim=id==='A'?A:B,old=l[field],before=sim.state.power;
    l[field]=value;
    const powered=feed(l,id,sim.state);
    if(before!==powered&&!sim.dispatch('power')){
      l[field]=old;feed(l,id,sim.state);
      return false;
    }
    if(!powered){
      line.hold(id);
      if(id==='A'&&before)line.drop();
    }
    changed=true;
    return true;
  }
  function isolate(id,on){
    ensure();
    if(!switchFeed(id,'isolated'+id,on))return false;
    checkpoint();return true;
  }
  const isolateA=on=>isolate('A',on),isolateB=on=>isolate('B',on);
  // La fiche et le sectionneur sont deux objets distincts. Un retrait ne
  // déplace ni la poignée ni les cadenas, quel que soit l'auteur du geste.
  function unplugA(){
    ensure();
    if(!active()||!l.connected||s.safety?.alert)return false;
    return disconnectSupply('A');
  }
  // Même séparation en amont pour le retrait de fiche et le secours simulé.
  function disconnectSupply(id){
    ensure();
    if(!['A','B'].includes(id)||!switchFeed(id,id==='A'?'connected':'connectedB',false))return false;
    if(id==='A'){l.connecting=false;l.plug=0;}
    changed=true;sound('stop');checkpoint();
    return true;
  }
  function changeAppliance(station,key,action,index,incident){
    ensure();
    if(station!=='A'&&station!=='B')return {ok:false,text:'Poste inconnu.'};
    const sim=station==='A'?A:B;
    const result=incident?{ok:damageAppliance(s,inv,sim.state,key,action,index)}:
      operateAppliance(s,inv,sim.state,station,key,action,index);
    if(result.ok){
      sim.refreshService();line.hold(station);changed=true;checkpoint();
    }
    return result;
  }
  function access(station){
    const c=s.cabinets?.[station];
    return !!(['A','B'].includes(station)&&s.safety?.loan&&!s.safety.alert&&c?.open&&c.progress===1&&!l.hands?.length);
  }
  function service(station,component,pin,op){
    ensure();
    const sim=station==='A'?A:B;
    if(!access(station)||heldTool(s.safety)?.kind!==(op==='turn'?'driver':'pliers'))
      return {ok:false,text:'Vérifie la porte et ton outil.'};
    if(!['turn','cut','repair'].includes(op))return {ok:false,text:'Geste inconnu.'};
    const defect=sim.state.service?.[component+':'+pin];
    if(op==='repair'&&defect?.duct&&(sim.state.power||!ductOpen(s,station,defect.lane)))
      return {ok:false,text:'Remplacement du faisceau · passage en goulotte inaccessible.'};
    if(station==='B'&&component==='Q2'&&String(pin)==='3'&&op==='cut'&&trainingBench(s)&&!practiceVat(s))
      return {ok:false,live:false,text:'Exercice de Jo · contrôle du VAT manquant sur B.'};
    const result=serviceAction(sim,station,component,pin,op);
    if(result.ok){
      line.hold(station);
      if(!sim.state.power)recordPractice(s,station,component,pin,op,sim.state.service?.[component+':'+pin]?.lead);
      if(component==='Q2')delete s.safety.checkedFuse?.[station];
      changed=true;checkpoint();
    }
    return result;
  }
  function terminal(op,arg,tool,station='A',component='Q2'){
    ensure();
    const m=(station==='A'?A:B).state;
    if(!['terminal','lead'].includes(op)||!access(station)||m.power||heldTool(s.safety)?.kind!==tool)
      return {ok:false,text:'Vérifie le poste et l’outil en main.'};
    const km=Object.hasOwn(kmLeads,component);
    if(!km&&component!=='Q2')return {ok:false,text:'Borne fixe.'};
    // A cut wire is not a spare parked lead. Do not lose a fault by
    // switching the ferrule to another empty terminal.
    const fault=Object.entries(m.service||{}).some(([tag,r])=>tag.startsWith(component+':')&&r.cut&&
      (op==='lead'?r.lead===arg:tag===component+':'+arg));
    if(fault)return {ok:false,text:'Extrémité indisponible.'};
    const result=km?fitContactor(m.reverser,component,op,arg,tool):manipulateQ2(m.q2,op,arg,tool);
    if(result.ok){
      if(!km)delete s.safety.checkedFuse?.[station];
      (station==='A'?A:B).refreshService();
      line.hold(station);changed=true;checkpoint();
    }
    return result;
  }
  function cartridge(op,index=1,station='A'){
    ensure();
    const h=s.safety,m=(station==='A'?A:B).state,q=m.q2;
    if(!access(station)||m.power||heldTool(h))return false;
    if(op==='pull'||op==='shut'){
      if(q.closed!==(op==='pull'))return false;
      if(op==='shut'&&leads.some(w=>!q.positions[w.id]||!q.tight[q.positions[w.id]]))return false;
      if(!manipulateQ2(q,'handle',String(index),'hand').ok)return false;
    }else if(!exchangeFuse(s,inv,q,station,index,op)){
      if(inv.reason)notify(inv.reason);
      return false;
    }
    (station==='A'?A:B).refreshService();
    line.hold(station);changed=true;checkpoint();return true;
  }
  function damageA(on){
    ensure();
    const blown=A.state.q2.blown;
    if(on){
      if(!A.state.q2.fuses[1]||blown[1])return false;
      if(s.safety?.checkedFuse)delete s.safety.checkedFuse.A;
      blown[1]=true;
      A.setHiddenFaults([...A.hiddenFaults(),'q2-fuse']);
      line.hold('A');
    }else{
      if(!l.isolatedA||A.state.power||!A.state.q2.closed||!A.state.q2.fuses.every(Boolean)||blown.some(Boolean))return false;
      blown[1]=false;
      A.repairFault('q2-fuse');
      finishFuseShift(s,work);
    }
    changed=true;
    checkpoint();return true;
  }
  function use(id){
    ensure();
    if(id==='autoB'&&!canUse('startA'))return;
    if(!canUse(/^(solo|auto|send)[AB]$/.test(id)?'start'+id.at(-1):id))return;
    const key=id.at(-1),sim=key==='A'?A:B;
    if(id==='estopA'||id==='estopB')emergency(key);
    else if(id.startsWith('floorLoad/')){
      notify(inv.at('main')?'Range ton objet avant de reprendre la pile.':takeGround(s,id.slice(10)));
    }
    else if(!active())notify('Service pointé et tenue de travail requis.');
    else if(!handCount(s)&&currentIssue(l)&&inspect(id))return true;
    else if(/^spare\/[0-5]$/.test(id)){
      if(s.mode!=='free'||s.canal||!s.facts.closet||s.safety.alert)return false;
      const o=inv.at('magasin/'+id.at(-1));
      if(!o||!inv.pickup(o.id)){notify(inv.reason||'Emplacement vide.');return false;}
      notify(o.ref+' en main.');
    }
    else if(id==='readA')notify('ENT-1 · Présence = '+Number(inletSignal(l)));
    else if(id==='restock')notify(restock(s));
    else if(id==='fallenA'){
      if(!l.fallen.length||l.fallTime<1||l.runA||handCount(s)>=2||inv.at('main'))return notify('Libère tes mains et attends l’arrêt de la pile.');
      notify(takeLoad(s,l.fallen));
    }else if(id==='inlet'||id==='loading'){
      if(id===l.jam){
        if(l[id==='inlet'?'runA':'runB'])return notify('Attends l’arrêt du convoyeur.');
        l.jam=null;work('galet/'+id+'/'+s.day);sound('click');
        notify('Cale retirée · Galet libre. Redonne le départ au pupitre '+(id==='inlet'?'A.':'B.'));
      }else notify(id==='inlet'?'ENT-1 · Présence = '+Number(inletSignal(l)):'Convoyeur de chargement · Galet libre.');
    }else if(id==='baseRack'){
      notify(handCount(s)||inv.at('main')?'Libère tes deux mains.':stageBase(s));
    }else if(id==='inbound'||id==='palletStock'||id==='inletA'){
      const d=packet(l);
      if(inv.at('main'))notify('Range d’abord ton objet. Les palettes se portent à deux mains.');
      else if(id==='inbound'){
        if(!d)notify('Quai d’entrée · Attends le paquet du matin.');
        else if(openPacket(s,d,true)){sound('paper');work('open/'+d.id);notify('Paquet ouvert · Prends une petite palette.');}
        else notify(takeLoad(s,d.ids));
      }else if(id==='palletStock'&&l.skew&&!handCount(s))notify('Une palette dépasse. Examine la pile de plus près.');
      else if(id==='palletStock')notify(storeLoad(s,work));
      else if(!handCount(s))notify('Convoyeur d’entrée de A · Présente une petite palette.');
      else if(!inletFree(l)){
        if(l.runA&&l.inlet&&!l.jam&&inletSignal(l)){
          line.hold('A');l.jam='inlet';sound('stop');
          notify('Deux charges sur la même entrée ! Galet bloqué · Pose ta charge avant de dégager ENT-1.');
        }else notify('Convoyeur occupé. Dépose la charge au stock.');
      }
      else{
        l.inlet=l.hands.shift();l.trip=0;work('feed/'+l.inlet);
        notify('Une palette sur le convoyeur. '+(l.running?'Écarte-toi.':'Départ sur le pupitre A.'));
      }
    }else if(handCount(s))notify('Pose les palettes au stock ou avec X pour libérer tes mains.');
    else if(id==='plugA'||id==='socketA'){
      if(l.connected){
        if(id!=='plugA')return false;
        const before=l.drops;
        if(!unplugA())return false;
        if(l.drops>before){warn('fall');notify('A débranchée · La pile tombe ! −20 points.');}
        else notify('A débranchée · '+(l.runB?'B reste en marche.':'Le pupitre est éteint.'));
        return true;
      }
      else if(l.connecting)return false;
      else if(s.safety?.cordFault)notify('Le cordon abîmé doit être signalé à l’équipe.');
      else if(!l.plug&&id==='socketA')notify('Embase électrique A vide. Suis le câble.');
      else if(!l.plug){
        l.plug=.01;notify('Raccord de jeu saisi. Vise l’embase électrique de A.');
      }else if(id==='socketA')l.connecting=true;
      else if(s.safety?.complete){l.plug=0;notify('Fiche reposée sur le support.');}
      else notify('Présente le raccord à l’embase de A.');
    }else if(id==='plugB'){
      if(s.safety?.alert)return false;
      if(!switchFeed('B','connectedB',!l.connectedB))return false;
      sound(l.connectedB?'click':'stop');
      notify(!l.connectedB?'B débranchée · '+(l.runA?'A reste en marche.':'Le pupitre est éteint.'):
        l.isolatedB?'B · Fiche en place. Q1 reste sur 0.':delegatedB(l)?'B · Intervention en cours.':
        B.state.controlPowered?'B · Alimentation rétablie. Réarme avec S5.':'B · Fiche en place, pupitre toujours éteint.');
    }
    else if(id==='airA'||id==='airB')notify('Air comprimé · Arrivée '+key+(key==='A'&&s.safety?.valveClosed?' isolée · '+Number(s.safety.pressure).toFixed(1)+' bar.':' en service.'));
    else if(id==='rackA'||id==='rackB'){
      const book=inv.at(id),held=inv.at('main');
      if(book)notify(inv.hold(book)?'Dossier '+book.ref+' en main.':inv.reason||'Barre pleine · I pour ranger');
      else if(held?.kind==='book'){inv.move(held,id);notify('Dossier posé au poste '+key+'.');}
      else notify('Support vide. Présente un dossier ou demande un duplicata à Sylvie.');
    }else if(id==='sign'||id==='hanger'){
      const before=inv.at('beam');
      notify(useMount(s,inv,id));
      if(before&&!inv.at('beam'))fact('sign');
    }else if(id==='inputsB'||id==='sensor'){
      if(id==='inputsB')l.inputs=!l.inputs;
      const signal=dockSignal(l,inv);
      notify(id==='sensor'?'Voyant QUA-1 · Détection = '+Number(signal.detected):'Entrée QUA-1 · Présence = '+Number(signal.input));
    }else if(id==='ticket'){
      if(!l.output.length)notify('Commande n° '+count()+' · '+l.units+' / 2. Attends le lot complet.');
      else if(!l.ticket){l.ticket=true;fact('ticket');notify('Bon n° '+count()+' validé.');}
      else notify('Bon n° '+count()+' déjà validé.');
    }else if(l['isolated'+key])notify(key+' · Q1 est sur 0.');
    else if(!sim.state.supplyConnected)notify(key+' · Fiche débranchée.');
    else if(/^(start|reset|auto|solo|send)[AB]$/.test(id)&&serviceFault(sim.state)){
      const c=s.canal;
      notify(l.call?'Poste '+key+' indisponible.':c?.site&&c.site===c.active&&!(c.hints?.[c.site]>=3)?
        'Poste '+key+' indisponible · J pour un indice.':key+' · '+serviceFault(sim.state));
    }
    else if(!sim.state.controlPowered)notify('Pupitre '+key+' éteint.');
    else if(id==='resetA'||id==='resetB'){
      if(pulse(sim,'reset')){
        l['push'+key]=.21;
        if(key==='A'&&l.incident)fact('reset');
        prepareTrial(s,A);
        notify('Poste '+key+' réarmé. Aucun mouvement.'+(l.trial?.station===key&&!l.trial.passed?' Lance l’essai sur le pupitre.':''));
      }else notify(sim.state.estop?'S4 verrouillé. Réarmement impossible.':sim.state.armed?'Déjà réarmé.':'Vérifie les sécurités du poste.');
    }else if(/^(start|auto|solo|hold|last|finish|send)[AB]$/.test(id)){
      if(!trialCommand(s,key,id,line,sim.state,notify))line.command(id,key);
    }
    else if(id==='faultA'||id==='faultB'){
      if(l.jam)return notify('Une panne est déjà en cours.');
      l.nextJam=l.nextJam?null:key==='A'?'inlet':'loading';
      notify(l.nextJam?'Exercice · Un galet se bloquera au prochain passage.':'Exercice annulé.');
    }else return false;
    checkpoint();return true;
  }


  function tick(dt,pose=s.pose){
    ensure();
    if(s.shift!=='active'||s.minute>=1020||!s.contract||s.scene!=='walk'||!Number.isFinite(dt)||dt<=0||dt>.5)return;
    if(l.catchUp>0){
      const seconds=l.catchUp;l.catchUp=0;
      const silence=()=>{};
      for(let t=0;t<seconds;t+=.1)porterStep(s,Math.min(.1,seconds-t),{sound:silence,say:silence,notify:silence,checkpoint:silence});
      checkpoint();
    }
    porterStep(s,dt,{sound,notify,say:jo,checkpoint,unplugA,plugPoint:coupler(panels.A,1),pose,seesA:()=>sight(pose)});
    if(!s.canal){
      startFuseShift(s,A.state,{damageA,notify});
      stepIssues(s,inv,B,dt,{notify,checkpoint});
    }
    if(!active())return;
    for(const id of ['pushA','pushB'])if(l[id])l[id]=Math.max(0,l[id]-dt);
    if(l.plug&&!l.connected){
      if(s.safety?.cordFault)l.connecting=false;
      l.plug=Math.min(l.connecting?1:.48,l.plug+dt*1.24);
      if(l.plug===1&&l.connecting&&switchFeed('A','connected',true)){
        l.connecting=false;fact('power');
        sound('click');
        notify(l.isolatedA?'A · Raccord en place. Poste encore isolé.':!A.state.controlPowered?'A · Fiche en place, pupitre toujours éteint.':'A · Alimentation rétablie. Réarme avec S5.');checkpoint();
      }else if(l.plug===1&&l.connecting){
        l.plug=.48;l.connecting=false;
        notify('A · Alimentation refusée. Vérifie le poste.');checkpoint();
      }
    }
    incident(dt,pose);

    if(l.pickup&&l.dock<1){
      if(!l.dock)sound('truck');
      l.dock=Math.min(1,l.dock+dt/5.25);
      if(l.dock===1){
        l.blocked=dockOccupied(l,inv);
        if(l.blocked){
          const text='Le camion est là. Lui aussi trouve que c’est vide.';
          s.messages.push({day:s.day,minute:Math.floor(s.minute),from:'Sylvie',text});
          notify('Sylvie · '+text);
        }else jo('Bien vu, t’as dégagé le quai avant que le camion arrive.');
        checkpoint();
      }
    }
    line.tick(dt);
    if(l.trial){
      const park=l.trial.parked;
      if(park)park.progress=Math.min(1,park.progress+dt/1.5);
      followTrial(s,{line,A,B,speak,notify,work,checkpoint},pose);
    }
    snapshot();
  }
  ensure();
  return {appliance:(id,key,op,index)=>changeAppliance(id,key,op,index,false),
    damageDevice:(id,key,fault,index)=>changeAppliance(id,key,fault,index,true),
    use,tick,service,isolateA,isolateB,unplugA,disconnectSupply,damageA,cartridge,terminal,actor(){ensure();return joActor(s);},get machines(){ensure();return {A:A.state,B:B.state};}};
}
