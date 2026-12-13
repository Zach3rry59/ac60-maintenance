import {contactOhms} from './ac60-passive-parts.js';

// KE50 cabinet, electrical folios 1, 2, 3, 7 and 9–13. Each side
// of a moving contact is a distinct node. These are physical test points,
// not extra circles on the manufacturer's PDF.
export const branchPins=new Map();
function terminals(key,names,domain='dc'){
  for(const name of names){
    const ref=key+':'+name;
    branchPins.set(ref,{id:ref,net:ref,domain});
  }
}
for(const key of ['Q5','Q6','Q8','KM2'])terminals(key,[1,2,3,4,5,6],'ac');
terminals('Q3',[1,2,3,4],'ac');
terminals('XP1',['N','phase'],'ac');
terminals('Q4',[1,2],'ac'); // 3 and 4 already have their own PDF nodes
terminals('X1',[1,2,3,7,8,9],'ac');
terminals('KM1',[1,2,3,4,5,6,7,8],'ac');
terminals('KM1',['A1','A2',61,62,71,72]);
terminals('KM2',['A1','A2']);
terminals('X2',Array.from({length:16},(_,i)=>i+1));
terminals('KA1',[13,23,33,34,41,42,'T1','T2','IN2','T3','IN3','T4','IN F/S']);
terminals('XF1',[9,10]);
terminals('XM1',[9,10]);
for(const id of ['Q5','Q6'])terminals(id,[13,14,21,22]);
terminals('MOD1',['I0.1.19','I0.1.20','I0.1.21']);
terminals('MOD3',['Q0.2.14','COM']);
terminals('MOD5',['V1+','V2+']);
terminals('U3',['R1A','R1C']);
terminals('U3',['+5V','AI1','COM analogique'],'analog');
terminals('R1',['BN','curseur','YE'],'analog');

export const defective=(s,key,fault)=>s.appliances?.[key]?.fault===fault;
export function switched(s,key){
  const item=key==='Q6'?s.reverser:s.appliances?.[key];
  return !item?.open&&!item?.tripped;
}
export function poleClosed(s,key,index){
  if(!switched(s,key)||index===0&&defective(s,key,'contact'))return false;
  const fuses=s.appliances?.[key]?.fuses;
  return !fuses||!!fuses[index]&&!fuses[index].blown;
}
export function resetAvailable(s){
  // KA1 is never a manually operated generic relay. Removed links on the
  // monitored reset circuit must inhibit the reset in the simulator.
  return switched(s,'XF1')&&switched(s,'XM1')&&switched(s,'Q5')&&
    !defective(s,'KA1','output')&&!defective(s,'KM1','stuck')&&!defective(s,'KM1','coil')&&
    !defective(s,'KM1','welded');
}
export const outputAvailable=s=>!['U2','MOD0','MOD3'].some(key=>defective(s,key,'output'));
export const q4Powered=s=>poleClosed(s,'Q4',1)&&
  (!!s.appliances?.Q4?.fuses||!(s.faultIds??[s.faultId]).includes('q4-fuse'));
export const converterReady=s=>!defective(s,'U3','output')&&poleClosed(s,'Q4',0)&&q4Powered(s);

// Folio 3. Do not infer the second channel's continuity from the first.
// Each X2 terminal splits two wires. The PDF aliases below stay available
// on S4/S6/S7 for the original exercise and its dedicated fault scenarios.
export function safetyChannels(s,{join,resistor,intact,hasFault}){
  const wire=(a,b)=>{if(intact(s,a,b))join(a,b);};
  const guard=(a,b,id)=>{if(!s.openGuards?.includes(id))wire(a,b);};
  wire('KA1:T1','X2:2');
  guard('X2:2','X2:1','S2');wire('X2:1','X2:6');
  guard('X2:6','X2:5','S3');wire('X2:5','S4_IN');
  if(!s.estop&&!hasFault(s,'s4-contact'))join('S4_IN','S4_OUT');
  wire('S4_OUT','X2:9');
  if(!hasFault(s,'s6-contact'))guard('X2:9','X2:10','S6');
  wire('X2:10','S6_OUT');wire('S6_OUT','X2:13');
  if(!hasFault(s,'s7-contact'))guard('X2:13','X2:14','S7');
  if(intact(s,'KA1:IN1'))wire('X2:14','KA1_IN1');
  wire('KA1:T2','X2:4');
  guard('X2:4','X2:3','S2');wire('X2:3','X2:8');
  guard('X2:8','X2:7','S3');
  if(!s.estop)wire('X2:7','X2:12');
  guard('X2:12','X2:11','S6');wire('X2:11','X2:16');
  guard('X2:16','X2:15','S7');wire('X2:15','KA1:IN2');
  for(const node of ['KA1_IN1','KA1:IN2'])resistor(node,'M0',4700,true);
}

export function connectBranches(s,{join,resistor,intact,bus,drive,phases}){
  const wire=(a,b)=>{if(intact(s,a,b))join(a,b);};
  const link=(key,pin,node)=>wire(key+':'+pin,node);
  const close=(key,a,b)=>join(key+':'+a,key+':'+b);
  const pole=(key,i)=>{
    if(poleClosed(s,key,i))close(key,2*i+1,2*i+2);
  };
  const contactor=(key,i,pressed)=>{
    const fault=i===0?s.appliances?.[key]?.fault:null;
    resistor(key+':'+(2*i+1),key+':'+(2*i+2),contactOhms(pressed,fault));
  };
  for(const [i,ph] of phases.entries()){
    link('KM1',2*i+1,'Q1_'+ph);
    contactor('KM1',i,bus);
    if(intact(s,'XR0:'+ph))link('KM1',2*i+2,'KM1_'+ph);
  }
  for(const [i,ph] of ['N','L3'].entries()){
    link('Q3',2*i+1,'Q1_'+ph);
    pole('Q3',i);
    link('Q3',2*i+2,i?'XP1:phase':'XP1:N');
  }
  link('Q4',1,'KM1_N');pole('Q4',0);
  if(intact(s,'U3:N'))link('Q4',2,'DRIVE_N');
  for(let i=0;i<3;i++){
    const a=2*i+1,b=a+1;
    for(const key of ['Q5','Q6','Q8']){
      link(key,a,'KM1_L'+(i+1));
      pole(key,i);
    }
    link('Q5',b,'KM2:'+a);
    contactor('KM2',i,false); // hydraulic pump is not commanded on KE50
    link('KM2',b,'X1:'+(i+1));
    link('Q6',b,'PH'+(i+1));
    link('Q8',b,'X1:'+(i+7));
  }

  link('KM2','A1','MOD3:Q0.2.14');
  link('KM2','A2','M0');
  if(!defective(s,'KM2','coil'))resistor('KM2:A1','KM2:A2',240,true);
  link('KM1','A1','KM1_A1');link('KM1','A2','M0');
  // The suppression module drawn on KM1 is non-linear; this teaching
  // resistance serves the voltage model only, not a quoted Ω measurement.
  if(!defective(s,'KM1','coil'))resistor('KM1:A1','KM1:A2',240,true);
  if(intact(s,'X2:53','X2:54'))resistor('KM1_A1','M0',120);
  link('KA1',13,'DC_PLUS');link('KA1',23,'DC_PLUS');
  if(bus)close('KA1',33,34);else close('KA1',41,42);
  wire('KA1:T3','KA1:IN3');
  wire('KA1:T4','XF1:9');
  if(switched(s,'XF1')&&switched(s,'XM1')){
    wire('XF1:9','XM1:9');wire('XF1:10','XM1:10');
  }
  close('XM1',9,10);
  if(s.heldControls?.includes('reset'))wire('XF1:10','Q5:13');
  wire('Q5:14','Q6:13');wire('Q6:14','KM1:61');
  if(!bus){close('KM1',61,62);close('KM1',71,72);}
  wire('KM1:62','KA1:IN F/S');
  link('KM1',71,'DC_PLUS');
  for(const [key,input] of [['Q5',20],['Q6',21]]){
    link(key,21,'DC_PLUS');link(key,22,'MOD1:I0.1.'+input);
    if(switched(s,key))close(key,13,14);else close(key,21,22);
  }
  link('MOD3','COM','M0');
  link('MOD5','V2+','DC_PLUS');
  wire('MOD5:V2+','MOD5:V1+');
  link('U3','R1A','DC_PLUS');link('U3','R1C','MOD1:I0.1.19');
  if(drive)close('U3','R1A','R1C');
  // No catalogue resistance is given for R1. Use a linear 10 kΩ teaching
  // model and a high impedance input for the simulated speed control.
  const setting=Math.max(0,Math.min(100,s.appliances?.R1?.setting??100));
  wire('R1:BN','U3:+5V');wire('R1:YE','U3:COM analogique');wire('R1:curseur','U3:AI1');
  resistor('R1:BN','R1:curseur',100*(100-setting));
  resistor('R1:curseur','R1:YE',100*setting);
}
