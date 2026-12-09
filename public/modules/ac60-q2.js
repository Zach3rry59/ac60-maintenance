// SCAC6000001G, folio électrique 1/13. One removable end per Q2 terminal.
export const leads=[
  {id:'106',pin:'3',remote:'Q1:T1',node:'Q1_L1'},
  {id:'107',pin:'1',remote:'Q1:T2',node:'Q1_L2'},
  {id:'119',pin:'2',remote:'U1:~ gauche',node:'U1_AC2'},
  {id:'120',pin:'4',remote:'U1:~ droite',node:'U1_AC1'}
];
export const poles=[['1','2'],['3','4']];
export const q2Nodes={'1':'Q2_P1','2':'Q2_P2','3':'Q2_IN','4':'Q2_OUT'};
export const ratings=['1 A aM','2 A aM'];
export function newQ2(){
  return {mounted:true,latched:true,closed:true,selectedLead:'',positions:Object.fromEntries(leads.map(l=>[l.id,l.pin])),
    tight:{1:true,2:true,3:true,4:true},fuses:[ratings[0],ratings[0]],blown:[false,true],trips:[]};
}
export function otherEnd(q,pin){
  const pair=poles.find(p=>p.includes(pin));
  if(!pair||!q.mounted||!q.closed||q.blown[poles.indexOf(pair)]||!q.fuses[poles.indexOf(pair)])return '';
  return pair.find(p=>p!==pin);
}
export function suppliesU1(q){
  for(const [a,b] of [['106','120'],['107','119'],['106','119'],['107','120']]){
    const x=q.positions[a],y=q.positions[b];
    if(!x||!y||!q.tight[x]||!q.tight[y]||otherEnd(q,x)!==y)continue;
    const c=q.positions[a==='106'?'107':'106'],d=q.positions[b==='119'?'120':'119'];
    return !!(c&&d&&q.tight[c]&&q.tight[d]&&otherEnd(q,c)===d);
  }
  return false;
}
export function protectQ2(q){
  const a=q.positions['106'],b=q.positions['107'];
  if(a&&b&&q.tight[a]&&q.tight[b]&&otherEnd(q,a)===b){
    const pole=poles.findIndex(pair=>pair.includes(a));q.blown[pole]=true;
    q.trips.push('Q2 '+poles[pole].join('–')+' · fusion sur court-circuit entre phases via 106 et 107.');
  }
}
export function discrepancies(q){
  const issues=[];
  for(const l of leads){
    const at=q.positions[l.id];
    if(!at)issues.push('Fil '+l.id+' au parking isolé');
    else if(at!==l.pin)issues.push('Fil '+l.id+' en Q2:'+at+' (folio '+l.pin+')');
    if(at&&!q.tight[at])issues.push('Connexion non serrée Q2:'+at);
  }
  poles.forEach((p,i)=>{
    if(!q.fuses[i])issues.push('Cartouche absente '+p.join('–'));
    else if(q.fuses[i]!==ratings[0])issues.push('Calibre '+q.fuses[i]+' sur '+p.join('–')+' (folio 1 A aM)');
    if(q.blown[i])issues.push('Cartouche fondue '+p.join('–'));
  });
  if(!q.mounted||!q.latched)issues.push('Porte-fusibles déposé ou non fixé');
  if(!q.closed)issues.push('Porte-fusibles ouvert');
  return issues;
}
export function manipulateQ2(q,op,arg,tool,spare){
  const deny=text=>({ok:false,text}),done=text=>({ok:true,text});
  if(op==='terminal'){
    if(!q.mounted||!Object.hasOwn(q.tight,arg))return deny('Borne inaccessible.');
    if(tool==='driver'){q.tight[arg]=!q.tight[arg];return done('Q2:'+arg+(q.tight[arg]?' serrée.':' desserrée.'));}
    if(tool!=='pliers')return deny('Utilise le tournevis ou la pince sur cette borne.');
    if(q.tight[arg])return deny('Le mors de la borne est serré.');
    const id=Object.keys(q.positions).find(n=>q.positions[n]===arg);
    if(id){q.positions[id]='';q.selectedLead=id;return done('Fil '+id+' retiré de Q2:'+arg+' et garé sous capuchon.');}
    if(!q.selectedLead||q.positions[q.selectedLead])return deny('Sélectionne un fil au parking.');
    const lead=q.selectedLead;q.positions[lead]=arg;q.selectedLead='';return done('Fil '+lead+' engagé en Q2:'+arg+'.');
  }
  if(op==='lead'&&leads.some(l=>l.id===arg)&&!q.positions[arg]){q.selectedLead=arg;return done('Fil '+arg+' pris au parking.');}
  if(op==='latch'){
    if(tool!=='driver'||!q.mounted)return deny('La fixation sur rail se manœuvre au tournevis.');
    q.latched=!q.latched;return done(q.latched?'Clip de rail verrouillé.':'Clip de rail libéré.');
  }
  if(tool!=='hand')return deny('Utilise la main pour cette pièce.');
  if(op==='holder'){
    if(q.mounted&&(q.latched||Object.values(q.positions).some(Boolean)))return deny('La fixation ou un conducteur retient encore le porte-fusibles.');
    if(q.mounted){q.mounted=false;q.closed=false;q.fuses=['',''];q.blown=[false,false];return done('Ensemble déposé au bac, cartouches comprises.');}
    if(spare!=='holder')return deny('Choisis le porte-fusibles bipolaire au magasin.');
    q.mounted=true;q.latched=false;q.tight={1:false,2:false,3:false,4:false};return done('Porte-fusibles bipolaire neuf posé sur le rail.');
  }
  if(!q.mounted)return deny('Le porte-fusibles est déposé.');
  if(op==='handle'){q.closed=!q.closed;return done(q.closed?'Porte-fusibles fermé.':'Porte-fusibles ouvert.');}
  if(op==='fuse'&&['0','1'].includes(arg)){
    const i=Number(arg),pole=poles[i].join('–');if(q.closed)return deny('Ouvre le tiroir pour accéder aux cartouches.');
    if(q.fuses[i]){q.fuses[i]='';q.blown[i]=false;return done('Cartouche '+pole+' déposée au bac.');}
    if(!ratings.includes(spare))return deny('Choisis une cartouche de même encombrement au magasin.');
    q.fuses[i]=spare;q.blown[i]=false;return done('Cartouche 10 × 38 · '+spare+' montée sur '+pole+'.');
  }
  return deny('Choisis une pièce accessible.');
}
