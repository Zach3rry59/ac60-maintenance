// Le papier, le téléphone et la table lisent le même dossier de sauvegarde.
// J1 commence le 1er septembre du calendrier fictif. Seul le jour signé fait foi.
const crew=['Malik','Léna','Fatou','Marcel','Léon','Lila','Gaston','Paul','Jeanne','Farid','Aline','Lucien'];
const hours=8, hourly=1200;
function dateAt(s,offset=0){
  const date=new Date(Date.UTC(2026,8,(s.contract?.day||1)+offset));
  const pad=x=>String(x).padStart(2,'0');
  return [pad(date.getUTCDate()),pad(date.getUTCMonth()+1),date.getUTCFullYear()].join('/');
}
export function evidenceRows(s){
  return crew.map((name,i)=>({name,date:dateAt(s,i-crew.length-2),hours,amount:hourly*hours}));
}
export const payroll=s=>({
  signed:dateAt(s),withdrawn:dateAt(s,-2),hourly,
  total:evidenceRows(s).reduce((sum,r)=>sum+r.amount,0)
});

export const exhibits={
  verrerie:{
    title:'Pointage',action:'Poser mon contrat',undo:'Replier mon contrat',
    question:'Inès · Les deux feuilles viennent des Ateliers. À partir de quand est-ce que tu y travaillais ?',
    clue:'Compare ce que dit ta signature au plus ancien tampon du 004.',
    help:'Pose ton contrat. Sélectionne ta date d’embauche et une date pointée sous le 004.',
    finding:'Le 004 pointait déjà avant mon embauche. Bernard m’a donné un matricule qui existait sur le papier.'
  },
  brasserie:{
    title:'Reçu de caisse',action:'Déplier le reçu',undo:'Replier le reçu',
    question:'Inès · Tu as le prix d’une nuit ou celui de toute la quinzaine ? Qui a signé pour l’argent ?',
    clue:'Le cachet de la caisse est caché dans le pli. Regarde aussi la somme au bas des vacations.',
    help:'Déplie le reçu. Sélectionne le montant du retrait signé Bernard et le total des douze vacations.',
    finding:'Bernard a retiré toute la paie de nuit du 004. Les douze cases d’émargement des collègues sont vides.'
  },
  froid:{
    title:'Photo d’équipe',action:'Retourner la photo',undo:'Voir le recto',
    question:'Inès · À qui Sylvie confie-t-elle la nuit qui commence à cette date ?',
    clue:'Les numéros manuscrits au dos reprennent ceux de la feuille de relève.',
    help:'Retourne la photo. Sélectionne la date de la nuit 01 et le prénom noté en face du 01.',
    finding:'Sylvie a conservé les douze noms au dos de la photo. Une nuit par personne, une paie à rendre à chacun.'
  }
};
export const solved=c=>Object.keys(exhibits).every(id=>c?.evidence?.[id]?.pair);
export const available=(s,id)=>{
  const c=s.canal;
  return !!(c&&Object.hasOwn(exhibits,id)&&(c.finished?.[id]||c.active===id&&
    (c.ready||c.site===id&&s.line?.workOrder===id&&s.line.trial?.passed)));
};
export function evidenceList(s){
  return Object.keys(exhibits).filter(id=>available(s,id));
}
function paper(s,id){
  if(!available(s,id))return;
  return (s.canal.evidence??={})[id]??={opened:false,selected:null,hint:0};
}
export function movePaper(s,id,action){
  const p=paper(s,id);
  if(!p)return false;
  if(action==='turn'){p.opened=!p.opened;p.selected=null;}
  else if(action==='clear')p.selected=null;
  else if(action==='hint')p.hint=Math.min(2,p.hint+1);
  else return false;
  return true;
}
const isDate=(code,prefix)=>crew.some((_,i)=>code===prefix+i);
function visible(id,code,open){
  if(id==='verrerie')return isDate(code,'nuit')||open&&['embauche','copie'].includes(code);
  if(id==='brasserie')return ['unite','total'].includes(code)||open&&['retrait','jour'].includes(code);
  return isDate(code,'date')||open&&isDate(code,'nom');
}
function match(id,a,b){
  if(id==='verrerie')return a==='embauche'&&isDate(b,'nuit');
  if(id==='brasserie')return a==='total'&&b==='retrait';
  return crew.some((_,i)=>a==='date'+i&&b==='nom'+i);
}
export function selectPassage(s,id,code){
  const p=paper(s,id);
  if(!p||!visible(id,code,p.opened))return 'unavailable';
  const first=p.selected;
  if(!first){p.selected=code;return 'selected';}
  p.selected=null;
  if(first===code)return 'cleared';
  if(!match(id,first,code)&&!match(id,code,first))return 'wrong';
  p.pair=[first,code];
  return 'matched';
}
