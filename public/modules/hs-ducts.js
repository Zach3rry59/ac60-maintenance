import {channels,harness} from './ac60-loom.js';
import {cabinetMount,hardwareLayout} from './ac60-hardware-camera.js';
import {markWire} from './hs-wire-study.js';

const layout=hardwareLayout('cabinet'),scale=cabinetMount.scale,axes=channels(layout);
export const ductY=axes.map(v=>cabinetMount.y+v*scale);
export const clipOffset=.402;
export const ductOpen=(s,k,lane)=>!!s.cabinets?.[k]?.ducts?.[lane]?.removed;
const parts=()=>({clips:0,removed:false});
const serial=(s,id,n)=>(s.canal?.site||'ateliers')+'/'+id+'/'+n;
const ref=(k,n)=>'Cache '+k+' · G'+(Number(n)+1);
const laneByEnd=new Map();
const leg=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const inMetres=point=>point.map(v=>v*scale);

// A cable number can be repeated on separate branches (106 to KM1 and Q2).
// The two named ends distinguish branches, including remote folio references.
// Distances follow our reconstructed cabinet. External runs stop at the edge.
export const wireRuns=harness(layout).map(({a,b,from,to,wire,page,insulation,route})=>{
  const lanes=[];
  for(const end of [a,b])if(end){
    const index=axes.indexOf(end.lane);
    laneByEnd.set(end.ref,index);
    if(!lanes.includes(index))lanes.push(index);
  }
  const points=route.map(inMetres);
  // Q1 is mounted above the generic DIN layout. Its bottom row feeds the
  // first trunk directly, only the external supply leaves through the top.
  const source=['Q1:N aval','Q1:T1','Q1:T2','Q1:T3'].indexOf(from);
  if(source>=0){
    const x=-.38+source*.04,y=axes[0]*scale;
    const start=[x,y,.02];
    if(to.startsWith('Q2:'))points[0]=start;
    else points.unshift(start,[points[0][0],y,points[0][2]]);
    points.unshift([x,1.781-cabinetMount.y,.046]);
    if(!lanes.includes(0))lanes.push(0);
  }
  if(a)points.unshift(inMetres(a.tip));
  if(b)points.push(inMetres(b.tip));
  const segments=points.slice(1).map((q,i)=>({from:points[i],to:q,length:leg(points[i],q)}));
  const length=segments.reduce((n,segment)=>n+segment.length,0);
  return {id:from+'/'+to+'/'+wire,from,to,wire,page,insulation,lanes,segments,length,external:!((a||source>=0)&&b)};
});
export const laneFor=(component,pin)=>laneByEnd.get(component+':'+pin)??0;
const branches=axes.map((_,lane)=>wireRuns.filter(r=>r.lanes.includes(lane)).sort((a,b)=>
  Number(!a.id.includes('Q2:'))-Number(!b.id.includes('Q2:'))||a.wire.localeCompare(b.wire,'fr',{numeric:true})));

export function installDucts(add,id,x){
  return ductY.flatMap((y,i)=>[-1,1,0].map(side=>{
    const clip=side<0?1:side>0?2:0;
    const t=add('duct/'+id+'/'+i+'/'+clip,ref(id,i),[x+side*clipOffset,y,-2.125],clip?.03:.036);
    return Object.assign(t,{station:id,duct:String(i),clip});
  }));
}
export function syncDucts(targets,cabinet,disabled){
  for(const t of targets){
    t.hidden=disabled;
    if(disabled)continue;
    const d=cabinet.ducts?.[t.duct];
    const action=d?.removed?'Examiner ou reposer':(d?.fitting||(d?.clips&t.clip))?'Encliqueter':'Déclipser';
    t.label=ref(t.station,t.duct)+' · '+action+(t.clip?(t.clip===1?' à gauche':' à droite'):'');
  }
}
function inspect(s,k,lane,d){
  const all=branches[lane],mark=s.line.wireMark;
  if(!all.length)return {ok:false,text:'Aucun conducteur repéré dans cette goulotte.'};
  const preferred=mark?.station===k&&mark.source!=='duct'&&all.find(r=>r.wire===mark.wire&&
    (!mark.endpoint||r.from===mark.endpoint||r.to===mark.endpoint));
  const old=all.findIndex(r=>r.id===d.raised);
  const next=preferred||all[(old+1)%all.length];
  d.raised=next.id;
  const number=next.wire;
  const {ends,broken}=traceWire(s.machines[k].state,next,lane);
  if(ends.some(tag=>tag.startsWith('Q2:')))markWire(s,k,number,'cabinet');
  s.line.wireMark={station:k,wire:number,source:'duct'};
  return {ok:true,text:'Fil '+number+' · '+ends.join(' ↔ ')+(broken?' · gaine sectionnée.':' · '+Math.round(next.length*100)+' cm en armoire (env.)')};
}
export function traceWire(m,next,lane){
  const number=next.wire;
  const endpoint=tag=>{
    const key=tag.split(':')[0],positions=(key==='Q2'?m.q2:m.reverser?.[key])?.positions;
    if(!positions||!Object.hasOwn(positions,number))return tag;
    return positions[number]?key+':'+positions[number]:'extrémité libre';
  };
  const ends=[endpoint(next.from),endpoint(next.to)];
  const broken=ends.some(tag=>{
    const f=m.service?.[tag];
    return f?.duct&&!f.hidden&&String(f.lane)===String(lane)&&(!f.lead||f.lead===number);
  });
  return {ends,broken};
}
export function useDuct(s,inv,t){
  const fail=text=>({ok:false,text}),ok=text=>({ok:true,text});
  const k=t.station,lane=t.duct,cabinet=s.cabinets?.[k];
  if(t.hidden||![0,1,2].includes(t.clip)||!['A','B'].includes(k)||!/^\d$/.test(lane)||!Object.hasOwn(ductY,lane)||
     !cabinet?.open||cabinet.progress!==1||!s.machines?.[k]?.state||s.safety?.alert||s.line.hands?.length)
    return fail('Approche-toi de l’armoire ouverte, les mains libres.');
  if(!s.line['isolated'+k]||s.machines[k].state.power)return fail('Dépose bloquée · poste '+k+' non isolé.');
  const d=((cabinet.ducts??={})[lane]??=parts());
  const key=serial(s,k,lane),id='cover/'+key,place='montage/'+key;
  const item=inv.at('main'),name=ref(k,lane);
  if(d.removed){
    if(item?.kind!=='cover')return inspect(s,k,lane,d);
    if(item.id!==id)return fail('Mauvais cache · le logement attend '+name+'.');
    if(!inv.move(item,place))return fail('Le cache reste en main.');
    d.removed=false;d.fitting=true;d.clips=t.clip===2?1:2;delete d.raised;
    return ok(name+' engagé. Appuie sur l’autre attache ou au milieu.');
  }
  const clip=t.clip||(d.clips===1?2:d.clips===2?1:1);
  if(d.fitting){
    if(t.clip&&!(d.clips&t.clip))return fail('Appuie sur l’autre attache.');
    d.fitting=false;d.clips=0;
    return ok(name+' reclipsé.');
  }
  if(d.clips&clip){
    d.clips=0;return ok(name+' · attache remise.');
  }
  if(!d.clips){
    d.clips=clip;return ok(name+' · détache l’autre côté ou touche le milieu.');
  }
  const o=inv.object(id)||inv.add(id,'cover',place,name);
  if(o.place!==place)return fail('Vérifie l’emplacement du cache.');
  o.owner='company';o.origin??=place;
  if(!inv.pickup(id))return fail(inv.reason||'Barre pleine · I pour ranger');
  d.removed=true;d.clips=3;
  return ok(name+' en main · X pour le poser. Touche les fils pour les écarter.');
}
