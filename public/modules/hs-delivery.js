import {planIssue,issueGoal,reportUnresolved,delegatedB} from './hs-line-issues.js';
import {joAway} from './hs-actors-availability.js';
import {walkFps,behindSolid} from './ac60-fps-controls.js';

export const capacity=9;
export const floorSlots=12;
export const deliveredAt=12;
export const truckGoneAt=20;
export const handCount=s=>s.line.hands?.length||0;
export const readyCount=l=>l.output.length+l.manifest.length;
export const packet=l=>l.deliveries.find(p=>p.ids.length&&p.t>=deliveredAt);
export const inboundTruck=l=>l.deliveries.find(p=>p.t<truckGoneAt);
export const inletFree=l=>!l.inlet&&!(l.joFeed&&l.joLoad.length)&&!l.fallen?.length&&l.jam!=='inlet'&&
  l.stage!=='loading'&&l.stage!=='truck';
export const inletSignal=l=>!!l.inlet&&l.inletProgress>=.08&&l.inletProgress<.49;
export const shipping=l=>l.stage==='loading'||l.stage==='truck';
function continuous(l){
  if(l.stream)return l;
  l.stream=1;
  l.runA=!!l.running&&!shipping(l);
  l.runB=!!l.running&&!l.pausedB;
  l.stackA=[];l.raiseA=0;l.lowerA=0;l.fallen=[];l.fallTime=1;l.drops=0;
  l.jam=null;l.baseTransfer=0;
  const legacy=slot=>'socle/'+l.order+'/reprise/'+slot;
  l.baseB=l.inB||l.fork||l.load.length?legacy('B'):null;
  l.outputBases=l.output.map((_,i)=>legacy('sortie'+i));
  l.manifestBases=l.manifest.map((_,i)=>legacy('camion'+i));
  return l;
}
const count=n=>n+' petite'+(n>1?'s':'')+' palette'+(n>1?'s':'');

// Each physical ID is owned by just one of these places. R7 stored a whole
// order on B, even after departure. Convert it once, never pay a past trip.
export function prepareLine(s){
  const l=s.line;
  // Jusqu’en R14 « isolatedB » mémorisait le retrait de la fiche de B.
  if(typeof l.connectedB!=='boolean'){
    l.connectedB=!l.isolatedB;
    l.isolatedB=false;
  }
  // An upstream pallet can wait on its own rollers while an earlier pair
  // is dispatched. Old saves used a single progress value for both belts.
  if(l.inletProgress==null){
    l.inletProgress=l.inlet&&l.stage==='production'?l.progress||0:0;
    if(l.inletProgress)l.progress=0;
  }
  if(l.logistics)return continuous(l);
  l.logistics=1;
  l.hands=[];l.floor=[];l.momo=[];l.momoSerial=0;
  l.joLoad=l.carrier?[l.carrier]:[];l.joFeed=!!l.carrier;l.carrier=null;
  l.stored=[...l.stock];
  l.wraps=0;l.deliveries=[];l.output=[];l.manifest=[];l.pickup=null;
  l.dock??=0;l.fork??=0;l.trip??=0;l.passed??=0;
  if(l.stage==='gone'){
    l.load=[];l.units=0;l.dock=0;l.received=false;l.ticket=false;
    l.order++;l.progress=0;
  }else if(['ready','loading','truck'].includes(l.stage)&&l.load.length===2){
    (l.stage==='truck'?l.manifest:l.output).push(l.load.splice(0));
    l.pickup='out/'+l.order;l.units=0;
  }
  return continuous(l);
}

export function arrival(s){
  const l=prepareLine(s);
  if(l.arrived===s.day||s.shift!=='active'||!s.contract)return false;
  const first=!l.arrived&&!l.passed&&!l.shipped;
  const day=s.day,id='in/'+day;
  const minute=first?s.minute:420;
  // Late arrivals catch up only the physical delivery and unloading, never
  // a station cycle. A closed shift cannot dispatch the next day's load.
  const behind=Math.max(0,(s.minute-minute)*2);
  l.deliveries=l.deliveries.filter(p=>p.ids.length||p.t<truckGoneAt);
  l.deliveries.push({day,id,t:first?-3:0,minute,open:false,ids:[1,2,3,4].map(n=>id+'/'+n)});
  l.arrived=day;l.catchUp=Math.min(behind,70);
  if(s.mode!=='free')planIssue(s);
  if(l.stage==='gone')l.stage='idle';
  return true;
}

// Libre keeps a single service clock. The replenishment truck still drives
// to the same dock and its numbered package must be physically unloaded.
export function restock(s){
  const l=prepareLine(s);
  if(s.mode!=='free'||s.shift!=='active')return 'Réapprovisionnement au prochain service.';
  if(inboundTruck(l)||packet(l))return 'Un camion ou un paquet attend déjà au quai d’entrée.';
  if(l.stock.length>=8||l.output.length>=capacity)return 'Fais de la place avant la prochaine livraison.';
  l.resupply=(l.resupply||0)+1;
  const id='libre/'+l.resupply;
  l.deliveries=[{id,day:s.day,minute:s.minute,t:0,open:false,ids:[1,2,3,4].map(n=>id+'/'+n)}];
  return 'Livraison demandée · Quatre petites palettes en route.';
}

export function closeLine(s){
  const l=prepareLine(s);
  reportUnresolved(s);
  l.runA=l.runB=l.running=false;
  l.connecting=false;
  l.catchUp=0;
}

// A purchase reserves a physical object. Payment and the daily quota belong
// to the same till as all of Momo's other goods.
export function buyPallet(s){
  const l=prepareLine(s),id='momo/'+s.day+'/'+(++l.momoSerial);
  l.momo.push(id);
  return id;
}
export function takeMomo(s){
  const l=prepareLine(s);
  if(!l.momo.length)return 'Aucune palette réservée. Demande à Momo.';
  if(l.hands.length>=2)return 'Tes deux mains sont pleines. Pose ta charge avec X.';
  if(s.equipment?.kit?.items?.some(o=>o.place==='main'))return 'Range ton objet avant de retirer tes palettes.';
  const ids=l.momo.splice(0,2-l.hands.length);l.hands.push(...ids);
  return count(ids.length)+' retirée'+(ids.length>1?'s':'')+' · '+l.momo.length+' encore réservée'+(l.momo.length>1?'s':'')+'.';
}
export function requestTruck(s){
  const l=prepareLine(s);
  if(s.shift!=='active'||s.minute>=1020)return 'Il faut pointer avant de demander un enlèvement.';
  if(l.pickup)return l.dock>=1?'Il est déjà au quai. Il me fait coucou.':'Il a dit qu’il arrivait. Je peux lui demander de le dire plus vite.';
  if(!l.output.length){
    if(l.units)return 'Je viens de recompter de l’autre côté. Toujours une. Il en faut deux.';
    return l.shipped?'Tout ce qui était prêt est déjà parti.':'Le camion vient pour une paire complète. Fais passer deux petites sur B.';
  }
  l.pickup='out/'+l.order;l.dock=0;
  return 'J’appelle le transporteur. Vérifie le bon puis le quai sur B.';
}

export function openPacket(s,p,byPlayer=false){
  if(!p||p.open||p.t<deliveredAt)return false;
  p.open=true;s.line.wraps++;
  if(byPlayer)s.line.openedByPlayer=p.id;
  return true;
}
export function takeLoad(s,ids){
  const l=s.line;
  if(!ids?.length)return 'Déjà prise. Regarde le stock.';
  if(l.hands.length>=2)return 'En mains · 2/2. Au stock, pose les deux ensemble.';
  const id=ids.shift();l.hands.push(id);
  if(l.joLoad.length&&id.startsWith('in/'))l.shared=s.day;
  return 'En mains · '+l.hands.length+'/2. '+(l.hands.length===2?'Dépose la pile au stock.':'Encore une ou direction le stock.');
}
export function storeLoad(s,work){
  const l=s.line;
  if(!l.hands.length)return takeLoad(s,l.stock);
  const ids=l.hands.splice(0);
  l.stock.push(...ids);
  l.stored??=[];
  for(const id of ids){
    if(l.stored.includes(id))continue;
    l.stored.push(id);
    if(work('store/'+id)&&id.startsWith('in/'))l.helped=s.day;
  }
  return count(ids.length)+' au stock · '+l.stock.length+' en réserve.';
}
export function dropLoad(s,pose,one=false,world){
  const l=prepareLine(s);
  if(!l.hands.length)return 'Tes mains sont libres.';
  if(!pose||![pose.x,pose.z,pose.yaw].every(Number.isFinite))return 'Vise le sol devant toi.';
  const probe={...pose},dx=Math.sin(pose.yaw),dz=-Math.cos(pose.yaw);
  if(world){
    for(let i=0;i<11;i++){
      const before={...probe};
      walkFps(probe,.09*dx,.09*dz,world);
      if(Math.hypot(probe.x-before.x,probe.z-before.z)<.088)break;
    }
    const distance=Math.hypot(probe.x-pose.x,probe.z-pose.z);
    if(distance<.44||behindSolid([pose.x,pose.y,pose.z],{p:[probe.x,.1,probe.z],r:.1},Math.hypot(distance,pose.y-.1),world))
      return 'Pas de place. Vise le sol dégagé devant toi.';
  }else{probe.x+=dx;probe.z+=dz;}
  const {x,z,yaw}=probe,zone=s.zone;
  const nearby=l.floor.find(p=>p.zone===zone&&Math.hypot(x-p.x,z-p.z)<.68);
  const n=one?1:l.hands.length;
  if(nearby&&nearby.ids.length+n>2||!nearby&&l.floor.length>=floorSlots)return 'Manque de place. Reprends une pile ou rejoins le stock.';
  const pile=nearby||{x,z,yaw,zone,ids:[]};
  pile.day=s.day;pile.minute=s.minute;
  if(!nearby)l.floor.push(pile);
  pile.ids.push(...l.hands.splice(0,n));
  return count(n)+' au sol · '+(l.hands.length?'1 encore en main.':'Mains libres.');
}
export function takeGround(s,id){
  const l=s.line,p=l.floor.find(p=>p.zone===s.zone&&p.ids[0]===id);
  if(!p)return 'La pile a déjà été reprise.';
  const text=takeLoad(s,p.ids);
  if(!p.ids.length)l.floor.splice(l.floor.indexOf(p),1);
  return text;
}

const goal=(id,title,text)=>({id,title,text});
export function lineGoal(s,inv){
  const l=prepareLine(s),a=s.machines?.A?.state,b=s.machines?.B?.state;
  if(s.shift!=='active'||!s.facts.dressed)return null;
  if(s.zone==='street')return goal('door','Les Ateliers','Retourne à l’usine.');
  if(handCount(s)&&l.connected&&joAway(s)&&inletFree(l)&&!l.skew)
    return goal('inletA','Jo est occupé','Présente une petite palette sur le convoyeur A.'+(handCount(s)>1?' Dépose la seconde au stock.':''));
  if(handCount(s))return goal('palletStock','En mains · '+handCount(s)+'/2','Dépose ta charge au stock. X pour poser au sol.');
  if(l.fallen.length)return goal('fallenA','Chute de palettes','Vise la pile tombée au pied de A pour la récupérer.');
  if(l.jam)return goal(l.jam,'Convoyeur bloqué',l.jam==='inlet'?'Vise le galet au début du convoyeur A.':'Inspecte le galet sous QUA-1.');
  if(delegatedB(l))return issueGoal(s,inv);
  if(!l.connectedB)return goal('plugB','Poste B débranché','La fiche de B est sur son support, au bas du pupitre.');
  if(l.isolatedB)return goal('cutB','Poste B hors service','Q1 est sur 0, sur le flanc de B.');
  if(s.safety?.complete&&!l.connected)
    return goal(l.plug?'socketA':'plugA','Poste A débranché',l.plug?'Guide la fiche jusqu’à son embase.':'Reprends la fiche au bas du pupitre A.');
  if(s.safety?.complete&&l.isolatedA)
    return goal('cutA','Poste A hors service','Q1 est sur 0, sur le flanc de A.');
  if(shipping(l)){
    if(!l.running&&inv.at('beam'))return goal('sign','Zone de réception','Un objet gêne la reprise du transfert.');
    if(b?.estop)return goal('estopB','Quai arrêté','Vérifie le bouton rouge du poste B.');
    if(!b?.armed)return goal('resetB','Reprise au quai','Vérifie les commandes du poste B.');
    return goal('startB','Expédition',l.running?'Suis le lot jusqu’au départ du camion.':'Donne un nouvel ordre sur B.');
  }
  const diagnostic=issueGoal(s,inv);
  if(diagnostic)return diagnostic;
  if(l.pickup||l.output.length>=capacity){
    if(!l.pickup)return goal('sylvie','Sortie pleine','Demande un camion à Sylvie à l’accueil ou sur T.');
    if(b?.estop)return goal('estopB','Quai arrêté','Examine le bouton rouge du poste B.');
    if(!b?.armed)return goal('resetB','Reprise au quai','Vérifie les commandes du poste B.');
    if(l.running&&l.stage==='production')return goal('startA','Dernière palette','Attends la fin du cycle avant de valider le bon.');
    if(!l.ticket)return goal('ticket','Bon de sortie','Contrôle le bon sur le poste B.');
    if(inv.at('beam'))return goal('sign','Zone de réception','Observe ce qui se trouve devant QUA-1.');
    if(inv.at('main')?.id==='sign')return goal('hanger','Pancarte en main','Choisis une attache sur le quai.');
    return goal('startB','Quai 01',l.dock<1?'Le camion arrive. Surveille le pupitre B.':'Contrôle la zone et commande l’expédition sur B.');
  }
  const p=packet(l),incoming=inboundTruck(l);
  if(p||incoming&&incoming.t<deliveredAt)
    return goal('inbound','Livraison du matin',!p?'Suis le camion jusqu’au quai d’entrée.':p.open?'Aide Jo. Prends une ou deux petites palettes.':'Observe Jo ou ouvre le paquet.');
  if(l.joLoad.length&&!l.stock.length&&!l.connected)return goal('palletStock','Au stock','Jo apporte les palettes sur le support vert.');
  if(l.output.length&&!l.running)return goal('sylvie','Lot prêt · '+l.output.length,'Demande le camion à Sylvie ou sur T. Tu peux aussi relancer A.');
  if(!l.connected)return goal(l.plug?'socketA':'plugA','Hier elle marchait','Compare les deux postes et leurs arrivées.');
  if(a?.estop||!l.incident&&a?.armed)return goal('estopA',a?.estop?'A à l’arrêt':'Laisse, je connais le bouton',a?.estop?'Examine le bouton rouge de A.':'Recule d’un pas et regarde le geste de Jo.');
  if(!a?.armed)return goal('resetA','Préparation','Consulte le pupitre A et prépare le poste.');
  if(b?.estop)return goal('estopB','B à l’arrêt','Examine le bouton rouge du poste B.');
  if(!b?.armed)return goal('resetB','Reprise de B','Vérifie les commandes du poste B.');
  if(l.pausedB||l.runA&&!l.runB)return goal('startB','Reprise de B','Reprends le lot sur B.');
  if(l.runB&&!l.runA&&!l.buffer&&!l.inB&&!l.fork)return goal('startA','B en attente','Relance le poste A pour acheminer les palettes.');
  if(l.runB&&!l.baseB&&!l.joBase&&joAway(s))return goal('baseRack','B attend un support','Amène une grande palette de la réserve.');
  if(l.running&&joAway(s)&&l.stock.length&&inletFree(l))
    return goal('palletStock','Jo est occupé','Prends une palette au stock et présente-la sur le convoyeur A.');
  if(l.running)return goal('startA','On palettise des palettes',l.passed?'Suis la palette jusqu’au quai. Le pointage reste disponible.':'Suis la première palette jusqu’au poste B.');
  if(!l.stackA.length&&!l.inA&&!l.inlet&&!l.inB&&!l.buffer&&!l.fork&&!l.stock.length&&!l.joLoad.length){
    const ground=l.floor.find(p=>p.zone===s.zone);
    if(ground)return goal('floorLoad/'+ground.ids[0],'Une palette au sol','Reprends la pile pour alimenter le stock.');
    return goal('clock',l.shipped?'Commande expédiée':'Stock épuisé','Pointe pour finir ou apporte d’autres palettes.');
  }
  return goal('startA','Poste A',l.units?'Une petite sur B. Reprends sur A ou termine à la pointeuse.':'Consulte le pupitre et donne le départ.');
}
