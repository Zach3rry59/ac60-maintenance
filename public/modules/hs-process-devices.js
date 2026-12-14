import {terminals,fitTerminal} from './ac60-fitting.js';
import {contactOhms,coilOhms,addLeads} from './ac60-passive-parts.js';
import {networkBuilder} from './ac60-network.js';
import {isOhms,ranges} from './ac60-instruments.js';

// Circuit équivalent du jeu. Le repère, le renvoi et la fonction appartiennent
// à la machine. Les valeurs d'essai et les bagues locales ne sont pas un
// relevé constructeur. Un vérin seul ne possède aucune borne électrique.
const fault=(id,label,symptom,repair='replace',bad=false)=>({id,label,symptom,repair,bad});
const quality=(...args)=>fault(...args,true);
const coil=[
  fault('coil','Bobine coupée','La commande ne produit aucun appel.'),
  fault('low','Spires en défaut','La bobine chauffe sans appel franc.'),
  fault('short','Bobine en court-circuit','La protection coupe la commande.')
];
const rotation=[
  fault('winding','Enroulement coupé','Le moteur ne prend pas sa vitesse.'),
  fault('low','Spires en défaut','Le moteur chauffe et la protection réagit.'),
  fault('short','Enroulement en court-circuit','Le départ déclenche.'),
  fault('bearing','Roulement grippé','Le rotor force sans prendre de vitesse.'),
  fault('jam','Arbre immobilisé','L’arbre reste immobile.','release'),
  fault('coupling','Accouplement desserré','Le moteur tourne à vide.','align')
];
const pole=[
  fault('contact','Pôle ouvert','La charge reste privée d’une phase.'),
  fault('resistive','Contact résistif','La tension chute en charge.'),
  fault('welded','Contact soudé','Le contrôle au repos interdit le départ.')
];
const pneumatic=[
  fault('leak','Fuite au raccord','Un souffle persiste au raccord.','seal'),
  fault('clog','Passage obstrué','Le débit reste insuffisant.','clean')
];
const electronics=[
  fault('output','Étage de sortie hors service','La sortie reste inactive malgré l’ordre.'),
  fault('trip','Défaut mémorisé','Le voyant de défaut reste allumé.','reset')
];
const models={
  motor:['U V W',[
    ...rotation,quality('slip','Transmission qui patine','L’entraînement prend du retard.','align')
  ]],
  pump:['U V W',[
    ...rotation,
    fault('leak','Fuite au raccord','Le débit baisse et du liquide suinte au raccord.','seal'),
    fault('clog','Conduite obstruée','Le débit reste insuffisant.','clean'),
    fault('prime','Prise d’air à l’aspiration','La pompe ne s’amorce plus.','seal'),
    fault('bypass','Clapet de dérivation coincé','Le fluide recircule sans débiter en sortie.','release'),
    quality('wear','Engrenages usés','Le volume délivré diminue.','replace')
  ]],
  valve:['A1 A2',[
    ...coil,...pneumatic,
    fault('stuck','Tiroir coincé','Le distributeur ne commute plus.','release'),
    fault('spring','Ressort de rappel cassé','Le distributeur ne revient pas au repos.')
  ]],
  vacuum:['A1 A2',[
    ...coil,...pneumatic,
    fault('cup','Lèvre de ventouse déchirée','Le vide ne tient pas.'),
    fault('stuck','Éjection bloquée','La ventouse retient la pièce.','release'),
    quality('skew','Ventouse décentrée','La dépose est décalée.','align')
  ]],
  cylinder:['A B',[
    ...pneumatic,
    fault('seal','Joint de piston usé','La tige ne tient pas sa position.'),
    fault('bent','Tige déformée','La tige coince à mi-course.'),
    fault('jam','Obstacle dans la course','La fin de course reste inaccessible.','release'),
    quality('stop','Butée décalée','La course finit trop tôt.','align')
  ]],
  heater:['L N',[
    fault('open','Résistance coupée','La température ne monte plus.'),
    fault('short','Élément en court-circuit','Le départ de chauffe déclenche.'),
    quality('weak','Élément dégradé','La chauffe reste insuffisante.','replace'),
    quality('deposit','Dépôt isolant','La chaleur se transmet mal au produit.','clean')
  ]],
  contactor:['A1 A2 1 3 5 2 4 6',[
    ...coil,...pole,
    fault('stuck','Armature bloquée','L’armature reste au repos malgré la commande.','release')
  ]],
  breaker:['1 3 5 2 4 6',[
    ...pole,
    fault('trip','Déclenchement','La manette reste en position déclenchée.','reset'),
    fault('stuck','Mécanisme coincé','La manette ne tient plus.')
  ]],
  fuse:['1 2',[
    fault('blown','Cartouche fondue','Le départ reste ouvert.'),
    fault('resistive','Mors oxydé','La tension chute sur le support.','clean')
  ]],
  switch:['13 14',[
    fault('open','Contact coupé','Aucune confirmation en position.'),
    fault('welded','Contact soudé','La confirmation persiste au repos.'),
    fault('stuck','Poussoir coincé','Le poussoir ne revient plus.','release'),
    fault('offset','Actionneur décalé','La cible passe sans actionner le contact.','align')
  ]],
  sensor:['+ − S',[
    fault('output','Sortie coupée','Le signal ne monte plus.'),
    fault('high','Sortie bloquée à un','Le signal reste présent à vide.'),
    fault('offset','Cible hors plage','La cible traverse le poste sans détection.','align'),
    quality('drift','Seuil décalé','Le contrôle intervient trop tard.','align')
  ]],
  camera:['+ − S',[
    ...electronics,
    fault('dark','Éclairage absent','L’image de contrôle est noire.'),
    fault('lens','Optique encrassée','La lecture échoue sur toutes les pièces.','clean'),
    quality('offset','Champ de contrôle décalé','Le contrôle laisse passer des écarts.','align')
  ]],
  robot:['+ − S',[
    ...electronics,
    fault('jam','Obstacle sur un axe','La trajectoire reste inachevée.','release'),
    fault('encoder','Retour codeur absent','Le robot ne retrouve pas sa position.'),
    quality('offset','Origine outil décalée','La pièce est déposée de travers.','align')
  ]],
  controller:['+ − S',[
    ...electronics,
    fault('high','Sortie bloquée active','La commande persiste au repos.'),
    quality('drift','Consigne décalée','La valeur régulée dérive.','align')
  ]],
  drive:['L1 L2 L3 U V W',[
    ...electronics,
    fault('phase','Perte de phase en sortie','La charge ne démarre pas.'),
    fault('heat','Ventilation obstruée','Le variateur se met en protection.','clean'),
    quality('speed','Consigne de vitesse déréglée','La vitesse ne suit plus la cadence.','align')
  ]],
  supply:['L N + −',[
    ...electronics,
    fault('drop','Tension de sortie trop faible','La commande décroche en charge.'),
    fault('heat','Ventilation obstruée','La sortie se coupe à chaud.','clean')
  ]]
};
const joins=[
  fault('cut','Conducteur coupé','Une liaison est interrompue.','cut'),
  fault('loose','Vis desserrée','Le contact à la borne est instable.','turn'),
  fault('parked','Fil débranché','Une borne est vide.','fit'),
  fault('swap','Fils permutés','Le câblage s’écarte du plan.','fit')
];
const tubes=[
  fault('cut','Flexible percé','Le flexible laisse fuir l’air.','cut'),
  fault('loose','Raccord desserré','Le raccord fuit.','turn'),
  fault('parked','Flexible débranché','Un orifice est libre.','fit'),
  fault('swap','Flexibles permutés','Le vérin part dans le mauvais sens.','fit')
];
const operations={
  replace:['Remplacer la pièce','pliers'],clean:['Nettoyer','pliers'],
  release:['Dégager la course','pliers'],seal:['Reprendre l’étanchéité','pliers'],
  align:['Ajuster le réglage','driver'],reset:['Réarmer','driver']
};
const byFamily=new Map();
for(const [family,[names,internal]] of Object.entries({
  ...models,dc:['+ −',models.motor[1]],single:['L N',models.motor[1]],
  monoBreaker:['1 3 2 4',models.breaker[1]],
  lineHeater:['L1 L2',models.heater[1]],lowHeater:['X1 X2',models.heater[1]],
  dcDrive:['X1 X2 + −',models.drive[1].filter(f=>f.id!=='phase')],
  monoDrive:['L N U V W',models.drive[1]]
})){
  const leads=names.split(' ').map((pin,i)=>({pin,id:(family==='cylinder'?'T':'F')+(i+1)}));
  const options=[...internal,...(family==='cylinder'?tubes:joins)].map(Object.freeze);
  const actions=[...new Set(internal.map(f=>f.repair))].map(id=>{
    const [label,tool]=operations[id];
    return Object.freeze({id,label,tool});
  });
  byFamily.set(family,{leads,internal,actions:Object.freeze(actions),options:Object.freeze(options)});
}
function model({spec}){
  const {family,motor,volts,inputVolts,outputDC}=spec;
  if(family==='motor'&&['dc','single'].includes(motor))return byFamily.get(motor);
  if(family==='breaker'&&volts===230)return byFamily.get('monoBreaker');
  if(family==='heater'&&volts===400)return byFamily.get('lineHeater');
  if(family==='heater'&&volts===12)return byFamily.get('lowHeater');
  if(family==='drive'&&outputDC)return byFamily.get('dcDrive');
  if(family==='drive'&&inputVolts===230)return byFamily.get('monoDrive');
  return byFamily.get(family);
}
const has=(d,id)=>d.faults.includes(id);
export const faultsFor=d=>model(d).options;
export const repairs=d=>model(d).actions;
export function createDevice(spec,id){
  const def=model({spec});
  if(!Object.hasOwn(models,spec.family)||!id)throw Error('Appareil de ligne inconnu · '+spec.ref);
  return {spec,id,...terminals(def.leads),cuts:{},faults:[]};
}
export function pins(d){
  const {leads}=model(d);
  return leads.map(({pin,id})=>{
    const wire=leads.find(l=>d.positions[l.id]===pin)?.id||'';
    return {id:pin,label:pin,wire,expected:id,tight:d.tight[pin],cut:!!d.cuts[wire]};
  });
}
// Le carnet et le contrôle de catalogue emploient les mêmes choix de raccord.
// L'identité de la bague reste celle du fil, même après une permutation.
export function faultSites(d,id){
  const {leads}=model(d);
  if(id==='swap')return leads.flatMap((a,i)=>leads.slice(i+1).map(b=>[a.id,b.id]));
  if(['loose','cut','parked'].includes(id))return leads.map(a=>[a.id]);
  return [[]];
}
export function injectFault(d,id,site){
  if(site&&!faultSites(d,id).some(list=>list.length===site.length&&list.every((v,n)=>v===site[n])))return false;
  const {leads,internal}=model(d);
  if(internal.some(f=>f.id===id)){
    if(has(d,id))return false;
    d.faults.push(id);return true;
  }
  const pos=d.positions;
  if(id==='swap'){
    const [one,two]=site?site.map(w=>leads.find(l=>l.id===w)):leads;
    if(pos[one.id]!==one.pin||pos[two.id]!==two.pin)return false;
    [pos[one.id],pos[two.id]]=[two.pin,one.pin];return true;
  }
  const end=leads.find(l=>(!site||l.id===site[0])&&pos[l.id]&&
    (id==='loose'?d.tight[pos[l.id]]:id==='cut'?!d.cuts[l.id]:id==='parked'));
  if(!end)return false;
  const pin=pos[end.id];
  if(id==='cut')d.cuts[end.id]=true;
  else if(id==='loose')d.tight[pin]=false;
  else {pos[end.id]='';d.tight[pin]=false;}
  return true;
}

// Isolation, ownership of the tool and the replacement stock are checked by
// the station before it delegates the gesture. Cuts follow the movable end.
export function service(d,action,pinId,wire){
  const done=message=>({ok:true,message}),deny=message=>({ok:false,message});
  const {leads,internal}=model(d);
  const op=repairs(d).find(a=>a.id===action);
  if(op){
    // Replacing an insert cannot mend a cable or tighten its terminal.
    const removed=internal.filter(f=>has(d,f.id)&&(action==='replace'||f.repair===action));
    if(!removed.length&&action!=='replace')return deny('Aucun changement après le geste.');
    d.faults=d.faults.filter(id=>!removed.some(f=>f.id===id));
    return done(action==='replace'?'Pièce remplacée. Vérifie le raccordement.':op.label+' · geste effectué.');
  }
  const p=pins(d).find(pin=>pin.id===pinId);
  if(!p)return deny('Raccord inconnu.');
  const air=d.spec.family==='cylinder';
  if(action==='cut'){
    if(!p.cut)return deny('Aucune rupture sur ce raccord.');
    delete d.cuts[p.wire];
    return done((air?'Flexible ':'Fil ')+p.wire+' réparé.');
  }
  if(action==='park'&&!p.wire)return deny('Raccord déjà libre.');
  if(action==='fit'){
    if(p.wire)return deny('Raccord occupé.');
    if(!Object.hasOwn(d.positions,wire)||d.positions[wire]!==''||p.tight)
      return deny(p.tight?'Desserre le raccord.':'Choisis une extrémité garée.');
    d.selectedLead=wire;
  }
  if(!['turn','park','fit'].includes(action))return deny('Geste inconnu.');
  const r=fitTerminal(d,d.spec.ref,leads,'terminal',pinId,action==='turn'?'driver':'pliers');
  if(air&&action!=='turn'&&r.ok)return done(action==='park'?'Flexible déposé.':'Flexible en place.');
  return {ok:r.ok,message:r.text};
}

const signalFamilies=['sensor','camera','robot','controller'];
const coils=['contactor','valve','vacuum'];
const rotating=['motor','pump'];
const poweredEnd=(d,wire)=>!!d.positions[wire]&&d.tight[d.positions[wire]]&&!d.cuts[wire];
const cableError=(d,l)=>!poweredEnd(d,l.id);
const swapped=(d,l)=>d.positions[l.id]!==l.pin;
const crossed=(d,a,b)=>d.positions['F'+a]===model(d).leads[b-1].pin&&d.positions['F'+b]===model(d).leads[a-1].pin;

// Survey is pure. An equipment report and meter observation never run a test.
function wiring(d){
  const family=d.spec.family,{leads}=model(d);
  const gaps=leads.filter(l=>cableError(d,l));
  const order=leads.filter(l=>d.positions[l.id]&&swapped(d,l));
  if(!gaps.length&&!order.length)return null;
  const air=family==='cylinder';
  const issue=gaps.map(({id})=>{
    const pin=d.positions[id];
    return id+' '+[!pin?'garé':!d.tight[pin]?pin+' desserré':'',
      d.cuts[id]?air?'percé':'coupé':''].filter(Boolean).join(', ');
  });
  let symptom=air?'Le raccord ne tient pas la pression.':'La liaison ne transmet plus l’ordre.';
  let blocked=!!gaps.length;
  if(order.length){
    issue.push(...order.map(l=>l.id+' sur '+d.positions[l.id]+' au lieu de '+l.pin));
    // A non-polar contact can still conduct when wired back to front.
    // A cyclic phase permutation keeps the motor's rotation unchanged.
    const phaseOrder=leads.map(l=>d.positions[l.id]).join('');
    const runs=['heater','switch','fuse','supply'].includes(family)&&order.every(l=>['F1','F2'].includes(l.id))||
      family==='motor'&&d.spec.motor==='single'||
      rotating.includes(family)&&['VWU','WUV'].includes(phaseOrder)||
      family==='drive'&&order.every(l=>leads.indexOf(l)<(leads.length===6?3:2));
    if(!blocked)symptom=runs?'Fonctionnement possible, raccordement hors plan.':
      air||rotating.includes(family)?'Sens de déplacement inversé.':'Raccordement incompatible.';
    blocked||=!runs;
  }
  return {blocked,symptom,detail:issue.join(' · ')};
}

export function deviceStatus(d,powered=true,command=true){
  const link=wiring(d);
  const faults=d.faults.map(id=>model(d).internal.find(f=>f.id===id)).filter(Boolean);
  const critical=faults.find(f=>!f.bad);
  const blocked=!!(link?.blocked||critical);
  const bad=!blocked&&faults.some(f=>f.bad);
  const ok=!link&&!faults.length;
  const symptom=link?.blocked?link.symptom:(critical||faults[0]||link)?.symptom||'';
  const detail=[link?.detail,...faults.map(f=>f.label)].filter(Boolean).join(' · ');
  return {ok,blocked,bad,symptom,detail,active:!!(powered&&command&&!blocked)};
}

// Disponibilité du départ dans le modèle de jeu. Un arrêt de commande
// coupe les sorties pilotées, sans couper les circuits permanents du poste.
// Un départ indisponible ne constitue jamais une preuve de consignation.
export function poweredAt(station,d){
  if(station.isolated||!station.devices.includes(d)||d.spec.family==='cylinder')return false;
  const running=station.enabled&&station.armed&&!station.stopped;
  let next=d.spec.upstream,steps=0;
  while(next){
    const upstream=station.devices.find(other=>other.spec.ref===next);
    if(!upstream||++steps>station.devices.length)return false;
    if(deviceStatus(upstream).blocked)return false;
    if(!running&&['contactor','drive','controller'].includes(upstream.spec.family))return false;
    next=upstream.spec.upstream;
  }
  return true;
}

// Damage appears on the actual attempt only. Reversing the supply on a
// non-protected teaching input destroys its output even after recabling.
export function energize(d){
  const family=d.spec.family;
  let message='';
  if(signalFamilies.includes(family)&&crossed(d,1,2)&&poweredEnd(d,'F1')&&poweredEnd(d,'F2')&&injectFault(d,'output'))
    message='Polarité inversée · étage de sortie endommagé.';
  return {ok:!deviceStatus(d).blocked,message};
}

// Distinguish each screw from its cable end. Assignment and contact come from
// the same jaws as service(). A disconnected lead does not break the winding.
function circuit(d,powered,command){
  const family=d.spec.family,{leads}=model(d);
  const net=networkBuilder([...leads.flatMap(l=>[l.pin,l.id]),'star','return']);
  const sources=new Map(),domains=new Map();
  const ac=(id,phase=0,voltage=230)=>{
    const angle=phase*Math.PI*2/3;
    sources.set(id,[voltage*Math.cos(angle),voltage*Math.sin(angle)]);
  };
  const dc=(id,level)=>sources.set(id,[level,0]);
  const feed=(plus,minus,on=powered)=>{dc(plus,on?24:0);dc(minus,0);};
  const phaseVoltage=v=>!v||v===400?230:v/Math.sqrt(3);
  const line=(first=1,on=powered,level=230)=>{
    for(let i=0;i<3;i++)ac('F'+(first+i),i,on?level:0);
  };
  const single=(on,level=230)=>{ac('F1',0,on?level:0);ac('F2',0,0);};
  const fault=(...ids)=>ids.find(id=>has(d,id));
  const contact=(a,b,closed)=>{
    const mode=fault('contact','welded','resistive');
    net.resistor(a,b,contactOhms(closed,mode==='contact'?'open':mode));
  };
  const dcPins=signalFamilies.includes(family)||family==='switch'||family==='motor'&&d.spec.motor==='dc'||
    family==='fuse'&&d.spec.dc;
  const dcCoil=coils.includes(family)&&d.spec.coil!=='AC';
  for(const {pin,id} of leads){
    const domain=dcPins||dcCoil&&['A1','A2'].includes(pin)||
      (family==='supply'||d.spec.outputDC)&&['+','−'].includes(pin)?'dc':'ac';
    domains.set(pin,domain);domains.set(id,domain);
    if(poweredEnd(d,id))net.join(id,d.positions[id]);
  }
  const supplied=(...ids)=>ids.every(i=>poweredEnd(d,'F'+i)&&!swapped(d,leads[i-1]));
  const enabled=powered&&!fault('trip','output','heat');
  if(family==='motor'&&leads.length===2){
    if(dcPins){dc('F1',powered&&command?(d.spec.volts||24):0);dc('F2',0);}
    else single(powered&&command);
    net.resistor(leads[0].pin,leads[1].pin,coilOhms(dcPins?8:32,has(d,'winding')?'open':fault('short','low')));
  }else if(rotating.includes(family)){
    line(1,powered&&command,phaseVoltage(d.spec.volts));
    net.resistor('U','star',coilOhms(16,has(d,'winding')?'open':fault('short','low')));
    net.resistor('V','star',16);net.resistor('W','star',16);
  }
  if(family==='heater'){
    if(d.spec.volts===400){ac('F1',0,powered&&command?230:0);ac('F2',1,powered&&command?230:0);}
    else single(powered&&command,d.spec.volts);
    net.resistor(leads[0].pin,leads[1].pin,has(d,'open')?Infinity:has(d,'short')?0:has(d,'weak')?120:48);
  }
  if(coils.includes(family)){
    if(dcCoil)feed('F1','F2',powered&&command);
    else {ac('F1',0,powered&&command?24:0);ac('F2',0,0);}
    net.resistor('A1','A2',coilOhms(240,has(d,'coil')?'open':fault('short','low')));
  }
  if(family==='contactor'||family==='breaker'){
    const breaker=family==='breaker';
    const closed=!fault('stuck','trip')&&(breaker||powered&&command&&supplied(1,2)&&!fault('coil','low','short'));
    const mono=breaker&&leads.length===4;
    if(mono)single(powered);
    else line(breaker?1:3,powered,phaseVoltage(d.spec.volts));
    contact('1','2',closed);
    for(const n of mono?['3']:['3','5'])net.resistor(n,String(+n+1),contactOhms(closed));
    if(powered&&mono)net.resistor('F3','F4',46,true);
    else if(powered){
      ac('return',0,0);
      for(const i of [4,5,6])net.resistor('F'+(breaker?i:i+2),'return',46,true);
    }
  }
  if(family==='switch'||family==='fuse'){
    const sw=family==='switch';
    const closed=sw?(command&&!fault('open','offset')||has(d,'stuck')):!has(d,'blown');
    if(dcPins)dc('F1',powered?d.spec.volts||24:0);
    else ac('F1',0,powered?d.spec.volts||230:0);
    contact(leads[0].pin,leads[1].pin,closed);
    if(powered){
      dc('return',0);
      net.resistor('F2','return',sw?4700:46,true);
    }
  }
  if(signalFamilies.includes(family)){
    feed('F1','F2');
    net.resistor('+','−',4700,true);
    const valid=enabled&&supplied(1,2);
    const fail=family==='sensor'?has(d,'offset'):!!fault('dark','lens','jam','encoder');
    const on=valid&&(has(d,'high')||command&&!fail);
    if(on)net.join('+','S');
    else if(powered)net.resistor('S','−',4700,true);
  }
  if(family==='drive'||family==='supply'){
    const drive=family==='drive';
    const tri=drive&&leads.length===6;
    if(tri)line();else single(powered,d.spec.inputVolts);
    const input=tri?[1,2,3]:[1,2];
    const valid=enabled&&input.every(i=>poweredEnd(d,'F'+i)&&
      input.some(j=>d.positions['F'+i]===leads[j-1].pin));
    if(drive&&d.spec.outputDC){
      dc('+',valid&&command?d.spec.outputDC:0);dc('−',0);
    }else if(drive){
      const level=phaseVoltage(d.spec.outputVolts);
      ['U','V','W'].forEach((pin,i)=>ac(pin,i,valid&&command&&!(i===0&&has(d,'phase'))?level:0));
    }else{
      dc('+',valid?(has(d,'drop')?12:24):0);dc('−',0);
    }
  }
  return {...net.finish(),sources,domains};
}

function voltage(n,a,b,domain,mode){
  const x=n.root(a),y=n.root(b);
  const potentials=new Map();
  for(const root of [x,y]){
    if(potentials.has(root))continue;
    const island=n.component(root);
    const real=new Map(),imag=new Map();
    for(const [id,[re,im]] of n.sources){
      const k=n.root(id);
      if(!island.includes(k))continue;
      if(n.domains.has(id)&&n.domains.get(id)!==domain)return null;
      if(real.has(k)&&(real.get(k)!==re||imag.get(k)!==im))return null;
      real.set(k,re);imag.set(k,im);
    }
    if(!real.size)return null;
    const u=n.solve(island,real),v=n.solve(island,imag);
    for(const k of island)potentials.set(k,[u.get(k),v.get(k)]);
  }
  const left=potentials.get(x),right=potentials.get(y);
  const re=left[0]-right[0],im=left[1]-right[1];
  if(mode==='VAC'&&domain==='dc'||mode==='VDC'&&domain==='ac')return 0;
  const value=domain==='ac'||mode==='VAT'?Math.hypot(re,im):re;
  return Math.abs(value-230*Math.sqrt(3))<.001?400:Math.round(value*10)/10;
}

export function measure(d,red,black,mode,powered=true,command=true,leadOhms=.2){
  const {leads}=model(d),ohms=isOhms(mode),tester=mode==='VAT';
  const a=leads.findIndex(l=>l.pin===red),b=leads.findIndex(l=>l.pin===black);
  const result=(status,value=null)=>({
    red,black,component:d.spec.ref,range:mode,unit:ohms?'Ω':'V',status,value,
    expected:a>=0&&b>=0&&a+b===1,zero:!ohms&&value===0,
    ok:tester?status==='value'&&value===0:status==='value'||status==='open'
  });
  // F1…Fn name the far ends of the conductors, independently of the
  // screws they reach. Only passive, isolated tests can use these points.
  if((a<0&&!leads.some(l=>l.id===red))||(b<0&&!leads.some(l=>l.id===black))||
    red===black||!tester&&!ranges.includes(mode))return result('incomplete');
  const family=d.spec.family,wire=a<0||b<0;
  if(family==='cylinder'||wire&&!ohms)return result('unavailable');
  if(ohms&&powered)return result('live');
  const n=circuit(d,powered,command);
  const domain=n.domains.get(red);
  if(!wire&&domain!==n.domains.get(black))return result('mixed');
  if(ohms){
    if(!wire&&(signalFamilies.includes(family)||['drive','supply'].includes(family)))return result('electronic');
    const value=n.ohms(n.root(red),n.root(black));
    if(Number.isNaN(value))return result('electronic');
    return Number.isFinite(value)?result('value',addLeads(value,leadOhms)):result('open');
  }
  const value=powered?voltage(n,red,black,domain,mode):0;
  return Number.isFinite(value)?result('value',value):result('floating');
}
