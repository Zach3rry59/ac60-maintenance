import {pairIds,kmPins,kmNode,contacts,stock,wireNets} from "./ac60-contactors.js";
import {leads,q2Nodes,poles,otherEnd,suppliesU1} from './ac60-q2.js';
// AC60 / KE50. Test points follow the original 1200 × 849 folios.
// The AC sources and isolated 24 V control source are ideal. Resistances
// are teaching values. The ohmmeter uses a low test voltage for the coils.
const points=[], faults=[];
function point(id,label,page,x,y,net=id,domain='dc',upstream=false) {
  points.push({id,label,page,x,y,net,domain,upstream});
}
function fault(id,family,action,page,label,symptom,explanation) {
  faults.push({id,family,action,page,label,symptom,explanation});
}
const lifts=[
  {key:'U',act:'up',x:197.5,out:'Q0.2.8',limit:'S9',input:34,output:33,wire:1002,lock:'KM4',coil:'KM3'},
  {key:'D',act:'down',x:295,out:'Q0.2.9',limit:'S11',input:41,output:42,wire:1005,lock:'KM3',coil:'KM4'}
];
point('P24','113 · alimentation des sorties',11,136.5,125.5);
point('M0','112 · commun 0 V',11,112,649.5);
for (const b of lifts) {
  const add=(suffix,label,y)=>point(b.key+'_'+suffix,label,11,b.x,y);
  add('OUT',b.out+' · sortie',256);
  add('LIMIT_IN','X2:'+b.input+' · amont '+b.limit,320.5);
  add('LIMIT_OUT','X2:'+b.output+' · aval '+b.limit,442);
  add('LOCK_IN',b.lock+' · borne 21',488);
  add('A1',b.coil+' · A1',546); add('A2',b.coil+' · A2',582);
  const symptom=b.act==='up'?'Le plateau reste en bas pendant la demande de montée.':'Le plateau reste en haut pendant la demande de descente.';
  const addFault=(kind,label,reason)=>fault(b.act+'-'+kind,'lift',b.act,11,label,symptom,reason);
  addFault('supply-wire','Conducteur '+(b.act==='up'?'1001':'1004')+' interrompu','La sortie automate et le commun du fin de course sont séparés.');
  addFault('interlock','Contact auxiliaire '+b.lock+' 21–22 ouvert','Le contact de verrouillage du sens opposé reste ouvert au repos.');
  addFault('limit',b.limit+' · contact 21–22 bloqué ouvert',
    'Le pôle 21–22 de '+b.limit+' est ouvert même hors de sa butée. En position libre, sa continuité entre X2:'+b.input+' et X2:'+b.output+' donne OL.');
  addFault('wire','Fil '+b.wire+' coupé · X2:'+b.output+' à '+b.lock+':21',
    'La liaison '+b.wire+' est interrompue entre X2:'+b.output+' et '+b.lock+':21. Hors tension, sa continuité donne OL.');
  addFault('coil',b.coil+' · enroulement de la bobine coupé',
    'Hors tension, la mesure A1–A2 de '+b.coil+' donne OL. Une bobine saine de cette maquette mesure 240 Ω.');
}

const phases=['N','L1','L2','L3'];
const phaseX=[70,97.7,125.3,153];
phases.forEach((phase,i)=>{
  point('SRC_'+phase,'Réseau · '+phase+' (amont Q1)',2,phaseX[i],90,'SRC_'+phase,'ac',true);
  point('Q1_'+phase,'Q1 · '+phase+' en aval',2,phaseX[i],170,'Q1_'+phase,'ac');
  point('KM1_'+phase,'XR0 · '+phase+' en aval de KM1',2,phaseX[i],455,'KM1_'+phase,'ac');
});
point('Q2_IN','Q2 · entrée du fusible 3–4',2,554.5,283,'Q2_IN','ac');
point('Q2_OUT','Q2 · sortie du fusible 3–4',2,554.5,329,'Q2_OUT','ac');
point('U1_AC2','U1 · deuxième borne 400 V',2,526.8,372,'U1_AC2','ac');
point('Q2_P1','Q2 · borne 1',2,526.8,283,'Q2_P1','ac');
point('Q2_P2','Q2 · borne 2',2,526.8,329,'Q2_P2','ac');
point('U1_AC1','U1 · entrée droite',2,554.5,372,'U1_AC1','ac');
point('DC_PLUS','XR2 · 111 (+24 V)',2,554.5,482);
point('DC_ZERO','XR2 · 112 (0 V)',2,526.8,482,'M0');
point('Q4_IN','Q4 · entrée du fusible 3–4',3,139.2,153,'Q4_IN','ac');
point('Q4_OUT','Q4 · sortie du fusible 3–4',3,139.2,199,'Q4_OUT','ac');
point('DRIVE_N','U3 · borne N',3,111.5,346,'DRIVE_N','ac');
point('DRIVE_L','U3 · borne L1',3,139.2,346,'DRIVE_L','ac');
const motorX=[859,886.7,914.4];
['U','V','W'].forEach((phase,i)=>{
  point('M3_'+phase,'X1:'+(4+i)+' · moteur M3 '+phase,3,motorX[i],491,'M3_'+phase,'ac');
  point('X1_'+(4+i),'X1:'+(4+i)+' · M3/'+phase,12,[233,260,288][i],286,'M3_'+phase,'ac');
});
point('LI_COM','U3 · COM des entrées logiques',3,374.5,346,'M0');
point('LI1','U3 · LI1 (amenée)',3,416.1,346);
point('LI2','U3 · LI2 (évacuation)',3,443.8,346);
point('OUT_BUS','113 · commun des sorties',10,185.5,137.5,'P24');
point('OUT_ZERO','X2:63 · commun 112',10,161,381,'M0');
point('FEED_OUT','Q0.2.6 · départ du fil 908',10,843.5,268);
point('EJECT_OUT','Q0.2.7 · départ du fil 909',10,941.5,268);
const valves=[{key:'YV0',act:'extend',x:258.5,terminal:64},{key:'YV1',act:'retract',x:356.5,terminal:65}];
for (const [i,v] of valves.entries()) {
  point(v.key+'_OUT','Q0.2.'+i+' · sortie',10,v.x,268,v.key+'_A');
  point(v.key+'_X','X2:'+v.terminal+' · fil '+(901+i),10,v.x,381,v.key+'_A');
  point(v.key+'_A',v.key+' · alimentation bobine',10,v.x,592);
  point(v.key+'_B',v.key+' · retour bobine',10,v.x,649.5,'M0');
  fault(v.act+'-coil','dogs',v.act,10,v.key+' · bobine coupée','Les taquets ne terminent pas la manœuvre demandée.',
    v.key+' présente un circuit ouvert entre son alimentation et son retour. Une bobine saine du distributeur est modélisée à 120 Ω.');
}
for (const [act,wire,input] of [['feed','908','LI1'],['eject','909','LI2']]) {
  fault(act+'-wire','conveyor',act,10,'Fil '+wire+' coupé · commande '+input+' du variateur','Le convoyeur reste immobile dans le sens demandé.',
    'La continuité du fil '+wire+' est interrompue entre la sortie automate et '+input+' du variateur U3. Les extrémités figurent sur deux folios.');
}
point('SAFE_PLUS','KA1 · alimentation A1+',4,111.5,512,'DC_PLUS');
point('SAFE_0','KA1 · alimentation A2−',4,111.5,620,'M0');
point('S4_IN','S4 · 21, premier canal',4,277.6,80);
point('S4_OUT','S4 · 22, premier canal',4,277.6,115);
point('S6_IN','S6 · 21, premier canal',4,277.6,227,'S4_OUT');
point('S6_OUT','S6 · 22, premier canal',4,277.6,269);
point('KA1_IN1','KA1 · entrée IN1',4,277.6,512);
point('KA1_14','KA1 · sortie 14, fil 113',4,748.2,619,'P24');
point('KM1_A1','KM1 · A1, fil 313',4,803.6,670);
point('KM1_A2','KM1 · A2, commun 112',4,803.6,708,'M0');
for (const elem of ['S4','S6','S7']) {
  fault(elem.toLowerCase()+'-contact','safety','reset',4,elem+' · premier contact 21–22 ouvert',
    'La puissance des actionneurs ne revient pas au réarmement.',
    'Même avec les arrêts d’urgence relâchés, le premier pôle 21–22 de '+elem+' reste ouvert. Hors tension, le test de continuité du contact donne OL.');
}
fault('q4-fuse','power','feed',3,'Q4 · fusible 3–4 ouvert','Le convoyeur reste immobile pendant la commande.',
  'Le fusible 3–4 de Q4 interrompt l’alimentation secteur de U3. Hors tension, ses deux bornes donnent OL.');
fault('q2-fuse','power','reset',2,'Q2 · fusible 3–4 ouvert','L’installation ne répond pas à la remise en service.',
  'Le fusible 3–4 de Q2 interrompt une phase du primaire de U1. La tension entre les sorties 111 et 112 disparaît.');

// Inputs and terminal-strip aliases share the very same electrical node
// as their source. A pair of probes may therefore span two PDF sheets.
point('IN5_PLUS','111 · rail des capteurs',6,100,157,'DC_PLUS');
point('IN5_ZERO','112 · commun des entrées',6,132,136,'M0');
const sensors=['B1','B2','B3','B4','B5','B6','S9','S10','S11','KM1_FB'];
[186.5,272.4,358.3,444.3].forEach((x,i)=>point(sensors[i],sensors[i]+' · sortie du capteur',6,x,359));
point('IN6_PLUS','111 · rail des capteurs',7,124,149,'DC_PLUS');
point('IN6_ZERO','112 · commun des entrées',7,161,174,'M0');
point('B5','B5 · signal présence sous élévateur',7,258,397);
point('B6','B6 · signal présence en sortie',7,356,447);
[551,648.7,746.2].forEach((x,i)=>point(sensors[i+6],sensors[i+6]+' · contact retour 14',7,x,395));
point('KM1_FB','KM1 · retour du contact 53–54',8,478,333);
point('S8_AIR','S8 II/14 · 701 · I0.1.16',8,283,333);
point('S8_HYD','S8 I/14 · 702 · I0.1.17',8,380.5,333);
point('IN7_ZERO','112 · commun des entrées',8,185,149,'M0');
const terminals=[
  [13,17,589,'DC_PLUS'],[13,18,616,'B1'],[13,20,671,'B2'],[13,22,725,'B3'],[13,24,780,'B4'],
  [13,33,1026,'U_LIMIT_OUT'],[13,34,1054,'U_LIMIT_IN'],[13,35,1081,'DC_PLUS'],[13,36,1108,'S9'],
  [14,38,151,'S10'],[14,40,206,'S11'],[14,41,233,'D_LIMIT_IN'],[14,42,260,'D_LIMIT_OUT'],
  [14,43,288,'DC_PLUS'],[14,44,315,'M0'],[14,45,342,'B5'],[14,48,424,'B6'],
  [14,53,561,'KM1_A1'],[14,54,589,'M0'],[14,63,835,'M0'],[14,64,862,'YV0_A'],[14,65,889,'YV1_A']
];
for (const [page,num,x,net] of terminals) point('X2_'+num,'X2:'+num,page,x,286,net);
for(const id of pairIds)for(const pin of kmPins){
  const power=/^[1-6]$/.test(pin);
  const x=power?(id==='KM3'?859:997)+Math.floor((Number(pin)-1)/2)*27.7:(pin==='21'||pin==='22'?id==='KM3':id==='KM4')?295:197.5;
  const y=power?(Number(pin)%2?371:408):({21:490,22:515,A1:546,A2:582})[pin];
  point(kmNode(id,pin),id+' · '+pin,power?3:11,x,y,kmNode(id,pin),power?'ac':'dc');
}
const byId=new Map(faults.map(f=>[f.id,f]));
const pins=new Map(points.map(p=>[p.id,p]));
function ids(s) { return s.faultIds ?? (s.faultId ? [s.faultId] : []); }
function hasFault(s,id) { return ids(s).includes(id); }
// The same physical ends drive diagnostics, meter readings and motion.
// Existing wire faults can originate from a scenario or from either end.
const intact=(s,...ends)=>!ends.some(key=>s.service?.[key]?.cut||s.service?.[key]?.loose);
const wireEnds={
  'feed-wire':['U3:LI1','MOD3:Q0.2.6'],'eject-wire':['U3:LI2','MOD3:Q0.2.7'],
  'up-supply-wire':['MOD3:Q0.2.8','X2:34'],'down-supply-wire':['MOD3:Q0.2.9','X2:41'],
  'up-wire':['X2:33'],'down-wire':['X2:42']
};
const serviceFaults=s=>Object.keys(wireEnds).filter(id=>!intact(s,...wireEnds[id]));
const safetyEnds=['KA1:A1+','KA1:A2−','KA1:23','KA1:24','KA1:T1','KA1:T2','KA1:T3','KA1:IN1','KA1:IN2','KA1:IN3',
  'KA1:T4','KA1:IN F/S','KM1:A1','KM1:A2','KM1:61','KM1:62','Q5:13','Q5:14','Q6:13','Q6:14',
  ...Array.from({length:16},(_,i)=>'X2:'+(i+1))];
// Folio 1/13. The plug feeds Q1, which switches N and the three lines.
// Standalone KE50 exercises have only the original power switch.
const sourcePresent=s=>s.supplyConnected!==false;
const fed=s=>!!s.power&&sourcePresent(s)&&s.q1Closed!==false;
const inlet=i=>'Q1:'+(i?'L'+i:'N amont');
const outlet=i=>'Q1:'+(i?'T'+i:'N aval');
const poleIntact=(s,i)=>intact(s,inlet(i),outlet(i));
const lineIntact=(s,i)=>poleIntact(s,i)&&intact(s,'KM1:'+(2*i+1),'KM1:'+(2*i+2),'XR0:'+phases[i]);
const liftIntact=(s,i)=>lineIntact(s,i)&&intact(s,'Q6:'+(2*i-1),'Q6:'+(2*i));
const valveIntact=(s,act)=>intact(s,'X2:63','X2:53','X2:54','MOD3:COM',...(act==='extend'?
  ['X2:64','MOD3:Y0','MOD3:Q0.2.0']:['X2:65','MOD3:Y1','MOD3:Q0.2.1']));
const sensorEnds=[[17,18],[19,20],[21,22],[23,24],[43,44,45],[46,47,48],[35,36],[37,38],[39,40],[]]
  .map((pins,i)=>[...pins.map(n=>'X2:'+n),'MOD1:I0.1.'+[0,1,2,3,8,9,11,12,13,18][i]]);
sensorEnds[9].push('KM1:53','KM1:54');
const controlPowered=s=>fed(s) && poleIntact(s,1) && poleIntact(s,2) && intact(s,'U1:~ gauche','U1:~ droite','U1:+','U1:−','XR2:111','XR2:112') && (s.q2?suppliesU1(s.q2):!hasFault(s,'q2-fuse'));
const safetyHealthy=s=>!s.estop && intact(s,...safetyEnds) && !s.openGuards?.length && !hasFault(s,'s4-contact') && !hasFault(s,'s6-contact') && !hasFault(s,'s7-contact');
const busLive=s=>controlPowered(s) && safetyHealthy(s) && !!s.armed;
const drivePowered=s=>busLive(s) && !hasFault(s,'q4-fuse') && lineIntact(s,0) && lineIntact(s,2)
  && intact(s,'Q4:1','Q4:2','Q4:3','Q4:4','U3:L1','U3:N');
function limitClosed(s,act) {
  return !hasFault(s,act+'-limit') && (act==='up' ? s.height<.999 : s.height>.001);
}
function responds(s,act) {
  if (!busLive(s)||!intact(s,'KA1:13','KA1:14','U2:+','U2:0 V')) return false;
  if (act==='feed' || act==='eject') return drivePowered(s) && !hasFault(s,act+'-wire')
    && intact(s,'U3:U','U3:V','U3:W','U3:COM','U3:AI1','U3:+5V','U3:COM analogique','R1:BN','R1:YE','R1:curseur');
  if (act==='extend' || act==='retract') return valveIntact(s,act) && !hasFault(s,act+'-coil');
  if (act==='up' || act==='down') return [1,2,3].every(i=>liftIntact(s,i)&&intact(s,'X1:'+(i+3))) && limitClosed(s,act) && s.lift!==(act==='up'?'down':'up')
    && !hasFault(s,act+'-coil') && !hasFault(s,act+'-wire') && !hasFault(s,act+'-supply-wire') && !hasFault(s,act+'-interlock');
  return false;
}
const nodes=[...new Set(points.map(p=>p.net))];
nodes.push('M3_STAR',...Object.values(wireNets));
function build(s) {
  const group=new Map(nodes.map(n=>[n,n])), resistors=[];
  const root=id=>{while(group.get(id)!==id) id=group.get(id); return id;};
  const join=(a,b)=>{group.set(root(a),root(b));};
  const resistor=(a,b,r)=>{resistors.push([a,b,r]);};
  const on=controlPowered(s), bus=busLive(s);
  const wanted=new Set([s.commandedLift,s.commandedConveyor,s.commandedDogs,s.blockedCommand,s.lift,s.conveyor,s.dogs]);
  // Unplugging removes the source, not the mechanical continuity of Q1.
  const closed=fed(s)||(!sourcePresent(s)&&s.q1Closed);
  for (const [i,ph] of phases.entries()) {
    if(closed&&poleIntact(s,i)) join('SRC_'+ph,'Q1_'+ph);
    if(bus&&lineIntact(s,i)) join('Q1_'+ph,'KM1_'+ph);
  }
  if(s.q2){
    for(const lead of leads){
      if(!intact(s,lead.remote))continue;
      const pin=s.q2.positions[lead.id];if(pin&&s.q2.tight[pin])join(lead.node,q2Nodes[pin]);
    }
    for(const [a,b] of poles)if(otherEnd(s.q2,a)===b)join(q2Nodes[a],q2Nodes[b]);
  }else{
    join('Q1_L1','Q2_IN');join('Q1_L2','Q2_P1');join('Q2_P1','Q2_P2');
    if(intact(s,'U1:~ gauche'))join('Q2_P2','U1_AC2');
    if(intact(s,'U1:~ droite'))join('Q2_OUT','U1_AC1');
    if(!hasFault(s,'q2-fuse'))join('Q2_IN','Q2_OUT');
  }
  if(s.reverser){
    const pair=s.reverser;
    if(!pair.tripped&&!pair.open)for(let i=1;i<=3;i++)if(liftIntact(s,i))join('PH'+i,'KM1_L'+i);
    contacts(pair,pair.active,join,ids(s));
    for(const id of pairIds){const p=pair[id];if(p.mounted&&!p.damaged)resistor(kmNode(id,'A1'),kmNode(id,'A2'),stock[p.ref].ohms);}
  }else{
    for(const [j,id] of pairIds.entries()){
      const leg=j?'D':'U',other=j?'U':'D';
      join(kmNode(id,'A1'),leg+'_A1');join(kmNode(id,'A2'),leg+'_A2');
      join(kmNode(id,'21'),other+'_LOCK_IN');join(kmNode(id,'22'),other+'_A1');
      for(let i=0;i<3;i++){join(kmNode(id,String(2*i+1)),'KM1_L'+(i+1));join(kmNode(id,String(2*i+2)),'M3_'+['U','V','W'][j?2-i:i]);}
    }
  }
  // A broken lead outside Q4 must not masquerade as an open cartridge.
  if(intact(s,'Q4:3'))join('KM1_L2','Q4_IN');
  if(!hasFault(s,'q4-fuse'))join('Q4_IN','Q4_OUT');
  if(intact(s,'Q4:4','U3:L1'))join('Q4_OUT','DRIVE_L');
  if(intact(s,'Q4:1','Q4:2','U3:N'))join('KM1_N','DRIVE_N');
  // Equivalent AC input impedances establish the line-side potential on
  // either side of an open fuse; they do not simulate electronic converters.
  resistor('U1_AC1','U1_AC2',4800);
  resistor('DRIVE_L','DRIVE_N',2300);
  ['U','V','W'].forEach((p,i)=>{
    if(intact(s,'X1:'+(i+4)))resistor('M3_'+p,'M3_STAR',12);
    if(!s.reverser && s.lift && bus) join('M3_'+p,'KM1_L'+((s.lift==='up'?i:2-i)+1));
  });
  if(bus) {
    if(intact(s,'KA1:13','KA1:14'))join('DC_PLUS','P24');
    join('DC_PLUS','KM1_A1');
  }
  resistor('KM1_A1','M0',240); resistor('KM1_A1','M0',120); // KM1 and YV10
  // First monitored channel (sheet 3/13). The two doors are in series before
  // S4. The left emergency stop S7 is downstream of S6.
  if (!s.estop && intact(s,'X2:5','X2:9') && !hasFault(s,'s4-contact')) join('S4_IN','S4_OUT');
  if (!s.openGuards?.includes('S6') && intact(s,'X2:10') && !hasFault(s,'s6-contact')) join('S4_OUT','S6_OUT');
  if (!s.openGuards?.includes('S7') && intact(s,'X2:13','X2:14','KA1:IN1') && !hasFault(s,'s7-contact')) join('S6_OUT','KA1_IN1');
  resistor('KA1_IN1','M0',4700);
  for (const b of lifts) {
    const n=k=>b.key+'_'+k;
    if (on && wanted.has(b.act)) join('P24',n('OUT'));
    if(!hasFault(s,b.act+'-supply-wire')) join(n('OUT'),n('LIMIT_IN'));
    if (limitClosed(s,b.act)) join(n('LIMIT_IN'),n('LIMIT_OUT'));
    if (!s.reverser&&!hasFault(s,b.act+'-wire')) join(n('LIMIT_OUT'),n('LOCK_IN'));
    if(s.reverser){
      join(n('LOCK_IN'),kmNode(b.lock,'21'));join(n('A1'),kmNode(b.coil,'A1'));join(n('A2'),kmNode(b.coil,'A2'));continue;
    }
    if (!hasFault(s,b.act+'-interlock') && s.lift !== (b.act==='up'?'down':'up')) join(n('LOCK_IN'),n('A1'));
    if (!hasFault(s,b.act+'-coil')) resistor(n('A1'),n('A2'),240);
    join(n('A2'),'M0');
  }
  for (const [a,out,li] of [['feed','FEED_OUT','LI1'],['eject','EJECT_OUT','LI2']]) {
    if(on && wanted.has(a)) join('P24',out);
    if(!hasFault(s,a+'-wire')) join(out,li);
    resistor(li,'M0',4700);
  }
  // Incorrect workshop conductors are physically present under the ohmmeter,
  // even though the simulator prevents closing Q1 on this wiring.
  const patchNet={FEED_OUT:'FEED_OUT',EJECT_OUT:'EJECT_OUT',LI1:'LI1',LI2:'LI2',
    X2_33:'U_LIMIT_OUT',X2_42:'D_LIMIT_OUT',KM4_21:'U_LOCK_IN',KM3_21:'D_LOCK_IN'};
  for(const [a,b] of s.wirePatches||[])if(patchNet[a]&&patchNet[b])join(patchNet[a],patchNet[b]);
  for (const v of valves) {
    if(on && wanted.has(v.act) && valveIntact(s,v.act)) join('P24',v.key+'_A');
    if(!hasFault(s,v.act+'-coil')) resistor(v.key+'_A','M0',120);
  }
  for(const [mode,node] of [['air','S8_AIR'],['hydraulic','S8_HYD']]){
    if(s.driveSelector===mode)join('DC_PLUS',node);
    resistor(node,'M0',4700);
  }
  const senses=[s.dogExtension>=.999,s.dogExtension>=.999,s.dogExtension<=.001,s.dogExtension<=.001,
    s.underSensor,s.exitSensor,s.height>=.999,Math.abs(s.height-.5)<.004,s.height<=.001,bus];
  sensors.forEach((n,i)=>{
    if (senses[i] && intact(s,...sensorEnds[i]) && (on || (n!=='B5'&&n!=='B6'))) join('DC_PLUS',n);
    resistor(n,'M0',4700);
  });
  const graph=new Map([...new Set(nodes.map(root))].map(n=>[n,new Map()]));
  for (const [a,b,r] of resistors) {
    const x=root(a),y=root(b);
    if(x===y) continue;
    for (const [i,j] of [[x,y],[y,x]]) graph.get(i).set(j,(graph.get(i).get(j)||0)+1/r);
  }
  function component(node) {
    const set=new Set([node]);
    for (const n of set) for(const to of graph.get(n).keys()) set.add(to);
    return [...set];
  }
  // Nodal analysis on one resistive island. Boundary values describe
  // real/imaginary AC components, or the one-volt ohmmeter test source.
  function solve(island,boundary) {
    const unknown=island.filter(n=>!boundary.has(n)), indices=new Map(unknown.map((n,i)=>[n,i]));
    const width=unknown.length;
    const matrix=unknown.map(n=>{
      const row=Array(width+1).fill(0);
      for(const [to,g] of graph.get(n)) {
        row[indices.get(n)]+=g;
        if (boundary.has(to)) row[width]+=g*boundary.get(to);
        else row[indices.get(to)]-=g;
      }
      return row;
    });
    for(let i=0;i<width;i++) {
      const pivot=matrix[i][i];
      for(let j=i;j<=width;j++) matrix[i][j]/=pivot;
      for(let k=0;k<width;k++) if(k!==i && matrix[k][i]) {
        const factor=matrix[k][i];
        for(let j=i;j<=width;j++) matrix[k][j]-=factor*matrix[i][j];
      }
    }
    const solved=new Map(boundary);
    unknown.forEach((n,i)=>solved.set(n,matrix[i][width]));
    return solved;
  }
  const real=new Map(),imag=new Map();
  function fix(node,re,im=0) {real.set(root(node),re); imag.set(root(node),im);}
  if(sourcePresent(s)){
    const quadrature=115*Math.sqrt(3);
    const supply=[[0,0],[230,0],[-115,-quadrature],[-115,quadrature]];
    phases.forEach((ph,i)=>{if(intact(s,inlet(i)))fix('SRC_'+ph,...supply[i]);});
  }
  fix('M0',0);fix('DC_PLUS',on?24:0);
  if (!s.openGuards?.some(id=>id==='S2'||id==='S3')&&intact(s,'X2:1','X2:2','X2:6','KA1:T1')) fix('S4_IN',on?24:0);
  // De-energized actuator source at rest; do not model this reference as
  // wire continuity when the ohmmeter supplies its own test current.
  if (!bus) fix('P24',0);
  const phasors=new Map(),seen=new Set();
  for (const n of graph.keys()) {
    if (seen.has(n)) continue;
    const island=component(n);
    island.forEach(i=>seen.add(i));
    if (!island.some(i=>real.has(i))) continue;
    const rx=solve(island,real), ix=solve(island,imag);
    for(const i of island) phasors.set(i,[rx.get(i),ix.get(i)]);
  }
  function resistance(a,b) {
    if(a===b) return 0;
    const island=component(a);
    if(!island.includes(b)) return Infinity;
    const v=solve(island,new Map([[a,1],[b,0]]));
    let current=0;
    for(const [to,g] of graph.get(a)) current+=(1-v.get(to))*g;
    return current>1e-12?1/current:Infinity;
  }
  return {root,component,phasors,resistance};
}
let lastKey='',lastTable;
function network(s) {
  const key=[JSON.stringify(s.service||{}),s.reverser?JSON.stringify(s.reverser):'',s.q2?JSON.stringify([s.q2.positions,s.q2.tight,s.q2.blown,s.q2.fuses,s.q2.closed,s.q2.mounted]):'',s.driveSelector,s.supplyConnected,s.q1Closed,s.power,s.armed,s.estop,s.openGuards?.join(','),ids(s).join(','),JSON.stringify(s.wirePatches||[]),s.lift,s.conveyor,s.dogs,s.commandedLift,s.commandedConveyor,s.commandedDogs,s.blockedCommand,
    s.height<.001,s.height<=.001,s.height>=.999,Math.abs(s.height-.5)<.004,s.dogExtension>=.999,s.dogExtension<=.001,s.underSensor,s.exitSensor].join('|');
  if(key!==lastKey || !lastTable) {lastTable=build(s); lastKey=key;}
  return lastTable;
}
function rms(re,im) {
  const v=Math.hypot(re,im);
  // Conventional labels for the balanced 230/400 V distribution.
  return Math.abs(v-230*Math.sqrt(3))<.001 ? 400 : Math.round(v*10)/10;
}
function measure(s,mode,red,black) {
  const ohms=mode==='Ω',unit=ohms?'Ω':'V';
  const result=(status,value=null)=>({status,value,unit});
  const a=pins.get(red),b=pins.get(black);
  if(!a || !b) return result('incomplete');
  if(ohms && (fed(s) || (sourcePresent(s)&&(a.upstream||b.upstream)))) return result('live');
  if(a.domain!==b.domain) return result(ohms?'open':'mixed');
  const n=network(s),x=n.root(a.net),y=n.root(b.net);
  if(ohms) {
    const value=n.resistance(x,y);
    return Number.isFinite(value)?result('value',Math.round(value*100)/100):result('open');
  }
  if(x===y || (a.domain==='dc'&&!controlPowered(s)) ||
      (a.domain==='ac'&&(!sourcePresent(s)||(!fed(s)&&!a.upstream&&!b.upstream)))) return result('value',0);
  const u=n.phasors.get(x),v=n.phasors.get(y);
  if(!u || !v) {
    if(n.component(x).includes(y)) return result('value',0);
    return result('floating');
  }
  if(mode==='VAC') return result('value',a.domain==='ac'?rms(u[0]-v[0],u[1]-v[1]):0);
  return result('value',a.domain==='dc'?Math.round((u[0]-v[0])*10)/10:0);
}
function potential(s,id) {
  const p=pins.get(id); if(!p) return null;
  const n=network(s),v=n.phasors.get(n.root(p.net));
  if(!v) return null;
  return p.domain==='ac'?rms(...v):Math.round(v[0]*10)/10;
}
export const AC60DiagnosticModel = {faults,points,measure,limitClosed,coilResponds:responds,responds,controlPowered,safetyHealthy,drivePowered,
  serviceFaults,hasFault,fault:id=>byId.get(id),potential,q1PoleIntact:poleIntact};
