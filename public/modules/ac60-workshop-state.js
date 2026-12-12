import {pairIds,kmPins,kmNode} from './ac60-contactors.js';
import {AC60DiagnosticModel} from './ac60-electrical.js';

// Physical controls are independent of inspection targets. Only the handle or
// cap marked data-ac60-act sends a command to the active machine instance.
const controls = {
  Q1:{action:'power',kind:'toggle',label:'Manœuvrer la poignée de Q1'},
  S2:{action:'guard-left',kind:'toggle',label:'Ouvrir ou fermer la porte gauche S2'},
  S3:{action:'guard-right',kind:'toggle',label:'Ouvrir ou fermer la porte droite S3'},
  S4:{action:'estop',kind:'toggle',label:'Enclencher ou déverrouiller S4'},
  S5:{action:'reset',kind:'push',label:'Appuyer sur le réarmement S5'},
  S6:{action:'estop-right',kind:'toggle',label:'Enclencher ou déverrouiller S6'},
  S7:{action:'estop-left',kind:'toggle',label:'Enclencher ou déverrouiller S7'}
};
export const ac60SymbolCommand=id=>controls[id]??null;

// Keep the gesture on the stable container: the symbol can be replaced while
// it is pressed because its contacts and colour change immediately.
export function bindAc60CommandGestures(container,getSimulation,onChange=()=>{},canAct=()=>true){
  const active=new Map();
  const doc=container.ownerDocument,win=doc.defaultView;
  const target=e=>{
    const el=e.target.closest?.('[data-ac60-act]');
    return el&&container.contains(el)&&!el.disabled&&canAct(el,e)?el:null;
  };
  function down(key,el){
    if(active.has(key))return;
    const sim=getSimulation(),action=el.dataset.ac60Act;
    active.set(key,{sim,action});
    if(![...active.entries()].some(([other,item])=>other!==key&&item.sim===sim&&item.action===action)){
      sim.setControl(action,true,container);onChange(action,true,el);
    }
  }
  function up(key){
    const held=active.get(key);if(!held)return;
    active.delete(key);
    if(![...active.values()].some(item=>item.sim===held.sim&&item.action===held.action)){
      held.sim.setControl(held.action,false,container);onChange(held.action,false);
    }
  }
  function pointer(e){
    const el=target(e);if(!el||e.button!==0)return;
    e.preventDefault();e.stopPropagation();
    el.focus?.({preventScroll:true});
    container.setPointerCapture?.(e.pointerId);
    down(e.pointerId,el);
  }
  function key(e){
    const el=target(e);if(!el||![' ','Enter'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)down(e.key,el);
  }
  function click(e){
    const el=target(e);if(!el)return;
    e.preventDefault();e.stopPropagation();
    // Assistive-technology activation without a preceding key or pointer.
    if(e.detail===0&&!active.has(' ')&&!active.has('Enter')){
      down('assist',el);up('assist');
    }
  }
  const endPointer=e=>up(e.pointerId);
  const endKey=e=>{if(active.has(e.key)){e.preventDefault();up(e.key);}};
  const releaseAll=()=>{for(const key of [...active.keys()])up(key);};
  const loseWindow=e=>{if(e.target===win)releaseAll();};
  const hide=()=>{if(doc.hidden)releaseAll();};
  const listeners=[[container,'pointerdown',pointer],[container,'keydown',key],[container,'click',click],
    [container,'lostpointercapture',endPointer],[win,'pointerup',endPointer],[win,'pointercancel',endPointer],
    [win,'keyup',endKey],[win,'blur',loseWindow],[doc,'visibilitychange',hide]];
  listeners.forEach(([node,type,fn])=>node.addEventListener(type,fn,true));
  return ()=>{listeners.forEach(([node,type,fn])=>node.removeEventListener(type,fn,true));releaseAll();};
}

// Alias only a documented terminal on the same electrical node. The solver,
// meter and hidden-fault behaviour are shared with the original AC60 bench.
const probes = new Map(Object.entries({
  'Q1:N amont':'SRC_N','Q1:N aval':'Q1_N','Q1:L1':'SRC_L1','Q1:L2':'SRC_L2','Q1:L3':'SRC_L3',
  'Q1:T1':'Q1_L1','Q1:T2':'Q1_L2','Q1:T3':'Q1_L3','Q2:3':'Q2_IN','Q2:4':'Q2_OUT',
  'Q2:2':'Q2_P2','Q2:1':'Q2_P1','U1:~ gauche':'U1_AC2','U1:~ droite':'U1_AC1','U1:+':'DC_PLUS','U1:-':'DC_ZERO',
  'XR2:111':'DC_PLUS','XR2:112':'DC_ZERO','Q4:3':'Q4_IN','Q4:4':'Q4_OUT',
  'U3:N':'DRIVE_N','U3:L1':'DRIVE_L','U3:LI1':'LI1','U3:LI2':'LI2','U3:COM':'LI_COM',
  'KA1:A1+':'SAFE_PLUS','KA1:A2-':'SAFE_0','KA1:14':'KA1_14','KA1:24':'KM1_A1','KA1:IN1':'KA1_IN1',
  'KM1:A1':'KM1_A1','KM1:A2':'KM1_A2','KM1:54':'KM1_FB','KM1:53':'DC_PLUS',
  'X2:5':'S4_IN','X2:9':'S4_OUT','X2:10':'S6_OUT','X2:13':'S6_OUT','X2:14':'KA1_IN1',
  'YV10:1':'KM1_A1','YV10:2':'KM1_A2','S4:21':'S4_IN','S4:22':'S4_OUT',
  'S6:21':'S6_IN','S6:22':'S6_OUT','S7:21':'S6_OUT','S7:22':'KA1_IN1',
  'KM3:A1':'U_A1','KM3:A2':'U_A2','KM4:A1':'D_A1','KM4:A2':'D_A2',
  'KM4:21':'U_LOCK_IN','KM4:22':'U_A1','KM3:21':'D_LOCK_IN','KM3:22':'D_A1',
  'S9:21':'U_LIMIT_IN','S9:22':'U_LIMIT_OUT','S11:21':'D_LIMIT_IN','S11:22':'D_LIMIT_OUT',
  '111':'DC_PLUS','112':'DC_ZERO','113':'P24'
}));
for(const id of pairIds)for(const pin of kmPins)probes.set(id+':'+pin,kmNode(id,pin));
for(const [i,p] of ['N','L1','L2','L3'].entries()){
  probes.set('KM1:'+(2*i+1),'Q1_'+p);probes.set('KM1:'+(2*i+2),'KM1_'+p);
  probes.set('XR0:'+p,'KM1_'+p);
}
for(const [n,id] of [[17,'DC_PLUS'],[18,'B1'],[19,'DC_PLUS'],[20,'B2'],[21,'DC_PLUS'],[22,'B3'],[23,'DC_PLUS'],[24,'B4'],
  [33,'U_LIMIT_OUT'],[34,'U_LIMIT_IN'],[35,'DC_PLUS'],[36,'S9'],[37,'DC_PLUS'],[38,'S10'],[39,'DC_PLUS'],[40,'S11'],
  [41,'D_LIMIT_IN'],[42,'D_LIMIT_OUT'],[43,'DC_PLUS'],[44,'M0'],[45,'B5'],[46,'DC_PLUS'],[47,'M0'],[48,'B6'],
  [53,'KM1_A1'],[54,'KM1_A2'],[63,'OUT_ZERO'],[64,'YV0_A'],[65,'YV1_A']])probes.set('X2:'+n,id);
for(let i=0;i<4;i++){probes.set('B'+(i+1)+':1','DC_PLUS');probes.set('B'+(i+1)+':2','B'+(i+1));}
for(const id of ['B5','B6']){
  probes.set(id+':+','DC_PLUS');probes.set(id+':- / P','DC_ZERO');probes.set(id+':-','DC_ZERO');probes.set(id+':S',id);
}
for(const id of ['S9','S10','S11']){probes.set(id+':13','DC_PLUS');probes.set(id+':14',id);}
for(const [i,p] of ['U','V','W'].entries()){
  probes.set('X1:'+(i+4),'M3_'+p);probes.set('M3:'+p+'1','M3_'+p);
}
for(const [pin,node] of [['I/13','DC_PLUS'],['II/13','DC_PLUS'],['I/14','S8_HYD'],['II/14','S8_AIR']])probes.set('S8:'+pin,node);
const inputPins={16:'S8_AIR',17:'S8_HYD',0:'B1',1:'B2',2:'B3',3:'B4',8:'B5',9:'B6',11:'S9',12:'S10',13:'S11',18:'KM1_FB'};
const outputPins={0:'YV0_OUT',1:'YV1_OUT',6:'FEED_OUT',7:'EJECT_OUT',8:'U_OUT',9:'D_OUT'};
export function ac60ProbeForTerminal(page,terminal){
  if(page===5||page>=15)return null;
  const pin=String(terminal || '').trim().replace(/−/g,'-');
  const io=/^([QI])0\.(\d+)\.(\d+)(?::.*)?$/.exec(pin);
  if(io)return (io[1]==='Q'&&io[2]==='2'?outputPins:io[1]==='I'&&io[2]==='1'?inputPins:{})[io[3]]??null;
  // S4, S6 and S7 each have two 21–22 poles. Only the first channel
  // belongs to the measured points above. Ambiguous bare names must not
  // silently place a probe on the other channel.
  if(/^S[467]:(?:21|22)$/.test(pin))return null;
  const canal=/^(S[467]:(?:21|22))\s*(?:\(canal 1\)|· canal 1)$/i.exec(pin);
  if(canal)return probes.get(canal[1])??null;
  return probes.get(pin)??null;
}

export function ac60Observation(id,state,page,pin=''){
  if(!state)return '';
  const on=!!state.power,armed=AC60DiagnosticModel.controlPowered(state)&&state.armed&&AC60DiagnosticModel.safetyHealthy(state);
  const yes=(v,a,b)=>v?a:b;
  if(id==='S8'){
    if(pin)return yes(state.driveSelector===(pin.startsWith('II/')?'air':'hydraulic'),'Fermé','Ouvert');
    return ({air:'II · pneumatique',hydraulic:'I · hydraulique',electric:'0 · électrique'})[state.driveSelector]||'0 · électrique';
  }
  if(id==='Q1')return yes(on,'Fermé','Ouvert');
  const faults=new Set(state.faultIds||[]),control=AC60DiagnosticModel.controlPowered(state);
  if(id==='Q6'&&state.reverser)return state.reverser.open?'Ouvert':pin?yes(!state.reverser.tripped,'Fermé','Ouvert'):yes(state.reverser.tripped,'Déclenché','Armé');
  if(id==='S5')return yes(state.heldControls?.includes('reset'),'Fermé','Ouvert');
  if(id==='H1')return yes(control,'Allumé','Éteint');
  if(id==='H2')return yes(control&&!armed,'Allumé','Éteint');
  if(id==='H3')return yes(armed&&state.running,'Allumé','Éteint');
  if(id==='KA1')return yes(armed,'Réarmé','Au repos');
  if(id==='KM1'||id==='KM3'||id==='KM4'){
    const active=id==='KM1'?armed:state.reverser?state.reverser.active===id:state.lift===(id==='KM3'?'up':'down');
    if(/^(21|61|71)/.test(pin))return yes(active,'Ouvert','Fermé');
    if(/^(53|13)/.test(pin))return yes(active,'Fermé','Ouvert');
    return yes(active,'Enclenché','Au repos');
  }
  if(id==='M1'||id==='M3')return yes(id==='M1'?state.conveyor:state.lift,'En mouvement','À l’arrêt');
  if(['S2','S3','S4','S6','S7'].includes(id)){
    const open=(id==='S4'&&state.estop)||state.openGuards?.includes(id)||
      faults.has(id.toLowerCase()+'-contact')&&pin.startsWith('21')&&!pin.includes('canal 2');
    return yes(open,'Ouvert','Fermé');
  }
  if(['S9','S10','S11'].includes(id)){
    const actuated=id==='S9'?state.height>=.999:id==='S11'?state.height<=.001:Math.abs(state.height-.5)<.004;
    if(pin.includes('→'))return yes(pin.startsWith('21')?!actuated&&!faults.has((id==='S9'?'up':'down')+'-limit'):actuated,'Fermé','Ouvert');
    return yes(actuated,'Actionné','Libre');
  }
  if(id==='Q2'&&state.q2){
    const q=state.q2,i=pin.startsWith('3')?1:0;
    if(!q.mounted)return 'Rail libre';
    if(!pin.includes('→'))return q.closed?'Tiroir fermé':'Tiroir ouvert';
    return yes(q.closed&&q.fuses[i]&&!q.blown[i],'Passant','Ouvert');
  }
  if((id==='Q2'||id==='Q4')&&pin.includes('→'))return yes(faults.has(id.toLowerCase()+'-fuse')&&pin.startsWith('3'),'Fusible coupé','Passant');
  if(id==='YV0'||id==='YV1')return yes(state.dogs===(id==='YV0'?'extend':'retract'),'Commandé','Au repos');
  if(id==='B5'||id==='B6')return yes(control&&(id==='B5'?state.underSensor:state.exitSensor),'Détection','Au repos');
  if(/^B[1-4]$/.test(id))return yes(control&&(+id[1]<3?state.dogExtension>=.999:state.dogExtension<=.001),'Détection','Au repos');
  if(id==='YV10')return yes(armed,'Commandé','Au repos');
  if(id==='0V10')return yes(armed,'Mise en pression commandée','Mise en pression au repos');
  if(id==='1A1'||id==='1A2')return state.dogExtension>=.999?'Tige rentrée':
    state.dogExtension<=.001?'Tige sortie':state.dogs?'Tige en mouvement':'Tige en position intermédiaire';
  const address={'Q0.2.0':'extend','Q0.2.1':'retract','Q0.2.6':'feed','Q0.2.7':'eject','Q0.2.8':'up','Q0.2.9':'down'}[id];
  if(address)return yes(armed&&[state.commandedLift,state.commandedConveyor,state.commandedDogs].includes(address),'Sortie active','Sortie inactive');
  if(/^I0\.1\.\d+$/.test(id)){
    const probe=ac60ProbeForTerminal(page,id);
    if(probe)return yes(AC60DiagnosticModel.potential(state,probe)>12,'Entrée active','Entrée inactive');
  }
  if(id==='U3'&&['LI1','LI2'].includes(pin)){
    const volts=AC60DiagnosticModel.measure(state,'VDC',pin,'LI_COM');
    return volts.status==='value'?volts.value+' V par rapport à COM':'Potentiel indéterminé';
  }
  return '';
}
