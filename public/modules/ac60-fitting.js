// Independent installed state per device. A parked end retains its conductor ID.
export function terminals(leads){
  return {mounted:true,latched:true,selectedLead:'',positions:Object.fromEntries(leads.map(l=>[l.id,l.pin])),tight:Object.fromEntries(leads.map(l=>[l.pin,true]))};
}
export function fitTerminal(q,id,leads,op,arg,tool){
  const deny=text=>({ok:false,text}),done=text=>({ok:true,text});
  if(op==='terminal'){
    if(!q.mounted||!Object.hasOwn(q.tight,arg))return deny('Borne inaccessible.');
    if(tool==='driver'){q.tight[arg]=!q.tight[arg];return done(id+':'+arg+(q.tight[arg]?' serrée.':' desserrée.'));}
    if(tool!=='pliers')return deny('Utilise le tournevis ou la pince sur cette borne.');
    if(q.tight[arg])return deny('Le mors de la borne est serré.');
    const connected=Object.keys(q.positions).find(n=>q.positions[n]===arg);
    if(connected){q.positions[connected]='';q.selectedLead=connected;return done('Fil '+connected+' retiré de '+id+':'+arg+' et garé sous capuchon.');}
    if(!q.selectedLead||q.positions[q.selectedLead])return deny('Sélectionne un fil au parking.');
    const lead=q.selectedLead;q.positions[lead]=arg;q.selectedLead='';return done('Fil '+lead+' engagé en '+id+':'+arg+'.');
  }
  if(op==='lead'&&leads.some(l=>l.id===arg)&&!q.positions[arg]){q.selectedLead=arg;return done('Fil '+arg+' pris au parking.');}
  if(op==='latch'){
    if(tool!=='driver'||!q.mounted)return deny('La fixation sur rail se manœuvre au tournevis.');
    q.latched=!q.latched;return done(q.latched?'Clip de rail verrouillé.':'Clip de rail libéré.');
  }
  return null;
}
