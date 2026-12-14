// Poste pédagogique A. Les manœuvres représentent une intervention encadrée.
// Les repères de la platine sont propres aux Ateliers. Voir docs/fiche-risques.md.
import {activeCheck,checkPair,traceReading} from './hs-checks.js';
import {trainingBench} from './hs-training.js';
import {prepareKit,placeTool as place,stowTool,heldTool,canTakeTool,kitItem} from './hs-toolkit.js';
import {serviceFault} from './hs-wiring.js';
import {absent,advise} from './hs-mentor.js';
import {fitted} from './hs-lock-state.js';
import {isolation} from './hs-isolation.js';
import {flankPoint,flankSolid,q1Point,keysOnPanel} from './hs-energy.js';
import {fittedFuse,fuseGoal} from './hs-fuse-shift.js';
import {lineGoal} from './hs-delivery.js';

const manifest=[
  ['case','case','Coffret A-004'],['left','marker','Plot 1'],['right','marker','Plot 2'],
  ['chain','chain','Chaîne'],['notice','warning','Pancarte Intervention'],
  ['power','lock','Cadenas électrique'],['air','lock','Cadenas air'],['keys','key','Clés de condamnation'],
  ['tag','tag','Étiquette Condamné'],['tester','vat','VAT bipolaire']
];
const point=(id,p,label,r=.16,solid)=>({id,p,label,r,range:2.55,solid,hidden:true});
export function createIntervention(s){
  // A legacy career with a connected plug keeps the completed repair.
  if(!s.safety){
    s.safety={complete:!!s.line.connected,loan:false,posts:[false,false],notice:null,proof:0,
      errors:[],kit:manifest.map(([id,kind,ref])=>({id:'A004/'+id,kind,ref,owner:'company',place:'casier 004'}))};
    if(!s.line.connected){s.line.connecting=false;s.line.plug=0;}
  }
  const h=s.safety;
  h.kit??=manifest.map(([id,kind,ref])=>({id:'A004/'+id,kind,ref,owner:'company',place:h.loan?'coffret':'casier 004'}));
  h.posts??=[false,false];h.errors??=[];h.proof??=0;
  if(h.kit.some(k=>k.id==='A004/proof')){
    h.kit=h.kit.filter(k=>k.id!=='A004/proof');
    if(h.loan&&h.proof===1)h.held='tester';
    if(h.locked&&h.loan)place(h,'keys','ceinture');
  }
  prepareKit(h);
  h.bows??={power:fitted(h,'power'),air:fitted(h,'air')};
  h.bows.powerB??=fitted(h,'powerB');
  h.separated=!!s.line.isolatedA;
  // Le cordon accidenté du premier quart est extérieur à l’armoire.
  // Une ancienne partie balisée garde l’intervention déjà faite par l’équipe.
  h.cordFault??=!s.line.connected&&!s.line.plug&&!h.complete&&!h.notice&&!h.shocks&&!h.blown&&!h.bent;
  h.checkedFuse??={};
  h.pressure??=h.air?0:6;
  h.valveClosed??=!!h.air;
  h.restraint??=!!h.air;
  return h;
}
const lockerLoan=s=>s.safety.complete||s.facts.joFuses&&s.facts.fusesStored&&['delivered','done'].includes(s.jobs.jo);
export function safetyGoal(s,inv){
  const h=s.safety;
  if(!h||s.zone!=='plant')return null;
  const goal=(id,text,title='Dépannage · A')=>({id,text,title});
  if(h.loan&&((h.complete&&!h.inspection)||s.shift!=='active'||h.returning===true))
    return goal('case004','Vise le support orange du casier 004.','Rendre les outils');
  const fuse=fuseGoal(s);
  if(fuse)return fuse;
  if(h.complete||s.shift!=='active'||!s.facts.dressed)return null;
  if(!h.loan){
    if(lockerLoan(s))return goal('borrow004','Prends la trousse de Jo au casier 004, au vestiaire.','Ligne à l’arrêt');
    const l=lineGoal(s,inv);
    if(!h.started&&['inbound','palletStock'].includes(l?.id))return null;
    return goal('jo',h.started?'Reprends la trousse auprès de Jo.':'Retrouve Jo pour le raccord A.','Ligne à l’arrêt');
  }
  const door=s.cabinets?.A?.open;
  if(keysOnPanel(h,'B'))return goal('lockB','Reprends les clés sur Q1 de B.');
  if(fitted(h,'tagB'))return goal('lockB','L’étiquette est sur Q1 de B. Reprends-la.');
  if(fitted(h,'powerB'))return goal('bowPowerB','Le cadenas 004 est resté sur Q1 de B.');
  if(h.cleared){
    if(door)return goal('doorA','Referme la porte de A.','Armoire A');
    if(h.tagged)return goal('lockA','Reprends l’étiquette sur Q1 de A.','Remise à disposition');
    if(fitted(h,'power')||fitted(h,'air')){
      if(!fitted(h,'keys'))return goal('lockA','Prends les clés sur Q1 de A.');
      return goal(fitted(h,'power')?'bowPowerA':'bowAirA','Clique sur le cadenas pour le reprendre avec ta clé.');
    }
    if(h.bows.air||h.bows.power)return goal(h.bows.air?'bowAirA':'bowPowerA','Repousse l’anse vers le haut.');
    if(h.valveClosed)return goal('airCutA','Tourne la vanne vers la droite.');
    if(h.separated)return goal('cutA','Tourne Q1 de A vers I.');
    if(h.restraint)return goal('restraintA','Fais glisser la retenue à gauche.');
    return goal(h.notice==='chain'?'chainA':h.notice?'noticeA':'plateA','Reprends la signalisation et les plots.');
  }
  const damaged=Object.entries(s.machines?.A?.state?.service||{}).find(([,v])=>v.cut||v.loose);
  if(damaged&&h.separated){
    const [key,defect]=damaged,ref=key.split(':')[0];
    return goal(door?'cab/A/'+ref:'doorA',key+(defect.cut?' · fil coupé, reprends la pince.':' · vis desserrée, reprends le tournevis.'),'Défaut de câblage A');
  }
  if(!h.notice){
    if(!h.posts[0])return goal('markerLeft','Vise le repère au sol à gauche de A.','Baliser la zone · 0/2');
    if(!h.posts[1])return goal('markerRight','Pose le second plot. La chaîne se tendra.','Baliser la zone · 1/2');
    return goal('chainA','Vise la chaîne pour accrocher « Intervention ».','Signaler le chantier');
  }
  if(!h.restraint)return goal('restraintA','Au compresseur, glisse la retenue jaune à droite.','Retenir la pile');
  if(!h.separated)return goal('cutA','À gauche de A, tourne Q1 vers 0.','Séparer les énergies');
  if(!h.valveClosed)return goal('airCutA','Au compresseur, tourne la vanne bleue à gauche.','Séparer les énergies');
  if(!h.air)return goal('purgeA','Maintiens la purge à gauche du manomètre.','Pression résiduelle');
  for(const key of ['power','air']){
    const bow=key==='power'?'bowPowerA':'bowAirA',name=key==='power'?'électrique':'air';
    if(fitted(h,key))continue;
    if(!h.bows[key])return goal(bow,'Tire l’anse '+name+' vers le bas.','Condamner');
    if(h.held!==key)return goal('toolCase','O · Prends le cadenas '+name+'.','Condamner');
    return goal(bow,'Clique sur l’anse avec ton cadenas '+name+'.','Condamner');
  }
  if(!h.locked)return goal('lockA','Reprends les clés sous le crochet de Q1 de A.','Condamner');
  if(!h.tagged)return h.held==='tag'?goal('lockA','Accroche l’étiquette sur Q1 de A.','Condamner'):
    goal('toolCase','O · Prends l’étiquette Condamné.','Condamner');
  if(!h.identified)return goal('plateA','Vérifie le repère d’installation A.','Identifier sur place');
  if(h.proof!==2){
    if(h.held!=='tester')return goal('toolCase','O · Prends le VAT dans la trousse.','Contrôle du raccord');
    if(!h.proof||h.tested)return goal('vatSelf','VAT en main · F ou clic dans le vide.',h.tested?'Autotest après VAT':'Autotest avant VAT');
    return door?goal('cab/A/Q2','Clique sur Q2 puis sur les bornes 1 et 3.','VAT · armoire A'):
      goal('doorA','VAT en main, clique sur la poignée de A.','VAT · armoire A');
  }
  const housing=s.machines?.A?.state?.q2;
  if(!h.blown&&housing&&(!housing.closed||housing.blown.some(Boolean)||housing.fuses.some(f=>!f)))
    return goal(door?'cab/A/Q2':'doorA',!housing.closed?'Main vide · vérifie le tiroir de Q2.':'Vérifie le câblage et mesure les cartouches de Q2.','Circuit interrompu');
  if(door&&(!h.blown||h.bent))return goal('doorA','Referme la porte de A.','Armoire A');
  if(h.bent&&s.line.connected&&!h.accepted)return goal('plugA','La fiche est tordue. Fais remplacer le cordon.','Contrôle du raccord');
  if(h.blown&&!h.bent){
    const q=s.machines?.A?.state?.q2;
    if(!door)return goal('doorA','Ouvre la porte et examine Q2.','Commande hors service');
    if(q?.closed&&q.blown[1]&&!h.checkedFuse.A?.[1])return goal('cab/A/Q2','Multimètre en Ω · compare les deux cartouches de Q2.','Diagnostic');
    return goal('cab/A/Q2','Main vide · clique sur Q2 et manipule le tiroir.','Commande hors service');
  }
  if(!s.line.connected)return goal(s.line.plug?'socketA':'plugA',s.line.plug?'Présente le raccord à l’embase.':'Prends le raccord de jeu en bas du pupitre.');
  return goal('plateA','Fais contrôler le remontage et libérer la zone.');
}
export function installSafety(world,s){
  if(s.zone!=='plant')return;
  const q1=(station,name,x,y,z,label,r)=>({
    ...point(name+station,q1Point(station,[x,y,z]),label+' · '+station,r,'desk'+station),q1:true
  });
  const targets=[
    ...['A','B'].flatMap(id=>[
      q1(id,'cut',-6.43,1.41,-1.92,'Q1',.137),
      q1(id,'bowPower',-6.43,1.175,-1.93,'Anse électrique',.092),
      q1(id,'lock',-6.22,1.102,-1.94,'Crochet Q1',.105),
      q1(id,'plate',-6.43,1.81,-1.966,'Identifier',.124)
    ]),
    point('markerLeft',[-5.90,.095,-.14],'Poser le plot gauche',.26),
    point('markerRight',[-3.88,.095,-.14],'Poser le plot droit',.26),
    point('chainA',[-4.89,.59,-.08],'Accrocher la pancarte',.21),
    point('noticeA',[-4.65,2.095,-2.015],'Pancarte seule · −15 pts',.21,'deskA'),
    point('airCutA',[-6,1.41,-2],'Isoler l’air A',.137,'energyA'),
    point('bowAirA',[-6,1.175,-1.93],'Anse air',.092,'energyA'),
    point('purgeA',[-6.536,.755,-1.89],'Purger le circuit A',.105,'energyA'),
    point('toolCase',[-6.219,.4,-1.757],'Ouvrir la trousse · 004',.204,'energyA'),
    point('borrow004',[-6.04,.94,2.2],'Emprunter la trousse · 004',.22,'locker'),
    point('manometer',[-6.22,.74,-1.96],'Lire le manomètre · A',.142,'energyA'),
    point('restraintA',[-5.895,.755,-1.93],'Engager la retenue A',.116,'energyA'),
    point('case004',[-6.04,.94,2.2],'Rendre la trousse · 004',.22,'locker')
  ];
  for(const t of targets)if(t.solid==='energyA')t.p=flankPoint(t.p);
  world.targets=world.targets.filter(t=>!targets.some(u=>u.id===t.id));
  world.targets.push(...targets);
  if(!world.solids.some(v=>v.id==='energyA')){
    world.solids.push(flankSolid(),{id:'energyShelf',box:[-6.43,-6.12,0,.32,.43,1.07]});
  }
  const h=s.safety;
  const map=Object.fromEntries(targets.map(t=>[t.id,t]));
  function sync(){
    for(const t of targets)t.hidden=!h.loan||s.shift!=='active'||!s.facts.dressed;
    map.borrow004.hidden=!lockerLoan(s)||h.loan||s.shift!=='active'||!s.facts.dressed;
    for(const id of ['A','B']){
      const cut=map['cut'+id];
      cut.hidden=s.shift!=='active'||!s.facts.dressed;
      cut.label='Q1 de '+id+(s.line['isolated'+id]?' · remettre sur I':' · tourner sur 0');
    }
    map.manometer.hidden=false;
    map.manometer.label='Compresseur · '+Number(h.pressure??6).toFixed(1).replace('.',',')+' bar';
    if(h.loan){
      map.case004.hidden=false;
      map.toolCase.hidden=h.kit.find(o=>o.kind==='case')?.place!=='poste A';
      if(s.shift!=='active'||!s.facts.dressed)return;
      map.borrow004.hidden=true;
      map.markerLeft.hidden=h.posts[0]||!!h.notice;
      map.markerRight.hidden=h.posts[1]||!!h.notice;
      map.chainA.hidden=!h.posts.every(Boolean)||h.notice==='machine';
      map.noticeA.hidden=h.notice==='chain';
      const releasing=s.canal?!!h.notice:h.cleared&&!h.complete;
      map.noticeA.label=releasing?'Reprendre le balisage':'Pancarte seule · −15 pts';
      map.chainA.label=releasing?'Reprendre le balisage':'Accrocher la pancarte';
      for(const [id,key] of [['bowPowerA','power'],['bowPowerB','powerB'],['bowAirA','air']]){
        const t=map[id],lock=fitted(h,key);
        t.p[1]=lock?1.054:1.175;
        t.label=(lock?'Retirer le cadenas':!h.bows[key]?'Tirer l’anse':h.held===(key==='powerB'?'power':key)?'Accrocher le cadenas':'Repousser l’anse')+(key==='air'?' air':' · Q1 '+id.at(-1));
      }
      map.restraintA.label=h.restraint?'Retirer la retenue A':'Engager la retenue A';
      map.airCutA.label=h.valveClosed?'Ouvrir la vanne A':'Isoler l’air A';
      for(const id of ['A','B']){
        map['lock'+id].label=(keysOnPanel(h,id)?'Garder les clés':fitted(h,id==='A'?'tag':'tagB')?'Reprendre l’étiquette':'Crochet · étiquette')+' · Q1 '+id;
      }
      map.plateA.label=h.complete||!h.identified?'Identifier · A':h.bent&&!h.blown?'Valider le remontage en l’état':s.line.connected?'Vérifier la zone':'Identifier · A';
    }
  }
  sync();return sync;
}

function diagnosis(s,done=false){
  const h=s.safety;
  const penalties=[
    [(s.line.drops||0)*20,'chute de palettes'],
    [h.unmarked?25:0,'zone non signalée'],
    [h.shortcut?15:0,'pancarte seule'],
    [(h.shocks||0)*30,'décharge'],
    [(h.forced||0)*10,'fiche forcée'],
    [(h.trips||0)*15,'court-circuit, cartouche fondue'],
    [h.unverified?10:0,'contrôles incomplets'],
    [h.errors.length*5,h.errors.length+' geste(s) bloqué(s)']
  ].filter(([amount])=>amount);
  const score=Math.max(0,(done?100:60)-penalties.reduce((sum,[amount])=>sum+amount,0));
  const replaced=s.line.issues?.some(e=>e.kind==='fuseA'&&e.completed===s.day);
  const note=[done?replaced?'Q2 de A · cartouche du magasin remplacée':h.trips?'Cordon et cartouche remplacés':'Raccord A vérifié':'Intervention à poursuivre',
    ...penalties.map(([points,why])=>why+' −'+points)].join(' · ');
  s.today.diagnosis={score,note};
}

export function intervention({s,inv,plant,save,speak,sound,notify,work}){
  const h=createIntervention(s);
  function say(text,id='jo'){
    if(id!=='jo'||!absent(s))speak(id,text);
    notify(text);save();
  }
  function block(id,explanation){
    if(h.loan&&!h.complete&&!h.errors.includes(id)){h.errors.push(id);diagnosis(s);}
    say(explanation||safetyGoal(s,inv)?.text||'À la prise de poste, passe me voir.');
    return false;
  }
  function alert(kind,station='A'){
    if(h.checks)delete h.checks[station];
    h.alert={kind,station,step:0};
    (h.history??=[]).push({kind,station,day:s.day,minute:Math.floor(s.minute)});
    diagnosis(s);save();
  }
  function begin(){
    h.returning=false;
    if(s.canal||!h.complete)return;
    h.complete=h.inspection=h.cleared=h.identified=h.authorized=h.tested=false;
    h.proof=h.proof===1?1:0;h.started=true;
    diagnosis(s);
  }
  function updateAuthorization(){
    h.authorized=!!(h.proof===2&&h.identified&&h.separated&&h.locked&&h.tagged&&h.air&&h.restraint&&
      s.line.isolatedA&&!s.machines?.A?.state?.power&&!h.cleared);
  }
  function collectMarkers(keys=['chain','notice','left','right']){
    const installed=keys.filter(key=>['balisage','chain','machine','alone','noticeA'].includes(kitItem(h,key)?.place));
    if(installed.length&&!inv.caseReachable()){
      notify('Rapporte la trousse 004 pour ranger le balisage.');return false;
    }
    for(const key of installed)place(h,key,'coffret');
    return true;
  }
  function finishSite(){
    if(!collectMarkers())return false;
    h.notice=null;h.posts=[false,false];h.complete=true;
    h.cleared=h.identified=h.tested=h.authorized=false;h.proof=0;
    diagnosis(s,true);say('Poste libéré. Rends la trousse au casier 004. Ensuite, réarme A.');
  }
  function warn(kind){
    if(kind==='fall')diagnosis(s);
    advise(s,kind,speak);save();
  }
  const energy=isolation({s,h,plant,save,notify,sound,begin,alert,update:updateAuthorization,warn,finish:finishSite});
  function shock(station,kind,incoming=false){
    h.shocks=(h.shocks||0)+1;
    if(station==='A'){
      begin();h.cleared=h.authorized=h.tested=h.identified=false;h.proof=0;
      plant().isolateA(true);h.separated=true;
    }else plant().isolateB(true);
    if(incoming)plant().disconnectSupply(station);
    alert('shock',station);warn(kind);
  }
  function canUse(id){
    if(h.alert)return false;
    if(/^(start|reset)[AB]$/.test(id)){
      const station=id.at(-1),door=s.cabinets?.[station];
      if(door?.open||door?.progress>0){notify('Ferme l’armoire '+station+' avant de relancer ce poste.');return false;}
    }
    const l=s.line;
    if(!h.complete&&['plugA','socketA'].includes(id)&&s.shift==='active'&&s.facts.dressed){
      if(l.hands.length)return block(id,'Pose les palettes avant de travailler.');
      if(id==='plugA'&&l.connected&&!h.bent)return true;
      if(id==='socketA'&&!l.plug){notify('L’embase de A est vide.');return false;}
      if(h.cordFault&&!l.connected&&id==='plugA'){
        // La mise hors service par l’équipe concerne aussi le cordon dégradé.
        h.cordFault=false;
        l.connecting=false;l.plug=0;shock('A','live');return false;
      }
      if(!h.loan)return block(id,'Le responsable garde le poste. Retrouve Jo pour la trousse.');
      if(l.connected){
        if(id==='plugA'&&h.bent&&!h.cleared){
          if(!h.authorized)h.unverified=true;
          if(!plant().disconnectSupply('A'))return false;
          h.bent=false;h.accepted=false;
          work('diagnostic/cordon');say('Cordon détérioré écarté. Le neuf est prêt.');
        }else say(h.bent?'La fiche est déformée. Reprends les contrôles.':'Raccord en place.');
        return false;
      }
      if(!h.authorized&&!h.unverified){h.unverified=true;diagnosis(s);}
      if(id==='plugA'&&l.plug&&!l.connecting){
        if(!h.bent){h.bent=true;h.forced=(h.forced||0)+1;diagnosis(s);}
        l.connecting=true;sound('stamp');
        say('Crac… La fiche vient de rentrer de travers. Regarde le cordon avant de rendre le poste.');warn('plug');return false;
      }
    }
    if(!h.complete&&(h.loan||h.started)&&['startA','resetA'].includes(id)){
      const m=plant().machines.A;
      if(!l.connected||l.isolatedA||h.valveClosed||h.restraint||h.tagged||h.notice||h.posts.some(Boolean))
        return block(id,'Vérifie les énergies, la retenue et le balisage de A.');
      if(!m.controlPowered||serviceFault(m))return true; // le pupitre indique la panne physique
      if(!h.cleared)h.unverified=true;
      h.unmarked=true;finishSite();
    }
    return true;
  }
  function borrow(){
    const keys=kitItem(h,'keys')?.place==='responsable de consignation';
    if(keys&&!inv.hasSpace()){
      notify('Barre pleine · I pour ranger');return false;
    }
    h.checks={};h.loanSerial=(h.loanSerial||0)+1;
    h.loan=true;h.returning=false;h.inspection=!!h.complete;
    for(const o of h.kit)if(o.place==='casier 004')o.place=o.kind==='case'?'dos':'coffret';
    inv.sync();
    if(keys)place(h,'keys','ceinture');
    return true;
  }
  function measurement(result){
    if(!h.loan||h.alert)return false;
    if(h.held==='meter'&&heldTool(h)?.kind==='meter'&&result.tool==='meter'){
      const {station,component,mode,range,fuseIndex:i,fuseOpen,red,black}=result;
      const m=plant().machines[station],q=m?.q2;
      if(m&&mode==='probe'&&s.cabinets?.[station]?.open&&red&&black&&result.status)traceReading(s,result);
      if(!result.ok||mode!=='probe'||!s.cabinets?.[station]?.open||component!=='Q2'||!['Ω','CONT'].includes(range)||
         ![0,1].includes(i)||!q?.closed||!q.fuses[i]||m.power||q.blown[i]!==fuseOpen||
         [red,black].sort().join()!==(i?'Q2:3,Q2:4':'Q2:1,Q2:2'))return false;
      (h.checkedFuse[station]??={})[i]=fuseOpen;
      const fuse=fittedFuse(s,station,i);
      if(fuse){fuse.checked=fuseOpen?'hs':'ok';fuse.lastCheck=fuseOpen?'Coupée':'Passante';}
      notify(fuseOpen?'Circuit ouvert · cartouche '+(i+1)+' défectueuse.':'Cartouche '+(i+1)+' passante.');
      save();return false;
    }
    if(h.held!=='tester'||heldTool(h)?.kind!=='vat'||result.tool!=='tester'||!result.ok)return false;
    if(result.station==='B'||h.complete&&result.station==='A'){
      const message=checkPair(s,result);
      if(message){
        const check=activeCheck(s,result.station);
        if(result.mode==='self'&&!check.contact)check.training=!!(result.station==='B'&&trainingBench(s)&&fitted(h,'powerB')&&fitted(h,'keys'));
        notify(message);save();return true;
      }
    }
    if(result.mode==='probe'&&h.held==='tester'&&result.tool==='tester'&&result.station==='A'&&
       s.cabinets?.A?.open&&(!h.proof||!result.expected||!result.zero))warn('probe');
    if(result.station!=='A')return false;
    if(h.complete){
      if(result.mode==='self'){h.proof=1;h.tested=false;save();}
      return false;
    }
    if(h.cleared||h.proof===2)return false;
    if(result.mode==='self'){
      traceReading(s,result);
      if(h.tested&&h.proof===1&&s.line.isolatedA&&!s.machines?.A?.state?.power){
        h.proof=2;updateAuthorization();
        work('diagnostic/raccordA');
        say(h.authorized?'VAT recontrôlé. Range-le et reprends le dépannage.':'VAT recontrôlé. Il reste des vérifications sur le poste.');
      }else{
        h.proof=1;h.tested=false;say('Le VAT répond. Dans l’armoire A, Q2 est en aval de Q1.');
      }
      return true;
    }
    if(result.mode!=='probe'||result.component!=='Q2'||!result.expected||!result.zero||h.proof!==1||h.tested||
       !s.cabinets?.A?.open||!s.line.isolatedA||s.machines?.A?.state?.power)return false;
    traceReading(s,result);
    h.tested=true;say('Aucun signal sur cette paire. Recontrôle le VAT au clic gauche.');
    return true;
  }
  function use(id){
    if(h.alert)return true;
    if(h.loan&&['clock','exit'].includes(id)&&!(id==='clock'&&s.shift==='off')){
      h.returning=true;
      say('La trousse 004 ! Tu me la rends au casier avant de filer.',id==='clock'?'bernard':'sylvie');return true;
    }
    if(id==='borrow004'&&lockerLoan(s)&&!h.loan&&s.shift==='active'&&s.facts.dressed){
      if(s.line.hands.length){notify('Pose les palettes avant de prendre la trousse.');return true;}
      if(!borrow())return true;
      if(!h.complete){
        h.started=true;diagnosis(s);
        say('O pour ouvrir ma trousse. Vise les deux carrés jaunes près de A. La chaîne suivra, à toi d’accrocher la pancarte.');
        return true;
      }
      say('Trousse 004. J’ai compté les outils. Y en a. Tu me la rends ici avant de sortir.');return true;
    }
    if(id==='case004'&&h.loan){
      if(s.canal?.production&&(h.notice||h.posts?.some(Boolean))){
        notify('Rends la trousse au quai où le balisage est installé.');return true;
      }
      // Une interruption transfère la garde des équipements encore installés.
      // La restitution ne ramasse jamais une pièce perdue dans le hall.
      const missing=h.kit.filter(o=>!['coffret','trousse','dos','main','ceinture','balisage','chain','machine',
        'noticeA','alone','coupure A','coupure B','air A','serrure A','serrure B','responsable de consignation'].includes(o.place));
      if(missing.length){
        notify('Prêt 004 · à récupérer : '+missing.map(o=>o.ref+' ('+o.place+')').join(', '));
        return true;
      }
      stowTool(h);
      if(s.canal){
        if(['power','air','powerB','tag','tagB'].some(k=>fitted(h,k))){
          notify('Récupère les cadenas et les étiquettes avant de rendre la trousse.');return true;
        }
        h.notice=null;h.posts=[false,false];
        for(const k of ['chain','notice','left','right'])place(h,k,'coffret');
        const spare=inv.object('canal/froid/rechange');
        if(spare?.place==='coffret 004')inv.move(spare,'magasin/froid');
      }
      if(!h.complete){
        // Custody of the site transfers to the simulated supervisor. A lock
        // never vanishes from the actual switch when tools are checked in.
        h.authorized=false;h.proof=0;h.tested=false;h.identified=false;
        place(h,'tester','coffret');diagnosis(s);
        if(!s.line.connected){s.line.connecting=false;s.line.plug=0;}
      }
      h.returning=false;h.loan=h.inspection=false;h.proof=0;
      for(const o of h.kit)if(['coffret','main','ceinture','dos','trousse'].includes(o.place))inv.move(o,'casier 004');
      if(!keysOnPanel(h)&&!keysOnPanel(h,'B'))place(h,'keys',['power','powerB','air'].some(k=>fitted(h,k))?'responsable de consignation':'casier 004');
      sound('stamp');say(fitted(h,'powerB')||fitted(h,'tagB')?'Je reprends la garde. La condamnation reste sur B.':h.complete?'Tout est là. Même la clé !':'Je reprends la garde. Le chantier reste arrêté. Reprends la trousse avec Jo.','sylvie');
      return true;
    }
    if(s.shift!=='active'||!s.facts.dressed)return false;
    if(id==='jo'&&!h.loan&&!h.complete){
      if(s.line.hands.length){say('Pose tes palettes avant de prendre le coffret.');return true;}
      if(s.line.joLoad?.length||s.life?.jo){say('Laisse-moi finir ce trajet. On se retrouve devant A.');return true;}
      if(!borrow())return true;
      h.started=true;diagnosis(s);
      say(h.notice?'L’arrêt est maintenu. On reprend les vérifications.':'J’ai compté les outils. Y en a. O ouvre la trousse 004. Deux plots, une chaîne, puis la pancarte.');
      return true;
    }
    if(s.canal&&id==='plateA'){notify('Poste A · Q1 · '+(s.line.isolatedA?'0':'I')+(s.line.connected?' · fiche raccordée':' · fiche retirée'));return true;}
    if(id==='plateB'){notify('Poste B · Q1 · '+(s.line.isolatedB?'0':'I')+(s.line.connectedB?' · fiche raccordée':' · fiche retirée'));return true;}
    const handle={cutA:'power',cutB:'powerB',airCutA:'valve',restraintA:'retain',purgeA:'vent'};
    if((h.loan||id==='cutA'||id==='cutB')&&Object.hasOwn(handle,id)){energy(handle[id],2);return true;}
    if(!h.loan||!['markerLeft','markerRight','chainA','noticeA','plateA','cab/A/Q2'].includes(id))return false;
    if(id==='cab/A/Q2'&&!h.blown)return false;
    if(id==='chainA'&&!h.posts.every(Boolean))return false;
    if(id==='markerLeft'||id==='markerRight'){
      const i=Number(id==='markerRight');
      if(h.posts[i])return true;
      const needed=[i?'right':'left'];
      if(h.posts[1-i])needed.push('chain');
      const missing=needed.find(k=>!canTakeTool(h,k));
      if(missing){
        notify(kitItem(h,missing).ref+' hors de portée. Rapporte la pièce ou la trousse 004.');return true;
      }
    }
    if((id==='chainA'||id==='noticeA')&&!h.cleared&&!h.notice&&!canTakeTool(h,'notice')){
      notify('Pancarte hors de portée. Rapporte la pièce ou la trousse 004.');return true;
    }
    if(!h.cleared||h.locked||h.complete||!['chainA','noticeA'].includes(id))begin();
    switch(id){
      case 'markerLeft':case 'markerRight':{
        const i=Number(id==='markerRight');h.posts[i]=true;place(h,i?'right':'left','balisage');
        if(h.posts.every(Boolean)){place(h,'chain','balisage');say('La chaîne est tendue. Accroche la pancarte au milieu.');}
        else say('Pose le deuxième plot de l’autre côté.');
        break;
      }
      case 'chainA':case 'noticeA':
        if(s.canal&&h.notice){
          if(!collectMarkers())break;
          h.notice=null;h.posts=[false,false];
          notify('Balisage rangé dans la trousse.');break;
        }
        if(h.cleared){
          if(h.locked||h.tagged||h.separated||h.valveClosed||h.restraint||s.cabinets.A.open){notify(safetyGoal(s,inv).text);break;}
          finishSite();break;
        }
        if(id==='noticeA'&&!collectMarkers(['chain','left','right']))break;
        h.notice=id==='noticeA'?'machine':'chain';
        if(h.notice==='machine'){
          h.shortcut=true;
          h.posts=[false,false];
        }
        place(h,'notice',h.notice);diagnosis(s);
        if(h.cordFault){
          h.cordFault=false;
          say('Signalement reçu. L’équipe a remplacé le cordon abîmé. Q1 agit sur l’armoire, le câble arrive avant lui.','sylvie');
        }else say(h.notice==='machine'?'Zone fermée par le responsable. La pancarte seule ne protège personne.':'L’équipe est prévenue. Pas de courant au pupitre ne veut pas dire absence de tension.');
        break;
      case 'plateA':
        if(!h.identified){
          h.identified=true;
          say(h.proof===2?'Poste A confirmé.':'A confirmé. O ouvre la trousse. Teste le VAT en main au clic gauche.');
        }else if(!s.line.connected||h.blown||h.cleared){
          say(safetyGoal(s,inv)?.text||'Poste A confirmé.');
        }else{
          if(!h.authorized)h.unverified=true;
          if(h.bent)h.accepted=true;
          h.authorized=false;h.cleared=true;h.proof=0;h.tested=false;
          if(h.held==='tester')stowTool(h);
          if(!h.notice&&!h.restraint&&!h.valveClosed&&!h.separated&&!h.tagged){h.unmarked=true;finishSite();}
          else say('Remontage présenté. '+safetyGoal(s,inv).text);
        }
        break;
      case 'cab/A/Q2':
        if(!h.blown||!plant().damageA(false)){block(id);break;}
        h.blown=false;work('diagnostic/cartouche');
        say('Q2 a sa nouvelle cartouche. La cause a été traitée, on peut remonter.');break;
    }
    updateAuthorization();sound('click');save();return true;
  }
  return {canUse,use,measurement,begin,energy,shock,warn};
}
