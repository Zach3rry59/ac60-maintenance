import {createBench,readBench,benchTerminals} from './hs-passive.js';
import {heldTool} from './hs-toolkit.js';
import {meterRange} from './hs-meter-motion.js';

// The bench is bolted to the partition, facing the line. Geometry and picks
// come from the same world coordinates. Nothing on it energises the AC60.
export const point=(u,y,z=4.46)=>[-1.72-u,y,z];
export const rail={F1:-.54,F2:-.294,K:.16,X:.51,TRAY:.51};
export const offsets={F1:[0],F2:[-.06,.06]};
export const capacities={plateau:4,'établi':3,bac:8};
export const supports=Object.keys(capacities);
// La servante utilise les six cases de chaque tiroir de hs-pack. Les cases
// restent hors des supports de pose libre, même lorsque le tiroir est ouvert.
export const drawers=['tiroir/1','tiroir/2','tiroir/3'];
export const drawerTravel=.48;
export const drawerY=name=>.65-.19*drawers.indexOf(name);
export const drawerSlot=(name,i,pull=1)=>point(-1.08+(i%3-1)*.201,drawerY(name)-.034,(i<3?4.433:4.225)-drawerTravel*pull);
const handle=(name,pull)=>point(-1.08,drawerY(name)+.022,4.034-drawerTravel*pull);
export const supportPoint=(name,i)=>point((name==='plateau'?-1.35:name==='bac'?.84:-.57)+(i%4)*.185,.999,i<4?4.18:4.54);
const scenarios=[
  ['Témoin sain',b=>{}],
  ['Liaison X1 ouverte',b=>b.broken['X:1']=true],
  ['Bobine ouverte',b=>b.coilFault='open'],
  ['Court-circuit aux bornes',b=>b.paths.push(['K:A1','K:A2',0])],
  ['Retour de 120 Ω',b=>b.paths.push(['K:A1','K:A2',120])],
  ['13–14 soudé',b=>b.contacts['13-14']='welded'],
  ['Retour sur 13–14',b=>b.paths.push(['K:13','K:14',0])],
  ['Enroulement dégradé',b=>b.coilFault='low'],
  ['Armature bloquée',b=>b.stuck=true],
  ['Support F2 · mauvais contact',b=>b.holders.F2.contacts[0]='resistive'],
];
export function selectExercise(b,index){
  if(!scenarios[index])return false;
  Object.assign(b,{exercise:index,broken:{},contacts:{},paths:[],coilFault:'',stuck:false,actuated:false});
  for(const holder of Object.values(b.holders))holder.contacts={};
  scenarios[index][1](b);
  return true;
}
export function benchState(s,inv){
  const first=!s.bench004;
  const b=s.bench004??=createBench();
  if(first)selectExercise(b,0);
  if(!drawers.includes(b.openDrawer))b.openDrawer=null;
  // Only ids are saved on sockets. Read the actual items from cargo after every reload.
  for(const [name,h] of Object.entries(b.holders)){
    if(first){
      h.ids=h.cartridges.map((part,i)=>{
        const id='banc004/'+part.id,rating=name==='F1'?'2 A aM':'1 A aM';
        const obj=inv.add(id,'fuse','banc004/'+name+'/'+i,'10 × 38 · '+rating);
        Object.assign(obj,{rating,format:'10×38',type:'aM',owner:'company',origin:'Banc 004',checked:'inconnu',blown:name==='F2'&&i===0});
        return id;
      });
    }
    Object.defineProperty(h,'cartridges',{configurable:true,enumerable:false,get:()=>h.ids.map(id=>id?inv.object(id):null)});
  }
  Object.defineProperty(b,'tray',{configurable:true,enumerable:false,get:()=>b.trayId?inv.object(b.trayId):null});
  return b;
}
export function benchPoint(ref){
  const [name,pin]=ref.split(':'),x=rail[name];
  if(name==='K'){
    const rows=[['A1','13','23','33','41'],['A2','14','24','34','42']];
    const row=rows[0].includes(pin)?0:1;
    return point(x+(rows[row].indexOf(pin)-2)*.093,row?1.245:1.602,4.396);
  }
  if(name==='X'||name==='TRAY')return point(x+(pin==='1'?-.05:.05),name==='X'?1.602:1.244,4.396);
  return point(x+offsets[name][Math.floor((Number(pin)-1)/2)],Number(pin)%2?1.602:1.245,4.396);
}
export function benchProbe(s,inv,notify,save){
  const b=s.bench004,meter=heldTool(s.safety);
  return {pins:benchTerminals(b).map(ref=>({ref,name:ref.split(':')[1],point:benchPoint(ref)})),
    ready:()=>s.zone==='plant'&&!s.canal&&meter?.kind==='meter'&&heldTool(s.safety)===meter,
    read:(red,black,range)=>readBench(b,red,black,{range:range||meterRange(s)}),
    record(r){
      if(!r.ok||!['Ω','CONT'].includes(r.range)||!b.tray||!r.red.startsWith('TRAY:')||!r.black.startsWith('TRAY:'))return;
      const lastCheck=r.status==='open'?'Coupée':'Passante';
      inv.inspect(b.tray.id,r.status==='open'?'hs':'ok',lastCheck);notify(b.tray.ref+' · '+lastCheck);save();
    }};
}
export function socketAction(b,inv,name,index=0){
  const tray=name==='TRAY',h=b.holders[name];
  if(!tray&&(!h?.open||!Object.hasOwn(h.ids,index)))return 'Ouvre le tiroir avant de toucher la cartouche.';
  const id=tray?b.trayId:h.ids[index],held=inv.at('main');
  if(id){
    if(held?.kind==='fuse')return 'Logement occupé.';
    const obj=inv.object(id),old=obj.place;
    inv.move(obj,'dépose');
    if(!inv.pickup(id)){inv.move(obj,old);return inv.reason||'Barre pleine · I pour ranger';}
    if(tray)b.trayId=null;else h.ids[index]=null;
    return 'En main · '+obj.ref;
  }
  if(!held||held.kind!=='fuse'||(held.format&&held.format!=='10×38'))return 'Logement vide · cartouche 10 × 38.';
  inv.move(held,'banc004/'+name+'/'+index);
  if(tray)b.trayId=held.id;else h.ids[index]=held.id;
  return tray?'Cartouche sur les pinces · mesure aux deux plots.':'Cartouche en place.';
}
export function installBench(world,s,inv){
  const b=benchState(s,inv),targets=[];
  world.solids.push({id:'banc004',box:[-3.23,-.16,0,.98,4.04,4.96]});
  // Les deux pieds anti-basculement laissent le dégagement nécessaire aux coulisses.
  world.solids.push({id:'banc004-pieds',box:[-1,-.28,0,.09,3.54,4.11],occludes:false});
  world.solids.push({id:'banc004-dos',box:[-2.55,-.89,.98,1.94,4.6,4.8]});
  const aim=(id,label,p,r=.08,data={})=>{
    const t={id:'banc/'+id,bench:true,label,p,r,range:2.08,solid:'banc004',...data};
    world.targets.push(t);targets.push(t);return t;
  };
  for(const name of drawers){
    const number=name.at(-1),title='Servante · Tiroir '+number;
    const closed=handle(name,0),extended=handle(name,1);
    const grip=aim(name,title,closed,.089,{drawer:name});
    // Le fond du tiroir reste sous le réticule lorsque la poignée avance.
    // Les six cases s'ouvrent avec I depuis le fond ou la poignée.
    const tray=aim(name+'/fond',title+' · I pour ranger',handle(name,0),.133,{drawerTray:name});
    const open=()=>b.openDrawer===name;
    for(const t of [grip,tray])Object.defineProperty(t,'storage',{enumerable:true,
      get:()=>open()&&!s.line.hands.length?name:null});
    Object.defineProperty(tray,'hidden',{get:()=>!open()});
    Object.defineProperty(grip,'label',{get:()=>title+(open()?' · I pour ranger · Fermer':' · Ouvrir')});
    Object.defineProperty(grip,'p',{get:()=>open()?extended:closed});
  }
  aim('K','K · Contacteur auxiliaire',point(rail.K,1.424,4.39),.177,{part:'K'});
  aim('X','X · Départ de liaison',point(rail.X,1.602,4.39),.11,{part:'X'});
  aim('TRAY','Pinces de contrôle',point(rail.TRAY,1.244,4.39),.114,{part:'TRAY'});
  for(const [name,h] of Object.entries(b.holders)){
    aim(name,name+' · Tiroir '+h.ids.length+'P',point(rail[name],1.454,4.38),name==='F2'?.106:.083,{part:name});
    h.ids.forEach((_,i)=>aim(name+'/'+i,name+' · Alvéole '+(i+1),point(rail[name]+offsets[name][i],1.442,4.359),.051,{socket:name,index:i}));
  }
  aim('next','Molette · Essai suivant',point(-.53,1.068,4.377),.061);
  aim('mystery','Panne mystère',point(-.317,1.068,4.377),.061);
  aim('show','Lire la fiche de Jo',point(.27,1.078,4.41),.093);
  for(const name of supports)for(let i=0;i<capacities[name];i++)aim(name+'/'+i,name+' · '+(i+1),supportPoint(name,i),.087,{support:name,index:i});
  return function sync(){
    for(const t of targets){
      if(t.socket)t.hidden=!b.holders[t.socket].open;
      if(t.part&&b.holders[t.part])t.p[1]=b.holders[t.part].open?1.307:1.454;
      if(t.support){
        const o=inv.at(t.support+'/'+t.index);
        t.label=t.support+' · '+(o?'Reprendre '+o.ref:'Emplacement '+(t.index+1));
      }
    }
  };
}
export function operateBench(s,inv,t){
  const b=s.bench004,held=inv.at('main');
  if(s.line.hands.length)return 'Pose la charge avant de travailler.';
  if(t.drawer||t.drawerTray){
    const name=t.drawer||t.drawerTray;
    if(!drawers.includes(name)||t.hidden)return 'Tiroir inaccessible.';
    b.openDrawer=b.openDrawer===name?null:name;
    inv.openStorage(b.openDrawer);
    return b.openDrawer?'Tiroir '+name.at(-1)+' ouvert · I pour ranger.':'Tiroir fermé.';
  }
  if(t.support){
    const o=inv.grid(t.support)[t.index]?.[0];
    if(o)return inv.pickup(o.id)?'En main · '+o.ref:inv.reason;
    return held?inv.put(t.support+'/'+t.index,s.pose?.yaw||0)?'Posé · '+held.ref:inv.reason:'Case libre · viens avec un objet ou ouvre I.';
  }
  if(t.socket)return socketAction(b,inv,t.socket,t.index);
  if(t.part==='TRAY')return socketAction(b,inv,'TRAY');
  if(t.part==='K'){
    b.actuated=!b.actuated;
    return b.stuck?'Le poussoir résiste.':b.actuated?'Armature enfoncée.':'Armature relâchée.';
  }
  const h=b.holders[t.part];
  if(h){h.open=!h.open;return t.part+(h.open?' · Tiroir ouvert.':' · Tiroir fermé.');}
  if(t.id==='banc/mystery'){
    selectExercise(b,1+Math.floor(Math.random()*(scenarios.length-1)));
    return 'Jo · « Un truc marche pas. C’est écrit là, sous “truc”. »';
  }
  if(t.id==='banc/next')selectExercise(b,(b.exercise+1)%scenarios.length);
  return 'Fiche '+(b.exercise+1)+' · '+scenarios[b.exercise][0]+' · K au repos 240 Ω, cordons 0,2 Ω.';
}
