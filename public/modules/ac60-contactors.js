import {contactOhms} from './ac60-passive-parts.js';
import {terminals,fitTerminal} from './ac60-fitting.js';
// SCAC6000001G, electrical sheets 2 and 10. Separate removable ends on the shared 112, 1003 and 1006 nets.
export const pairIds=['KM3','KM4'];
export const stock={
 '24 DC':{volts:24,ohms:240,poles:3,label:'3P + 1 NF · bobine 24 V CC'},
 '12 DC':{volts:12,ohms:60,poles:3,label:'3P + 1 NF · bobine 12 V CC'},
 '2P':{volts:24,ohms:240,poles:2,label:'2P · empreinte différente'}
};
const wires={KM3:['216','220','217','221','218','206','1003','112','1005','1006'],KM4:['216','206','217','221','218','220','1006','112','1002','1003']};
export const kmPins=['1','2','3','4','5','6','A1','A2','21','22'];
export const kmLeads=Object.fromEntries(pairIds.map(id=>[id,kmPins.map((pin,i)=>({pin,id:wires[id][i]}))]));
export function newPair(){return {KM3:{...terminals(kmLeads.KM3),ref:'24 DC',damaged:false,bin:false},KM4:{...terminals(kmLeads.KM4),ref:'24 DC',damaged:false,bin:false},active:'',open:false,tab:false,tripped:false,events:[]};}
export function fitContactor(pair,id,op,arg,tool,spare){
 const part=pair[id],common=fitTerminal(part,id,kmLeads[id],op,arg,tool);if(common)return common;
 const ok=text=>({ok:true,text}),no=text=>({ok:false,text});
 if(op==='breaker'){if(!pair.tripped)return no('Q6 est armé.');pair.tripped=false;return ok('Q6 réarmé.');}
 if(tool!=='hand')return no('Prends la pièce à la main.');
 if(op==='bin'&&part.inHand){part.inHand=false;part.bin=true;return ok(id+' déposé au bac.');}
 if(op!=='holder')return no('Choisis le corps du contacteur.');
 if(part.mounted){
  if(part.latched||Object.values(part.positions).some(Boolean))return no('Une fixation ou un fil retient la pièce.');
  part.mounted=false;part.inHand=true;return ok(id+' déposé du rail et tenu en main.');
 }
 if(part.inHand){part.mounted=true;part.inHand=false;return ok(id+' reposé sur le rail.');}
 const item=stock[spare];if(!item||item.poles!==3)return no('Les fixations du bloc inverseur exigent l’empreinte tripolaire.');
 part.mounted=true;part.ref=spare;part.damaged=false;part.coilFault='';part.contactFaults={};part.stuck=false;part.bin=false;
 part.tight=Object.fromEntries(kmPins.map(p=>[p,false]));return ok(id+' neuf posé · '+item.label);
}
export function kmIssues(pair){
 const out=[];for(const id of pairIds){const p=pair[id];
  if(!p.mounted||!p.latched)out.push(id+' non fixé');
  if(p.damaged||p.coilFault==='open')out.push(id+' · bobine coupée');
  else if(p.coilFault)out.push(id+' · bobine anormale');
  if(p.stuck)out.push(id+' · armature bloquée');
  for(const [pair,fault] of Object.entries(p.contactFaults||{}))if(fault)out.push(id+' · contact '+pair+' défectueux');
  if(p.ref!=='24 DC')out.push(id+' · référence '+p.ref);
  for(const l of kmLeads[id]){const k=p.positions[l.id];if(k!==l.pin)out.push(id+' · '+l.id+' '+(k?'sur '+k:'au parking')+' (folio '+l.pin+')');if(k&&!p.tight[k])out.push(id+':'+k+' desserrée');}
 }if(pair.tripped)out.push('Q6 déclenché');if(pair.open)out.push('Q6 ouvert');return out;
}
export const wireNets={216:'PH1',217:'PH2',218:'PH3',220:'M3_U',221:'M3_V',206:'M3_W',1002:'U_LIMIT_OUT',1005:'D_LIMIT_OUT',1003:'NET1003',1006:'NET1006',112:'M0'};
export function kmNode(id,pin){return id+'_'+pin;}
const linkedPoles=[['1','2',false],['3','4',false],['5','6',false],['21','22',true]];
export function contacts(pair,active,join,faults=[],resistor=null,service={}){
 for(const id of pairIds){const p=pair[id];if(!p.mounted)continue;
  for(const l of kmLeads[id]){const pin=p.positions[l.id];
    if((l.id==='1002'&&faults.includes('up-wire'))||(l.id==='1005'&&faults.includes('down-wire')))continue;
    const end=service?.[id+':'+pin];
    if(pin&&p.tight[pin]&&!end?.cut&&!end?.loose)join(wireNets[l.id],kmNode(id,pin));}
  const pressed=id===active&&!p.stuck;
  for(const [a,b,nc] of linkedPoles){
    if(nc&&faults.includes(id==='KM3'?'down-interlock':'up-interlock'))continue;
    const value=contactOhms(pressed!==nc,p.contactFaults?.[a+'-'+b]);
    if(value===0)join(kmNode(id,a),kmNode(id,b));
    else if(Number.isFinite(value))resistor?.(kmNode(id,a),kmNode(id,b),value);
  }
 }
}
function continuity(pair,active,service){
 const nets=new Map();
 function root(k){while(nets.has(k))k=nets.get(k);return k;}
 contacts(pair,active,(a,b)=>{a=root(a);b=root(b);if(a!==b)nets.set(a,b);},[],null,service);
 return (a,b)=>root(a)===root(b);
}
export function restingPhaseShort(pair){
 const joined=continuity(pair,'');
 return joined('PH1','PH2')||joined('PH2','PH3')||joined('PH1','PH3');
}
export function liftResponse(s,request){
 const pair=s.reverser,rest=continuity(pair,'',s.service),supply=request==='up'?'U_LIMIT_OUT':'D_LIMIT_OUT';
 const allowed=request==='up'?s.height<.999:s.height>.001;
 if(!allowed||!s.power||!s.armed)return {active:'',motion:''};
 const excited=pairIds.filter(id=>{const p=pair[id];return p.mounted&&!p.damaged&&!p.coilFault&&!p.stuck&&rest(supply,kmNode(id,'A1'))&&rest('M0',kmNode(id,'A2'))&&!rest(supply,'M0');});
 if(excited.length!==1)return {active:'',motion:''}; // mechanically interlocked; opposing simultaneous requests do not start a motion.
 const id=excited[0],joined=continuity(pair,id,s.service);
 if(!joined(supply,kmNode(id,'A1'))||!joined('M0',kmNode(id,'A2')))return {active:'',motion:''};
 if(stock[pair[id].ref].volts===12)return {active:'',motion:'',burn:id};
 if(pair.tripped||pair.open)return {active:id,motion:''};
 const phases=['PH1','PH2','PH3'];
 if(phases.some((a,i)=>phases.slice(i+1).some(b=>joined(a,b))))return {active:id,motion:'',trip:true};
 const seq=['M3_U','M3_V','M3_W'].map(m=>phases.findIndex(p=>joined(m,p))).join('');
 return {active:id,motion:['012','120','201'].includes(seq)?'up':['210','102','021'].includes(seq)?'down':''};
}
export function actualTerminal(pair,wire,end){
 if(!pair)return end;const [id,pin]=end.split(':');if(!pairIds.includes(id)||!kmLeads[id].some(l=>l.id===wire&&l.pin===pin))return end;
 const dest=pair[id].positions[wire];return dest?id+':'+dest:'';
}
