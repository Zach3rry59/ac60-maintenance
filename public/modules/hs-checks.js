// Le journal suit la ligne du site. Une preuve active ne franchit pas un
// retour de trousse, une remise sous tension ou un changement d’intervention.
export function checkScope(s,station){
  const task=s.canal?s.canal.site+'/'+(s.line.workOrder||'visite'):
    s.safety.complete?'ligne/'+s.line.order:'raccord';
  return task+'/'+station+'/'+(s.safety.loanSerial||0);
}
export function traceReading(s,r){
  const {station,tool,mode,component,red,black,range,status,value}=r;
  const line=s.line;
  const list=line.readings??=[];
  const id=line.readingId=(line.readingId||0)+1;
  list.push({id,scope:checkScope(s,station),station,tool,mode,component,red,black,range,status,value,
    day:s.day,minute:Math.floor(s.minute)});
  if(list.length>96)list.shift();
  return id;
}
export function activeCheck(s,station){
  const check=s.safety.checks?.[station];
  return s.safety.loan&&check?.scope===checkScope(s,station)&&check.station===station?check:null;
}
export function checkPair(s,r){
  const k=r.station,h=s.safety,previous=activeCheck(s,k);
  const scope=checkScope(s,k);
  if(!['A','B'].includes(k)||!s.line['isolated'+k]||s.machines?.[k]?.state?.power||!s.cabinets?.[k]?.open)return;
  const checks=h.checks??={};
  if(r.mode==='self'){
    if(previous?.contact&&!previous.after){
      previous.after=traceReading(s,r);
      return 'Contrôle simulé terminé sur '+k+'.';
    }
    checks[k]={scope,station:k,before:traceReading(s,r)};
    return 'Le VAT répond · contrôle en cours sur '+k+'.';
  }
  if(r.mode!=='probe'||r.component!=='Q2'||!r.expected||!r.zero||
     [r.red,r.black].sort().join()!=='Q2:1,Q2:3'||!previous?.before||previous.after)return;
  previous.contact=traceReading(s,r);
  return 'Aucun signal sur cette paire de '+k+'. Recontrôle le VAT.';
}
