import {openEvidence} from './hs-evidence-view.js';
import {available} from './hs-evidence.js';
import {morningChoice,meetTeam,acceptNight,nightAction} from './hs-after.js';
import {takeColdSpare} from './hs-fuse-shift.js';
import {acceptOrder,reportOrder,decideCase,enterSite,leaveSite,siteExitReason,nightAt17,siteNames,canalGoal} from './hs-canal.js';
import {openCanalShop} from './hs-canal-shop.js';
import {openCanalBoard} from './hs-canal-board.js';
import {sheet} from './hs-title.js';

export function canalPlay({s,inv,notify,save,sound,modal,close,changeZone,help}){
  const guide=id=>{close();help(id);};
  function inspect(id,done=close){
    sound('paper');
    modal('evidence',host=>openEvidence(host,{s,id,close:done,save,sound}));
  }
  function board(){
    modal('orders',host=>openCanalBoard(host,{
      s,close,sound,guide,inspect:id=>inspect(id,board),
      select(id){
        if(!acceptOrder(s,id))return;
        sound('stamp');close('Bon accepté · '+siteNames[id]+'. G pour y aller.');
      },
      report(){
        if(!reportOrder(s))return;
        sound('coin');board();
      },
      decide(choice){
        if(!decideCase(s,choice))return;
        save();sound('phone');close('Accusé de réception · Un message d’Inès t’attend.');
      }
    }));
  }
  function page(title,text,choices,tag='Le Canal  /  Quai des Fondeurs'){
    modal('morning',host=>{
      const card=sheet(host,title,text,choices);
      card.querySelector('small').textContent=tag;
    });
  }
  function denouement(id){
    if(!meetTeam(s,id))return;
    sound('paper');save();
    if(id==='courrier'){
      page('Douze nuits, un seul badge',
        'Douze collègues ont travaillé une nuit chacun. Sur la paie, un seul matricule, le 004. Les reçus signés Bernard font apparaître 1 152 € détournés. Les trois directions ont ouvert leurs livres à une enquête publique. En kiosque, il ne reste que l’exemplaire qui calait le comptoir de Nina.',
        [['Plier le journal',()=>close('Nina · Il a acheté tout le tirage. Tu lui diras que ça existe en ligne ?'),'back']],
        'Le Courrier du Canal  /  Édition du matin');
    }else{
      page('Malik · Équipe de nuit',
        'Tu reconnais mon nom au dos de la photo ? Huit heures, 96 €. Douze enveloppes sur la table et chacun a la sienne. J’ai enfin pu les compter, mes heures. Merci, 004.',
        [['Rejoindre Jo à table',()=>close('Jo, tout bas · Je t’ai gardé la chaise. Dis, t’avais prévu de finir ton dessert ?'),'dessert']],
        'Le Canal  /  Les douze enveloppes');
    }
  }
  function offer(){
    page('Inès · La treizième nuit',
      'À Froid des Docks, les doubles de la pointeuse sortent de travers. Ce soir à 22 h, tu passes ton badge et tu regardes ça avec Jo ? 12 € la vacation. Les heures de nuit, maintenant, on les paie.',
      [['Accepter et passer à 22 h',()=>{if(acceptNight(s)){sound('stamp');close('22 h · Froid des Docks. Jo t’attend à la pointeuse.');}},'night'],
        ['Consulter le dossier',board,'orders'],['Une autre fois',()=>close(),'back']]);
  }
  function use(id){
    const c=s.canal;
    if(!c)return false;
    if(id==='table004'&&!c.site){inspect();return true;}
    if(c.site){
      if(id==='site004'){
        if(available(s,c.site))inspect(c.site);
        else notify('Enveloppe 004 · Le guichet te la confie après l’essai.');
        return true;
      }
      if(['nightClock','nightGuide','nightJo'].includes(id)){
        const reply=nightAction(s,id);
        if(reply){sound(c.morning.night==='done'?'coin':id==='nightJo'?'paper':'stamp');notify(reply);save();}
        return true;
      }
      if(id==='exit'){
        const reason=siteExitReason(s),x={verrerie:-9,brasserie:0,froid:9}[c.site];
        if(reason)notify(reason);
        else if(leaveSite(s,inv)){
          changeZone('street',false,false,{x,z:-6.66,yaw:Math.PI,pitch:.018});
          notify(canalGoal(s).text);
        }
      }else if(id==='cupboard'){notify(takeColdSpare(s,inv));save();}
      else return false;
      return true;
    }
    if(id==='courrier'||id==='malik')denouement(id);
    else if(id==='ines'&&c.morning?.seen&&!c.morning.night)offer();
    else if(id==='ines'||id==='bus')board();
    else if(Object.hasOwn(siteNames,id)){
      if(!enterSite(s,inv,id))notify('Libère tes mains avant d’entrer.');
      else{
        changeZone('plant');
        notify(siteNames[id]+' · '+canalGoal(s).text);
      }
    }else if(id==='epicerie'||id==='quincaillerie'){
      modal('market',host=>openCanalShop(host,{s,inv,id,close,save,sound}));
    }else if(id==='logis'){
      notify('17 quai des Fondeurs · Entre, la chambre est à gauche.');
      help('bed');
    }else if(id==='bed'){
      modal('bed',host=>sheet(host,'17 quai des Fondeurs','Dormir jusqu’à 7 h ? Ton intervention reste en l’état.',[
        ['Dormir',()=>{
          if(!nightAt17(s))return close('Dépose ta charge.');
          sound('wash');close('Jour '+s.day+' · Le Canal se réveille.');
        },'sleep'],['Plus tard',()=>close(),'back']
      ]));
    }else if(id==='radio'&&c.home.radio){
      sound('phone');
      notify('Radio Canal · '+(morningChoice(c)==='public'?'Douze nuits fantômes en une du Courrier !':morningChoice(c)==='union'?
        'Réunion des équipes de nuit ce soir à la salle des Fondeurs.':Object.keys(c.finished).length?
        'Un second registre retrouvé aux Ateliers. Le badge 004 aurait travaillé de nuit.':
        'Le patron des Ateliers incarcéré. Les salariés réclament leurs heures de nuit.'));
    }else return false;
    return true;
  }
  return {use};
}
