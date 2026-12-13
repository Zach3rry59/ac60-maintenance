import {inletSignal,shipping} from './hs-delivery.js';
import {dockSignal} from './hs-quai.js';
import {ready} from './hs-stream.js';

const key=(id,title,sub='',cls='')=>'<button type="button" class="'+cls+'" data-hmi="'+id+'">'+title+(sub?'<small>'+sub+'</small>':'')+'</button>';
const light=(on,title)=>'<span class="io'+(on?' lit':'')+'">'+title+'</span>';
function face(host,title,number,body,close){
  host.innerHTML='<section class="hs-control" aria-label="Pupitre"><header><b>GI</b><div><small>LES ATELIERS &nbsp;/&nbsp; LIGNE 04</small><h2>'+title+'</h2></div><code>'+number+'</code><button aria-label="Fermer" data-close>×</button></header>'+body+'</section>';
  host.querySelector('[data-close]').onclick=()=>close();
}
export function openConsole(host,{id,s,inv,plant,close,sound}){
  const k=id.at(-1),l=s.line,m=plant.machines,signal=dockSignal(l,inv);
  const a=k==='A',sending=shipping(l),active=l['run'+k],run=ready(m[k]);
  const status=st=>!m[st].controlPowered?'Hors tension':m[st].estop?'S4 verrouillé':!ready(m[st])?'À réarmer':
    !l['run'+st]?'À l’arrêt':st==='B'&&sending?'Expédition':m[st].running?m[st].phaseLabel:st==='A'?(l.raiseA?'Empilage':l.lowerA?'Dépilage':l.inlet?'Convoyage':'Marche auto'):
    l.fork?'Dépose':l.baseTransfer?'Vers le quai':l.baseB?'Réception':'Attend son support';
  const tally=(value,name)=>'<div><strong>'+value+'</strong><small>'+name+'</small></div>';
  const trial=l.trial?.station===k&&!l.trial.passed?l.trial:null;
  const main=(trial?key('start'+k,'▶ &nbsp; '+(trial.started?'Reprendre':'Lancer')+' l’essai',trial.label,'go'):
    key(a?'startA':'autoB','▶ &nbsp; Marche auto','A et B en continu','go'))+
    key('solo'+k,'▶ &nbsp; Poste '+k,a?'Alimenter le magasin':'Recevoir de A')+
    key('hold'+k,'Ⅱ &nbsp; Pause '+k,'Conserver la position','slow')+
    key('finishB',l.halfStop?'Continuer':'Fin de palette',l.halfStop?'Annuler la pause':'Pause après dépose')+
    key('reset'+k,'S5 · Réarmer','Poste '+k)+
    (a?key('readA','Cellule ENT-1','Lire la présence'):key('inputsB','Entrées B','Lire QUA-1'));
  const slots=Array.from({length:9},(_,i)=>'<i class="'+(i<l.manifest.length?'sent':sending&&l.stage==='loading'&&i===l.manifest.length?'next':i<l.output.length+l.manifest.length?'queued':'')+'">'+(i+1)+'</i>').join('');
  const deck='<aside><h3>Quai 01 <em>'+l.manifest.length+' / 9</em></h3><div class="truck"><small>FOND</small><div>'+slots+'</div><small>HAYON</small></div>'+
    '<p>'+(l.stage==='truck'?'Départ en cours':l.dock===1?'Camion à quai':l.pickup?'Camion en approche':'Appel via T · Sylvie')+'</p>'+
    (a?key('lastB',l.lastLot?'Annuler la fin':'Fin de lot','Arrêt à 2 petites')+(s.mode==='free'?key('restock','Livrer 4 petites'):''):key('ticket',l.ticket?'Bon validé ✓':'Valider le bon')+key('sendB',sending?'Reprendre le quai':'Charger le camion','','go'))+'</aside>';
  face(host,'Poste '+k+' · '+(a?'Entrée':'Palettisation'),'N° '+String(l.order).padStart(6,'0'),
    '<div class="hmi-state">'+light(l.runA,'A · '+status('A'))+light(l.runB,'B · '+status('B'))+'</div>'+
    '<div class="hmi-grid"><main><section class="hmi-data">'+tally(l.stock.length,'En stock')+tally(l.stackA.length+' / 4','Pile A')+tally(l.load.length+' / 2','Support B')+tally(l.output.length,'Au quai')+'</section>'+
    '<div class="hmi-lights">'+light(inletSignal(l),'ENT-1')+light(l.buffer,'Transfert')+light(l.baseB,'Socle B')+light(signal.input,'QUA-1')+'</div>'+
    '<div class="hmi-keys">'+main+'</div></main>'+deck+'</div>'+
    '<footer><span>'+(l.jam?'Galet bloqué · '+(l.jam==='inlet'?'entrée A':'quai'):!run?'Vérifie S4 et S5':active?'Marche demandée':'En attente de commande')+'</span>'+
    key('fault'+k,l.nextJam?'Annuler l’exercice':'Exercice · coincer le galet '+(a?'A':'du quai'))+'</footer>',close);
  host.querySelectorAll('[data-hmi]').forEach(button=>button.onclick=()=>{
    sound('click');close();plant.use(button.dataset.hmi);
  });
}
export function freeRoller(host,{id,plant,close,sound}){
  face(host,'Galet bloqué',id==='inlet'?'ENT-1':'QUA-1',
    '<div class="hmi-fix"><p>Une cale coince les rouleaux. Tire la languette orange vers le bas.</p>'+
    '<div class="hmi-rolls"><div></div><div></div><div></div><button aria-label="Tirer la cale">↓</button></div><small>CLIC MAINTENU + GLISSER &nbsp; / &nbsp; FLÈCHE BAS</small></div>',close);
  const handle=host.querySelector('.hmi-rolls button');
  let grab=null,dist=0;
  function move(delta){
    dist=Math.max(0,Math.min(112,delta));handle.style.transform='translateY('+dist+'px)';
    if(dist>=110){sound('click');close();plant.use(id);}
  }
  handle.onpointerdown=e=>{
    if(e.button)return;
    grab=e.clientY-dist;handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove=e=>{if(grab!==null)move(e.clientY-grab);};
  handle.onlostpointercapture=()=>{grab=null;};
  handle.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();move(dist+14);}};
  handle.focus();
}
