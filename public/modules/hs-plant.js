import {cap,coupler,panels,screen,createLine,dockOccupied,beamX} from './hs-plant-line.js';
import {buildHall,moveHall,plantSigns} from './hs-plant-view.js';

function plantWorld(){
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
  solid('clock',-6.94,-6.44,4.81,5.51,1.8);
  solid('locker',-7,-6.35,1.64,4.25,2.17);
  solid('parcel',4.66,6.78,4.26,5.08,2.5);
  solid('coffee',3.24,4.38,4.27,5.08,2.1);
  solid('belt',-5.8,7,-4.95,-2.62,1.94);
  solid('stock',2.24,3.02,-2.28,-1.38,1.25);
  solid('inlet',-3.81,-2.91,-2.63,-1.39,1.05);
  solid('quai',3.23,6.96,-2.62,-2.16,1.31);
  aim('exit','Sortir dans la rue',[-2,1.42,10.38],.91,2.6);
  aim('sylvie','Parler à Sylvie',[-2,1.4,6.3],.46,3.45);
  aim('bell','Sonner',[-2,1.089,7.04],.2,2.75,'counter');
  aim('bernard','Parler à Bernard',[1.41,1.45,6.31],.48,3.01);
  aim('badge','Prendre le badge 004',[1.37,.96,7.09],.21,2.1,'office');
  aim('clock','Pointeuse · Badge 004',[-6.434,1.42,5.18],.43,2.5);
  aim('locker','Vestiaire · Casier 004',[-6.32,1.32,2.99],.61,2.32);
  aim('coffee','Machine à café',[3.8,1.32,4.25],.57);
  aim('parcel','Ouvrir le magasin central',[5.74,1.33,4.23],.84);
  aim('jo','Parler à Jo',[-2.85,1.38,-.87],.36,2.61);
  aim('sign','Pancarte du quai',[beamX,1.18,-2.11],.32);
  aim('sensor','QUA-1 · Détection de charge',[beamX+.52,1.16,-2.11],.17);
  aim('hanger','Support de pancarte',[5.9,1.27,-2.12],.38);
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
  const {s,inv}=options,world=plantWorld(),line=createLine(options,world);
  const hits=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  // Signing and picking up the badge both precede the first simulation tick.
  Object.defineProperty(hits.badge,'hidden',{enumerable:true,get:()=>inv.object('badge')?.place!=='desk'});
  Object.defineProperty(hits.bell,'hidden',{enumerable:true,get:()=>!!s.facts.bellHidden});
  const signs=plantSigns(s);
  function actors(){
    const sylvie={id:'sylvie',x:-2,y:0,z:6.12,yaw:0,gesture:'point',receiver:!s.facts.welcome,handTarget:[-2,1.164,6.89]};
    if(s.facts.welcome)sylvie.gesture=s.contract?'idle':'stamp';
    return [sylvie,{id:'bernard',x:1.41,y:0,z:6.13,yaw:-.17,gesture:'tie'},line.actor()];
  }
  function update(){
    const m=line.machines,l=s.line,jo=line.actor();
    hits.jo.p=[jo.x,1.32,jo.z];
    hits.plugA.p=coupler(panels.A,l.plug);
    hits.socketA.hidden=l.connected;
    hits.socketA.label=l.plug?'Présenter le raccord de jeu':'Embase électrique A';
    hits.sign.hidden=!inv.at('beam');
    hits.ticket.label=l.ticket?'Bon validé':'Valider le bon n° '+String(l.order).padStart(6,'0');
    hits.hanger.label=inv.at('hanger')?'Reprendre la pancarte':'Support de pancarte';
    for(const [key,x] of Object.entries(panels)){
      const h=hits['estop'+key],state=m[key],book=inv.at('rack'+key);
      h.p=cap(x,state.estop);
      h.label=state.estop?'S4 · Déverrouiller '+key:'S4 · Arrêt d’urgence '+key;
      hits['rack'+key].label=book?'Prendre '+book.ref:'Poser un dossier · '+key;
      const start=hits['start'+key];
      start.p=screen(x);
      if(key==='B')start.p[0]-=.12;
      start.label=!state.controlPowered?'Pupitre '+key+' · Écran noir':key==='A'?'Départ cycle A':l.units===2?'Expédier le lot':'Reprise B';
    }
  }
  update();
  return {world,assembly:buildHall,signs,actors,
    animate(parts,frame,pose){
      moveHall(parts,frame,s,inv,line.machines,dockOccupied(s.line,inv));
    },
    tick(dt,pose){line.tick(dt,pose);update();},
    use(id){const result=line.use(id);update();return result;}
  };
}
