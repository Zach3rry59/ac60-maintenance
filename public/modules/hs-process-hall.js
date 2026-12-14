import {recipes} from './hs-process-catalog.js';
import {buildLine,moveLine} from './hs-process-view.js';
import {buildActors} from './hs-actors.js';
import {spareAt} from './hs-process-spares.js';
import {createFlow,tickFlow,packagingShortage,status} from './hs-process-flow.js';
import {pins,deviceStatus,poweredAt} from './hs-process-devices.js';
import {hallTheme} from './hs-canal-halls.js';
import {face} from './hs-walk.js';

export const recipeFor=id=>recipes.find(r=>r.id===id);
export const center=i=>-4.5+3*i;
const ink='142c3c',cream='ffecc5',gold='ffb730',steel='879aa1',iron='334955',red='d53728',green='38cb8c';
const sign=(text,x,y,z,width,height,bg=ink,fg=cream,yaw=0)=>({text,p:[x,y,z],width,height,bg:'#'+bg,fg:'#'+fg,yaw});
const coord=(i,k,n)=>[center(i)+.29+(k-(n-1)/2)*Math.min(.225,1.52/Math.max(1,n-1)),.53,.968];
export function port(i,k,n,j,count){
  const [x,y,z]=coord(i,k,n),half=Math.ceil(count/2),top=j<half;
  const row=top?half:count-half;
  return [x+((j%half)-(row-1)/2)*.018,y+(top?.093:-.093),z+.003];
}
export function lineGoal(s){
  const f=s.line.flows[s.canal.production],r=recipeFor(f.id);
  // Une panne en aval peut suspendre l’essai d’un autre poste.
  let i=f.stations.findIndex(p=>!p.enabled||p.isolated||p.stopped||p.trial?.result==='à traiter');
  if(i<0)i=f.stations.findIndex(p=>p.trial&&p.trial.result!=='validé');
  const p=f.stations[i];
  const title=r.product+' · '+f.sent+' exp. · '+f.rejected+' reb.';
  const hint=(target,text)=>({title,id:target,text});
  const missing=packagingShortage(f);
  if(missing&&(!p||p.enabled))return hint('stockLine',missing+' · Demande une livraison.');
  if(p){
    if(!s.safety.loan&&(p.isolated||p.trial?.result==='à traiter'))return hint('borrow004','Prends la trousse 004 près de Jo. G pour y aller.');
    if(p.trial?.result==='en essai'&&p.enabled&&f.supply&&f.auto)return hint('process/'+i,'Essai · suis '+(p.trial.ids?'le n° '+p.trial.ids.join('/'):'la prochaine pièce')+' jusqu’au quai.');
    if(!p.enabled||p.isolated||p.stopped||p.trial?.result==='à traiter')
      return hint('process/'+i,'P'+(i+1)+' · '+p.reason+' · G pour rejoindre le pupitre.');
  }
  if(p&&['rebut','montage à vérifier'].includes(p.trial?.result))
    return hint('process/'+i,'P'+(i+1)+' · Essai '+p.trial.result+'. Vérifie le rapport et relance par Arrêt puis Marche.');
  if(!f.supply)return hint('stockLine','Demande une livraison à l’entrée.');
  if(f.dock.length===3)return hint('shippingLine','Quai plein · libère la sortie.');
  return hint('process/0','Suis la matière de gauche à droite. J · Ligne et incidents.');
}
export function enterLine(s,id){
  const recipe=recipeFor(id);
  if(!recipe||recipe.site!==s.canal?.site||s.line.hands?.length||s.safety.alert)return false;
  const flows=s.line.flows??={};
  if(s.canal.production&&flows[s.canal.production]?.stations.some(p=>p.locked))return false;
  flows[id]??=createFlow(recipe);
  s.canal.production=id;s.pose=null;
  return true;
}
export function exitLine(s){
  const c=s.canal;
  if(!c?.production||s.line.flows[c.production].stations.some(p=>p.locked))return false;
  delete c.production;s.pose=null;return true;
}
export function logistics(m){
  const available=state=>!!(state?.power&&state.controlPowered&&!state.estop);
  return [available(m.A),available(m.B)];
}
function building({box,cyl,group},theme){
  const stripe=theme.base;
  group('gallery');
  box(0,-.088,2,20,.17,14,'96918c');
  for(let i=-9;i<11;i+=2)box(i,0,2,.014,.006,14,'767e81');
  for(let z=-4;z<10;z+=2)box(0,0,z,20,.006,.013,'767e81');
  box(0,.01,2.52,20,.012,1.65,stripe);
  for(const z of [1.73,3.3])box(0,.018,z,20,.012,.05,gold);
  for(let i=-9;i<10;i+=2)for(const d of [-1,1])cyl([i,.027,2.53],[i-.28,.027,2.53+d*.23],.018,cream,6);
  box(0,2.7,-4.17,20,5.4,.15,theme.wall);
  box(0,2.7,9,20,5.4,.15,theme.wall);
  box(0,5.38,2,20,.18,14,'827465');
  for(const d of [-1,1])box(9.8*d,2.6,2,.18,5.4,14,theme.wall);
  box(0,1.02,-4.06,20,2.04,.05,stripe);
  box(0,2.05,-4.01,20,.12,.1,theme.accent);
  for(let x=-9;x<10;x+=3){
    box(x,2.59,-3.96,.21,5.24,.25,iron);box(x,5.14,2,.17,.29,14,iron);
    for(const z of [-1.4,2.5,6.6])box(x,4.96,z,.33,.13,2.7,'fff7dc');
    if(x===9)break;
    box(x+1.5,3.49,-4.06,2.62,1.87,.09,'9dcfda');
    for(let n=0;n<5;n++)box(x+.21+n*.645,3.49,-3.98,.039,1.93,.085,cream);
    box(x+1.5,3.49,-3.97,2.62,.052,.09,cream);
    box(x+1.5,2.54,-3.94,2.7,.12,.22,iron);
    for(const side of [-.7,.7])cyl([x+1.5+side,3.12,-.18],[x+1.5+side,5,-.18],.019,iron);
  }
  for(const y of [4.42,4.69])cyl([-9.7,y,-2.62],[9.7,y,-2.62],.105,y>4.5?steel:theme.accent);
  for(const x of [-7,-3,1,5,8])box(x,4.57,-2.62,.09,.57,.29,iron);
  // Casier 004 face à l’allée de service et porte vers le quai historique.
  for(const x of [-8.9,-8.12]){
    box(x,1.03,1,.75,2.06,.62,iron);box(x,1.04,1.32,.68,1.96,.05,stripe);
    for(let v=0;v<4;v++)box(x,1.63+v*.049,1.36,.41,.026,.032,ink);
    box(x+.21,1.02,1.39,.06,.24,.082,steel);
  }
  box(-8.12,1,1.375,.5,.5,.06,gold);
  box(8.61,1.33,1.04,1.56,2.66,.25,stripe);
  box(8.61,1.66,1.18,1.03,.69,.08,'b4dde1');
  box(8.18,1,1.24,.42,.09,.09,gold);
  for(const x of [-6.9,6.9]){
    box(x,.49,.79,.78,.82,.16,iron);box(x,.62,.89,.73,.37,.075,stripe);
  }
}
export function wirePort(i,k,d,n,j){
  const list=pins(d),pin=list[j],landing=list.findIndex(v=>v.wire===pin.expected);
  const a=port(i,k,n,landing<0?j:landing,list.length);
  a[1]+=Math.sign(a[1]-.53)*.054;
  return a;
}
// Faces des interfaces de maintenance, avec deux bandes libres de part et
// d'autre du repère. Elles prennent leur état sur l'appareil du rail.
function faceplate({box,cyl,group},key,d,x,y,z,width){
  const family=d.spec.family,u=width*.82;
  const panel=(dx,dy,w,h,c,depth=.009)=>box(x+dx,y+dy,z+.001+depth/2,w,h,depth,c);
  const lens=(dx,dy,r,c,start=.008)=>cyl([x+dx,y+dy,z+start],[x+dx,y+dy,z+start+.005],r,c,10);
  const grooves=(dy=.056)=>{for(let n=-1;n<=1;n++)panel(0,dy+.007*n,u*.76,.003,iron);};
  panel(0,.055,u,.033,'b3b0a7');
  panel(0,-.055,u,.033,'bbb9af');
  if(family==='breaker'||family==='switch'){
    panel(0,.054,u*.69,.027,ink,.012);grooves(-.055);
    group('ind'+key);panel(0,.062,u*.57,.013,family==='breaker'?iron:gold,.024);
    panel(0,.062,u*.49,.003,cream,.025);return;
  }
  if(family==='fuse'){
    panel(0,.055,u*.87,.027,iron,.012);
    panel(0,.055,u*.64,.016,cream,.015);
    for(const side of [-1,1])panel(side*u*.29,.055,u*.12,.02,steel,.016);
    panel(0,-.054,u*.62,.01,ink,.011);
    group('ind'+key);panel(0,.055,.013,.012,red,.018);return;
  }
  if(family==='contactor'){
    for(let n=-1;n<=1;n++)panel(n*u*.26,.055,u*.16,.018,ink,.012);
    panel(0,-.055,u*.59,.026,ink,.011);
    group('ind'+key);panel(0,-.055,u*.44,.012,'1cc896',.016);return;
  }
  if(family==='drive'||family==='supply'||family==='controller'||family==='robot'){
    panel(0,.055,u*.91,.027,ink,.014);
    for(let n=-1;n<=1;n++)lens(n*.016,-.055,.006,n===1?red:iron,.011);
    group('ind'+key);
    for(let n=-1;n<=1;n++)panel(n*u*.22,.055,u*.16,.009,'64e6bb',.019);
    return;
  }
  if(family==='motor'||family==='pump'||family==='heater'){
    grooves();
    for(let n=-1;n<=1;n++)panel(n*u*.21,-.055,.008,.016,'ad6c38',.012);
  }else if(family==='sensor'||family==='camera'){
    lens(0,.055,.015,ink,.009);lens(0,.055,.01,'20738a',.014);
    lens(-.004,.059,.003,cream,.019);
  }else{
    for(const side of [-1,1])lens(side*u*.24,.055,.011,iron,.009);
    panel(0,.055,.012,.014,gold,.013);
  }
  lens(-u*.32,-.055,.008,ink,.014);
  group('ind'+key);lens(-u*.32,-.055,.006,'71f8a5',.019);
}
function actuator(p,d){
  if(d.spec.family==='breaker')return !d.faults.includes('trip')&&!d.faults.includes('stuck');
  if(d.spec.family==='fuse')return d.faults.includes('blown');
  const on=d.spec.family==='cylinder'?!p.safe:poweredAt(p,d);
  return deviceStatus(d,on,p.running).active;
}
function controls(g,p,i){
  const {group,box,cyl}=g,x=center(i);
  group('front'+i);
  box(x,.53,.781,2.72,.714,.17,iron);
  box(x+.29,.53,.88,1.89,.63,.039,'c0c6be');
  box(x+.29,.53,.91,1.84,.076,.032,steel);
  box(x-.99,.55,.894,.611,.59,.133,ink);
  for(const [dy,c] of [[.722,'236d74'],[.36,steel]])box(x-.99,dy,.963,.544,.148,.023,c);
  cyl([x-1.11,.53,.975],[x-1.11,.53,1.014],.07,gold);
  cyl([x-.876,.53,.975],[x-.876,.53,1.025],.068,red);
  box(x,2.89,-.18,2.76,.46,.085,ink);box(x,2.65,-.18,2.76,.048,.095,gold);
  cyl([x+1.21,.86,.54],[x+1.21,1.75,.54],.024,iron,7);
  cyl([x+1.21,1.54,.54],[x+1.21,1.895,.54],.073,iron);
  for(const [j,color] of [green,gold,red].entries()){
    const y=1.54+j*.122;
    group('signal'+i+j);
    cyl([x+1.21,y+.009,.54],[x+1.21,y+.105,.54],.076,color);
  }
  group('guard'+i);
  box(x+.29,.525,1.005,1.9,.61,.038,'53646c');
  for(let n=0;n<5;n++)box(x-.4,.44+n*.04,1.03,.27,.018,.016,ink);
  box(x+1.06,.52,1.052,.07,.29,.066,cream);
  group('tray'+i);
  box(x+.29,.252,1.016,1.75,.024,.15,'697f8a');
  box(x+.29,.27,1.086,1.75,.033,.011,gold);
  group('lockout'+i);
  box(x-1.094,.343,1.05,.123,.14,.08,red);
  box(x-1.094,.352,1.094,.034,.039,.012,ink);
  for(const dx of [-.04,.04])cyl([x-1.094+dx,.41,1.053],[x-1.094+dx,.495,1.053],.011,steel,8);
  cyl([x-1.134,.495,1.053],[x-1.054,.495,1.053],.011,steel,8);
  for(const [k,d] of p.devices.entries()){
    const [u,v,w]=coord(i,k,p.devices.length);
    group('spare'+i+'-'+k);
    const size=Math.min(.09,1.45/p.devices.length);
    box(u,.309,1.018,size,.09,.056,cream);
    box(u,.315,1.048,size*.9,.035,.01,ink);
    box(u,.315,1.055,size*.57,.013,.008,gold);
    group('module'+i+'-'+k);
    const tint=({motor:'297c96',robot:'cf6631',heater:'ac4833',valve:'3378a0',cylinder:'277496',sensor:'328174',camera:'146366'})[d.spec.family]||'324453';
    const width=Math.min(.198,1.45/p.devices.length);
    box(u,v,w-.035,width,.256,.066,cream);
    box(u,v,w-.003,width*.96,.117,.016,tint);
    const list=pins(d);
    for(const [j] of list.entries()){
      const [a,b,c]=port(i,k,p.devices.length,j,list.length);
      cyl([a,b,c-.005],[a,b,c+.004],.008,ink,8);
    }
    faceplate(g,i+'-'+k,d,u,v,w,width);
    for(const [j] of list.entries()){
      const [a,b,c]=port(i,k,p.devices.length,j,list.length);
      const side=b>v?1:-1;
      const color=d.spec.family==='cylinder'?'298dbe':side>0?'af3932':'15558e';
      group('end'+i+'-'+k+'-'+j);
      cyl([a,b+side*.079,c-.004],[a,b+side*.14,c-.004],.005,color,6);
      group('wire'+i+'-'+k+'-'+j);
      cyl([a,b+side*.012,c-.004],[a,b+side*.079,c-.004],.005,color,6);
      group('sleeve'+i+'-'+k+'-'+j);
      cyl([a,b+side*.042,c],[a,b+side*.063,c],.0075,gold,7);
      group('screw'+i+'-'+k+'-'+j);
      cyl([a,b,c+.004],[a,b,c+.008],.006,'b0b3b0',6);
      box(a,b,c+.009,.011,.002,.001,ink);
    }
  }
}
export function processHall({s,inv},line){
  const r=recipeFor(s.canal.production),f=s.line.flows[r.id],theme=hallTheme(r.site);
  const portrait=globalThis.innerHeight>globalThis.innerWidth;
  const world={spawn:{x:portrait?-4.6:-1.6,y:1.62,z:6.25,yaw:portrait?.026:.14,pitch:-.048},bounds:[-9.63,9.63,1.13,8.85],targets:[],
    solids:[{id:'machines',box:[-7.63,7.63,0,2.53,-2,1.056]},{id:'locker',box:[-9.4,-7.72,0,2.1,.5,1.45]},
    {id:'jo',box:[-7.79,-7.27,0,1.73,2.1,2.62]}]};
  const aim=(id,label,p,rad=.32,range=2.45,solid='machines')=>{
    const t={id,label,p,r:rad,range,solid,process:true};world.targets.push(t);return t;
  };
  const signs=[sign('004',-8.12,1,1.417,.42,.23,gold,ink),sign('QUAI →',8.61,2.26,1.18,1.33,.27),
    sign('ENTRÉE',-6.9,.62,.94,.68,.194),sign('EXPÉDIER',6.9,.62,.94,.68,.194),
    sign(r.name.toUpperCase(),0,3.92,-2,5.5,.57,theme.base)];
  const targets=r.stages.map((spec,i)=>{
    const x=center(i);
    signs.push(sign('0'+(i+1)+'   /   '+spec.machine,x,2.89,-.131,2.65,.397,theme.base),
      sign('P'+(i+1)+' · '+spec.name,x-.99,.722,.98,.528,.128),
      sign('ARRÊT',x-.873,.36,.98,.227,.072,red),
      {...sign('P'+(i+1)+'    '+spec.machine,x+.29,.54,1.029,.96,.157),visibleGroup:'guard'+i});
    for(const [k,d] of f.stations[i].devices.entries()){
      const [u,v,w]=coord(i,k,spec.devices.length);
      signs.push({...sign(d.spec.ref,u,v,w+.008,Math.min(.178,1.36/spec.devices.length),.07,ink),visibleGroup:'module'+i+'-'+k});
    }
    aim('stopLine/'+i,'Arrêt d’urgence P'+(i+1),[x-.876,.53,1.029],.102);
    return aim('process/'+i,spec.name,[x+.26,.565,1.052],.67);
  });
  const borrow=aim('borrow004','Emprunter la trousse 004',[-8.12,1,1.43],.38,2.25,'locker');
  const give=aim('case004','Rendre la trousse 004',borrow.p,.38,2.25,'locker');
  aim('operatorLine','Parler à Jo',[-7.53,1.36,2.6],.42,2.55,'jo');
  aim('stockLine','Demander une livraison',[-6.9,.62,.96]);
  aim('shippingLine','Expédier le lot',[6.9,.62,.96]);
  aim('returnLine','Retour au quai',[8.61,1.56,1.221],.71);
  const hall={recipe:r,flow:f,world,signs,selection:null,
    get machines(){return line.machines;},
    update(){
      borrow.hidden=s.safety.loan;give.hidden=!borrow.hidden;
      for(const [i,t] of targets.entries())t.label='P'+(i+1)+' · '+r.stages[i].name+' · '+f.stations[i].reason;
    },
    tick(dt){tickFlow(f,dt,...logistics(line.machines));hall.update();},
    actors:()=>[{id:'jo',x:-7.53,y:0,z:2.36,yaw:1.02,gesture:'point',handTarget:[-7,1.24,2.23]}],
    assembly(g){
      building(g,theme);buildLine(g,r);buildActors(g,['jo']);
      f.stations.forEach((p,i)=>controls(g,p,i));
    },
    focus(portrait){
      if(hall.tracking)return hall.tracking;
      const o=hall.selection;
      if(!o)return;
      const {i,k}=o;
      const x=k==null?center(i):coord(i,k,f.stations[i].devices.length)[0];
      const eye={x,y:k==null?.76:.545,z:k==null?(portrait?3.9:2.12):(portrait?1.39:1.278)};
      return {...eye,...face(eye,[x,.535,.97])};
    },
    animate(parts){
      moveLine(parts,r,f);
      for(const [i,p] of f.stations.entries()){
        const state=!status(p).ok||p.stopped?2:p.running?0:1;
        for(let j=0;j<3;j++)parts['signal'+i+j].visible=j===state;
        const open=hall.selection?.i===i;
        parts['guard'+i].visible=!open;
        parts['tray'+i].visible=open;
        parts['lockout'+i].visible=p.locked;
        // Aucun appel de dessin des vis, bornes ou raccords derrière un capot fermé.
        if(!open&&!parts['module'+i+'-0'].visible)continue;
        for(const [k,d] of p.devices.entries()){
          const id=i+'-'+k;
          parts['module'+id].visible=open;
          parts['spare'+id].visible=open&&spareAt(f,i,k,inv).ready;
          const lever=['breaker','switch'].includes(d.spec.family);
          const active=open&&actuator(p,d);
          parts['ind'+id].visible=open&&(lever||active);
          if(open&&lever)parts['ind'+id].shift=[0,active?0:-.014,0];
          for(const [j,pin] of pins(d).entries()){
            const key=id+'-'+j;
            parts['end'+key].visible=open;
            parts['wire'+key].visible=open&&!!pin.wire&&!pin.cut;
            parts['sleeve'+key].visible=open&&!!pin.wire;
            parts['screw'+key].visible=open;
            if(open)parts['screw'+key].shift=pin.tight?[0,0,0]:[0,0,.009];
          }
        }
      }
    }};
  hall.update();return hall;
}
