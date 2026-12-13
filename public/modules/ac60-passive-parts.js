// Resistances are workshop conventions, not catalogue values.
export function contactOhms(closed,defect){
  if(defect==='welded')return 0;
  if(!closed||defect==='open')return Infinity;
  return defect==='resistive'?18:0;
}
export function coilOhms(nominal,defect){
  if(defect==='open')return Infinity;
  if(defect==='short')return 0;
  return defect==='low'?nominal*.25:nominal;
}
export function addLeads(value,leads){
  return Math.round((value+leads)*100)/100;
}
export function probeContact(seated,leads){
  return Number.isFinite(leads)&&leads>=0&&(seated==null||seated[0]===true&&seated[1]===true);
}
