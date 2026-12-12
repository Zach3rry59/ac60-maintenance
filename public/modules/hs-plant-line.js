import {manipulateQ2,ratings} from './ac60-q2.js';
import {createSimulation} from './ac60-simulation.js';
import {installKE50} from './ac60-installation.js';
import {createMissionSafety} from './ac60-mission-safety.js';
import {fpsDirection,behindSolid} from './ac60-fps-controls.js';

import {prepareLine,capacity,handCount,inletFree,packet,openPacket,takeLoad,takeGround,storeLoad} from './hs-delivery.js';
import {stepIssues,inspectIssue,currentIssue} from './hs-line-issues.js';
import {recordShipment} from './hs-pay.js';
import {porterPose,porterStep} from './hs-porter.js';
import {joAway} from './hs-actors-availability.js';
import {dockSignal,useMount} from './hs-quai.js';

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
const ready=m=>m.controlPowered&&m.power&&m.safetyHealthy&&m.armed&&!m.estop&&!m.openGuards.length;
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

export function cargoX(l){return mix(dockX,7.19,l.stage==='loading'?ease(l.progress):l.received?1:0);}
export function dockOccupied(l,inv){return dockSignal(l,inv).input;}

function station(id,s,dirty){
  const sim=createSimulation(dirty);
  const saved=s.machines?.[id];
  if(!sim.restore(saved)){
    sim.state.stack=0;
    if(id==='A'&&(!s.line.connected||s.line.isolatedA))sim.dispatch('power');
    if(id==='B')sim.dispatch('stack');
  }
  installKE50(id,sim);
  createMissionSafety({simulation:sim,stationId:id,scope:'factory'});
  return sim;
}

export function createLine({s,inv,notify,save,work,speak,sound=()=>{},canUse=()=>true},world){
  let l,A,B,changed;
  function snapshot(){
    if(changed){
      s.machines={A:A.snapshot(),B:B.snapshot()};
      changed=false;
    }
  }
  function ensure(){
    if(l===s.line)return;
    l=prepareLine(s);
    const touch=()=>{changed=true;};
    A=station('A',s,touch);B=station('B',s,touch);
    if(l.isolatedA&&A.state.power)A.dispatch('power');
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
  const stop=()=>{l.running=false;};
  const interrupted=()=>l.pausedB||!ready(B.state);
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
    if((id==='A'&&l.stage==='production')||(id==='B'&&l.stage!=='production'))stop();
    if(id==='B')l.pausedB=true;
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
  function command(id){
    const shipping=['loading','truck'].includes(l.stage);
    if(id==='A'){
      if(l.skew)return notify('Stock · La pile dépasse des repères.');
      if(currentIssue(l)?.phase==='service')return notify('B indisponible · Intervention en cours.');
      if(!l.incident)return notify('Jo va te montrer le départ. Garde le pupitre en vue.');
      if(shipping)return notify('Attends le départ du camion avant de reprendre sur A.');
      if(l.output.length>=capacity)return notify('Les quatre supports sont pleins. Demande le camion à Sylvie.');
      if(l.running){
        l.halfStop=!l.halfStop;
        return notify(l.halfStop?'Pause prévue après la palette en cours.':'Fin de la paire demandée.');
      }
      if(!l.inA&&!l.inlet&&!l.inB&&!l.fork&&!l.buffer&&!l.stock.length&&!l.joLoad.length)
        return notify('Le stock est vide. Apporte une petite palette.');
      if(l.inA&&!A.state.running&&!pulse(A,'cycle'))return notify('A · Cycle indisponible.');
      l.stage='production';l.running=true;l.halfStop=false;
      fact('start/'+l.passed);notify('Départ reçu. Suis la palette jusqu’à B.');
      return;
    }
    if(!shipping&&(l.running||!l.output.length)){
      if(!l.pausedB)return notify(l.output.length?'Termine la palette en cours sur B.':'B attend la palette de A.');
      if(l.inB&&!l.fork&&!B.state.running&&!pulse(B,'cycle'))return notify('B · Cycle indisponible.');
      l.pausedB=false;return notify('B prêt à reprendre le lot.');
    }
    if(l.running)return notify('Expédition en cours.');
    if(!l.pickup)return notify('Demande le camion à Sylvie à l’accueil ou sur T.');
    if(l.dock<1)return notify('Arrivée du camion en cours.');
    if(!shipping){
      if(dockOccupied(l,inv))return notify('Expédition en attente · Zone de réception occupée.');
      if(!l.ticket)return notify('Valide le bon de commande sur le pupitre B.');
      l.stage='loading';l.progress=0;l.received=false;
    }else if(l.stage==='loading'&&dockSignal(l,inv).source&&dockSignal(l,inv).source!=='lot')
      return notify('Quai occupé. Vérifie la zone de réception.');
    l.pausedB=false;l.running=true;
    fact('send');notify('Transfert autorisé.');
  }
  function inspect(id){
    const text=inspectIssue(s,inv,B,id,work);
    if(!text)return false;
    notify(text);checkpoint();return true;
  }
  function isolateA(on){
    ensure();
    if(on){
      if(A.state.power&&!A.dispatch('power'))return false;
      l.isolatedA=true;
      if(l.stage==='production')stop();
    }else{
      if(!l.isolatedA||!l.connected)return false;
      if(!A.state.power&&!A.dispatch('power'))return false;
      l.isolatedA=false;
    }
    checkpoint();return true;
  }
  function cartridge(op){
    ensure();
    const h=s.safety,q=A.state.q2;
    if(!h?.loan||!h.authorized||h.bent||!h.blown||!h.locked||!l.isolatedA||A.state.power||
       !s.cabinets?.A?.open||s.cabinets.A.progress<1)return false;
    if(op==='pull'?!q.closed||!q.blown[1]:op==='remove'?q.closed||!q.blown[1]:
       op==='insert'?q.closed||!!q.fuses[1]:op==='shut'?q.closed||!q.fuses[1]||q.blown[1]:true)return false;
    const result=manipulateQ2(q,['pull','shut'].includes(op)?'handle':'fuse','1','hand',ratings[0]);
    if(!result.ok)return false;
    changed=true;checkpoint();return true;
  }
  function damageA(on){
    ensure();
    const blown=A.state.q2.blown;
    if(on){
      if(blown[1])return false;
      blown[1]=true;
      A.setHiddenFaults([...A.hiddenFaults(),'q2-fuse']);
      if(l.stage==='production')stop();
    }else{
      if(!l.isolatedA||A.state.power||!A.state.q2.closed||!A.state.q2.fuses[1]||blown[1])return false;
      blown[1]=false;
      A.repairFault('q2-fuse');
    }
    changed=true;
    checkpoint();return true;
  }
  function use(id){
    ensure();
    if(!canUse(id))return;
    const key=id.at(-1),sim=key==='A'?A:B;
    if(id==='estopA'||id==='estopB')emergency(key);
    else if(id.startsWith('floorLoad/')){
      notify(inv.at('main')?'Range ton objet avant de reprendre la pile.':takeGround(s,id.slice(10)));
    }
    else if(!active())notify('Service pointé et tenue de travail requis.');
    else if(!handCount(s)&&currentIssue(l)&&inspect(id))return true;
    else if(id==='inbound'||id==='palletStock'||id==='inletA'){
      const d=packet(l);
      if(inv.at('main'))notify('Range d’abord ton objet. Les palettes se portent à deux mains.');
      else if(id==='inbound'){
        if(!d)notify('Quai d’entrée · Attends le paquet du matin.');
        else if(openPacket(s,d,true)){sound('paper');work('open/'+d.id);notify('Paquet ouvert · Prends une petite palette.');}
        else notify(takeLoad(s,d.ids));
      }else if(id==='palletStock'&&l.skew&&!handCount(s))notify('Une palette dépasse. Examine la pile de plus près.');
      else if(id==='palletStock')notify(storeLoad(s,work));
      else if(!handCount(s))notify('Plateau d’entrée de A · Présente une petite palette.');
      else if(!inletFree(l))
        notify('Plateau occupé ou en mouvement. Dépose la charge au stock.');
      else{
        l.inlet=l.hands.shift();l.trip=0;work('feed/'+l.inlet);
        notify('Une palette sur le plateau. '+(l.running?'Écarte-toi.':'Départ sur le pupitre A.'));
      }
    }else if(handCount(s))notify('Pose les palettes au stock ou avec X pour libérer tes mains.');
    else if(id==='plugA'||id==='socketA'){
      if(l.connected)notify('Raccord électrique A en place.');
      else if(s.version===2&&!l.isolatedA)notify('Accès refusé · Poste non isolé.');
      else if(!l.plug&&id==='socketA')notify('Embase électrique A vide. Suis le câble.');
      else if(!l.plug){
        l.plug=.01;notify('Raccord de jeu saisi. Vise l’embase électrique de A.');
      }else if(id==='socketA')l.connecting=true;
      else notify('Présente le raccord à l’embase de A.');
    }else if(id==='plugB')notify('Raccord électrique B en place.');
    else if(id==='airA'||id==='airB')notify('Air comprimé · Arrivée '+key+(key==='A'&&s.safety?.valveClosed?' isolée · '+Number(s.safety.pressure).toFixed(1)+' bar.':' en service.'));
    else if(id==='rackA'||id==='rackB'){
      const book=inv.at(id),held=inv.at('main');
      if(book){inv.hold(book);notify('Dossier '+book.ref+' en main.');}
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
    }else if(key==='A'&&l.isolatedA)notify('A isolée. Déconsignation requise.');
    else if(!sim.state.controlPowered)notify('Pupitre '+key+' éteint.');
    else if(id==='resetA'||id==='resetB'){
      if(pulse(sim,'reset')){
        l['push'+key]=.21;
        if(key==='A'&&l.incident)fact('reset');
        notify('Poste '+key+' réarmé. Aucun mouvement.');
      }else notify(sim.state.estop?'S4 verrouillé. Réarmement impossible.':sim.state.armed?'Déjà réarmé.':'Vérifie les sécurités du poste.');
    }else if(id==='startA'||id==='startB'){
      if(!ready(sim.state))notify(sim.state.estop?'S4 verrouillé. Départ impossible.':'Commande bloquée. Vérifie le réarmement S5.');
      else command(key);
    }else return false;
    checkpoint();return true;
  }


  function replenish(dt){
    if(!l.inlet)return;
    l.trip=Math.min(1,l.trip+dt);
    if(l.trip===1){
      l.inletProgress=Math.min(1,l.inletProgress+dt/1.76);
      if(l.inletProgress===1){
        l.inA=l.inlet;l.inlet=null;l.inletProgress=0;l.trip=0;
        A.state.stack=1;changed=true;
        if(!pulse(A,'cycle'))stop();
        checkpoint();
      }
    }
  }
  function upstream(dt){
    if(!l.inA){
      if(!l.buffer)replenish(dt);
      return;
    }
    if(!A.state.running)return;
    const rolling=!!A.state.conveyor;
    A.tick(dt);
    if(!rolling&&A.state.conveyor)sound('rollers');
    if(A.state.cycleComplete){
      l.buffer=l.inA;l.inA=null;
      s.today.units++;l.passed=(l.passed||0)+1;
      if(l.passed===1)notify('Première palette réussie. Tu peux finir ton service à la pointeuse.');
      checkpoint();
    }
  }
  function downstream(dt){
    if(interrupted())return;
    if(l.buffer&&!l.inB&&!l.fork){
      if(!B.presentPallet())return;
      l.inB=l.buffer;l.buffer=null;

      if(!pulse(B,'cycle'))l.pausedB=true;
      checkpoint();
    }
    if(l.inB&&B.state.running){
      B.tick(dt);
      if(B.state.cycleComplete)l.fork=.001;
    }
    if(!l.fork)return;
    const before=l.fork;
    l.fork=Math.min(1,l.fork+dt/5.6);
    if(before<.68&&l.fork>=.68){
      B.state.stack=0;changed=true;l.load.push(l.inB);l.inB=null;
      sound('rollers');
    }
    if(l.fork===1){
      l.fork=0;l.units=l.load.length;
      if(l.units===2){
        l.output.push(l.load.splice(0));l.units=0;
        l.stage='ready';l.formed=true;stop();l.ticket=false;
        notify(l.output.length===capacity?'Sortie pleine. Appelle Sylvie sur T.':'Lot prêt. Relance A pour la suite ou appelle Sylvie sur T.');
      }else if(l.halfStop||!l.inA&&!l.inlet&&!l.buffer&&!l.stock.length&&!l.joLoad.length){
        stop();l.halfStop=false;notify('Une petite sur B. Reprends sur A quand tu veux.');
      }
      checkpoint();
    }
  }
  function dispatchLot(dt){
    if(interrupted())return;
    if(l.stage==='loading'){
      l.progress=Math.min(1,l.progress+dt/5);
      if(l.progress===1){
        l.manifest.push(l.output.shift());l.progress=0;
        if(!l.output.length){l.stage='truck';l.received=true;sound('truck');}
        checkpoint();
      }
    }else if(l.stage==='truck'){
      l.progress=Math.min(1,l.progress+dt/6.5);
      if(l.progress===1){
        const ids=l.manifest.flat();
        recordShipment(s,ids);
        l.shipped+=l.manifest.length;s.today.shipped+=l.manifest.length;
        notify('Bon n° '+count()+' · '+ids.length+' petites expédiées.');
        l.order++;l.stage='gone';l.pickup=null;l.dock=0;l.manifest=[];
        l.received=false;l.ticket=false;l.blocked=false;l.progress=0;
        stop();checkpoint();
      }
    }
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
    porterStep(s,dt,{sound,notify,say:jo,checkpoint});
    stepIssues(s,inv,B,dt,{notify,checkpoint});
    if(!active())return;
    for(const id of ['pushA','pushB'])if(l[id])l[id]=Math.max(0,l[id]-dt);
    if(l.plug&&!l.connected){
      if(s.version===2&&!l.isolatedA)l.connecting=false;
      l.plug=Math.min(l.connecting?1:.48,l.plug+dt*1.24);
      if(l.plug===1&&l.connecting&&(l.isolatedA||pulse(A,'power'))){
        l.connected=true;l.connecting=false;fact('power');
        notify(l.isolatedA?'A · Raccord en place. Poste encore isolé.':'A · Alimentation rétablie. Consulte son pupitre.');checkpoint();
      }
    }
    incident(dt,pose);
    if(l.running&&l.stage==='production'&&ready(A.state)&&(l.jo===0||l.jo>=6.12)){
      upstream(dt);downstream(dt);
    }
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
    if(l.running&&['loading','truck'].includes(l.stage))dispatchLot(dt);
    snapshot();
  }
  ensure();
  return {use,tick,isolateA,damageA,cartridge,actor(){ensure();return joActor(s);},get machines(){ensure();return {A:A.state,B:B.state};}};
}

export function cargoPose(l,m){
  const positions=new Map(),assign=(id,x,y,z,yaw=0)=>{if(id)positions.set(id,{x,y,z,yaw});};
  l.stock.forEach((id,i)=>{
    const skew=id===l.skew;
    assign(id,stockX+(skew?.23:0),.92+.14*Math.min(6,l.stock.length-i-1),stockZ+(skew?.21:0),skew?-.41:0);
  });
  if(l.joLoad.length){
    const actor=porterPose(l);
    const [x,y,z]=actor?.handTarget||[stockX,1.04,stockZ];
    l.joLoad.forEach((id,i)=>assign(id,x,y+i*.14,z,(actor?.yaw??0)-Math.PI));
  }
  assign(l.inlet,stations.A,1.04,mix(feedZ,beltZ,ease(l.inletProgress||0)));
  const mid=(stations.A+stations.B)/2,base=.67,lift=.37;
  const a=m.A,b=m.B;
  assign(l.inA,mix(stations.A,mid,a.position/1.6),a.carried?base+lift*a.height:base+lift,beltZ);
  assign(l.buffer,mid,base,beltZ);
  const x=cargoX(l),forkSlot=dockX+(l.units>0?.3:-.3);
  const top=1.04+.21*ease(l.fork/.13)-.31*ease((l.fork-.53)/.15);
  const fork=[mix(stations.B,forkSlot,ease((l.fork-.13)/.4)-ease((l.fork-.72)/.28)),top,beltZ];
  if(l.inB){
    if(l.fork)assign(l.inB,...fork);
    else assign(l.inB,mix(stations.B,mid,b.position),b.carried?base+lift*b.height:base+lift,beltZ);
  }
  const truckX=mix(13.5,0,ease(l.dock))+mix(0,19,ease((l.progress-.27)/.73))*Number(l.stage==='truck'||l.stage==='gone');
  const bases=[];
  const place=(pair,x,y,z)=>{
    bases.push([x,y,z]);
    pair.forEach((id,i)=>assign(id,x+(i?.3:-.3),y+.14,z));
  };
  place(l.load,dockX,.8,beltZ);
  l.output.forEach((pair,i)=>{
    const loading=l.stage==='loading'&&!i;
    const k=loading?ease(l.progress):0;
    place(pair,loading?x:dockX+1.23*i,.8,mix(beltZ-1.23,beltZ,Math.min(1,k*8)));
  });
  l.manifest.forEach((pair,i)=>place(pair,7.19+truckX+(i%2)*1.23,.8+Math.floor(i/2)*.28,beltZ));
  return {positions,fork,truckX,bases};
}
