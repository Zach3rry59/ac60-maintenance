import {restraintAt} from './ac60-site-assets.js';
import {AC60DiagnosticModel} from './ac60-electrical.js';
import {newIntervention,refuseManeuver} from './builder-traffic-service.js';

// Scope: the AC60 mission's low-voltage conveyor command terminals only.
// The machine's mains input remains live upstream of Q1. The simulated
// two-pole tester and its proving unit are separate from the multimeter.
const stations=['DC_PLUS','DC_ZERO','OUT_BUS','OUT_ZERO','FEED_OUT','EJECT_OUT','LI1','LI2','LI_COM','U_A1','U_A2'];
const steps=[
  ['begin','Identifier l’AC60 et demander la mise à disposition'],
  ['stop','Arrêter les commandes et prévenir Jo'],
  ['secure-load','Faire retenir la palette, la pile et l’élévateur'],
  ['separate','Séparer l’alimentation électrique par Q1'],
  ['lock-electric','Condamner Q1 ouvert et identifier le cadenas'],
  ['separate-air','Isoler l’arrivée d’air par 0V11'],
  ['lock-air','Condamner 0V11 en position d’isolement'],
  ['vent','Purger les volumes pneumatiques du poste'],
  ['check-air','Contrôler la pression résiduelle et la retenue des charges'],
  ['identify','Repérer le circuit de commande du convoyeur et la zone KM3'],
  ['prove-before','Contrôler le fonctionnement du VAT avant usage'],
  ['vat','Effectuer la VAT au point de travail'],
  ['prove-after','Contrôler à nouveau le fonctionnement du VAT'],
  ['clear','Vérifier le remontage, évacuer les outils et libérer la zone'],
  ['air-return','Faire déconsigner l’air et rétablir la pression sous contrôle'],
  ['release-load','Faire vérifier la tenue des charges puis retirer les retenues'],
  ['unlock','Lever la condamnation électrique du scénario'],
  ['return','Autoriser la remise en service et refermer Q1']
];
const labels=Object.fromEntries(steps);
function initial(){
  const {unsafeAttempts,lastUnsafe}=newIntervention();
  return {version:1,next:0,stage:'service',spontaneous:null,repaired:false,unsafeAttempts,lastUnsafe,
    inHand:'',electricLocked:false,airIsolated:false,airLocked:false,residualAir:true,loadSecured:false,
    vatVerified:false,message:'Diagnostic sur les points 24 V accessibles du convoyeur.'};
}
function restored(saved){
  const valid=saved?.version===1&&Number.isInteger(saved.next)&&saved.next>=0&&saved.next<=steps.length;
  if(!valid)return initial();
  const s=initial(),done=id=>saved.next>steps.findIndex(([k])=>k===id);
  return {...s,tips:saved.next===11?saved.tips:undefined,inHand:['Q1','0V11'].includes(saved.inHand)?saved.inHand:'',next:saved.next,stage:!saved.next?'service':!done('prove-after')?'intervention':
    !done('clear')?'isolated':!done('return')?'restoring':'returned',
    unsafeAttempts:Math.max(0,Number.isInteger(saved.unsafeAttempts)?saved.unsafeAttempts:0),
    lastUnsafe:typeof saved.lastUnsafe==='string'?saved.lastUnsafe.slice(0,400):'',
    spontaneous:saved.spontaneous===true?true:saved.spontaneous===false?false:null,
    repaired:done('prove-after')&&saved.repaired===true,
    electricLocked:done('lock-electric')&&!done('unlock'),airLocked:done('lock-air')&&!done('air-return'),
    airIsolated:(!saved.next||done('return'))?!!saved.airIsolated:done('separate-air')&&!done('air-return'),residualAir:!done('vent')||done('air-return'),
    loadSecured:done('secure-load')&&!done('release-load'),vatVerified:done('prove-after')&&!done('clear'),
    message:typeof saved.message==='string'?saved.message.slice(0,400):s.message};
}

export function createMissionSafety({simulation,saved,operator='Jo',scope='mission',inventory,stationId,onBlocked=()=>{},onChange=()=>{}}){
  const state=restored(saved);
  Object.defineProperty(state,'blocked',{enumerable:true,get:()=>state.unsafeAttempts});
  // The legacy exercise has no inventory. In the workshop a confirmation
  // alone cannot secure a load, including after a saved game is restored.
  const protectedLoad=()=>state.loadSecured&&(!inventory||!!restraintAt(inventory,stationId));
  let host=null,internal=false;
  const formatStep=text=>text.replaceAll('Jo',operator).replace('le circuit de commande du convoyeur et la zone KM3',scope==='factory'?'le poste et les points de travail de l’ordre':'le circuit de commande du convoyeur et la zone KM3');
  function draw(){
    if(!host)return;
    const doc=host.ownerDocument,el=(tag,txt)=>{const n=doc.createElement(tag);n.textContent=txt;return n;};
    const status=el('p',formatStep(state.message));status.setAttribute('role','status');
    let panel=host.querySelector('[data-mission-safety]');
    if(!panel){panel=doc.createElement('section');panel.dataset.missionSafety='';host.append(panel);}
    panel.replaceChildren(el('h3','Consignation du poste AC60'),status);
    panel.append(el('p',(scope==='factory'?'Zone de travail de ce palettiseur.':'Zone simulée du convoyeur et du contacteur KM3.')+' Le sectionneur Q1 laisse son amont sous tension. La retenue des charges et la purge pneumatique ont leurs propres contrôles.'));
    if(state.stage==='isolated')panel.append(el('strong',state.repaired?'Réparation enregistrée. Préparer la remise en service.':'Le poste est disponible pour l’intervention dans l’armoire.'));
    const next=steps[state.next];
    if(next&&(state.stage!=='isolated'||state.repaired)){
      const [id,caption]=next;
      const targets={begin:'Ordre de travail',stop:'Arrêt du pupitre','secure-load':'Retenues de charge',separate:'Poignée Q1','lock-electric':'Œillet Q1','separate-air':'Vanne 0V11','lock-air':'Œillet 0V11',vent:'Purge', 'check-air':'Manomètre',identify:'Plaque AC60','prove-before':'Unité de contrôle','vat':'Points de travail','prove-after':'Unité de contrôle',clear:'Capot de protection','air-return':'Clé du cadenas air','release-load':'Retenues de charge',unlock:'Clé du cadenas Q1',return:'Poignée Q1'};
      const work=el('div','');work.className='br-safety';
      const targetBtn=(text,fn,key)=>{const b=el('button',text);b.type='button';b.dataset.safetyObject=key;b.onclick=fn;work.append(b);return b;};
      const lock=id==='lock-electric'||id==='lock-air';
      const want=id==='lock-electric'?'Q1':'0V11';
      if(lock&&!state.inHand)targetBtn('Prendre le cadenas personnel · '+want,()=>{state.inHand=want;feedback(true,'Cadenas '+want+' en main. Pose-le sur l’œillet correspondant.');},'rack');
      const nearby=lock?['Œillet Q1','Œillet 0V11']:Array.from(new Set([targets[id],...(['begin','stop','secure-load'].includes(id)?['Ordre de travail','Arrêt du pupitre','Retenues de charge']:['Poignée Q1','Vanne 0V11','Unité de contrôle'])]));
      panel.append(el('strong',formatStep(caption)));
      for(const location of nearby){
        const b=targetBtn(location,()=>{
          if(location!==targets[id])return feedback(false,'Ce geste concerne '+targets[id]+'.');
          if(lock&&state.inHand!==want)return feedback(false,'Prends d’abord ton cadenas sur le râtelier.');
          if(lock)state.inHand='';
          act(id);
        },location);
        if(location===targets[id])b.dataset.safetyAction=id;
      }
      if(lock){
        const rack=work.querySelector('[data-safety-object=rack]');
        if(rack){rack.draggable=true;rack.ondragstart=e=>e.dataTransfer.setData('text/plain','padlock:'+want);}
        for(const eye of work.querySelectorAll('[data-safety-object^="Œillet"]')){
          eye.ondragover=e=>e.preventDefault();eye.ondrop=e=>{
            e.preventDefault();if(e.dataTransfer.getData('text/plain')!=='padlock:'+want)return;
            state.inHand=want;eye.click();
          };
        }
      }
      panel.append(work);
    }
    if(state.next){
      const details=el('details',''),summary=el('summary','Opérations réalisées'),list=el('ol','');
      steps.slice(0,state.next).forEach(([,s])=>list.append(el('li',formatStep(s))));details.append(summary,list);panel.append(details);
    }
  }
  function feedback(ok,message){
    message=formatStep(message);state.message=message;draw();onChange({...state});
    return {ok,message};
  }
  function refuse(message){
    refuseManeuver(state,message);
    if(state.spontaneous===null)state.spontaneous=false;
    return feedback(false,message);
  }
  function commandReason(action){
    if(internal||state.stage==='returned'||state.stage==='service')return '';
    const emergency={'estop-right':'S6','estop-left':'S7'}[action];
    if(action==='stop'||(action==='power'&&simulation.state.power)||
      (action==='estop'&&!simulation.state.estop)||(emergency&&!simulation.state.openGuards.includes(emergency)))return '';
    return 'Intervention en cours. Utiliser les opérations de déconsignation avant toute réalimentation ou commande de mouvement.';
  }
  const removeGuard=simulation.guardCommands(action=>{const reason=commandReason(action);if(reason){refuse(reason);onBlocked(reason);}return reason;});
  function inProcedure(action){
    internal=true;
    try {return simulation.dispatch(action);} finally {internal=false;}
  }
  function vatAtWork(){
    if(simulation.state.power||!state.electricLocked)return false;
    if(scope==='factory'){
      for(const pin of AC60DiagnosticModel.points.filter(p=>!p.upstream)){
        const mode=pin.domain==='ac'?'VAC':'VDC', ref=pin.domain==='ac'?'Q1_N':'M0';
        const reading=AC60DiagnosticModel.measure(simulation.state,mode,pin.id,ref);
        if(reading.status!=='value'||reading.value!==0)return false;
      }
    }
    const poles=['KM1_L1','KM1_L2','KM1_L3','M3_U','M3_V','M3_W','KM1_N'];
    for(let i=0;i<poles.length;i++)for(const other of poles.slice(i+1)){
      const reading=AC60DiagnosticModel.measure(simulation.state,'VAC',poles[i],other);
      if(reading.status!=='value' || reading.value!==0)return false;
    }
    // The 0 V / PE bonding is documented on the distribution sheet. The
    // check covers both polarities and each accessible pair, including
    // the two ends of the conductor if a concealed break is present.
    for(let i=0;i<stations.length;i++)for(let j=i+1;j<stations.length;j++){
      for(const range of ['VDC','VAC']){
        const r=AC60DiagnosticModel.measure(simulation.state,range,stations[i],stations[j]);
        if(r.status!=='value'||Math.abs(r.value)>0)return false;
      }
    }
    return true;
  }
  const ready=()=>state.stage==='isolated'&&!simulation.state.power&&state.electricLocked&&state.airLocked&&
    !state.residualAir&&protectedLoad()&&state.vatVerified;
  function act(id){
    if(!Object.hasOwn(labels,id))return feedback(false,'Opération inconnue.');
    if(steps[state.next]?.[0]!==id)return refuse('Opération bloquée. '+(steps[state.next]?.[1]||'La remise en service est terminée.')+'.');
    if(inventory&&state.loadSecured&&!protectedLoad())
      return refuse('Retenue du poste absente. Fais vérifier la mise en sécurité par le formateur.');
    if(inventory&&['prove-before','vat','prove-after'].includes(id)){
      const vat=inventory.object('vat');
      if(vat?.kind!=='vat'||vat.place!=='main')return refuse('Prends le VAT en main avant son contrôle.');
    }
    let message=labels[id]+'.';
    switch(id){
      case 'begin':
        state.stage='intervention';state.spontaneous ??=state.unsafeAttempts===0;
        message='Ordre de travail identifié. Jo s’écarte du poste. La mise en sécurité est engagée.';break;
      case 'stop':
        if(simulation.state.running||simulation.state.waitingForStep)inProcedure('stop');
        break;
      case 'secure-load':
        if(simulation.state.running)return refuse('Attendre l’arrêt du mouvement avant de sécuriser la charge.');
        if(inventory){
          const restraint=restraintAt(inventory,stationId,'main');
          if(!restraint)return refuse('Il faut la retenue mécanique adaptée et vérifiée pour ce poste. Prends-la au râtelier.');
          inventory.move(restraint,'poste/'+stationId+'/retained');
          inventory.kit.active=1;
          state.loadSecured=true;
          message=restraint.id+' en place. Retenue simulée confirmée par l’intervenant autorisé.';
          break;
        }
        state.loadSecured=true;message='Dans ce scénario, l’intervenant autorisé confirme la retenue mécanique de la pile, de la palette et du plateau depuis la zone protégée.';break;
      case 'separate':
        if(simulation.state.power&&!inProcedure('power'))return refuse('Q1 n’a pas pu être ouvert.');
        message='Q1 ouvert. La partie amont reste alimentée.';break;
      case 'lock-electric':
        if(simulation.state.power)return refuse('Q1 doit être ouvert pour être condamné.');
        state.electricLocked=true;break;
      case 'separate-air':state.airIsolated=true;break;
      case 'lock-air':state.airLocked=true;break;
      case 'vent':
        if(!state.loadSecured)return refuse('Faire retenir les charges avant toute purge.');
        state.residualAir=false;message='La purge simulée met les volumes concernés à l’échappement.';break;
      case 'check-air':
        if(state.residualAir||!state.airLocked||!state.loadSecured)return refuse('Pression ou mouvement résiduel à contrôler.');
        message='Le contrôle simulé confirme une pression aval nulle et la retenue de la charge.';break;
      case 'prove-before':delete state.tips;message=scope==='factory'?'Autotest du VAT réussi. Les pointes sont prêtes.':'Le VAT bipolaire dédié répond sur son unité de vérification simulée.';break;
      case 'vat':
        if(!vatAtWork())return refuse('La VAT n’a pas confirmé l’absence de tension au point de travail.');
        message=(scope==='factory'?'VAT simulée sur les points de travail de l’ordre. ':'VAT simulée sur la commande et la zone KM3. ')+
          'Aucune tension de service détectée entre les points de travail contrôlés. Recontrôler le VAT.';break;
      case 'prove-after':
        if(!vatAtWork())return refuse('L’état électrique a changé. Vérifier la consignation.');
        delete state.tips;state.vatVerified=true;state.stage='isolated';message='Le VAT répond au contrôle après usage. Intervention autorisée sur la zone identifiée du jeu.';break;
      case 'clear':
        if(!state.repaired)return refuse('La remise en état et la fermeture de l’armoire restent à valider.');
        state.stage='restoring';state.vatVerified=false;
        message='L’intervenant confirme la fin des travaux et les protections remontées. Jo confirme la zone libre.';break;
      case 'air-return':
        state.airLocked=false;state.airIsolated=false;state.residualAir=true;
        message='La consignation pneumatique est levée sur autorisation. La remise en pression se déroule avec les retenues en place.';break;
      case 'release-load':
        if(inventory){
          const restraint=restraintAt(inventory,stationId);
          if(!state.residualAir||state.airIsolated||!restraint)return refuse('La tenue de la charge reste à confirmer.');
          inventory.hold(restraint);
          message=restraint.id+' en main. Range-la au râtelier.';
        }
        state.loadSecured=false;break;
      case 'unlock':state.electricLocked=false;break;
      case 'return':
        if(!simulation.state.power&&!inProcedure('power'))return refuse('La remise sous tension est refusée par le modèle de la machine.');
        state.stage='returned';message='Q1 fermé volontairement. Réarmer par S5 puis donner un nouvel ordre d’amenée.';break;
    }
    state.next++;return feedback(true,message);
  }
  function repair(fn){
    if(!ready())return refuse('Réparation bloquée. Le circuit identifié doit être condamné et vérifié au VAT. L’air doit être isolé et purgé, la charge retenue.');
    if(typeof fn!=='function'||fn()===false)return feedback(false,'Intervention effectuée. Vérifier le point choisi et la liaison.');
    state.repaired=true;return feedback(true,'Réparation enregistrée hors énergie. Fermer l’armoire et préparer la remise en service.');
  }
  // An inconsistent restored machine must never become repairable on the
  // strength of an old saved VAT. Repeat isolation and all checks.
  if(state.next>3&&state.stage!=='returned'&&simulation.state.power){
    state.next=3;state.stage='intervention';state.electricLocked=false;state.vatVerified=false;state.repaired=false;
  }
  const canTest=()=>state.stage==='returned'&&state.repaired&&simulation.state.power&&simulation.state.armed&&simulation.state.safetyHealthy;
  return {state,act,repair,canRepair:ready,canTest,canCommand:action=>!commandReason(action),snapshot:()=>({...state}),
    render(target){host=target;draw();},destroy(){removeGuard();host=null;}};
}
