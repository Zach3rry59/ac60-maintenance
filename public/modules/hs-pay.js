// Tous les montants sont en centimes. Une petite palette a une seule date de départ.
export const rate=500, premium=100;

export function migratePay(s){
  if(s.payroll)return;
  s.payroll={departures:[],exempt:[]};
  if(s.version!==1||!s.contract)return;
  const ongoing=s.shift==='active';
  const line=s.line;
  if(['truck','loading','gone'].includes(line.stage))
    s.payroll.exempt=[...line.load];
  if(ongoing)s.payroll.legacyDay=s.day;
  else s.contract.rate=rate;
  s.messages.push({day:s.day,minute:Math.floor(s.minute),from:'Bernard',
    text:'Avenant 004 · Dès le prochain service, 5 € de fixe pour une journée travaillée et 1 € par petite palette expédiée. Tes anciennes enveloppes restent dues.'});
}
export function recordShipment(s,ids){
  if(!s.contract||s.shift!=='active'||!Array.isArray(ids)||!ids.length||ids.length%2)return 0;
  migratePay(s);
  const {departures,exempt,legacyDay}=s.payroll;
  const sent=new Set(departures.map(p=>p.id));
  let amount=0;
  for(let i=0;i<ids.length;i+=2){
    const pair=ids.slice(i,i+2);
    if(pair[0]===pair[1]||pair.some(id=>typeof id!=='string'||!id||id.startsWith('temoin/')||sent.has(id)))continue;
    for(const id of pair){
      const value=legacyDay===s.day||exempt.includes(id)?0:premium;
      sent.add(id);departures.push({id,day:s.day,value});amount+=value;
    }
  }
  return amount;
}
export function paySummary(s){
  const closed=s.envelopes.find(e=>e.day===s.day);
  const row=s.payroll?.departures.filter(p=>p.day===s.day&&p.value>0)||[];
  const ids=closed?.ids??row.map(p=>p.id);
  const base=closed?(closed.base??closed.amount):(s.earned?s.contract?.rate??rate:0);
  const bonus=closed?(closed.bonus??0):row.reduce((t,p)=>t+p.value,0);
  const due=s.envelopes.reduce((t,e)=>t+(e.collected?0:e.amount),0);
  return {base,bonus,total:base+bonus,count:ids.length,ids:[...ids],due};
}
export function sealPay(s){
  if(s.envelopes.some(e=>e.day===s.day))return;
  const {base,bonus,total,ids}=paySummary(s);
  if(total>0)s.envelopes.push({day:s.day,base,bonus,ids,amount:total,collected:false,paidOn:null});
}
