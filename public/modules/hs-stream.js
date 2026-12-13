import {capacity,shipping,inletSignal} from './hs-delivery.js';
import {dockSignal} from './hs-quai.js';
import {recordShipment} from './hs-pay.js';
import {delegatedB} from './hs-line-issues.js';

import {serviceFault} from './hs-wiring.js';
export const ready=m=>!serviceFault(m)&&m.controlPowered&&m.power&&m.safetyHealthy&&m.armed&&!m.estop&&!m.openGuards.length;
export function stream({s,inv,A,B,pulse,notify,sound,checkpoint,jo,fact,count}){
  const l=s.line;
  const sync=()=>{l.running=l.runA||l.runB;};
  const incoming=()=>l.stock.length||l.joLoad.length||l.deliveries.some(d=>d.ids.length);
  const unread=()=>l.inlet||l.inA||l.stackA.length||incoming();
  const busyB=()=>l.inB||l.fork||l.baseTransfer;
  function hold(k){
    const machine=k==='A'?A:B;
    if(machine.state.running)pulse(machine,'stop');
    l['run'+k]=false;
    if(k==='B')l.pausedB=true;
    sync();
  }
  function stop(){
    hold('A');hold('B');l.pausedB=false;l.halfStop=l.lastLot=false;
  }
  function send(){
    if(l.baseTransfer||l.fork||l.joBase||l.manualBase)return notify('Termine le mouvement de la grande palette avant d’expédier.');
    if(l.jam==='loading')return notify('Le galet du quai est bloqué. Vise-le près de QUA-1.');
    if(!shipping(l)){
      if(!l.output.length)return notify('B attend encore une paire complète.');
      if(!l.pickup)return notify('Demande le camion à Sylvie à l’accueil ou sur T.');
      if(l.dock<1)return notify('Arrivée du camion en cours.');
      if(dockSignal(l,inv).input)return notify('Expédition en attente · Zone de réception occupée.');
      if(!l.ticket||l.orderMismatch)return notify('Valide le bon de commande sur le pupitre B.');
      stop();l.stage='loading';l.progress=0;l.received=false;
    }else if(l.stage==='loading'){
      const signal=dockSignal(l,inv);
      if(signal.input&&signal.source!=='lot')return notify('Quai occupé. Vérifie la zone de réception.');
    }
    l.pausedB=false;l.runB=true;sync();fact('send');notify('Transfert autorisé · Chargement par le fond.');
  }
  const available=k=>!(k==='A'?s.safety?.valveClosed:delegatedB(l))&&!s.cabinets?.[k]?.open&&!s.cabinets?.[k]?.progress;
  function command(id,k){
    if(id.startsWith('hold')){hold(k);return notify('Poste '+k+' en pause. Les charges restent en place.');}
    if(id==='lastB'){
      if(!l.runB||shipping(l))return notify('Démarre la production sur B.');
      l.lastLot=!l.lastLot;l.halfStop=false;
      return notify(l.lastLot?'Arrêt à la fin de ce support.':'Marche continue.');
    }
    if(id==='finishB'){
      if(!l.runB||shipping(l))return notify('Démarre la production sur B.');
      l.lastLot=false;l.halfStop=!l.halfStop;return notify(l.halfStop?'Pause après la prochaine petite palette.':'Marche continue.');
    }
    if(k==='B'&&delegatedB(l))return notify('B indisponible · Consulte l’interphone.');
    if(!available(k))return notify('Poste '+k+' · Vérifie la porte et l’air.');
    if(!ready((k==='A'?A:B).state))return notify((k==='A'?A:B).state.estop?'S4 verrouillé. Départ impossible.':'Commande bloquée. Vérifie le réarmement S5.');
    if(id==='sendB'||id==='startB'&&(shipping(l)||l.pickup&&l.output.length&&!l.runA))return send();
    if(shipping(l))return notify('Termine le transfert au quai sur B.');
    if(l.output.length>=capacity)return notify('Neuf supports pleins. Demande le camion à Sylvie.');
    if(k==='A'&&(l.skew||!l.incident||l.fallen.length||l.jam==='inlet'))
      return notify(l.skew?'Stock · La pile dépasse des repères.':l.fallen.length?'Récupère les palettes au pied de A.':l.jam?'Galet A bloqué. Inspecte le convoyeur.':'Jo va te montrer le départ. Garde le pupitre en vue.');
    if(!unread()&&!l.buffer&&!busyB()&&!l.load.length&&!l.hands.length){
      if(k==='B')l.pausedB=false;
      return notify('Plus de palettes au stock. Apporte une petite palette.');
    }
    const auto=id==='startA'||id==='autoB';
    if(k==='A'||auto&&available('A')&&l.incident&&ready(A.state)&&!l.skew&&!l.fallen.length&&!l.jam)l.runA=true;
    if(k==='B'||auto&&available('B')&&ready(B.state)){l.runB=true;l.pausedB=false;}
    l.stage='production';l.lastLot=l.halfStop=false;sync();fact('start/'+l.passed);
    notify(l.runA&&l.runB?'Marche continue · A + B':l.runA?'A · Mise en stock tant que B est arrêté.':'B · Réception en marche.');
  }
  function drop(){
    if(s.safety?.restraint||l.fallen.length)return;
    const levels=l.stackA.map((_,i)=>1.268+.14*(l.stackA.length-1-i+l.raiseA+l.lowerA));
    l.fallen.push(...l.stackA.splice(0));
    if(l.raiseA&&l.inlet){
      levels.push(1.04+.228*l.raiseA);l.fallen.push(l.inlet);l.inlet=null;l.inletProgress=l.raiseA=l.trip=0;
    }
    if(l.inA&&(!A.state.carried||A.state.height>.05||l.lowerA)){
      levels.push(A.state.carried ? .67+.37*A.state.height : 1.04+.228*l.lowerA);l.fallen.push(l.inA);l.inA=null;l.lowerA=0;
      // The actuator no longer carries this ID. Preserve the installation,
      // including faults and contacts, when releasing the simulated load.
      const snap=A.snapshot();snap.unloading=false;
      Object.assign(snap.state,{stack:0,carried:false,position:0,cycleComplete:false});
      A.restore(snap);
      l.emptyReturn=!!(A.state.height>.001||!A.state.extended);
    }
    if(!l.fallen.length)return;
    l.fallLevels=levels;l.drops++;l.fallTime=0;
    const text='La pile vient de tomber ! On pouvait aussi la descendre en douceur.';
    jo(text);s.messages.push({day:s.day,minute:Math.floor(s.minute),from:'Jo',text});
  }
  function jam(place){
    if(l.jam)return;
    l.jam=place;hold(place==='inlet'?'A':'B');l.nextJam=null;
    notify(place==='inlet'?'ENT-1 reste occupé · Galet coincé en entrée.':'QUA-1 reste occupé · Galet coincé au quai.');
    sound('stop');checkpoint();
  }
  function upstream(dt){
    if(!l.runA||!ready(A.state)||l.jam==='inlet'||l.fallen.length)return;
    // Après une chute en position haute, le départ volontaire ramène
    // d'abord le mécanisme vide en position d'accueil. Les commandes et
    // les capteurs de la machine restent responsables de chaque mouvement.
    if(l.emptyReturn){
      const m=A.state;
      if(m.running){A.tick(dt);return;}
      if(m.height>.001||!m.extended){
        const op=m.extended?'down':'extend';
        if(!pulse(A,op)){hold('A');notify('Retour du plateau interrompu. Consulte le pupitre.');return;}
        A.tick(dt);return;
      }
      delete l.emptyReturn;
    }
    if(l.inlet){
      l.trip=Math.min(1,l.trip+dt);
      const old=l.inletProgress;
      const limit=(l.inA||l.stackA.length>=4) ? .37 : 1;
      if(l.trip===1&&old<limit)l.inletProgress=Math.min(limit,old+dt/1.76);
      if(l.nextJam==='inlet'&&inletSignal(l)&&l.inletProgress>=.24)return jam('inlet');
      if(!old&&l.inletProgress)sound('rollers');
    }
    if(!l.inA){
      // A can stage another pallet while B is lifting. The one-place
      // interstation belt is never overwritten, even during a B stop.
      const receive=l.runB&&!l.pausedB&&ready(B.state);
      const trial=l.trial?.started&&l.trial.station==='A'&&[l.inlet,l.stackA.at(-1)].includes(l.trial.id);
      const release=!l.buffer&&(trial||receive&&(!busyB()||!incoming()||l.stackA.length===4));
      if(l.stackA.length&&release&&!l.raiseA){
        l.inA=l.stackA.pop();l.lowerA=1;
      }else if(l.inlet&&l.inletProgress===1&&l.stackA.length<4){
        if(!release||l.raiseA){
          l.raiseA=Math.min(1,l.raiseA+dt/1.16);
          if(l.raiseA<1)return;
          l.stackA.push(l.inlet);l.raiseA=0;
        }else l.inA=l.inlet;
        l.inlet=null;l.trip=l.inletProgress=0;
      }else return;
      checkpoint();
    }
    if(!l.inA)return;
    if(l.lowerA){
      l.lowerA=Math.max(0,l.lowerA-dt/1.05);
      if(l.lowerA)return;
    }
    if(!A.state.running){
      if(!A.state.carried&&!A.state.stack)A.state.stack=1;
      if(!pulse(A,'cycle')){hold('A');notify('A · Cycle interrompu. Consulte le pupitre.');return;}
    }
    const rolling=!!A.state.conveyor;
    A.tick(dt);
    if(!rolling&&A.state.conveyor)sound('rollers');
    if(A.state.cycleComplete){
      l.buffer=l.inA;l.inA=null;
      if(!l.buffer.startsWith('temoin/')){
        s.today.units++;l.passed++;
        if(l.passed===1)notify('Première palette réussie. Tu peux finir ton service à la pointeuse.');
      }
      checkpoint();
    }
  }
  function downstream(dt){
    if(!l.runB||l.pausedB||!ready(B.state)||!l.baseB)return;
    if(l.baseTransfer||l.load.length===2&&!l.fork){
      l.baseTransfer=Math.min(1,l.baseTransfer+dt/2.8);
      if(l.baseTransfer<1)return;
      l.output.push(l.load.splice(0));l.outputBases.push(l.baseB);
      l.baseB=null;l.baseTransfer=0;l.units=0;l.formed=true;l.ticket=false;
      if(l.output.length===capacity||l.halfStop||l.lastLot){
        stop();l.stage='ready';
      }
      notify(l.output.length===capacity?'Sortie pleine. Appelle Sylvie sur T.':'Support '+l.output.length+' / 9 prêt au quai.');
      checkpoint();return;
    }
    if(l.buffer&&!l.inB&&!l.fork){
      if(!B.presentPallet())return;
      l.inB=l.buffer;l.buffer=null;
    }
    if(l.inB&&!l.fork){
      if(!B.state.running&&!pulse(B,'cycle')){hold('B');notify('B · Cycle interrompu.');return;}
      B.tick(dt);
      if(B.state.cycleComplete)l.fork=.001;
    }
    if(!l.fork)return;
    const before=l.fork;
    l.fork=Math.min(1,l.fork+dt/5.6);
    if(before<.68&&l.fork>=.68){
      B.state.stack=0;l.load.push(l.inB);l.inB=null;sound('rollers');
    }
    if(l.fork===1){
      l.fork=0;l.units=l.load.length;
      if(l.halfStop&&l.units===1){stop();notify('Pause · Une petite sur B.');}
      checkpoint();
    }
  }
  function dispatchLot(dt){
    if(!l.runB||l.pausedB||!ready(B.state)||l.jam==='loading')return;
    if(l.stage==='loading'){
      const before=l.progress;
      l.progress=Math.min(1,l.progress+dt/7);
      if(l.nextJam==='loading'&&before<.38&&l.progress>=.38){l.progress=.38;return jam('loading');}
      if(l.progress===1){
        l.manifest.push(l.output.shift());l.manifestBases.push(l.outputBases.shift());l.progress=0;
        if(!l.output.length||l.manifest.length===capacity){l.stage='truck';l.received=true;sound('truck');}
        checkpoint();
      }
    }else{
      l.progress=Math.min(1,l.progress+dt/6.5);
      if(l.progress===1){
        const ids=l.manifest.flat();recordShipment(s,ids);
        l.shipped+=l.manifest.length;s.today.shipped+=l.manifest.length;
        notify('Bon n° '+count()+' · '+ids.length+' petites expédiées.');
        l.order++;l.stage='gone';l.pickup=null;l.dock=0;l.manifest=[];l.manifestBases=[];
        l.received=false;l.ticket=false;l.blocked=false;l.progress=0;
        stop();checkpoint();
      }
    }
  }
  function tick(dt){
    if(l.fallTime<1){
      l.fallTime=Math.min(1,l.fallTime+dt/1.35);
      if(l.fallTime===1){sound('stop');checkpoint();}
    }
    if(!l.running)return;
    if(l.runB&&(!available('B')||!ready(B.state)))hold('B');
    if(shipping(l))return dispatchLot(dt);
    if(l.runA&&(!available('A')||!ready(A.state)))hold('A');
    if(l.jo===0||l.jo>=6.12)upstream(dt);
    downstream(dt);
    if(l.running&&!unread()&&!l.buffer&&!busyB()&&l.load.length<2&&!l.joBase&&!l.manualBase){
      stop();l.stage=l.output.length?'ready':'idle';
      notify(l.units?'Une petite sur B. Apporte la suivante.':l.output.length?'Stock épuisé · Appelle Sylvie sur T.':'Plus de palettes au stock.');
      checkpoint();
    }
  }
  return {hold,command,drop,tick};
}
