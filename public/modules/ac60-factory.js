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
  ['s7-contact','Contact S7','S6_OUT','KA1_IN1','contact'],
  ['up-supply-wire','Fil 1001','U_OUT','U_LIMIT_IN','wire'],['down-supply-wire','Fil 1004','D_OUT','D_LIMIT_IN','wire'],
  ['up-interlock','Auxiliaire KM4 21–22','U_LOCK_IN','U_A1','contact'],['down-interlock','Auxiliaire KM3 21–22','D_LOCK_IN','D_A1','contact'],
  ['up-limit','Fin de course S9','U_LIMIT_IN','U_LIMIT_OUT','contact'],['down-limit','Fin de course S11','D_LIMIT_IN','D_LIMIT_OUT','contact']
];
export const equipment=parts.map(([id,name,a,b,type])=>({id,name,a,b,type,...circuit.fault(id)}));
export const operators=['Jo','Inès','Malik','Léa','Sam','Nora','Hugo','Maya','Luis','Zoé'];
export const machineName=id=>'AC60-'+String(id).padStart(2,'0');
export const coffeeAt=90;
export const operatorLocation=m=>m.coffee>=.999?'Au café':m.coffee>.001?(m.order?'Vers le café':'Retour au poste'):'Au pupitre';
const lines={
  normal:['La prochaine palette est prête.','Regarde les rouleaux, la cadence est régulière.','Je surveille la sortie.','Le magasin a encore de la place.','Un cycle propre, ça fait plaisir.','Je te fais signe au prochain arrêt.'],
  symptom:['Ça s’est produit en plein cycle.','Je te montre où elle s’est arrêtée.','J’ai laissé les commandes comme elles étaient.','Écoute, elle ne fait plus son bruit habituel.','Le dernier cycle est allé au bout.','Je te laisse vérifier, je reste à côté.'],
  wait:['Le quai attend nos palettes. Tu as une piste ?','Toujours arrêté ici. Je garde la zone libre.','Je préviens l’expédition qu’on prend du retard.','J’ai laissé la palette comme elle était.','La pile en amont commence à monter.','Tu veux que je reste pour l’essai ?'],
  coffee:['Je vais au café. Préviens-moi quand ça repart.','Je passe au distributeur, je reste à portée de voix.','J’ai coupé ma pause en deux. Je prends enfin mon café.','On se retrouve ici pour le premier cycle.','Je vais chercher un gobelet. Tu sais où me trouver.','Je garde la tablette sur moi au coin café.'],
  test:['Je regarde la sortie pendant ton essai.','On la suit jusqu’au bout, cette palette.','Je reprends la production après ce cycle.','La voie est libre pour l’essai.']
};
export function reply(m,kind){
  const pool=lines[kind];m.chat=(m.chat??m.id)+1;return pool[m.chat%pool.length];
}
const pick=(array,rng)=>array[Math.min(array.length-1,Math.floor(rng()*array.length))];
const codes=new Map(equipment.map(p=>[p.id,p]));
const points=new Map(circuit.points.map(p=>[p.id,p]));
export const pinName=id=>points.get(id)?.label||id;
export function createFactory({saved,rng=Math.random,changed=()=>{}}={}){
  const valid=[1,2].includes(saved?.version)&&Number.isInteger(saved.count)&&saved.count>=1&&saved.count<=10&&Array.isArray(saved.events)&&Array.isArray(saved.machines)&&saved.machines.length>=saved.count&&saved.machines.length<=10;
  let count=valid?saved.count:0, serial=valid?saved.serial:0, alarmIn=valid?saved.alarmIn:0;
  let events=valid?saved.events.slice(-80):[], unread=valid?saved.unread:0, machines=[];
  const shift=valid&&saved.shift?{...saved.shift}:{id:globalThis.crypto.randomUUID(),mode:'mission',limit:3,goal:3,seconds:0,points:0,closed:0,finished:false};
  const activeOrders=()=>machines.slice(0,count).filter(m=>m.order);
  const numberOfFaults=()=>activeOrders().reduce((n,m)=>n+m.sim.hiddenFaults().length,0);
  function log(m,kind,text){
    events.push({seq:++serial,machine:m.id,order:m.order?.id,kind,text});events=events.slice(-80);unread++;changed();
  }
  function station(id,data){
    const sim=createSimulation();
    if(data?.simulation)sim.restore(data.simulation);
    const m={id,operator:operators[id-1],sim,order:data?.order||null,coffee:data?.coffee??(data?.order?.age>=coffeeAt?1:0),door:!!data?.door,total:data?.total||0,safety:null};
    if(saved?.version===1&&m.order){
      for(const [id,n] of Object.entries(m.order.progress||{})){
        const stages=codes.get(id)?.type==='fuse'?[0,1,5,6]:[0,1,2,3,4,8,10,12];
        m.order.progress[id]=stages[n]??0;
      }
    }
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
    if(numberOfFaults()>=shift.limit||shift.finished)return;
    const active=activeOrders();
    const available=shift.mode==='mission'&&shift.closed+active.length>=shift.goal?[]:machines.slice(0,count).filter(m=>!m.order);
    const candidates=available.length?available:active.filter(m=>m.safety.state.stage==='service'&&!m.order.testing&&m.order.defects.length<equipment.length);
    if(!candidates.length)return;
    const m=pick(candidates,rng);
    const pool=equipment.filter(p=>!m.order?.defects.includes(p.id));
    const chosen=[pick(pool,rng).id];
    if(m.order){
      m.order.defects.push(chosen[0]);m.sim.setHiddenFaults(m.order.defects);m.sim.dispatch('reset');
      log(m,'incident',m.operator+' · '+codes.get(chosen[0]).symptom);return;
    }
    m.safety.destroy();
    m.sim.setHiddenFaults(chosen);m.sim.dispatch('reset');
    m.safety=createMissionSafety({simulation:m.sim,operator:m.operator,scope:'factory',onChange:changed});
    const symptom=codes.get(chosen[0]).symptom;
    m.order={id:'OT-'+String(serial+1).padStart(4,'0'),age:0,symptom,defects:chosen,progress:{},testing:false,remarks:0,measurements:[]};
    log(m,'ot',m.operator+' · '+symptom);
  }
  function configure(n,settings={}){
    if(!Number.isInteger(n)||n<1||n>10)throw RangeError('1 à 10 machines');
    const first=count===0;
    if(first){
      const limit=settings.limit??3,goal=settings.goal??3,mode=settings.mode??'mission';
      if(!Number.isInteger(limit)||limit<1||limit>10||!Number.isInteger(goal)||goal<1||goal>20||!['mission','endless'].includes(mode))throw RangeError('Configuration du quart invalide');
      Object.assign(shift,{limit,goal,mode});
    }
    while(machines.length<n)machines.push(station(machines.length+1));
    count=n;
    if(first){alarm();alarmIn=28+rng()*18;}
    changed();
  }
  function advance(dt){
    if(!count||dt<=0||shift.finished)return;
    shift.seconds+=dt;
    for(const m of machines.slice(0,count)){
      const o=m.order,s=m.sim.state;
      m.coffee=Math.max(0,Math.min(1,m.coffee+(o&&o.age>=coffeeAt?1:-1)*dt/(6+2*m.id)));
      if(!o&&!s.running&&s.driveSelector==='electric')cycle(m);
      m.sim.tick(dt);
      if(!o)continue;
      o.age+=dt;
      if(o.age>=35&&o.remarks===0){o.remarks=1;log(m,'relance',m.operator+' · '+reply(m,'wait'));}
      if(o.age>=coffeeAt&&o.remarks===1){o.remarks=2;log(m,'café',m.operator+' · '+reply(m,'coffee'));}
      if(o.remarks===2&&o.age>=150+60*(o.coffeeNotes||0)){
        o.coffeeNotes=(o.coffeeNotes||0)+1;log(m,'message',m.operator+' · '+reply(m,'wait'));
      }
      if(o.testing&&s.cycleComplete&&!s.running){
        m.total++;shift.closed++;shift.points+=Math.max(30,180+60*(o.defects.length-1)-Math.floor(o.age/12)-5*m.safety.state.unsafeAttempts);
        log(m,'clôture','Cycle complet validé. '+m.operator+' reprend son poste.');m.order=null;
      }
    }
    alarmIn-=dt;
    if(alarmIn<=0){alarm();alarmIn=28+rng()*18;}
  }
  function finish(){
    if(!count||shift.finished)return false;
    shift.finished=true;changed();return true;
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
    const last=part.type==='fuse'?6:12;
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
    if(!m.sim.hiddenFaults().length&&Object.entries(o.progress).every(([key,v])=>v===(codes.get(key).type==='fuse'?6:12))){
      m.safety.repair(()=>true);message='Travaux terminés. Remets le poste en service puis réalise l’essai.';
    }
    changed();return message;
  }
  function test(m){
    if(!m.order||!m.safety.canTest()||m.sim.hiddenFaults().length)return 'Effectue la remise en service et le réarmement S5 avant l’essai.';
    if(m.sim.state.driveSelector!=='electric')return 'Remets S8 au centre pour essayer l’élévateur KE50.';
    if(m.order.testing)return 'Essai déjà en cours.';
    // Begin the acceptance cycle from the reference pallet arrangement.
    m.sim.dispatch('restart');m.sim.dispatch('reset');
    if(!cycle(m))return 'Cycle refusé. Vérifie le pupitre.';
    m.order.testing=true;changed();return 'Essai en cours. Observe le cycle jusqu’à la sortie de la palette.';
  }
  return {configure,advance,measure,work,test,finish,shift,numberOfFaults,get count(){return count;},get machines(){return machines.slice(0,count);},
    get events(){return events;},get unread(){return unread;},read(){unread=0;changed();},
    snapshot:()=>({version:2,shift:{...shift},count,serial,alarmIn,events,unread,machines:machines.map(m=>({order:m.order,door:m.door,coffee:m.coffee,total:m.total,simulation:m.sim.snapshot(),safety:m.safety.snapshot()}))}),
    destroy(){machines.forEach(m=>m.safety.destroy());}};
}
