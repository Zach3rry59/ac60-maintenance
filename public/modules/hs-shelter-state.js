// The places on the actual inventory items are authoritative. Only the arrangement
// and fastening of pieces already at home belong to the shelter.
export const raining=s=>!s.facts.bernardJailed;
export const supports={board:['cover','wall','floor'],tarp:['roof'],bucket:['drip']};
export const leaks={bed:[-1.566,.443,6.891],pillow:[-2.318,.452,7.303],away:[-3.175,.04,6.52]};
const interval=1.374;
export const capacity=36;
const fit=piece=>piece?.pins===3&&!piece.turn&&!piece.shift;
const spots=Object.values(supports).flat();

export function prepareShelter(s,inv){
  const h=s.home;
  h.pieces??={};
  for(const spot of spots){
    const piece=h.pieces[spot],item=inv.at(spot);
    if(!item||!supports[item.kind]?.includes(spot)){delete h.pieces[spot];continue;}
    if(piece?.id===item.id)continue;
    const pins=spot==='roof'&&!h.tarp?(h.corners?1:0):3;
    h.pieces[spot]={id:item.id,pins,shift:0,turn:0};
  }
  update(h);
  return h;
}

function update(h){
  const {floor,wall,roof,cover}=h.pieces;
  h.floor=floor?.pins===3;
  h.wall=wall?.pins===3;
  h.tarp=fit(roof);
  h.corners=roof?(roof.pins&1)+(roof.pins>>1):0;
  h.cover=fit(cover);
}

// The rain follows a loose corner onto the pillow. A second sheet under the
// centre seam stops the ordinary leak but cannot catch water from that corner.
export function runoff(h){
  if(h.tarp)return 'away';
  if(h.pieces?.roof)return 'pillow';
  return h.cover?'away':'bed';
}
export function collecting(h){
  const bucket=h.pieces?.drip,spot=runoff(h);
  return !!bucket&&spot!=='away'&&bucket.shift===(spot==='bed'?0:-1)&&(h.water||0)<capacity;
}
export function protectedBed(s){return !raining(s)||runoff(s.home)==='away'||collecting(s.home);}

export function lay(s,inv,id,spot,shift=0){
  const o=inv.object(id);
  if(!o||!supports[o.kind]?.includes(spot)||![-1,0,1].includes(shift))return false;
  const h=prepareShelter(s,inv),pieces=h.pieces;
  const current=pieces[o.place];
  const installed=current?.id===id;
  if(!installed&&!inv.carried(o)||inv.at(spot)&&inv.at(spot)!==o)return false;
  if(o.kind==='bucket'&&inv.at('bucket'))return false;
  if(installed&&o.kind!=='bucket'&&current.pins)return false;
  if(installed)delete pieces[o.place];
  inv.move(o,spot);
  if(o.kind!=='bucket')o.used=true;
  pieces[spot]={id,pins:0,turn:current?.turn||0,shift};
  h.edit=id;update(h);
  return true;
}
export function adjust(s,inv,id,action){
  const o=inv.object(id);
  if(!o)return false;
  const h=prepareShelter(s,inv),spot=o.place,piece=h.pieces[spot];
  if(piece?.id!==id)return false;
  const bucket=o.kind==='bucket';
  if(action==='release'){
    delete h.pieces[spot];delete h.edit;
    if(bucket)h.water=0;
    inv.move(o,'ceinture');
  }else if(action==='empty'&&bucket)h.water=0;
  else if(action==='rotate'&&!bucket&&!piece.pins)piece.turn=1-piece.turn;
  else if((action==='first'||action==='second')&&!bucket)piece.pins^=action==='first'?1:2;
  else if(action==='staple'&&o.kind==='board'&&piece.pins===3&&!piece.seam){
    const staple=inv.kit.items.find(p=>p.kind==='staple8'&&inv.carried(p)&&p.count>0);
    if(!staple)return false;
    staple.count--;staple.used=true;piece.seam=true;h.seam=true;
  }else return false;
  update(h);return true;
}

export function tickShelter(s,dt,sound,pose){
  if(!(dt>0)||!raining(s))return;
  const h=s.home,beat=(h.ripple||0)+dt;
  h.ripple=beat%interval;
  if(beat<interval)return;
  const fills=collecting(h);
  if(fills)h.water=Math.min(capacity,(h.water||0)+Math.floor(beat/interval));
  if(s.zone==='street'&&Math.hypot(pose.x+1.8,pose.z-6.65)<3.15&&runoff(h)!=='away'){
    sound(fills?'tin':'drip');
  }
}
export function afterNight(s){
  if(raining(s)&&collecting(s.home))s.home.water=capacity;
}
