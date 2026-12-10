import {newPair,fitContactor,kmIssues} from './ac60-contactors.js';
import {newQ2,manipulateQ2,discrepancies} from './ac60-q2.js';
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
  if(kind==='symptom'&&m.order?.reaction)return m.order.reaction;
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
  const numberOfFaults=()=>activeOrders().reduce((n,m)=>n+(m.order.physical||m.sim.state.q2&&m.order.defects.includes('q2-fuse')?Math.max(1,m.sim.hiddenFaults().length):m.sim.hiddenFaults().length),0);
  function log(m,kind,text){
    events.push({seq:++serial,machine:m.id,order:m.order?.id,kind,text});events=events.slice(-80);unread++;changed();
  }
  function record(m,kind,text){
    if(m.order)(m.order.history??=[]).push({time:Math.round(m.order.age),kind,text});
  }
  function blocked(m,text){
    m.safety.state.unsafeAttempts++;m.safety.state.spontaneous??=false;
    record(m,'rappel de sécurité',text);changed();return text;
  }
  function stage(m,id){
    const r=m.safety.act(id);if(r.ok&&id==='begin')m.order.firstIsolation??=m.safety.state.spontaneous;record(m,r.ok?'sécurité':'refus',r.message);return r;
  }
  function finishWork(m){
    const km=m.order?.physical==='KM3';
    if(!m.order||(!km&&(!m.sim.state.q2||!m.order.defects.includes('q2-fuse'))))return 'Aucun chantier matériel ouvert.';
    if(!m.safety.canRepair())return blocked(m,'Consignation et VAT requises.');
    if(km&&['KM3','KM4'].some(id=>!m.sim.state.reverser[id].latched||!m.sim.state.reverser[id].mounted))return 'Refixer les appareils du bloc inverseur sur le rail.';
    if(!km&&(!m.sim.state.q2.mounted||!m.sim.state.q2.latched))return 'Le support doit être fixé sur le rail.';
    const r=m.safety.repair(()=>true);
    if(r.ok){m.sim.repairFault(km?'up-coil':'q2-fuse');record(m,'intervention','Zone libérée pour remise en service.');}
    return r.ok?'Zone libérée pour essais. Le montage sera contrôlé à la remise en service.':r.message;
  }
  function physical(m,op,arg,tool,spare,id='Q2'){
    const km=m.order?.physical==='KM3'&&['KM3','KM4'].includes(id);
    if(!km&&(!m.order?.defects.includes('q2-fuse')||!m.sim.state.q2))return 'Poste indisponible.';
    if(!m.safety.canRepair()||m.safety.state.repaired){
      return blocked(m,'Consigner et vérifier au VAT avant de manipuler.');

    }
    const r=km?fitContactor(m.sim.state.reverser,id,op,arg,tool,spare):manipulateQ2(m.sim.state.q2,op,arg,tool,spare);
    if(r.ok){record(m,'montage',r.text);changed();}return r.text;
  }
  function retry(m){
    if(!m.order?.retry||m.safety.state.stage!=='returned')return;
    m.order.previousUnsafe=(m.order.previousUnsafe||0)+m.safety.state.unsafeAttempts;
    m.safety.destroy();m.safety=createMissionSafety({simulation:m.sim,operator:m.operator,scope:'factory',onBlocked:text=>record(m,'rappel de sécurité',text),onChange:changed});
    m.order.retry=false;record(m,'intervention','Nouvelle consignation après essai.');
  }
  function assessment(m){
    const o=m.order,h=o.history||[],unsafe=(o.previousUnsafe||0)+m.safety.state.unsafeAttempts;
    const assisted=h.some(e=>['aide','refus','rappel de sécurité'].includes(e.kind))||unsafe>0;
    const marks={'prise de notes':o.diagnosticWritten?15:0,mesure:h.some(e=>e.kind==='mesure pertinente')?20:0,
      sécurité:Math.max(0,25-5*unsafe),réparation:25,essai:15};
    const findings=(o.measurements||[]).filter(r=>r.mode==='Ω'&&r.result.status==='open').map(r=>'La mesure OL entre '+pinName(r.a)+' et '+pinName(r.b)+' établit une absence de continuité entre ces deux points au moment du relevé.');
    return {findings:[...new Set(findings)],id:o.id,machine:machineName(m.id),observations:o.observations||'',symptom:o.symptom,history:h,measurements:o.measurements,marks,
      assisted,autonomous:!assisted&&o.firstIsolation===true&&o.testing&&m.sim.state.cycleComplete&&m.safety.canTest(),seconds:Math.round(o.age),lost:Math.floor(o.age/30),points:Object.values(marks).reduce((a,b)=>a+b,0)};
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
    if(m.order){
      const inherited=sim.hiddenFaults();
      for(const [key,n] of Object.entries(m.order.progress||{})){
        const part=codes.get(key);if(!part)continue;
        if(n>=(part.type==='fuse'?1:2)&&n<(part.type==='fuse'?6:12)&&!inherited.includes(key))inherited.push(key);
      }
      sim.setHiddenFaults(inherited);
    }
    m.safety=createMissionSafety({simulation:sim,saved:data?.safety,operator:m.operator,scope:'factory',onBlocked:text=>record(m,'rappel de sécurité',text),onChange:changed});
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
    const candidates=available.length?available:active.filter(m=>!(m.sim.state.q2&&m.order.defects.includes('q2-fuse'))&&m.safety.state.stage==='service'&&!m.order.physical&&!m.order.testing&&m.order.defects.length<equipment.length);
    if(!candidates.length)return;
    const m=pick(candidates,rng);
    const pool=equipment.filter(p=>!m.order?.defects.includes(p.id)&&!(m.order&&p.id==='q2-fuse'));
    const chosen=[shift.scenario==='km3'?'up-coil':shift.scenario==='q2'?'q2-fuse':pick(pool,rng).id];
    if(m.order){
      m.order.defects.push(chosen[0]);m.sim.setHiddenFaults(m.order.defects);m.sim.dispatch('reset');
      log(m,'incident',m.operator+' · '+codes.get(chosen[0]).symptom);return;
    }
    m.safety.destroy();
    if(shift.scenario==='km3'){m.sim.state.reverser??=newPair();m.sim.state.reverser.KM3.damaged=true;}
    if(chosen[0]==='q2-fuse'){m.sim.state.q2??=newQ2();m.sim.state.q2.blown[1]=true;}
    m.sim.setHiddenFaults(chosen);m.sim.dispatch('reset');
    m.safety=createMissionSafety({simulation:m.sim,operator:m.operator,scope:'factory',onBlocked:text=>record(m,'rappel de sécurité',text),onChange:changed});
    const symptom=codes.get(chosen[0]).symptom;
    m.order={id:'OT-'+String(serial+1).padStart(4,'0'),age:0,symptom,physical:shift.scenario==='km3'?'KM3':null,damageCount:m.sim.state.reverser?.events.length||0,tripCount:m.sim.state.q2?.trips.length||0,defects:chosen,progress:{},testing:false,remarks:0,measurements:[]};
    log(m,'ot',m.operator+' · '+symptom);
  }
  function configure(n,settings={}){
    if(!Number.isInteger(n)||n<1||n>10)throw RangeError('1 à 10 machines');
    const first=count===0;
    if(first){
      const limit=settings.limit??3,goal=settings.goal??3,mode=settings.mode??'mission';
      if(!Number.isInteger(limit)||limit<1||limit>10||!Number.isInteger(goal)||goal<1||goal>20||!['mission','endless'].includes(mode))throw RangeError('Configuration du quart invalide');
      Object.assign(shift,{limit,goal,mode,scenario:['q2','km3'].includes(settings.scenario)?settings.scenario:'random'});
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
      const trips=s.q2?.trips||[];
      while((o.tripCount||0)<trips.length){
        const text=trips[o.tripCount||0];o.tripCount=(o.tripCount||0)+1;o.reaction='À la remise sous tension, les voyants sont restés éteints.';record(m,'protection',text);log(m,'protection','La commande reste éteinte à la remise sous tension.');
      }
      if(o.age>=35&&o.remarks===0){o.remarks=1;log(m,'relance',m.operator+' · '+reply(m,'wait'));}
      if(o.age>=coffeeAt&&o.remarks===1){o.remarks=2;log(m,'café',m.operator+' · '+reply(m,'coffee'));}
      if(o.remarks===2&&o.age>=150+60*(o.coffeeNotes||0)){
        o.coffeeNotes=(o.coffeeNotes||0)+1;log(m,'message',m.operator+' · '+reply(m,'wait'));
      }
      const damage=s.reverser?.events||[];
      while((o.damageCount||0)<damage.length){const msg=damage[o.damageCount||0];o.damageCount=(o.damageCount||0)+1;record(m,'conséquence',msg);log(m,'protection',m.operator+' · Le levage ne répond plus.');}
      if(o.testing&&s.blockedCommand){const msg=s.phaseLabel;o.testing=false;o.retry=true;o.reaction=msg;record(m,'essai',msg);m.sim.dispatch('stop');log(m,'essai',msg);}
      if(o.testing&&s.cycleComplete&&!s.running){
        record(m,'essai','Cycle complet observé à la sortie.');
        const issues=[...(s.q2?discrepancies(s.q2):[]),...(s.reverser?kmIssues(s.reverser):[])];
        for(const [id,n] of Object.entries(o.progress||{}))if(n>0&&n<(codes.get(id)?.type==='fuse'?6:12))issues.push(codes.get(id)?.name+' · remontage inachevé');
        if(issues.length){o.testing=false;o.retry=true;record(m,'écart',issues.join(' · '));log(m,'contrôle','Cycle fonctionnel. Reprendre le contrôle de conformité au folio.');continue;}
        const report=assessment(m);(shift.reports??=[]).push(report);m.total++;shift.closed++;shift.points+=report.points;
        log(m,'clôture','Cycle complet validé. '+m.operator+' reprend son poste.');m.order=null;
      }
    }
    alarmIn-=dt;
    if(alarmIn<=0){alarm();alarmIn=28+rng()*18;}
  }
  function finish(){
    if(!count||shift.finished)return false;
    for(const m of activeOrders()){
      const partial=assessment(m);partial.partial=true;partial.points=0;partial.marks={};(shift.reports??=[]).push(partial);
    }
    shift.finished=true;changed();return true;
  }
  function measure(m,mode,a,b){
    const result=mode==='Ω'&&!m.safety.canRepair()?{status:'unsafe'}:circuit.measure(m.sim.state,mode,a,b);
    if(result.status==='unsafe'&&m.order)blocked(m,'Mesure en ohms refusée avant la consignation et la VAT.');
    if(m.order&&['open','value','floating'].includes(result.status)){
      const kmCoil=m.order.physical==='KM3'&&['Ω','VDC'].includes(mode)&&['KM3_A1','KM3_A2'].every(k=>k===a||k===b);
      const relevant=kmCoil||m.order.defects.some(id=>{const p=codes.get(id);return (mode==='Ω'||mode===(points.get(a)?.domain==='ac'?'VAC':'VDC'))&&((a===p.a&&b===p.b)||(a===p.b&&b===p.a));})
        ||(m.sim.state.q2&&mode==='VAC'&&[a,b].includes('U1_AC1')&&[a,b].includes('U1_AC2'));
      record(m,relevant&&!m.order.history?.some(e=>e.kind==='montage')?'mesure pertinente':'mesure',mode+' · '+pinName(a)+' / '+pinName(b)+' · '+(result.status==='open'?'OL · circuit ouvert':result.value??result.status)+' '+(result.unit||''));
      m.order.measurements.unshift({mode,a,b,result});changed();
    }return result;
  }
  function work(m,id){
    const part=codes.get(id),o=m.order;
    if(!o||!part)return 'Poste indisponible.';
    if(!m.safety.canRepair()||m.safety.state.repaired)return blocked(m,'Intervention verrouillée. Vérifie la consignation et la VAT.');
    if(o.physical==='KM3'&&['up-coil','down-coil','up-interlock','down-interlock'].includes(id))return 'Interviens sur le bloc inverseur de la platine.';
    if(id==='q2-fuse'&&m.sim.state.q2)return 'Interviens directement sur les bornes et les cartouches de Q2.';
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
    record(m,'montage',part.name+' · '+message);changed();return message;
  }
  function test(m){
    if(m.order?.defects.includes('q2-fuse')&&m.sim.state.q2&&m.safety.state.stage==='returned'&&!m.order.testing){
      const issues=discrepancies(m.sim.state.q2);
      if(issues.length)record(m,'écart au montage',issues.join(' · '));
      if(!m.sim.state.controlPowered){const msg='Essai sans mouvement. U1 ne fournit pas le 24 V, S5 ne tient pas.';m.order.retry=true;m.order.reaction='J’ai appuyé pour l’essai. Le pupitre reste éteint et la palette ne part pas.';record(m,'essai',msg);log(m,'essai',msg);return msg;}
    }
    if(!m.order)return 'Aucun ordre en cours.';
    if(m.safety.state.stage==='returned'&&m.sim.state.reverser?.tripped&&!m.sim.state.armed){
      const msg='Essai refusé au réarmement. Le départ de levage reste déclenché.';
      m.order.retry=true;record(m,'essai',msg);log(m,'essai',msg);return msg;
    }
    if(!m.safety.canTest())return blocked(m,'Effectue la remise en service et le réarmement S5 avant l’essai.');
    if(m.sim.state.driveSelector!=='electric')return 'Remets S8 au centre pour essayer l’élévateur KE50.';
    if(m.order.testing)return 'Essai déjà en cours.';
    // Begin the acceptance cycle from the reference pallet arrangement.
    m.sim.dispatch('restart');m.sim.dispatch('reset');
    if(!cycle(m))return 'Cycle refusé. Vérifie le pupitre.';
    m.order.testing=true;record(m,'essai','Cycle de validation lancé après réarmement.');changed();return 'Essai en cours. Observe le cycle jusqu’à la sortie de la palette.';
  }
  return {blocked,configure,advance,measure,work,test,stage,retry,physical,finishWork,record,finish,shift,numberOfFaults,get count(){return count;},get machines(){return machines.slice(0,count);},
    get events(){return events;},get unread(){return unread;},read(){unread=0;changed();},
    snapshot:()=>({version:2,shift:{...shift},count,serial,alarmIn,events,unread,machines:machines.map(m=>({order:m.order,door:m.door,coffee:m.coffee,total:m.total,simulation:m.sim.snapshot(),safety:m.safety.snapshot()}))}),
    destroy(){machines.forEach(m=>m.safety.destroy());}};
}
