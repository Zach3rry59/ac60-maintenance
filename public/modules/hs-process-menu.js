import {recipes} from './hs-process-catalog.js';
import {newGame,loadGame,equipment,signContract} from './hs-state.js';
import {attachBadge,acquirePhone} from './hs-personal.js';
import {openCanal,enterSite,leaveSite,siteExitReason} from './hs-canal.js';
import {enterLine,exitLine,recipeFor} from './hs-process-hall.js';

export function newCanal(){
  const s=newGame(),inv=equipment(s);
  s.mode='canal';
  signContract(s,inv,'Alex');attachBadge(s,inv);acquirePhone(s,inv);
  openCanal(s,inv);
  return s;
}
export function lineMenu(layer,sheet,launch,back,direct){
  const s=loadGame('canal')||newCanal();
  const here=s.canal.production;
  function play(r){
    const inv=equipment(s);
    if(r.id!==here){
      if(here&&!exitLine(s))return explain('Récupère ton cadenas avant de changer d’usine.');
      if(s.canal.site&&s.canal.site!==r.site){
        const reason=siteExitReason(s);
        if(reason||!leaveSite(s,inv)){
          if(here)s.canal.production=here;
          return explain(reason||'Termine ton intervention.');
        }
      }
      if(!s.canal.site&&!enterSite(s,inv,r.site))return explain('Libère tes mains au quai.');
      if(!enterLine(s,r.id))return explain('Dépose ta charge avant de passer en fabrication.');
    }
    launch(s);
  }
  function explain(text){
    sheet(layer,'Un chantier reste ouvert',text,[['Reprendre sur place',()=>launch(s),'continue-line'],['Retour',show]]);
  }
  function show(){
    const choices=recipes.map(r=>[r.name+' · '+r.product,()=>play(r),'line-'+r.id]);
    if(loadGame('canal'))choices.unshift(['Continuer · '+(recipeFor(here)?.name||'Le Canal'),()=>launch(s),'continue-line']);
    choices.push(['Retour',back,'back']);
    const card=sheet(layer,'Les usines du Canal','Choisis une fabrication. Tu retrouves ici tes machines et tes lots, séparément de ta carrière.',choices);
    card.querySelector('small').textContent='HORS SERVICE    /    MONDE 2';
  }
  layer.hidden=false;
  const r=recipeFor(direct);
  if(r)play(r);else show();
}
