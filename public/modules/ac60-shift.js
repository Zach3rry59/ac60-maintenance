export const factoryKey=profile=>'ac60:usine:v1:'+(profile||'formation');
const scoresKey='tsmi:usine:classement:v2';
export function readJson(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
export const scores=()=>readJson(scoresKey,[]);
export function recordShift(shift,count){
  if(!shift.finished)return;
  const rows=scores();if(rows.some(r=>r.id===shift.id))return;
  rows.push({id:shift.id,name:shift.name||'Technicien',points:shift.points,closed:shift.closed,seconds:Math.round(shift.seconds),
    mode:shift.mode,count,limit:shift.limit,date:new Date().toISOString()});
  rows.sort((a,b)=>b.points-a.points||b.closed-a.closed);
  localStorage.setItem(scoresKey,JSON.stringify(rows.slice(0,100)));
}
export function shiftSummary(data){
  if(!data?.shift)return '';
  const s=data.shift;return (s.finished?'Quart terminé':'Quart en cours')+' · '+data.count+' poste'+(data.count>1?'s':'')+' · '+s.closed+' OT validé'+(s.closed>1?'s':'')+' · '+s.points+' pts';
}
export async function publishSummary(data,{getWorkOrder,saveWorkOrder}){
  if(!saveWorkOrder)return;
  const order=await getWorkOrder?.()||{},marker='[Usine '+data.shift.id+']';
  const lines=String(order.report||'').split('\n').filter(l=>l&&!l.startsWith(marker));
  lines.push(marker+' '+shiftSummary(data));
  const report=lines.join('\n');
  if(order.report!==report)await saveWorkOrder({report},{report:order.report||''});
}

// Chatter remains on the tablet. Never let a coffee break cover an action,
// a refusal or a machine fault, even if several events arrive in one frame.
const chatter=new Set(['message','café','relance']);
// Un nouvel ordre reste visible et audible, même si le joueur vient de
// demander où se trouve un outil. Les alertes de sécurité restent prioritaires.
export function shiftFeedback(event,headline,refusal){
  return event.kind==='ot'&&refusal?refusal+'  •  '+headline:headline;
}
export function shiftNotice(events,since,occupied){
  let ambient;
  for(let i=events.length-1;i>=0&&events[i].seq>since;i--){
    if(!chatter.has(events[i].kind))return events[i];
    if(!occupied)ambient??=events[i];
  }
  return ambient;
}
