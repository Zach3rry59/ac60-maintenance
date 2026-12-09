import {createSimulation} from './ac60-simulation.js';
import {createMissionSafety} from './ac60-mission-safety.js';
import {AC60DiagnosticModel as circuit} from './ac60-electrical.js';

const parts=[
  ['feed-wire','Fil 908','FEED_OUT','LI1','wire'],['eject-wire','Fil 909','EJECT_OUT','LI2','wire'],
  ['up-wire','Fil 1002','U_LIMIT_OUT','U_LOCK_IN','wire'],['down-wire','Fil 1005','D_LIMIT_OUT','D_LOCK_IN','wire'],
  ['up-coil','Bobine KM3','U_A1','U_A2','coil'],['down-coil','Bobine KM4','D_A1','D_A2','coil'],
  ['extend-coil','Électrovanne YV0','YV0_A','YV0_B','coil'],['retract-coil','Électrovanne YV1','YV1_A','YV1_B','coil'],
  ['q2-fuse','Fusible Q2','Q2_IN','Q2_OUT','fuse'],['q4-fuse','Fusible Q4','Q4_IN','Q4_OUT','fuse'],
  ['s4-contact','Contact S4','S4_IN','S4_OUT','contact'],['s6-contact','Contact S6','S6_IN','S6_OUT','contact'],
  ['up-limit','Fin de course S9','U_LIMIT_IN','U_LIMIT_OUT','contact'],['down-limit','Fin de course S11','D_LIMIT_IN','D_LIMIT_OUT','contact']
];
export const equipment=parts.map(([id,name,a,b,type])=>({id,name,a,b,type,...circuit.fault(id)}));
export const operators=['Jo','Inès','Malik','Léa','Sam','Nora','Hugo','Maya','Luis','Zoé'];
export const machineName=id=>'AC60-'+String(id).padStart(2,'0');
export const coffeeAt=90;
export const operatorLocation=m=>!m.order?'Au pupitre':m.order.age>=coffeeAt+6?'Au café':m.order.age>=coffeeAt?'Vers le café':'Au pupitre';
const pick=(array,rng)=>array[Math.min(array.length-1,Math.floor(rng()*array.length))];
const codes=new Map(equipment.map(p=>[p.id,p]));
const points=new Map(circuit.points.map(p=>[p.id,p]));
export const pinName=id=>points.get(id)?.label||id;
export function createFactory({saved,rng=Math.random,changed=()=>{}}={}){
  const valid=saved?.version===1&&Number.isInteger(saved.count)&&saved.count>=1&&saved.count<=10&&Array.isArray(saved.events)&&Array.isArray(saved.machines)&&saved.machines.length>=saved.count&&saved.machines.length<=10;
  let count=valid?saved.count:0, serial=valid?saved.serial:0, alarmIn=valid?saved.alarmIn:0;
  let events=valid?saved.events.slice(-80):[], unread=valid?saved.unread:0, machines=[];
  function log(m,kind,text){
    events.push({seq:++serial,machine:m.id,order:m.order?.id,kind,text});events=events.slice(-80);unread++;changed();
  }
  function station(id,data){
    const sim=createSimulation();
    if(data?.simulation)sim.restore(data.simulation);
    const m={id,operator:operators[id-1],sim,order:data?.order||null,total:data?.total||0,safety:null};
    m.safety=createMissionSafety({simulation:sim,saved:data?.safety,operator:m.operator,scope:'factory',onChange:changed});
    return m;
  }
  if(valid)machines=saved.machines.map((d,i)=>station(i+1,d));
  function cycle(m){
    const s=m.sim.state;
    if(s.stack===0)m.sim.dispatch('stack');
    else if(s.stack>=4)m.sim.dispatch('unstack');
    return m.sim.dispatch('cycle');
  }
  function alarm(){
    const available=machines.slice(0,count).filter(m=>!m.order);
    if(!available.length)return;
    const m=pick(available,rng),pool=equipment.slice(), chosen=[];
    const n=1+Math.floor(rng()*3);
    while(chosen.length<n){const part=pick(pool,rng);chosen.push(part.id);pool.splice(pool.indexOf(part),1);}
    m.safety.destroy();
    m.sim.setHiddenFaults(chosen);m.sim.dispatch('reset');
    m.safety=createMissionSafety({simulation:m.sim,operator:m.operator,scope:'factory',onChange:changed});
    const symptom=codes.get(chosen[0]).symptom;
    m.order={id:'OT-'+String(serial+1).padStart(4,'0'),age:0,symptom,defects:chosen,progress:{},testing:false,remarks:0,measurements:[]};
    log(m,'ot',m.operator+' · '+symptom);
  }
  function configure(n){
    if(!Number.isInteger(n)||n<1||n>10)throw RangeError('1 à 10 machines');
    const first=count===0;
    while(machines.length<n)machines.push(station(machines.length+1));
    count=n;
    if(first){alarm();alarmIn=28+rng()*18;}
    changed();
  }
  function advance(dt){
    if(!count||dt<=0)return;
    for(const m of machines.slice(0,count)){
      const o=m.order,s=m.sim.state;
      if(!o&&!s.running)cycle(m);
      m.sim.tick(dt);
      if(!o)continue;
      o.age+=dt;
      if(o.age>=35&&o.remarks===0){o.remarks=1;log(m,'relance',m.operator+' : « Ça fait un moment que ma ligne attend ! »');}
      if(o.age>=coffeeAt&&o.remarks===1){o.remarks=2;log(m,'café',m.operator+' : « Je vais au café. Tu me préviens quand ça repart ? »');}
      if(o.testing&&s.cycleComplete&&!s.running){
        m.total++;log(m,'clôture','Cycle complet validé. '+m.operator+' reprend son poste.');m.order=null;
      }
    }
    alarmIn-=dt;
    if(alarmIn<=0){alarm();alarmIn=28+rng()*18;}
  }
  function measure(m,mode,a,b){
    const result=mode==='Ω'&&!m.safety.canRepair()?{status:'unsafe'}:circuit.measure(m.sim.state,mode,a,b);
    if(m.order&&['open','value','floating'].includes(result.status)){
      m.order.measurements.unshift({mode,a,b,result});m.order.measurements.length=Math.min(12,m.order.measurements.length);changed();
    }return result;
  }
  function work(m,id){
    const part=codes.get(id),o=m.order;
    if(!o||!part||!m.safety.canRepair()||m.safety.state.repaired)return 'Intervention verrouillée. Vérifie la consignation et la VAT.';
    const step=o.progress[id]||0;
    const last=part.type==='fuse'?3:7;
    if(step>=last)return 'Intervention déjà terminée sur cet élément.';
    o.progress[id]=step+1;
    const faults=o.defects||m.sim.hiddenFaults();
    if(step+1===(part.type==='fuse'?1:2)&&!m.sim.hiddenFaults().includes(id)){
      m.sim.setHiddenFaults([...m.sim.hiddenFaults(),id]);
    }
    let message='Geste enregistré.';
    if(step+1===last){
      const repaired=faults.includes(id);m.sim.repairFault(id);
      message=repaired?'Défaut corrigé sur '+part.name+'.':'Pièce contrôlée et remontée. Le défaut persiste ailleurs.';
    }
    // A partly dismantled healthy component must also be reassembled.
    if(!m.sim.hiddenFaults().length&&Object.entries(o.progress).every(([key,v])=>v===(codes.get(key).type==='fuse'?3:7))){
      m.safety.repair(()=>true);message='Travaux terminés. Remets le poste en service puis réalise l’essai.';
    }
    changed();return message;
  }
  function test(m){
    if(!m.order||!m.safety.canTest()||m.sim.hiddenFaults().length)return 'Effectue la remise en service et le réarmement S5 avant l’essai.';
    if(m.order.testing)return 'Essai déjà en cours.';
    // Begin the acceptance cycle from the reference pallet arrangement.
    m.sim.dispatch('restart');m.sim.dispatch('reset');
    if(!cycle(m))return 'Cycle refusé. Vérifie le pupitre.';
    m.order.testing=true;changed();return 'Essai en cours. Observe le cycle jusqu’à la sortie de la palette.';
  }
  return {configure,advance,measure,work,test,get count(){return count;},get machines(){return machines.slice(0,count);},
    get events(){return events;},get unread(){return unread;},read(){unread=0;changed();},
    snapshot:()=>({version:1,count,serial,alarmIn,events,unread,machines:machines.map(m=>({order:m.order,total:m.total,simulation:m.sim.snapshot(),safety:m.safety.snapshot()}))}),
    destroy(){machines.forEach(m=>m.safety.destroy());}};
}
