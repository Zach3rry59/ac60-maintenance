// Poste pédagogique A. Les manœuvres représentent une intervention encadrée.
// Les repères de la platine sont propres aux Ateliers. Voir docs/fiche-risques.md.
import {lineGoal} from './hs-delivery.js';

const manifest=[
  ['case','case','Coffret A-004'],['left','marker','Plot 1'],['right','marker','Plot 2'],
  ['chain','chain','Chaîne'],['notice','warning','Pancarte Intervention'],
  ['power','lock','Cadenas électrique'],['air','lock','Cadenas air'],['keys','key','Clés de condamnation'],
  ['tag','tag','Étiquette Condamné'],['tester','vat','VAT bipolaire'],['proof','proof','Unité de contrôle']
];
const place=(h,key,location)=>{h.kit.find(o=>o.id==='A004/'+key).place=location;};
const point=(id,p,label,r=.16,solid)=>({id,p,label,r,range:2.55,solid,hidden:true});
export function createIntervention(s){
  // A legacy career with a connected plug keeps the completed repair.
  if(!s.safety){
    s.safety={complete:!!s.line.connected,loan:false,posts:[false,false],notice:null,proof:0,
      errors:[],kit:manifest.map(([id,kind,ref])=>({id:'A004/'+id,kind,ref,owner:'company',place:'casier 004'}))};
    if(!s.line.connected){s.line.connecting=false;s.line.plug=0;}
  }
  return s.safety;
}
export function safetyGoal(s,inv){
  const h=s.safety;
  if(!h||s.zone!=='plant')return null;
  const goal=(id,text,title='Dépannage · A')=>({id,text,title});
  if(h.loan&&(h.complete||s.shift!=='active'||h.returning===true))
    return goal('case004','Vise le support orange du casier 004.','Rendre les outils');
  if(h.complete||s.shift!=='active'||!s.facts.dressed)return null;
  if(!h.loan){
    const l=lineGoal(s,inv);
    if(!h.started&&['inbound','palletStock'].includes(l?.id))return null;
    return goal('jo',h.started?'Reprends la trousse auprès de Jo.':'Retrouve Jo pour le raccord A.','Ligne à l’arrêt');
  }
  if(h.cleared)return h.locked?goal('lockA','Demande la déconsignation supervisée.','Remise à disposition'):
    goal(h.notice==='chain'?'chainA':'noticeA','Reprends la signalisation et les plots.');
  if(!h.notice){
    if(!h.posts[0])return goal('markerLeft','Vise le repère au sol à gauche de A.','Baliser la zone · 0/2');
    if(!h.posts[1])return goal('markerRight','Pose le second plot. La chaîne se tendra.','Baliser la zone · 1/2');
    return goal('chainA','Vise la chaîne pour accrocher « Intervention ».','Signaler le chantier');
  }
  if(!h.separated)return goal('cutA','Vise la coupure de puissance sur la platine A.','Séparer les énergies');
  if(!h.air)return goal('airCutA','Demande la retenue et l’isolement de l’air.','Séparer les énergies');
  if(!h.locked)return goal('lockA','Pose les cadenas sur les deux coupures.','Condamner');
  if(!h.tagged)return goal('lockA','Accroche « Condamné » aux cadenas.','Condamner');
  if(!h.identified)return goal('plateA','Vérifie le repère d’installation A.','Identifier sur place');
  if(!h.proof)return goal('proveA','Teste le VAT sur son unité de contrôle.','Contrôle avant VAT');
  if(!h.tested)return goal('testA','Vise les deux plots de contrôle du raccord A.','VAT au point de travail');
  if(h.proof!==2)return goal('proveA','Contrôle à nouveau le VAT sur son unité.','Contrôle après VAT');
  if(h.bent&&s.line.connected&&!h.accepted)return goal('plugA','La fiche est tordue. Fais remplacer le cordon.','Contrôle du raccord');
  if(h.blown&&!h.bent)return goal('fuseA','Vise Q2 sur la platine pour demander le remplacement.','Commande hors service');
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
    point('proveA',[-6.23,.72,-2],'Contrôler le VAT',.15,'energyA'),
    point('testA',[-5.29,.95,-1.98],'Vérifier l’absence de tension',.113,'deskA'),
    point('fuseA',[-6.22,2.053,-1.968],'Q2 · Faire remplacer la cartouche',.17,'energyA'),
    point('case004',[-6.04,.94,2.2],'Rendre la trousse · 004',.22,'locker')
  ];
  world.targets=world.targets.filter(t=>!targets.some(u=>u.id===t.id));
  world.targets.push(...targets);
  if(!world.solids.some(v=>v.id==='energyA'))world.solids.push({id:'energyA',box:[-6.72,-5.72,0,1.965,-2.64,-2.085]});
  const h=s.safety;
  const map=Object.fromEntries(targets.map(t=>[t.id,t]));
  function sync(){
    for(const t of targets)t.hidden=!h.loan||h.complete;
    if(h.loan){
      map.case004.hidden=false;
      if(h.complete)return;
      map.fuseA.hidden=!h.blown;
      map.markerLeft.hidden=h.posts[0]||!!h.notice;
      map.markerRight.hidden=h.posts[1]||!!h.notice;
      map.chainA.hidden=!h.posts.every(Boolean)||h.notice==='machine';
      map.noticeA.hidden=h.notice==='chain';
      if(h.cleared)map.noticeA.label=map.chainA.label='Reprendre le balisage';
      map.lockA.label=h.cleared?'Lever la condamnation':h.locked?'Étiqueter · Condamné':'Poser les cadenas';
      map.plateA.label=!h.identified?'Identifier · A':h.bent&&!h.blown?'Valider le remontage en l’état':s.line.connected?'Vérifier la zone':'Identifier · A';
      map.proveA.label=h.proof?'Recontrôler le VAT':'Tester le VAT';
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
  function use(id){
    if(h.alert)return true;
    if(h.loan&&['clock','exit'].includes(id)&&!(id==='clock'&&s.shift==='off')){
      h.returning=true;
      say('La trousse 004 ! Tu me la rends au casier avant de filer.',id==='clock'?'bernard':'sylvie');return true;
    }
    if(id==='case004'&&h.loan){
      if(!h.complete){
        // Custody of the site transfers to the simulated supervisor. A lock
        // never vanishes from the actual switch when tools are checked in.
        h.authorized=false;h.proof=0;h.tested=false;h.identified=false;
        place(h,'tester','coffret');diagnosis(s);
        if(!s.line.connected){s.line.connecting=false;s.line.plug=0;}
      }
      h.returning=false;h.loan=false;
      for(const o of h.kit)if(['coffret','main','poste A','trousse'].includes(o.place))o.place='casier 004';
      place(h,'keys',h.locked?'responsable de consignation':'casier 004');
      sound('stamp');say(h.complete?'Tout est là. Même la clé !':'Je reprends la garde. Le chantier reste arrêté. Reprends la trousse avec Jo.','sylvie');
      return true;
    }
    if(h.complete||s.shift!=='active'||!s.facts.dressed)return false;
    if(id==='jo'&&!h.loan){
      if(s.line.hands.length){say('Pose tes palettes avant de prendre le coffret.');return true;}
      if(s.line.joLoad?.length||s.life?.jo){say('Laisse-moi finir ce trajet. On se retrouve devant A.');return true;}
      h.started=true;h.loan=true;
      for(const o of h.kit)if(o.place==='casier 004')o.place='coffret';
      place(h,'case','poste A');place(h,'keys','trousse');diagnosis(s);
      say(h.notice?'L’arrêt est maintenu. On reprend les vérifications.':'Poste A à l’arrêt. Voici ta trousse. Deux plots, une chaîne, puis la pancarte. Sur la machine seule, tu perds 15 points.');
      return true;
    }
    if(!h.loan||!['markerLeft','markerRight','chainA','noticeA','cutA','airCutA','lockA','plateA','proveA','testA','fuseA'].includes(id))return false;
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
        h.air=true;say('Retenue, isolement, purge et contrôle simulés. Maintenant on verrouille les deux coupures.');break;
      case 'lockA':
        if(h.cleared){
          if(!plant().isolateA(false)){block(id,'Remise à disposition impossible.');break;}
          h.locked=h.tagged=h.air=h.separated=false;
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
          h.locked=true;place(h,'power','coupure A');place(h,'air','air A');place(h,'keys','trousse');
          say('Cadenas posés. Accroche « Condamné ». La clé reste sous contrôle.');
        }else{
          h.tagged=true;place(h,'tag','coupure A');say('Maintenant, vérifie le repère. C’est A, pas son jumeau.');
        }
        break;
      case 'plateA':
        if(!h.identified){h.identified=true;say('A confirmé. Vérifie le VAT sur son unité. Le multimètre reste rangé.');}
        else{
          h.authorized=false;h.cleared=true;h.proof=0;h.tested=false;
          place(h,'tester','coffret');say('Remontage contrôlé, zone libre. Demande la déconsignation au responsable.');
        }
        break;
      case 'fuseA':
        if(!h.authorized||h.bent||!h.blown||!plant().damageA(false)){block(id);break;}
        h.blown=false;work('diagnostic/cartouche');
        say('Le service a remplacé la cartouche de Q2. La cause a été traitée, on peut remonter.');break;
      case 'proveA':
        if(h.tested){
          h.proof=2;h.authorized=true;place(h,'tester','coffret');
          work('diagnostic/raccordA');say('VAT recontrôlé. Le responsable valide la suite pour ce raccord de jeu.');
        }else{h.proof=1;place(h,'tester','main');say('Le VAT répond. Vise le point de contrôle A.');}
        break;
      case 'testA':
        if(!h.identified||!h.tagged||!h.locked||!s.line.isolatedA||s.machines?.A?.state?.power||h.proof!==1){
          block(id,'Conditions de vérification non réunies.');break;
        }
        h.tested=true;say('Absence de tension sur les points simulés. Recontrôle le VAT.');break;
    }
    sound('click');save();return true;
  }
  return {canUse,use};
}
