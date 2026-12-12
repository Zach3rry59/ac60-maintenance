// Poste pédagogique A. Les manœuvres représentent une intervention encadrée.
// Les repères de la platine sont propres aux Ateliers. Voir docs/fiche-risques.md.
import {prepareKit,placeTool as place,stowTool,heldTool} from './hs-toolkit.js';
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
  h.pressure??=h.air?0:6;
  h.valveClosed??=!!h.air;
  h.restraint??=!!h.air;
  return h;
}
export function safetyGoal(s,inv){
  const h=s.safety;
  if(!h||s.zone!=='plant')return null;
  const goal=(id,text,title='Dépannage · A')=>({id,text,title});
  if(h.loan&&((h.complete&&!h.inspection)||s.shift!=='active'||h.returning===true))
    return goal('case004','Vise le support orange du casier 004.','Rendre les outils');
  if(h.complete||s.shift!=='active'||!s.facts.dressed)return null;
  if(!h.loan){
    const l=lineGoal(s,inv);
    if(!h.started&&['inbound','palletStock'].includes(l?.id))return null;
    return goal('jo',h.started?'Reprends la trousse auprès de Jo.':'Retrouve Jo pour le raccord A.','Ligne à l’arrêt');
  }
  if(s.cabinets?.A?.open&&h.authorized&&!h.blown&&s.line.connected&&!h.bent)
    return goal('doorA','Referme la porte avant le retour de la puissance.','Armoire A');
  if(h.cleared)return h.locked?goal('lockA','Demande la déconsignation supervisée.','Remise à disposition'):
    goal(h.notice==='chain'?'chainA':'noticeA','Reprends la signalisation et les plots.');
  if(!h.notice){
    if(!h.posts[0])return goal('markerLeft','Vise le repère au sol à gauche de A.','Baliser la zone · 0/2');
    if(!h.posts[1])return goal('markerRight','Pose le second plot. La chaîne se tendra.','Baliser la zone · 1/2');
    return goal('chainA','Vise la chaîne pour accrocher « Intervention ».','Signaler le chantier');
  }
  if(!h.separated)return goal('cutA','Vise la coupure de puissance sur la platine A.','Séparer les énergies');
  if(!h.air)return goal('airCutA','Demande la retenue et l’isolement de l’air.','Séparer les énergies');
  if(!h.locked)return goal('lockA','Prends les cadenas dans la trousse, fixe-les et garde les clés.','Condamner');
  if(!h.tagged)return goal('lockA','Accroche « Condamné » aux cadenas.','Condamner');
  if(!h.identified)return goal('plateA','Vérifie le repère d’installation A.','Identifier sur place');
  if(h.proof!==2&&h.held!=='tester')return goal('toolCase','Ouvre la trousse avec O et prends le VAT.','Contrôle du raccord');
  if(!h.proof||h.proof===1&&h.tested)return goal('vatSelf','VAT en main · clic gauche ou TEST sur le VAT.',h.tested?'Autotest après VAT':'Autotest avant VAT');
  if(!h.tested)return goal('testA','Vise le bornier X-A et place les deux pointes.','VAT au point de travail');
  if(h.bent&&s.line.connected&&!h.accepted)return goal('plugA','La fiche est tordue. Fais remplacer le cordon.','Contrôle du raccord');
  if(h.blown&&!h.bent)return s.cabinets?.A?.open?
    goal('cab/A/Q2','Vise Q2 pour remplacer la cartouche endommagée.','Commande hors service'):
    goal('doorA','Ouvre la porte de l’armoire A pour retrouver Q2.','Commande hors service');
  if(!s.line.connected)return goal(s.line.plug?'socketA':'plugA',s.line.plug?'Présente le raccord à l’embase.':'Prends le raccord de jeu en bas du pupitre.');
  return goal('plateA','Fais contrôler le remontage et libérer la zone.');
}
export function installSafety(world,s){
  if(s.zone!=='plant')return;
  const targets=[
    point('markerLeft',[-5.90,.095,-.14],'Poser le plot gauche',.26),
    point('markerRight',[-3.88,.095,-.14],'Poser le plot droit',.26),
    point('chainA',[-4.89,.59,-.08],'Accrocher la pancarte',.21),
    point('noticeA',[-4.65,2.095,-2.015],'Pancarte seule · −15 pts',.21,'deskA'),
    point('cutA',[-6.43,1.41,-2],'Séparer la puissance A',.137,'energyA'),
    point('airCutA',[-6,1.41,-2],'Isoler l’air A',.137,'energyA'),
    point('lockA',[-6.21,1.10,-2],'Condamner les coupures',.141,'energyA'),
    point('plateA',[-6.22,1.81,-2],'Identifier · A',.165,'energyA'),
    point('toolCase',[-6.219,.4,-1.757],'Ouvrir la trousse · 004',.204,'energyA'),
    point('borrow004',[-6.04,.94,2.2],'Emprunter la trousse · 004',.22,'locker'),
    point('manometer',[-6.22,.74,-1.96],'Lire le manomètre · A',.142,'energyA'),
    point('testA',[-5.29,.95,-1.98],'Bornier X-A · Points de mesure',.113,'deskA'),
    point('case004',[-6.04,.94,2.2],'Rendre la trousse · 004',.22,'locker')
  ];
  world.targets=world.targets.filter(t=>!targets.some(u=>u.id===t.id));
  world.targets.push(...targets);
  if(!world.solids.some(v=>v.id==='energyA'))world.solids.push({id:'energyA',box:[-6.72,-5.72,0,1.965,-2.64,-2.085]});
  const h=s.safety;
  const map=Object.fromEntries(targets.map(t=>[t.id,t]));
  function sync(){
    for(const t of targets)t.hidden=!h.loan||h.complete;
    map.borrow004.hidden=!h.complete||h.loan||s.shift!=='active'||!s.facts.dressed;
    map.manometer.hidden=map.testA.hidden=false;
    map.manometer.label='Manomètre A · '+Number(h.pressure??6).toFixed(1).replace('.',',')+' bar';
    if(h.loan){
      map.case004.hidden=map.toolCase.hidden=false;
      if(h.complete)return;
      map.borrow004.hidden=true;
      map.markerLeft.hidden=h.posts[0]||!!h.notice;
      map.markerRight.hidden=h.posts[1]||!!h.notice;
      map.chainA.hidden=!h.posts.every(Boolean)||h.notice==='machine';
      map.noticeA.hidden=h.notice==='chain';
      if(h.cleared)map.noticeA.label=map.chainA.label='Reprendre le balisage';
      map.lockA.label=h.cleared?'Lever la condamnation':h.locked?'Étiqueter · Condamné':'Poser les cadenas';
      map.plateA.label=!h.identified?'Identifier · A':h.bent&&!h.blown?'Valider le remontage en l’état':s.line.connected?'Vérifier la zone':'Identifier · A';
    }
  }
  sync();return sync;
}

function diagnosis(s,done=false){
  const h=s.safety;
  const penalties=[
    [h.shortcut?15:0,'pancarte seule'],
    [(h.shocks||0)*30,'décharge'],
    [(h.forced||0)*10,'fiche forcée'],
    [(h.trips||0)*15,'court-circuit, cartouche fondue'],
    [h.unverified?10:0,'raccord avant les contrôles'],
    [h.errors.length*5,h.errors.length+' geste(s) bloqué(s)']
  ].filter(([amount])=>amount);
  const score=Math.max(0,(done?100:60)-penalties.reduce((sum,[amount])=>sum+amount,0));
  const note=[done?h.trips?'Cordon et cartouche remplacés':'Raccord A vérifié':'Intervention à poursuivre',
    ...penalties.map(([points,why])=>why+' −'+points)].join(' · ');
  s.today.diagnosis={score,note};
}

export function intervention({s,inv,plant,save,speak,sound,notify,work}){
  const h=createIntervention(s);
  function say(text,id='jo'){
    speak(id,text);
    notify(text);save();
  }
  function block(id,explanation){
    if(h.loan&&!h.complete&&!h.errors.includes(id)){h.errors.push(id);diagnosis(s);}
    say(explanation||safetyGoal(s,inv)?.text||'À la prise de poste, passe me voir.');
    return false;
  }
  function alert(kind){
    h.alert={kind,step:0};
    (h.history??=[]).push({kind,day:s.day,minute:Math.floor(s.minute)});
    diagnosis(s);save();
  }
  function canUse(id){
    if(h.alert)return false;
    if(/^(start|reset)[AB]$/.test(id)){
      const door=Object.keys(s.cabinets||{}).find(k=>s.cabinets[k].open||s.cabinets[k].progress>0);
      if(door){notify('Ferme l’armoire '+door+' avant de relancer la ligne.');return false;}
    }
    const l=s.line;
    if(!h.complete&&['plugA','socketA'].includes(id)&&s.shift==='active'&&s.facts.dressed){
      if(l.hands.length)return block(id,'Pose les palettes avant de travailler.');
      if(id==='socketA'&&!l.plug){notify('L’embase de A est vide.');return false;}
      if(!l.isolatedA){
        // The unplugged machine is dark. Its damaged supply lead is live
        // upstream until separated. The cabinet itself is not a live lead.
        if(id!=='plugA'||l.connected||h.cleared)return false;
        h.shocks=(h.shocks||0)+1;
        h.authorized=false;h.proof=0;h.tested=h.identified=false;
        l.connecting=false;l.plug=0;
        plant().isolateA(true);alert('shock');return false;
      }
      if(!h.loan)return block(id,'Le responsable garde le poste. Retrouve Jo pour la trousse.');
      if(l.connected){
        if(id==='plugA'&&h.bent&&h.authorized&&!h.cleared){
          h.bent=false;h.accepted=false;
          l.plug=0;l.connected=false;l.connecting=false;
          work('diagnostic/cordon');say('Cordon détérioré écarté. Le neuf est prêt.');
        }else say(h.bent?'La fiche est déformée. Reprends les contrôles.':'Raccord en place.');
        return false;
      }
      if(!h.authorized&&!h.unverified){h.unverified=true;diagnosis(s);}
      if(id==='plugA'&&l.plug&&!l.connecting){
        if(!h.bent){h.bent=true;h.forced=(h.forced||0)+1;diagnosis(s);}
        l.connecting=true;sound('stamp');
        say('Crac… La fiche vient de rentrer de travers. Regarde le cordon avant de rendre le poste.');return false;
      }
    }
    if(!h.complete&&h.loan&&['startA','resetA'].includes(id))return block(id,'Intervention sur A. Pas de remise en marche.');
    return true;
  }
  function borrow(){
    h.loan=true;h.returning=false;h.inspection=!!h.complete;
    for(const o of h.kit)if(o.place==='casier 004')o.place='coffret';
    place(h,'case','poste A');
    if(h.kit.find(k=>k.kind==='key')?.place==='responsable de consignation')place(h,'keys','ceinture');
  }
  function measurement(result){
    if(!h.loan||h.alert||h.held!=='tester'||heldTool(h)?.kind!=='vat'||result.tool!=='tester'||!result.ok||result.station!=='A')return false;
    if(!h.identified||!h.tagged||!h.locked||!s.line.isolatedA||s.machines?.A?.state?.power||h.cleared||h.authorized)return false;
    if(result.mode==='self'){
      if(h.tested&&h.proof===1){
        h.proof=2;h.authorized=true;
        work('diagnostic/raccordA');say('VAT recontrôlé. Range-le, on peut reprendre le raccord.');
      }else{
        h.proof=1;h.tested=false;say('Le VAT répond. Vise le bornier X-A à côté de la fiche.');
      }
      return true;
    }
    if(result.mode!=='raccord'||!result.expected||!result.zero||h.proof!==1||h.tested)return false;
    h.tested=true;say('Pas de tension détectée sur X-A. Encore un clic gauche pour recontrôler le VAT.');
    return true;
  }
  function use(id){
    if(h.alert)return true;
    if(h.loan&&['clock','exit'].includes(id)&&!(id==='clock'&&s.shift==='off')){
      h.returning=true;
      say('La trousse 004 ! Tu me la rends au casier avant de filer.',id==='clock'?'bernard':'sylvie');return true;
    }
    if(id==='borrow004'&&h.complete&&!h.loan&&s.shift==='active'&&s.facts.dressed){
      if(s.line.hands.length){notify('Pose les palettes avant de prendre la trousse.');return true;}
      borrow();say('Trousse 004. Tu me la rends ici avant de sortir.','sylvie');return true;
    }
    if(id==='case004'&&h.loan){
      stowTool(h);
      if(!h.complete){
        // Custody of the site transfers to the simulated supervisor. A lock
        // never vanishes from the actual switch when tools are checked in.
        h.authorized=false;h.proof=0;h.tested=false;h.identified=false;
        place(h,'tester','coffret');diagnosis(s);
        if(!s.line.connected){s.line.connecting=false;s.line.plug=0;}
      }
      h.returning=false;h.loan=h.inspection=false;
      for(const o of h.kit)if(['coffret','main','poste A','trousse'].includes(o.place))o.place='casier 004';
      if(h.kit.find(k=>k.kind==='key')?.place!=='serrure A')place(h,'keys',h.locked?'responsable de consignation':'casier 004');
      sound('stamp');say(h.complete?'Tout est là. Même la clé !':'Je reprends la garde. Le chantier reste arrêté. Reprends la trousse avec Jo.','sylvie');
      return true;
    }
    if(h.complete||s.shift!=='active'||!s.facts.dressed)return false;
    if(id==='jo'&&!h.loan){
      if(s.line.hands.length){say('Pose tes palettes avant de prendre le coffret.');return true;}
      if(s.line.joLoad?.length||s.life?.jo){say('Laisse-moi finir ce trajet. On se retrouve devant A.');return true;}
      h.started=true;borrow();diagnosis(s);
      say(h.notice?'L’arrêt est maintenu. On reprend les vérifications.':'Trousse 004, touche O. Deux plots, une chaîne, puis la pancarte. Sur la machine seule, tu perds 15 points.');
      return true;
    }
    if(!h.loan||!['markerLeft','markerRight','chainA','noticeA','cutA','airCutA','lockA','plateA','cab/A/Q2'].includes(id))return false;
    h.returning=false;
    const goal=safetyGoal(s,inv);
    // A visible defect can be overlooked at inspection. Only applying
    // energy to a faulty circuit operates the protection.
    if(id==='plateA'&&h.bent&&s.line.connected&&h.authorized&&!h.blown&&!h.cleared)h.accepted=true;
    else if(goal?.id!==id&&!(id==='cutA'&&!h.separated)&&!(id==='noticeA'&&!h.notice)&&!(id==='markerRight'&&!h.notice)){
      block(id);return true;
    }
    switch(id){
      case 'markerLeft':case 'markerRight':{
        const i=Number(id==='markerRight');h.posts[i]=true;place(h,i?'right':'left','balisage');
        if(h.posts.every(Boolean)){place(h,'chain','balisage');say('La chaîne est tendue. Accroche la pancarte au milieu.');}
        else say('Pose le deuxième plot de l’autre côté.');
        break;
      }
      case 'chainA':case 'noticeA':
        if(h.cleared&&!h.locked){
          h.notice=null;h.posts=[false,false];h.complete=true;
          for(const k of ['chain','notice','left','right'])place(h,k,'coffret');
          diagnosis(s,true);say('Balisage rangé. Rends la trousse au casier 004. Ensuite, réarme A.');break;
        }
        h.shortcut=id==='noticeA';h.notice=h.shortcut?'machine':'chain';
        if(h.shortcut){
          h.posts=[false,false];for(const k of ['chain','left','right'])place(h,k,'coffret');
        }
        place(h,'notice',h.notice);diagnosis(s);
        say(h.shortcut?'Zone fermée par le responsable. La pancarte seule ne protège personne.':'L’équipe est prévenue. Pas de courant au pupitre ne veut pas dire absence de tension.');
        break;
      case 'cutA':
        if(s.line.running||!plant().isolateA(true)){block(id,'Le poste doit être à l’arrêt.');break;}
        h.separated=true;say('Puissance séparée. Fais retenir les charges et isoler l’air.');break;
      case 'airCutA':
        h.air=h.valveClosed=h.restraint=true;h.pressure=0;say('Manomètre à zéro. Prends les cadenas dans la trousse.');break;
      case 'lockA':
        if(h.cleared){
          if(s.cabinets?.A?.open||s.cabinets?.A?.progress>0){say('Ferme d’abord la porte de A.');return true;}
          if(!plant().isolateA(false)){block(id,'Remise à disposition impossible.');break;}
          h.locked=h.tagged=h.air=h.separated=h.restraint=h.valveClosed=false;h.pressure=6;
          if(h.bent){
            // Impact damaged the simulated command lead. Q2 protects the
            // control circuit of this very station. No unrelated B fault.
            plant().damageA(true);
            h.blown=true;h.trips=(h.trips||0)+1;
            h.accepted=h.cleared=h.identified=h.tested=h.authorized=false;h.proof=0;
            for(const k of ['power','air','tag','keys'])place(h,k,'coffret');
            alert('fuse');return true;
          }
          for(const k of ['power','air','tag','keys'])place(h,k,'coffret');
          say('Remise à disposition encadrée. La ligne reste arrêtée. Reprends le balisage.');
        }else if(!h.locked){
          h.locked=true;place(h,'power','coupure A');place(h,'air','air A');place(h,'keys','ceinture');
          say('Cadenas posés. Accroche « Condamné ». La clé reste sous contrôle.');
        }else{
          h.tagged=true;place(h,'tag','coupure A');say('Maintenant, vérifie le repère. C’est A, pas son jumeau.');
        }
        break;
      case 'plateA':
        if(!h.identified){h.identified=true;say('A confirmé. Ouvre la trousse avec O, prends le VAT puis fais un clic gauche pour l’autotest.');}
        else{
          h.authorized=false;h.cleared=true;h.proof=0;h.tested=false;
          if(h.held==='tester')stowTool(h);say('Remontage contrôlé, zone libre. Demande la déconsignation au responsable.');
        }
        break;
      case 'cab/A/Q2':
        if(!h.authorized||h.bent||!h.blown||!plant().damageA(false)){block(id);break;}
        h.blown=false;work('diagnostic/cartouche');
        say('Q2 a sa nouvelle cartouche. La cause a été traitée, on peut remonter.');break;
    }
    sound('click');save();return true;
  }
  return {canUse,use,measurement};
}
