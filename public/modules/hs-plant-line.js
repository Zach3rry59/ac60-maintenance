import {createSimulation} from './ac60-simulation.js';
import {installKE50} from './ac60-installation.js';
import {createMissionSafety} from './ac60-mission-safety.js';
import {fpsDirection,behindSolid} from './ac60-fps-controls.js';

export const panels={A:-4.6,B:-.48},stations={A:-3.35,B:.77};
export const beltZ=-3.48,stockX=2.63,stockZ=-1.82,feedZ=-1.85,dockX=3.35,beamX=4.57;
export const clamp=v=>Math.min(1,Math.max(0,v));
export const mix=(a,b,t)=>a+(b-a)*clamp(t);
const ease=v=>clamp(v)**2*(3-2*clamp(v));
const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const cap=(x,pressed)=>[x+.215,1.18,pressed?-2.024:-1.986];
export const screen=x=>[x,1.452,-2.085];
export const coupler=(x,p)=>[x-.64-.14*(1-p),.71+.53*p,-1.993+.13*Math.sin(p*Math.PI)];
const standby=[-2.85,0,-.87],press=[-3.98,0,-1.65],feed=[stations.A,0,-1.23],stock=[stockX,0,-1.21];
const ready=m=>m.controlPowered&&m.power&&m.safetyHealthy&&m.armed&&!m.estop&&!m.openGuards.length;
export const joContact=3.55;
const flight=5.1;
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

function loader(l){
  if(!l.trip)return joGesture(l);
  const t=l.trip,from=l.stock.length===2?standby:[feed[0],0,-.87];
  // The same anchor drives the crate and both wrists. Jo turns clear of the rack first.
  let p,yaw,walk=1;
  if(t<flight){
    p=interpolate(from,[stockX,0,-.57],t/4.5);
    p[2]=mix(p[2],stock[2],ease((t-4.5)/.6));
    yaw=mix(1.57,Math.PI,ease((t-4.24)/.76));
  }else if(t<7.6){
    p=[stockX,0,mix(stock[2],-.58,ease((t-5.67)/.7))];
    yaw=mix(Math.PI,1.5*Math.PI,ease((t-6.37)/.86));walk=+(t>=5.67&&t<6.37);
  }else if(t<12.85){
    p=[mix(stockX,feed[0],(t-7.6)/4.3),0,mix(-.58,feed[2],ease((t-12.18)/.67))];
    yaw=mix(1.5*Math.PI,Math.PI,ease((t-11.49)/.72));
  }else{
    p=interpolate(feed,[feed[0],0,-.87],ease((t-13.59)/.6));walk=+(t>13.59);
    yaw=mix(Math.PI,Math.PI*2,ease((t-13.75)/.57));
  }
  const actor={id:'jo',x:p[0],y:0,z:p[2],yaw,walk};
  if(t>4.65&&t<13.73){
    const y=mix(.92+.14*l.stock.length,1.04,ease((t-flight)/.58));
    actor.gesture='carry';
    actor.progress=clamp((t-4.65)/.45)-clamp((t-13.32)/.41);
    actor.handTarget=[p[0]+Math.sin(yaw)*.62,mix(y,1.04,ease((t-12.85)/.46)),p[2]+Math.cos(yaw)*.62];
  }
  return actor;
}

export function cargoX(l){return mix(dockX,7.19,l.stage==='loading'?ease(l.progress):l.received?1:0);}
export function dockOccupied(l,inv){
  const x=cargoX(l);
  return !!inv.at('beam')||Math.abs(x-beamX)<.6;
}

function station(id,s,dirty){
  const sim=createSimulation(dirty);
  const saved=s.machines?.[id];
  if(!sim.restore(saved)){
    sim.state.stack=0;
    if(id==='A'&&!s.line.connected)sim.dispatch('power');
    if(id==='B')sim.dispatch('stack');
  }
  installKE50(id,sim);
  createMissionSafety({simulation:sim,stationId:id,scope:'factory'});
  return sim;
}

export function createLine({s,inv,notify,save,work,speak,sound=()=>{}},world){
  let l,A,B,changed;
  function snapshot(){
    if(changed){
      s.machines={A:A.snapshot(),B:B.snapshot()};
      changed=false;
    }
  }
  function ensure(){
    if(l===s.line)return;
    l=s.line;
    l.trip??=0;l.dock??=0;l.fork??=0;
    const touch=()=>{changed=true;};
    A=station('A',s,touch);B=station('B',s,touch);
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
  const fact=name=>work('order/'+l.order+'/'+name);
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
    if(id==='A'&&(l.stage==='production'||l.units<2)){
      if(!l.incident)return notify('Jo est au pupitre. Regarde sa main.');
      if(l.running)return notify('Départ déjà demandé.');
      if(l.inA&&!A.state.running&&!pulse(A,'cycle'))return notify('A · Cycle indisponible.');
      l.stage='production';l.running=true;
      fact('start');notify('Départ reçu. Suis la palette de Jo.');
      return;
    }
    if(id==='A')return notify('Lot complet. Expédition sur le pupitre B.');
    if(l.units<2||l.stage==='production'){
      if(!l.pausedB)return notify('B attend la palette de A.');
      if(l.inB&&!l.fork&&!B.state.running&&!pulse(B,'cycle'))return notify('B · Cycle indisponible.');
      l.pausedB=false;return notify('B prêt à reprendre le lot.');
    }
    if(l.stage==='gone')return notify('Commande expédiée.');
    if(l.running)return notify('Expédition en cours.');
    if(l.dock<1)return notify('Arrivée du camion en cours.');
    if(l.stage==='ready'){
      if(dockOccupied(l,inv))return notify('Expédition en attente · Zone de réception occupée.');
      if(!l.ticket)return notify('Valide le bon de commande sur le pupitre B.');
      l.stage='loading';l.progress=0;
    }
    l.pausedB=false;l.running=true;
    fact('send');notify('Transfert autorisé.');
  }
  function use(id){
    ensure();
    const key=id.at(-1),sim=key==='A'?A:B;
    if(id==='estopA'||id==='estopB')emergency(key);
    else if(!active())notify('Service pointé et tenue de travail requis.');
    else if(id==='plugA'||id==='socketA'){
      if(l.connected)notify('Raccord électrique A en place.');
      else if(!l.plug&&id==='socketA')notify('Embase électrique A vide. Suis le câble.');
      else if(!l.plug){
        l.plug=.01;notify('Raccord de jeu saisi. Vise l’embase électrique de A.');
      }else if(id==='socketA')l.connecting=true;
      else notify('Présente le raccord à l’embase de A.');
    }else if(id==='plugB')notify('Raccord électrique B en place.');
    else if(id==='airA'||id==='airB')notify('Air comprimé · Arrivée '+key+' en service.');
    else if(id==='rackA'||id==='rackB'){
      const book=inv.at(id),held=inv.at('main');
      if(book){inv.hold(book);notify('Dossier '+book.ref+' en main.');}
      else if(held?.kind==='book'){inv.move(held,id);notify('Dossier posé au poste '+key+'.');}
      else notify('Support vide. Présente un dossier ou demande un duplicata à Sylvie.');
    }else if(id==='sign'){
      if(!inv.at('beam'))return;
      if(l.running&&l.units===2)return notify('Quai en mouvement. Reste sur le passage piéton.');
      inv.hold(inv.at('beam'));l.corrected=true;
      fact('sign');notify('Pancarte en main. Le voyant du quai suit la présence détectée.');
    }else if(id==='hanger'){
      if(inv.at('hanger'))inv.hold(inv.at('hanger'));
      else if(inv.at('main')?.id==='sign')inv.move(inv.object('sign'),'hanger');
      else notify('Support extérieur pour la pancarte du quai.');
    }else if(id==='inputsB'||id==='sensor'){
      if(id==='inputsB')l.inputs=!l.inputs;
      notify('Extension locale B · Présence QUA-1 = '+Number(dockOccupied(l,inv))+' · Détection de charge.');
    }else if(id==='ticket'){
      if(l.units<2)notify('Commande n° '+count()+' · '+l.units+' / 2. Attends le lot complet.');
      else if(!l.ticket){l.ticket=true;fact('ticket');notify('Bon n° '+count()+' validé.');}
      else notify('Bon n° '+count()+' déjà validé.');
    }else if(!sim.state.controlPowered)notify('Pupitre '+key+' éteint.');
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
    if(!l.stock.length&&!l.carrier&&!l.inlet)return;
    const prev=l.trip;
    l.trip=Math.min(14.32,l.trip+dt);
    if(prev<flight&&l.trip>=flight)l.carrier=l.stock.shift();
    if(prev<5.94&&l.trip>=5.94&&!l.stock.length&&l.order===1)jo('Des fois, j’me dis que je pourrais la poser direct là.');
    if(prev<9.3&&l.trip>=9.3&&!l.stock.length&&l.order===1)jo('Mais après, elle serait pas passée en production.');
    if(prev<13.32&&l.trip>=13.32){
      l.inlet=l.carrier;l.carrier=null;
    }
    // A separate external loading tray retracts only after Jo clears it.
    if(l.inlet&&l.trip>=14.32){
      l.progress=Math.min(1,l.progress+dt/1.76);
      if(l.progress===1){
        l.inA=l.inlet;l.inlet=null;l.progress=0;
        A.state.stack=1;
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
      fact('unit/'+l.buffer);s.today.units++;l.passed=(l.passed||0)+1;
      if(l.passed===1)notify('Première palette réussie. Tu peux finir ton service à la pointeuse.');
      checkpoint();
    }
  }
  function downstream(dt){
    if(interrupted())return;
    if(l.buffer&&!l.inB&&!l.fork){
      if(!B.presentPallet())return;
      l.inB=l.buffer;l.buffer=null;
      if(l.stock.length)l.trip=.001;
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
      fact('place/'+l.load.length);sound('rollers');
    }
    if(l.fork===1){
      l.fork=0;l.units=l.load.length;
      if(l.units===2){
        l.stage='ready';l.formed=true;stop();fact('formed');
        notify('Lot complet. Bon de commande sur le poste B.');
      }
      checkpoint();
    }
  }
  function dispatchLot(dt){
    if(!ready(B.state)||l.pausedB||l.load.length!==2)return;
    if(l.stage==='loading'){
      l.progress=Math.min(1,l.progress+dt/5);
      if(l.progress===1){
        l.stage='truck';l.progress=0;l.received=true;fact('loaded');checkpoint();
      }
    }else if(l.stage==='truck'){
      l.progress=Math.min(1,l.progress+dt/6.5);
      if(l.progress===1){
        l.stage='gone';stop();l.shipped++;s.today.shipped++;
        fact('shipped');notify('Commande n° '+count()+' expédiée.');checkpoint();
      }
    }
  }
  function tick(dt,pose=s.pose){
    ensure();
    if(!active()||s.scene!=='walk'||!Number.isFinite(dt)||dt<=0||dt>.5)return;
    for(const id of ['pushA','pushB'])if(l[id])l[id]=Math.max(0,l[id]-dt);
    if(l.plug&&!l.connected){
      l.plug=Math.min(l.connecting?1:.48,l.plug+dt*1.24);
      if(l.plug===1&&pulse(A,'power')){
        l.connected=true;l.connecting=false;fact('power');
        notify('A · Alimentation rétablie. Consulte son pupitre.');checkpoint();
      }
    }
    incident(dt,pose);
    if(l.running&&l.stage==='production'&&ready(A.state)&&(l.jo===0||l.jo>=6.12)){
      upstream(dt);downstream(dt);
    }
    if(l.stage==='ready'&&l.dock<1){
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
    if(l.running&&l.units===2)dispatchLot(dt);
    snapshot();
  }
  ensure();
  return {use,tick,actor(){ensure();return loader(l);},get machines(){ensure();return {A:A.state,B:B.state};}};
}

export function cargoPose(l,m){
  const positions=new Map(),assign=(id,x,y,z,yaw=0)=>{if(id)positions.set(id,{x,y,z,yaw});};
  l.stock.forEach((id,i)=>assign(id,stockX,.92+.14*(l.stock.length-i-1),stockZ));
  if(l.carrier){
    const actor=loader(l);
    assign(l.carrier,...actor.handTarget,actor.yaw-Math.PI);
  }
  assign(l.inlet,stations.A,1.04,mix(feedZ,beltZ,ease(l.progress)));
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
  l.load.forEach((id,i)=>assign(id,x+(i?.3:-.3)+(l.received?truckX:0),.94,beltZ));
  return {positions,fork,truckX,baseX:x+(l.received?truckX:0)};
}
