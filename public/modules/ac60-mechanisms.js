// Pivot, slide and stop are shared by the mounted controls and their pick targets.
export const onDoor=new Set(['s4','stop','door','reset','test','cycle','q1','s8']);
const axis=[-2.755,.797];
export function hinge(t){
  const angle=-t*1.70,c=Math.cos(angle),s=Math.sin(angle),[x,z]=axis;
  return [c,0,-s,0,0,1,0,0,s,0,c,0,x-x*c-z*s,0,z+x*s-z*c,1];
}
export function localPoint(mat,[x,y,z]){
  return [0,1,2].map(i=>mat[i]*x+mat[4+i]*y+mat[8+i]*z+mat[12+i]);
}
export function slide(mat,x,y,z){
  const tr=localPoint(mat,[x,y,z]);
  return [...mat.slice(0,12),...tr,1];
}
export function rotateZ(x,y,a){
  const c=Math.cos(a),s=Math.sin(a);
  return [c,-s,0,0,s,c,0,0,0,0,1,0,x-c*x-s*y,y+s*x-c*y,0,1];
}
export function travel(cache,name,to,dt,seconds){
  const v=cache[name]??to;
  return cache[name]=v+Math.sign(to-v)*Math.min(Math.abs(to-v),dt/seconds);
}
export function mushroom(g,x,y,z,size=1){
  const c=(a,b,r,col)=>g.cyl([x,y,z+a*size],[x,y,z+b*size],r*size,col,24);
  c(-.026,.018,.036,'6c2024');c(.012,.029,.057,'932b27');
  c(.026,.054,.068,'bc302a');c(.054,.062,.063,'e64033');c(.062,.064,.05,'e84936');
  for(const d of [-1,1]){
    const p=(a,b)=>[x+d*a*size,y+d*b*size,z+.0645*size];
    g.rod(p(.029,-.014),p(.033,0),.002*size,'fff3cc');
    g.rod(p(.033,0),p(.027,.014),.002*size,'fff3cc');
    g.rod(p(.027,.014),p(.026,.004),.002*size,'fff3cc');
    g.rod(p(.027,.014),p(.037,.011),.002*size,'fff3cc');
  }
}
export function lockSlide(g,x,y,z,scale=1){
  if(scale!==1){
    const adapt={box:(a,b,c,w,h,d,col)=>g.box(x+a*scale,y+b*scale,z+c*scale,w*scale,h*scale,d*scale,col)};
    return lockSlide(adapt,0,0,0);
  }
  // The slot has a through opening. It retracts behind the collar.
  for(const side of [-1,1])g.box(x+.024*side,y,z,.014,.078,.017,'9aa9ae');
  for(const side of [-1,1])g.box(x,y+.033*side,z,.054,.012,.017,'bdc9cb');
  g.box(x,y-.04,z+.004,.073,.012,.025,'f4b734');
  for(const dy of [-.005,.002])g.box(x,y+.023+dy,z+.009,.04,.003,.003,'485862');
}
export function driveMechanisms(g,m,state,dt,t,job){
  const sim=m.sim.state,s=m.safety.state,door=hinge(t);
  for(const name of ['cabinetShell','kitClosed','kitStop','kitS8','kitS8-air','kitS8-electric','kitS8-hydraulic','screen','mushroom','resetCap','selector','switchOn','switchOff']){
    if(name.startsWith('kitS8-')&&g[name].matrix&&t===0)continue;
    g[name].matrix=t?door:null;
  }
  g.cabinetShell.visible=g.kitClosed.visible=g.kitStop.visible=true;
  const reset=travel(state,'reset',Number(sim.heldControls.includes('reset')),dt,.06);
  g.resetCap.matrix=slide(door,0,0,-reset*.021);
  g.resetCap.shift=g.mushroom.shift=[0,0,0];
  for(const [key,name,held] of [['S4','mushroom',sim.estop],['S6','kitCap6',sim.openGuards.includes('S6')],['S7','kitCap7',sim.openGuards.includes('S7')]]){
    const press=travel(state,key,Number(held),dt,.16);
    g[name].visible=true;g[name].matrix=slide(key==='S4'?door:hinge(0),0,0,-press*.031);
  }
  const lock=travel(state,'lock',+s.electricLocked,dt,.28);
  const air=travel(state,'air',+s.airLocked,dt,.28);
  const load=travel(state,'load',Number(s.loadSecured&&g.kitChock.fitted),dt,.52);
  const tongue=travel(state,'slot',s.electricLocked?1:job?.key==='q1'&&job.kind==='lock'?(job.extended?1:job.pull||0):0,dt,.19);
  g.kitLug.visible=true;g.kitLug.matrix=slide(door,0,.094*(1-tongue),0);
  g.kitLockQ1.visible=lock>0;g.kitLockQ1.matrix=slide(door,0,.047*(1-lock),.19*(1-lock));
  g.kitLockAir.visible=air>0;g.kitLockAir.matrix=slide(hinge(0),0,.05*(1-air),.2*(1-air));
  g.kitChock.visible=!!(s.loadSecured&&g.kitChock.fitted);
  g.kitChock.matrix=slide(hinge(0),0,.085*(1-load),.35*(1-load));
  const bar=travel(state,'gauge',+s.residualAir,dt,.88);
  g.kitGauge.visible=true;g.kitGauge.matrix=rotateZ(.77,1.38,(bar-1)*3.76);
  g.kitGaugeZero.visible=false;
}

export function rotaryMotion(g,m,state,dt,active,door){
  // Dragging drives the shaft directly. Keyboard and cancelled turns travel
  // from that same angle to the actual position of the contacts.
  const ease=(key,air,on)=>{
    if(active&&active.air===air)return state[key]=active.a/90;
    return travel(state,key,Number(on),dt,.22);
  };
  const power=ease('powerKnob',false,m.sim.state.power);
  const valve=ease('valveKnob',true,!m.safety.state.airIsolated);
  if(!door){
    g.switchOff.visible=true;g.switchOn.visible=false;
    g.switchOff.matrix=rotateZ(-2.081,1.212,power*Math.PI/2);
  }
  g.kitValve.visible=false;g.kitValveShut.visible=true;
  g.kitValveShut.matrix=rotateZ(.55,1.18,valve*Math.PI/2);
}

// Separate the operator's manual OFF position from a protection trip.
// The padlock lives in inventory, never as a duplicate boolean in the breaker.
export function operateBreaker(machine,inventory,action){
  const pair=machine.sim.state.reverser;
  if(!machine.safety.canRepair()||machine.safety.state.repaired)
    return 'Consignation et VAT du poste requises.';
  const installed=inventory.mounted(machine,'Q6');
  if(action==='unlock'&&installed){
    if(inventory.object('K'+installed.id)?.place!=='anneau')return 'Clé absente.';
    inventory.hold(installed);
    return installed.id+' retiré. Repousse la languette.';
  }
  if(installed)return 'Q6 condamné par '+installed.id+'.';
  if(action==='toggle'){
    if(pair.tab)return 'Repousse la languette de condamnation.';
    if(pair.tripped)return 'Q6 déclenché. Contrôle le montage avant réarmement.';
    pair.open=!pair.open;
    return pair.open?'Q6 ouvert. Tire la languette pour le condamner.':'Q6 fermé.';
  }
  if(!pair.open)return 'Ouvre Q6 avant de tirer la languette.';
  if(action==='tab'){
    pair.tab=!pair.tab;
    return pair.tab?'Languette sortie. Place un cadenas dans l’ouverture.':'Languette rentrée.';
  }
  if(action!=='lock'||!pair.tab)return 'Tire la languette de Q6.';
  const held=inventory.at('main');
  const lock=held?.kind==='lock'?held:inventory.locks()[0];
  if(!lock)return 'Prends un cadenas supplémentaire sur la servante.';
  if(inventory.object('K'+lock.id)?.place!=='anneau')return 'Clé absente.';
  inventory.move(lock,'poste/'+machine.id+'/Q6');
  if(held===lock)inventory.kit.active=1;
  return 'Q6 condamné · '+lock.id;
}
