// Une pièce appartient soit à une file, soit à une machine, soit au quai.
// Le convoyeur sortant fait partie du poste jusqu'à l'acquittement aval.
import {createDevice,deviceStatus,injectFault,energize,service,repairs,faultsFor,poweredAt,measure} from './hs-process-devices.js';
import {handleSpare,spareAt,fitSpare} from './hs-process-spares.js';
import {heldTool,kitItem} from './hs-toolkit.js';
import {displayReading} from './ac60-instruments.js';

export const vatDevice=p=>p.devices.findIndex(d=>d.spec.family!=='cylinder');
export const paired=id=>['sirop','grain','billes'].includes(id);
// Un bouchon par flacon, deux nappes par briquette et une longueur de film
// par pile. Sur PRODUCTIS, le bouchon voyage sur la palette dès le chargement.
const cap={station:1,key:'caps',quantity:1,label:'bouchons',empty:'Plus de bouchons'};
const packaging={
  sirop:cap,grain:cap,billes:{...cap,station:0},
  papier:{station:2,key:'film',quantity:2,label:'nappes de film',empty:'Plus de film'},
  bois:{station:2,key:'film',quantity:1,label:'longueurs de film',empty:'Plus de film'},
  savon:{station:3,key:'sleeves',quantity:1,label:'étuis',empty:'Plus d’étuis'}
};
// Compte les charges qui n’ont pas encore réservé leur emballage. Cette
// quantité permet aussi de reprendre les parties antérieures, en plein cycle.
function pending(f,station){
  let n=f.supply;
  for(let i=0;i<station;i++){
    const p=f.stations[i];
    n+=p.queue.length+Number(!!p.item);
  }
  return n+(station?f.stations[station].queue.length:0);
}
function consumables(f){
  const {station,key,quantity}=packaging[f.id];
  return f.packaging??={[key]:pending(f,station)*quantity};
}
export function packagingStock(f){
  const {key,label}=packaging[f.id];
  return consumables(f)[key]+' '+label+(paired(f.id)?' · '+f.cases+' boîtes':'');
}
export function starvePackaging(f){
  const {station,key,label}=packaging[f.id];
  consumables(f)[key]=0;
  return record(f,station,'Rupture · '+label+'. Les pièces déjà engagées terminent leur cycle.');
}
export function packagingShortage(f){
  const {station,key,quantity,empty}=packaging[f.id],p=f.stations[station];
  if(consumables(f)[key]<quantity&&(station?!p.item&&p.queue.length:f.supply))return empty;
  const last=f.stations[3];
  return paired(f.id)&&!last.item&&last.queue.length>=2&&!f.cases?'Plus de boîtes':'';
}
export function createFlow(recipe){
  const {key,quantity}=packaging[recipe.id];
  return {id:recipe.id,time:0,serial:0,supply:24,cases:12,feed:0,auto:true,dispatch:0,dock:[],
    packaging:{[key]:24*quantity},
    sent:0,rejected:0,delivered:[],scrap:[],history:[],repairs:0,
    stations:recipe.stages.map((spec,i)=>({
      queue:[],item:null,progress:0,incoming:0,moving:0,running:false,reject:false,clock:0,
      enabled:true,isolated:false,locked:false,safe:false,vat:0,armed:true,stopped:false,
      trial:null,completed:0,reason:'En attente',seconds:spec.seconds,
      devices:spec.devices.map((d,k)=>createDevice(d,recipe.id+'/'+i+'/'+k+'/0')),
      stock:spec.devices.map((d,k)=>[1,2].map(n=>recipe.id+'/'+i+'/'+k+'/'+n)),removed:[]
    }))};
}
const remember=(list,entry,n=64)=>{list.push(entry);if(list.length>n)list.splice(0,list.length-n);};
export function record(flow,i,text){
  remember(flow.history,{t:Math.floor(flow.time),i,text},120);
  return text;
}
export function status(p){
  let blocked=false,bad=false,ok=true,symptom='';
  for(const d of p.devices){
    const r=deviceStatus(d,!p.isolated,p.enabled&&p.armed&&!p.stopped);
    if(!r.ok)ok=false;
    if(r.blocked&&!blocked||!symptom&&!r.ok)symptom=r.symptom;
    blocked||=r.blocked;bad||=r.bad;
  }
  return {blocked,bad,ok,symptom};
}
export function startIncident(f,i,k,id,site){
  const p=f.stations[i],d=p?.devices[k];
  if(!d||p.isolated||p.locked||!faultsFor(d).some(v=>v.id===id)||!injectFault(d,id,site))return false;
  p.trial={result:'à traiter',since:f.time};
  const r=status(p);
  if(r.blocked)p.armed=p.enabled=p.running=false;
  p.reason=r.symptom||'Écart de production';
  record(f,i,p.reason);
  return true;
}
export function sendLot(f){
  if(!f.dock.length)return 'Quai vide.';
  const batch=f.dock.splice(0);
  for(const item of batch)remember(f.delivered,item);
  f.sent+=batch.length;f.dispatch=0;
  return record(f,3,'Départ du quai · '+batch.map(v=>'n° '+v.ids.join('/')).join(', '));
}
function issue(f){
  const id=++f.serial;
  f.supply--;
  return {id,ids:[id],bad:false,badAt:-1};
}
function begin(f,i,p){
  const group=i===3&&paired(f.id);
  if(!p.queue.length)return 'Attente amont';
  if(group&&p.queue.length<2)return 'Attente deuxième flacon';
  if(group&&f.cases===0)return 'Plus de boîtes';
  const need=packaging[f.id];
  if(i&&i===need.station){
    if(f.packaging[need.key]<need.quantity)return need.empty;
    f.packaging[need.key]-=need.quantity;
  }
  p.item=p.queue.shift();
  if(group){
    const extra=p.queue.shift();p.item.pair=[p.item.badAt,extra.badAt];p.item.ids.push(extra.id);f.cases--;
    if(extra.bad&&!p.item.bad){p.item.bad=true;p.item.badAt=extra.badAt;}
  }
  p.progress=p.moving=0;p.incoming=1;p.reject=false;
  if(p.trial?.result==='en essai'&&!p.trial.ids)p.trial.ids=[...p.item.ids];
  return '';
}
function finish(f,i,p){
  const item=p.item;
  if(p.reject){
    f.rejected+=item.ids.length;remember(f.scrap,item);
    record(f,i,'Rebut n° '+item.ids.join('/')+' · défaut au poste '+(item.badAt+1));
  }else if(i===3)f.dock.push(item);
  else f.stations[i+1].queue.push(item);
  p.completed++;
  for(const [k,q] of f.stations.entries()){
    const trial=q.trial;
    if(trial?.result!=='en essai'||!trial.ids?.some(id=>item.ids.includes(id)))continue;
    if(!p.reject&&i!==3)continue;
    const pass=!p.reject&&status(q).ok;
    trial.result=pass?'validé':p.reject?'rebut':'montage à vérifier';
    trial.proof=item.ids;trial.end=f.time;
    record(f,k,'Essai '+trial.result+' · lot '+item.ids.join('/')+(pass?' conforme au quai':''));
  }
  p.item=null;p.progress=p.moving=p.incoming=0;p.reject=false;
}
function step(f,p,i,delta,r){
  p.running=false;
  if(p.stopped)return 'Arrêt d’urgence';
  if(p.isolated)return p.locked?'Condamné':'Isolé';
  if(r.blocked){p.enabled=p.armed=false;return r.symptom||'Défaut';}
  if(!p.armed)return 'Réarmement requis';
  if(!p.enabled)return 'Arrêt local';
  if(!p.item){
    const wait=begin(f,i,p);
    if(wait)return wait;
  }
  const moving=()=>{p.clock+=delta;p.running=true;};
  if(p.incoming>0){
    moving();p.incoming=Math.max(0,p.incoming-delta/.4);return 'Entrée';
  }
  if(p.progress<1){
    moving();
    if(r.bad&&!p.item.bad){p.item.bad=true;p.item.badAt=i;}
    p.progress=Math.min(1,p.progress+delta/p.seconds);
    p.reject=p.item.bad&&(i===3||i===2&&['sirop','grain'].includes(f.id)&&r.ok);
    return 'En cycle';
  }
  const next=f.stations[i+1];
  if(!p.reject){
    if(next?.isolated||next?.stopped)return 'Aval indisponible';
    if(next?next.queue.length>=2:f.dock.length>=3)return next?'File pleine':'Quai plein';
  }
  moving();p.moving=Math.min(1,p.moving+delta/1.05);
  const label=p.reject?'Éjection':'Transfert';
  if(p.moving===1)finish(f,i,p);
  return label;
}
export function tickFlow(f,dt,feed=true,shipping=true){
  if(!Number.isFinite(dt)||dt<=0||dt>.5)return;
  const states=f.stations.map(status),need=packaging[f.id],store=consumables(f);
  // Même vitesse de convoyeur si une image arrive tard.
  while(dt>1e-8){
    const delta=Math.min(.05,dt);dt-=delta;f.time+=delta;
    const first=f.stations[0];
    const noCap=!need.station&&store[need.key]<need.quantity;
    if(feed&&f.supply&&!noCap&&!first.isolated&&!first.stopped&&first.queue.length<2){
      f.feed-=delta;
      if(f.feed<=0){
        if(!need.station)store[need.key]-=need.quantity;
        first.queue.push(issue(f));f.feed=1.6;
      }
    }
    if(f.dock.length&&shipping&&f.auto&&(f.dispatch+=delta)>=5)sendLot(f);
    for(let i=3;i>=0;i--){
      const p=f.stations[i];
      p.reason=step(f,p,i,delta,states[i]);
      if(i===0&&p.reason==='Attente amont')p.reason=!feed?'Logistique A arrêtée':!f.supply?'Stock vide':noCap?need.empty:'Alimentation';
    }
  }
}
export function supply(f){
  // Réassort demandé au quai. Les pièces retirées ne retournent jamais en stock.
  let replaced=0;
  for(const p of f.stations)for(const [k,stock] of p.stock.entries())if(!stock.length&&!p.reserved?.[k]){
    const id=p.devices[k].id,base=id.slice(0,id.lastIndexOf('/')+1),n=Number(id.slice(base.length));
    stock.push(base+(n+1),base+(n+2));replaced+=2;
  }
  if(replaced)record(f,0,'Magasin · '+replaced+' rechanges livrés.');
  const {station,key,quantity,label}=packaging[f.id],store=consumables(f);
  // Une rupture indépendante peut être corrigée même si le magasin est plein.
  const loads=f.supply>24?0:24,parts=[];
  const units=loads*quantity+Math.max(0,pending(f,station)*quantity-store[key]);
  const boxes=paired(f.id)?loads/2+Math.max(0,Math.ceil(pending(f,3)/2)-f.cases):0;
  if(loads){f.supply+=loads;parts.push(loads+' charges de matière');}
  if(units){store[key]+=units;parts.push(units+' '+label);}
  if(boxes){f.cases+=boxes;parts.push(boxes+' boîtes');}
  if(!parts.length)return replaced?'Rechanges livrés.':'Le magasin est plein.';
  return record(f,0,'Livraison · '+parts.join(' · '));
}
export const lockPlace=(f,i)=>'consignation/'+f.id+'/'+i;
export const secured=(f,i,h)=>f.stations[i].isolated&&f.stations[i].locked&&
  kitItem(h,'power')?.place===lockPlace(f,i)&&kitItem(h,'keys')?.place==='ceinture';
export function command(f,i,op,s,inv){
  const p=f.stations[i],h=s.safety;
  const note=text=>record(f,i,text);
  if(op==='stop'){
    p.enabled=p.running=false;
    return note('Arrêt local demandé.');
  }
  if(op==='estop'){
    p.stopped=!p.stopped;p.armed=p.running=p.enabled=false;
    return note(p.stopped?'Arrêt d’urgence enclenché.':'Déverrouillé. Réarme le poste.');
  }
  if(op==='isolate'){
    if(p.locked||p.safe)return note('Condamnation ou retenue en place.');
    if(p.enabled||p.running)return note('Arrête le poste avant de manœuvrer.');
    p.isolated=!p.isolated;p.vat=0;p.armed=false;
    if(!p.isolated){
      for(const d of p.devices){
        if(!poweredAt(p,d))continue;
        const r=energize(d);
        if(r.message)note(d.spec.ref+' · '+r.message);
      }
    }
    return note(p.isolated?'Séparation électrique. Pose le cadenas.':'Retour de tension · aucun départ automatique.');
  }
  if(op==='lock'){
    if(!p.isolated)return note('Sépare le poste en premier.');
    if(!h.loan)return note('Emprunte la trousse 004.');
    const lock=kitItem(h,'power'),keys=kitItem(h,'keys');
    if(p.locked){
      if(p.safe)return note('Libère d’abord la retenue.');
      if(!secured(f,i,h)||!inv.move(lock,'ceinture'))return note('Vérifie les clés et la place à la ceinture.');
      p.locked=false;p.vat=0;return note('Cadenas récupéré · remise sous tension possible.');
    }
    if(heldTool(h)!==lock)return note('Prends le cadenas électrique en main.');
    if(!keys||!['coffret','ceinture'].includes(keys.place)||keys.place==='coffret'&&!inv.caseReachable()||
       !inv.move(keys,'ceinture'))return note('Clés indisponibles ou ceinture pleine.');
    inv.move(lock,lockPlace(f,i));p.locked=true;p.vat=0;
    return note('Cadenas 004 posé, clés à la ceinture.');
  }
  if(op==='secure'){
    if(!secured(f,i,h))return note('Condamne le départ et garde les clés.');
    p.safe=!p.safe;p.vat=0;
    return note(p.safe?'Retenue, dissipation et contrôle simulés. Teste le VAT.':'Zone libérée. Reprends le cadenas.');
  }
  if(p.stopped||p.isolated||p.locked||p.safe)return note('Départ interdit · contrôle les protections.');
  if(op==='reset'){
    if(status(p).blocked)return note('Réarmement refusé · '+status(p).symptom);
    p.armed=true;return note('Réarmé · en attente du départ.');
  }
  if(op==='start'){
    if(!p.armed||status(p).blocked)return note('Réarme le poste après correction.');
    if(p.enabled)return 'Poste déjà en marche.';
    p.enabled=true;
    if(p.trial?.result==='en essai')return note('Reprise de l’essai en cours.');
    if(p.trial&&p.trial.result!=='validé'){
      p.trial={result:'en essai',since:f.time};
      return note('Essai lancé. Suis la prochaine pièce neuve jusqu’au quai.');
    }
    return note('Marche demandée.');
  }
  return 'Commande inconnue.';
}
export function testVat(f,i,h){
  const p=f.stations[i];
  if(heldTool(h)?.kind!=='vat'||!secured(f,i,h)||!p.safe)return 'Autotest seul · zone non sécurisée.';
  p.vat=p.vat===2?3:1;
  return record(f,i,p.vat===3?'Contrôle final du VAT réussi.':'VAT testé. Contrôle les deux bornes du départ.');
}
export function reading(f,i,k,a,b,h){
  const p=f.stations[i],d=p.devices[k],tool=heldTool(h)?.kind;
  const range=tool==='vat'?'VAT':h.range||'VAC';
  const live=['Ω','CONT'].includes(range)?!p.isolated:poweredAt(p,d);
  const r=tool==='meter'||tool==='vat'?measure(d,a,b,range,live,p.enabled&&p.armed&&!p.stopped):{status:'unsafe'};
  return {...r,device:d.id,range,red:a,black:b};
}
export function observe(f,i,k,h,r){
  const p=f.stations[i],d=p.devices[k],vat=r.range==='VAT';
  const fresh=reading(f,i,k,r.red,r.black,h);
  if(['device','range','status','value','zero','expected'].some(key=>fresh[key]!==r[key]))return 'Lecture périmée ou autre appareil.';
  const value=vat?(r.zero?'Aucun signal':r.status==='value'?'Tension détectée':'Indéterminé'):displayReading(r,r.range);
  if(vat&&k===vatDevice(p)&&heldTool(h)?.kind==='vat'&&p.vat===1&&p.safe&&secured(f,i,h)&&r.zero&&r.expected&&r.status==='value'){
    p.vat=2;
    return record(f,i,d.spec.ref+' · paire vérifiée. Refais l’autotest.');
  }
  return record(f,i,d.spec.ref+' · '+r.red+' / '+r.black+' · '+r.range+' · '+value);
}
export function intervene(f,i,k,h,tool,action,pin,wire,inv){
  const p=f.stations[i],d=p.devices[k];
  const note=msg=>record(f,i,d.spec.ref+' · '+msg);
  if(!secured(f,i,h)||!p.safe||p.vat!==3||p.running||p.enabled)return note('Geste bloqué · contrôle la consignation et le VAT.');
  if(action==='spare')return note(handleSpare(f,i,k,inv));
  const required=action==='turn'?'driver':['fit','park','cut'].includes(action)?'pliers':repairs(d).find(a=>a.id===action)?.tool;
  if(!tool||required!==tool||heldTool(h)?.kind!==tool)return note('Outil absent.');
  if(action==='replace'&&!spareAt(f,i,k,inv).ready)
    return note(!p.stock[k].length&&!p.reserved?.[k]?'Casier vide.':'Pose le rechange de ce repère sur son plateau.');
  const before=action==='replace'?structuredClone(d):null;
  const r=service(d,action,pin,wire);
  if(r.ok){
    if(before){fitSpare(f,i,k,inv,before);note(before.id+' → '+d.id);}
    p.armed=false;p.trial={result:'à essayer',since:f.time};f.repairs++;
  }
  return note(r.message);
}
