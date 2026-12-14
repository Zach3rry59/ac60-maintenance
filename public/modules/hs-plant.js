import {processHall} from './hs-process-hall.js';
import {nightShift} from './hs-after-view.js';
import {installBench} from './hs-bench.js';
import {buildBench,benchSigns,moveBench} from './hs-bench-view.js';
import {hallTheme,hallOperator} from './hs-canal-halls.js';
import {installCabinets} from './hs-cabinet.js';
import {cap,coupler,panels,screen,createLine,dockOccupied} from './hs-plant-line.js';
import {buildHall,moveHall,plantSigns} from './hs-plant-view.js';

import {currentIssue} from './hs-line-issues.js';
import {mountTargets,updateMount} from './hs-quai.js';
import {packet,handCount,readyCount} from './hs-delivery.js';
import {entrance,baseRack} from './hs-porter.js';

function plantWorld(theme){
  const world={spawn:{x:-2,y:1.62,z:9.55,yaw:0,pitch:-.19},bounds:[-7,7,-5.7,10.45],solids:[],targets:[]};
  const solid=(id,x1,x2,z1,z2,h=2)=>world.solids.push({id,box:[x1,x2,0,h,z1,z2]});
  const aim=(id,label,p,r=.22,range=2.1,solid=id)=>world.targets.push({id,label,p,r,range,solid});
  solid('partition',-3.54,7,5.08,5.23,3.8);
  solid('counter',-3.54,-.54,6.52,7.24,.99);
  solid('office',.11,3.36,6.49,7.24,.88);
  solid('sylvie',-2.27,-1.73,5.83,6.32,1.66);
  solid('bernard',1.14,1.68,5.83,6.34,1.75);
  solid('divider',-.4,-.23,5.23,7.25,2.52);
  solid('waiting',4.24,6.97,5.39,6.23,.99);
  if(!theme)solid('clock',-6.94,-6.44,4.81,5.51,1.8);
  solid('locker',-7,-6.35,1.64,4.25,2.17);
  solid('cupboard',4.66,6.78,4.26,5.08,2.5);
  solid('coffee',3.24,4.38,4.27,5.08,2.1);
  solid('belt',-5.8,7,-4.95,-2.62,1.94);
  if(theme)solid('process',-5.8,1.42,-5.7,-4.64,4.2);
  solid('stock',2.24,3.02,-2.28,-1.38,1.25);
  solid('inbound',5.78,7,.14,1.32,1.38);
  solid('wrap',5.94,6.81,1.36,2.04,.71);
  solid('inlet',-3.81,-2.91,-2.63,-1.39,1.05);
  solid('quai',2.74,6.96,-5.48,-2.16,1.06);
  solid('reserve',baseRack[0]-.61,baseRack[0]+.61,-2.06,-1.22,1.19);
  aim('baseRack','Engager une grande palette',[baseRack[0],.92,baseRack[1]+.28],.36,2.4,'reserve');
  aim('fallenA','Reprendre une palette tombée',[-3.02,.27,-1.05],.32,2.6,'inlet');
  aim('inlet','Cellule ENT-1',[-2.97,1.12,-1.58],.15,2.28,'inlet');
  aim('loading','Galet de chargement',[4.085,1.10,-2.16],.16,2.36,'quai');
  if(theme)aim('site004','Guichet · Enveloppe 004',[-2,.87,7.284],.21,2.6,'counter');
  aim('exit','Sortir dans la rue',[-2,1.42,10.38],.91,2.6);
  aim('sylvie','Parler à Sylvie',[-2,1.4,6.3],.46,3.45);
  aim('bell','Sonner',[-2,1.089,7.04],.2,2.75,'counter');
  aim('bernard','Parler à Bernard',[1.41,1.45,6.31],.48,3.01);
  aim('badge','Prendre le badge 004',[1.37,.96,7.09],.21,2.1,'office');
  aim('clock','Pointeuse · Badge 004',[-6.434,1.42,5.18],.43,2.5);
  aim('locker','Vestiaire · Casier 004',[-6.32,1.32,2.99],.61,2.32);
  aim('coffee','Machine à café',[3.8,1.32,4.25],.57);
  aim('cupboard','Ouvrir le magasin central',[5.74,1.33,4.23],.84);
  for(let n=0;n<6;n++){
    aim('spare/'+n,'Rechange',[n<4?5.93+.29*(n%2):6.51,n<2||n===4?1.428:n===5?1.037:1.102,4.318],.109,2.4,'cupboard');
  }
  aim('jo','Parler à Jo',[-2.85,1.38,-.87],.36,2.61);
  aim('inbound','Quai d’entrée',[entrance[0]-.31,1.05,entrance[1]],.46,2.41,'inbound');
  aim('wrap','Récupérer le carton vide',[5.96,.79,1.7],.34,2.34,'wrap');
  aim('palletStock','Stock',[2.63,1.02,-1.44],.44,2.36,'stock');
  aim('inletA','Convoyeur d’entrée A',[-3.35,.96,-1.51],.39,2.26,'inlet');
  aim('skew','Recentrer la petite palette',[2.86,1.08,-1.23],.26,2.29,'stock');
  aim('slip','Comparer le double du chauffeur',[5.91,1.12,1.82],.19,2.12,'wrap');
  aim('serviceB','Interphone · Maintenance',[.41,1.27,-2.116],.198,2.22,'belt');
  mountTargets(aim);
  for(const [id,x] of Object.entries(panels)){
    const desk='desk'+id;
    solid(desk,x-.95,x+.5,-2.69,-2.12,1.99);
    aim('estop'+id,'S4 · Arrêt d’urgence '+id,cap(x,false),.139,1.9,desk);
    aim('reset'+id,'S5 · Réarmer '+id,[x-.15,1.18,-2.023],.127,1.9,desk);
    aim('start'+id,'Pupitre '+id,screen(x),.229,2,desk);
    aim('plug'+id,'Raccord électrique '+id,coupler(x,+(id==='B')),.154,1.94,desk);
    if(id==='A')aim('socketA','Embase électrique A',[x-.64,1.24,-2.063],.136,1.96,desk);
    aim('air'+id,'Air comprimé '+id,[x-.64,1.61,-2.024],.128,2,desk);
    aim('rack'+id,'Dossier '+id,[x+.155,.77,-2.029],.17,2,desk);
  }
  aim('ticket','Bon de commande',[panels.B-.205,.777,-2.021],.162,2,'deskB');
  aim('inputsB','Entrées du module local',[panels.B+.246,1.45,-2.08],.107,2,'deskB');
  return world;
}

export function createPlant(options){
  const {s,inv}=options,theme=hallTheme(s.canal?.site),world=plantWorld(theme),cabinets=installCabinets(world,s,id=>line.machines[id]),line=createLine(options,world);
  if(s.canal?.production)return processHall(options,line);
  if(theme)world.targets.push({id:'fabrication',label:'Fabrication · visiter les usines',p:[1.71,1.43,7.23],r:.59,range:3,solid:'office'});
  const watch=nightShift(s,world);
  const hits=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  // Signing and picking up the badge both precede the first simulation tick.
  Object.defineProperty(hits.badge,'hidden',{enumerable:true,get:()=>!!theme||inv.object('badge')?.place!=='desk'});
  Object.defineProperty(hits.bell,'hidden',{enumerable:true,get:()=>!!theme||!!s.facts.bellHidden});
  if(theme){
    for(const id of ['sylvie','bernard','clock','locker','jo'])hits[id].hidden=true;
    hits.exit.label='Retour au Canal';
  }
  const syncBench=!theme&&!s.canal?installBench(world,s,inv):null;
  const signs=plantSigns(s);
  if(syncBench)signs.push(...benchSigns(s.bench004));
  if(watch)signs.push(...watch.signs);
  function actors(){
    if(theme)return [hallOperator(theme,line.actor()),...(watch?[watch.actor()]:[])];
    const sylvie={id:'sylvie',x:-2,y:0,z:6.12,yaw:0,gesture:'point',receiver:!s.facts.welcome,handTarget:[-2,1.164,6.89]};
    if(s.facts.welcome)sylvie.gesture=s.contract?'idle':'stamp';
    return [sylvie,{id:'bernard',x:1.41,y:0,z:6.13,yaw:-.17,gesture:'tie'},line.actor()];
  }
  function update(dt=0){
    const m=line.machines,l=s.line,jo=line.actor();
    hits.jo.p=[jo.x,1.32,jo.z];
    const open=s.mode==='free'&&!s.canal&&s.facts.closet;
    hits.cupboard.r=open?.21:.84;
    hits.cupboard.p[0]=open?5.39:5.74;
    for(let n=0;n<6;n++){
      const target=hits['spare/'+n],o=inv.at('magasin/'+n);
      target.hidden=!open||!o;
      if(o)target.label='Prendre · '+o.ref;
    }
    hits.plugB.p=coupler(panels.B,+l.connectedB);
    hits.plugB.label=l.connectedB?'Retirer la fiche B':'Rebrancher la fiche B';
    hits.plugA.p=coupler(panels.A,l.plug);
    hits.plugA.label=l.connected?s.safety?.bent?'Remplacer le cordon détérioré':'Débrancher A · tirer vers le bas':
      s.safety?.cordFault?'Cordon A endommagé · danger':l.connecting?'Insertion en cours':!l.plug?'Saisir la fiche A · glisser vers l’embase':
      s.safety?.complete?'Reposer la fiche A':'Forcer le raccord de travers';
    hits.socketA.hidden=l.connected;
    hits.socketA.label=l.plug?'Présenter le raccord de jeu':'Embase électrique A';
    updateMount(hits,s,inv);
    const issue=currentIssue(l);
    if(issue?.kind==='q2'&&issue.phase==='open'&&!issue.readings.plugB&&l.connectedB)hits.plugB.label='Observer la fiche B';
    hits.serviceB.hidden=!issue||!['cell','link','q2'].includes(issue.kind);
    hits.serviceB.label=issue?.phase==='service'?'Intervention en cours':issue?.phase==='return'?'Confirmer la remise à disposition de B':'Transmettre les constats · Maintenance';
    hits.slip.hidden=!l.orderMismatch;
    hits.skew.hidden=!l.skew;
    hits.skew.p[1]=.92+.14*Math.min(6,l.stock.length-1-l.stock.indexOf(l.skew));
    if(inv.at('beam')?.id.startsWith('loose-slip/'))hits.sign.label='Retirer l’étiquette';
    const pack=packet(l),held=handCount(s);
    hits.fallenA.hidden=!l.fallen.length||l.fallTime<1;
    const slot=(l.fallLevels?.length||l.fallen.length)-l.fallen.length;
    hits.fallenA.p=[-3.35+(slot%2-.5)*.64,.15+.14*Math.floor(slot/4),-.98+.843*Math.floor(slot%4/2)];
    hits.inlet.label=l.jam==='inlet'?'ENT-1 · Libérer le galet':'Cellule ENT-1';
    hits.loading.hidden=l.jam!=='loading';
    hits.loading.label='QUA-1 · Libérer le galet';
    hits.wrap.hidden=!l.wraps;
    hits.inbound.label=!pack?'Quai d’entrée · Attendre la livraison':!pack.open?'Ouvrir le paquet de quatre':
      held===2?'En mains · 2/2 · Direction le stock':'Prendre une palette · '+pack.ids.length+' sur le quai';
    hits.palletStock.label=held?'Déposer '+held+' au stock':l.stock.length?'Prendre une palette · '+l.stock.length+' au stock':'Stock vide';
    hits.inletA.label=held?'Présenter une palette à A':'Convoyeur d’entrée A';
    hits.ticket.label=l.orderMismatch?'Vérifier la référence du bon':l.ticket?'Bon validé':'Valider le bon n° '+String(l.order).padStart(6,'0');
    for(const [key,x] of Object.entries(panels)){
      const h=hits['estop'+key],state=m[key],book=inv.at('rack'+key);
      h.p=cap(x,state.estop);
      h.label=state.estop?'S4 · Déverrouiller '+key:'S4 · Arrêt d’urgence '+key;
      hits['rack'+key].label=book?'Prendre '+book.ref:'Poser un dossier · '+key;
      const start=hits['start'+key];
      start.p=screen(x);
      if(key==='B')start.p[0]-=.12;
      start.label='Pupitre '+key+' · '+(!state.controlPowered?'Écran noir':l['run'+key]?'Conduite':key==='A'?'Départ cycle':readyCount(l)?'Expédition':'Réception');
    }
    watch?.update();
    cabinets.update(dt);syncBench?.();
  }
  update();
  return {world,cabinets,appliance:line.appliance,damageDevice:line.damageDevice,service:line.service,isolateB:line.isolateB,terminal:line.terminal,cartridge:line.cartridge,disconnectSupply:line.disconnectSupply,isolateA:line.isolateA,damageA:line.damageA,unplugA(){const ok=line.unplugA();update();return ok;},get machines(){return line.machines;},assembly:theme?g=>{buildHall(g,theme);watch?.build(g);}:g=>{buildHall(g);if(syncBench)buildBench(g,s.bench004);},signs,actors,
    animate(parts,frame,pose){
      if(syncBench)moveBench(parts,s.bench004);
      moveHall(parts,frame,s,inv,line.machines,dockOccupied(s.line,inv),pose);
      watch?.frame(parts,frame);
    },
    tick(dt,pose){line.tick(dt,pose);update(dt);},
    use(id){const result=line.use(id);update();return result;}
  };
}
