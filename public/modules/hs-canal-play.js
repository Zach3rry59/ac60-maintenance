import {takeColdSpare} from './hs-fuse-shift.js';
import {acceptOrder,reportOrder,decideCase,enterSite,leaveSite,siteExitReason,nightAt17,siteNames,canalGoal} from './hs-canal.js';
import {openCanalShop} from './hs-canal-shop.js';
import {openCanalBoard} from './hs-canal-board.js';
import {sheet} from './hs-title.js';

export function canalPlay({s,inv,notify,save,sound,modal,close,changeZone,help}){
  const guide=id=>{close();help(id);};
  function board(){
    modal('orders',host=>openCanalBoard(host,{
      s,close,sound,guide,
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
        sound('phone');board();
      }
    }));
  }
  function use(id){
    const c=s.canal;
    if(!c)return false;
    if(c.site){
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
    if(id==='ines'||id==='bus')board();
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
      notify('Radio Canal · '+(c.choice==='public'?'Douze nuits fantômes en une du Courrier !':c.choice==='union'?
        'Réunion des équipes de nuit ce soir à la salle des Fondeurs.':Object.keys(c.finished).length?
        'Un second registre retrouvé aux Ateliers. Le badge 004 aurait travaillé de nuit.':
        'Le patron des Ateliers incarcéré. Les salariés réclament leurs heures de nuit.'));
    }else return false;
    return true;
  }
  return {use};
}
