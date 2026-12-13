// Jo se souvient du geste, même si le joueur change d’outil ou quitte la partie.
const warning={
  wire:'J’ai vu l’étincelle depuis le quai ! Ton fil est en deux. J, c’est le carnet. Relis-le.',
  live:'T’as pris une châtaigne ! C’est la machine qu’on teste, pas toi. Il est où, ton VAT ?',
  power:'Hé, on travaille encore dessus ! Tu veux qu’elle redémarre avec ta trousse dedans ?',
  air:'Tu remets l’air en plein chantier ? Moi, j’ai encore besoin de mes dix doigts.',
  lock:'Doucement sur la poignée ! Ta clé, tu l’as prise sur le crochet ou elle y est encore ?',
  fuse:'Il est mort, ce fusible, ou il dort ? Montre-moi ce que dit le multimètre.',
  probe:'Le bouton de test est sur ton VAT. En main, c’est F. Ensuite, vise tes bornes.',
  fall:'Bravo, on a inventé le dépilage par terre. T’as vu la retenue de la pile ?',
  plug:'Arrête de pousser, tu vas plier la fiche ! Regarde-la bien en face.'
};

export function absent(s){
  return s.mentor?.day===s.day&&!!s.mentor?.left;
}

// L’alerte a ses propres répliques. La remarque attend le retour dans l’atelier.
export function mentorReply(s,speak){
  const m=s.mentor;
  if(s.canal||!m?.reply||m.day!==s.day||s.safety?.alert||s.zone!=='plant')return;
  speak('jo',m.reply,{mentor:true});
  delete m.reply;
  if(s.life){
    s.life.conversation=null;
    s.life.quiet=Math.max(s.life.quiet,s.life.clock+6);
  }
}

export function advise(s,kind,speak=()=>{}){
  if(s.canal||s.mode==='free'||s.shift!=='active'||!Object.hasOwn(warning,kind)||absent(s))return false;
  if(s.mentor?.day!==s.day)s.mentor={day:s.day,seen:[]};
  const m=s.mentor;
  if(m.seen.includes(kind)){
    m.left=true;
    m.pending=true;
    m.reply='Deux fois la même ! Je vais boire un café. Je te laisse te débrouiller.';
  }else{
    m.seen.push(kind);
    m.reply=warning[kind];
  }
  mentorReply(s,speak);
  return true;
}
