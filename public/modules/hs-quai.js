import {beamX,beltZ,cargoX} from './hs-plant-line.js';

// Keep the coordinates lazy: the line imports the sensor when evaluating the
// dispatch request. A second installation can use its own origin and channels.
export function installation(id='B',offset=0){
  const x=beamX+offset;
  const target=key=>id==='B'?key:id+'/'+key;
  const mounts=[
    {key:'sign',place:target('beam'),p:[x,1.19,-2.113],r:.32,group:'carton',label:'Ancienne attache',action:'Raccrocher ici'},
    {key:'hanger',place:target('hanger'),p:[x+1.33,1.28,-2.111],r:.38,group:'parked',label:'Support de pancarte',action:'Ranger la pancarte'}
  ];
  const sensor={key:'sensor',p:[x+.52,1.16,-2.11],r:.17,label:'QUA-1 · Détection de charge'};
  // The head is slightly above the pallet deck. Its optical axis falls
  // towards the reflector across the track, intersecting both sign and lot.
  const beam=[[x,1.071,-1.99],[x,.89,beltZ-.59]];
  const point=(key,name,aim)=>({id:id+'/'+key,key,name,target:target(aim)});
  const components=[
    point('beam','Faisceau','sign'),point('cell','QUA-1','sensor'),
    point('input','Entrée B','inputsB'),point('order','Expédier','startB'),
    point('buffer','Tampon A → B','startB'),point('stack','Empilage B','startB'),
    point('fork','Fourche','startB'),point('slots','Places 1 et 2','startB'),
    point('ticket','Bon de commande','ticket'),point('truck','Camion','startB'),
    point('transfer','Transfert','startB')
  ];
  const folios=[
    {page:18,title:'Quai · QUA-1',path:['beam','cell','input','order'],links:['Détection','Signal','Autorisation']},
    {page:19,title:'Réception et regroupement',path:['buffer','stack','fork','slots'],links:['Présenter','Lever','Déposer']},
    {page:20,title:'Expédition et retours',path:['slots','truck','ticket','order','transfer'],links:['Attendre','Vérifier','Autoriser','Déplacer']}
  ];
  return {id,offset,beam,mounts,sensor,components,folios,target};
}
let standard;
export const dock=()=>standard??=installation();

export function selectBook(inv,targetId){
  const held=inv.at('main');
  if(held?.kind==='book')return held;
  const books=inv.kit.items.filter(o=>o.kind==='book'&&inv.carried(o));
  const id=typeof targetId==='string'?targetId:targetId?.id;
  const post=/^(?:start|plug|socket|rack|air|reset|estop|inputs|desk|inlet|service)([AB])$/.exec(id)?.[1];
  const station=post==='A'?1:post==='B'||['sign','sensor','hanger','ticket','slip'].includes(id)?2:0;
  return books.find(o=>(o.station??Number(o.id.split('/')[1]))===station)??books[0];
}

// Intersect the actual segment with an oriented box in its local frame.
export function cutsBeam([a,b],{p,size,yaw=0}){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const local=([x,y,z])=>[(x-p[0])*c-(z-p[2])*s,y-p[1],(x-p[0])*s+(z-p[2])*c];
  const start=local(a),end=local(b);
  let lo=0,hi=1;
  for(let i=0;i<3;i++){
    const r=size[i]/2,v=start[i],d=end[i]-v;
    if(Math.abs(d)<1e-8){if(Math.abs(v)>r)return false;continue;}
    const u=(-r-v)/d,w=(r-v)/d;
    lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
    if(lo>hi)return false;
  }
  return true;
}

export const boardSize=[.77,.319,.082];
export const falling=new WeakMap();
export function dockSignal(l,inv,site=dock()){
  let source=null;
  for(const seat of site.mounts){
    const item=inv.at(seat.place);
    if(!item)continue;
    const size=item.kind==='paper'?[.274,.32,.037]:boardSize;
    if(cutsBeam(site.beam,{p:seat.p,size,yaw:item.angle}))source=item.id;
  }
  if(!source&&(l.load?.length||l.output?.length)&&cutsBeam(site.beam,{p:[cargoX(l)+site.offset,.94,beltZ],size:[1.2,.14,.797]}))source='lot';
  // Other rigid bodies with a world pose, including a falling object. Resting
  // floor items are below the optical axis and never occupy a mount.
  if(!source)for(const item of inv.kit?.items||[]){
    const g=item.ground;
    if(g?.zone!=='plant')continue;
    const size=item.kind==='sign'?[boardSize[0],boardSize[2],boardSize[1]]:[.18,.16,.24];
    if(cutsBeam(site.beam,{p:falling.get(item)??[g.x,.1,g.z],size,yaw:item.angle})){source=item.id;break;}
  }
  const physical=source!==null;
  const detected=l.quaFault==='cell'||physical;
  const input=l.quaFault==='link'||detected;
  return {physical,detected,input,source};
}

export function mountTargets(aim,site=dock()){
  for(const t of [...site.mounts,site.sensor])aim(site.target(t.key),t.label,[...t.p],t.r);
}
export const moving=l=>l.running&&(l.units===2||l.stage==='loading'||l.stage==='truck');
export function updateMount(hits,s,inv,site=dock()){
  for(const t of site.mounts){
    const hit=hits[site.target(t.key)];
    hit.hidden=false;
    hit.label=moving(s.line)?'Quai en mouvement · attendre l’arrêt':inv.at(t.place)?'Prendre la pancarte':
      inv.at('main')?.id===site.target('sign')?t.action:t.label;
  }
}
export function useMount(s,inv,id,site=dock()){
  const t=site.mounts.find(o=>site.target(o.key)===id),sign=site.target('sign');
  if(!t)return;
  if(moving(s.line))return 'Quai en mouvement. Attends l’arrêt avant de toucher la pancarte.';
  const item=inv.at(t.place);
  if(item?.id===sign){
    if(!inv.hold(item))return inv.reason||'Barre pleine · I pour ranger';
    if(t.key==='sign')s.line.corrected=true;
    return 'Pancarte en main. Compare le voyant et l’entrée du pupitre B.';
  }
  const held=inv.at('main');
  if(item||held?.id!==sign)return t.label+' · Présente la pancarte en main.';
  inv.move(held,t.place);
  s.line.corrected=t.key!=='sign';
  return t.key==='sign'?'Pancarte raccrochée à l’ancienne attache.':'Pancarte rangée sur le support.';
}
