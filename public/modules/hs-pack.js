import {condition,onPerson} from './ac60-cargo.js';
import {bindKit,toolOrder} from './hs-toolkit.js';

// Les huit premières alvéoles sont la ceinture. La main désigne l'exemplaire
// choisi dans son alvéole, elle ne possède pas un inventaire supplémentaire.
const full='Barre pleine · I pour ranger';
const away='Hors de portée · rapproche-toi du rangement.';
const caseId='A004/case';
const loan=o=>o?.id?.startsWith('A004/');
const validCount=n=>n===Infinity||Number.isInteger(n)&&n>0;
const shape={belt:8,pocket:16,back:1,case:16,plateau:4,'établi':3,'étagère':3,bac:8,hs:8,retour:8,
  'tiroir/1':6,'tiroir/2':6,'tiroir/3':6,casier:8,magasin:12};
const support=z=>Object.hasOwn(shape,z)&&!['case','back','belt','pocket'].includes(z);
const socket=o=>toolOrder.indexOf(o.id.slice(5));
const inCase=o=>['trousse','coffret','coffret 004'].includes(o.place);
const area=s=>s.canal?'canal/'+(s.canal.site||'rue'):s.zone;
const same=(a,b)=>a?.zone===b?.zone&&a?.index===b?.index;
const stackable=o=>o.kind==='fuse'||o.kind==='part'||o.stackLimit>1;
const limit=o=>!stackable(o)?1:Number.isInteger(o.stackLimit)&&o.stackLimit>0?o.stackLimit:8;
const fits=(o,p)=>stackable(o)&&stackable(p)&&limit(o)===limit(p)&&o.kind===p.kind&&o.ref===p.ref&&
  o.rating===p.rating&&o.type===p.type&&o.format===p.format&&o.owner===p.owner&&
  !!o.used===!!p.used&&condition(o)===condition(p);
const placeOf=({zone,index},o,held)=>{
  if(zone==='back')return 'dos';
  if(zone==='case')return loan(o)?'coffret':'coffret 004';
  if(zone==='belt'||zone==='pocket')return held&&zone==='belt'?'main':'ceinture';
  return zone+'/'+index;
};
function supportCell(place){
  const k=place.lastIndexOf('/'),zone=place.slice(0,k),index=Number(place.slice(k+1));
  if(k>0&&support(zone)&&Number.isInteger(index)&&index>=0&&index<shape[zone])return {zone,index};
}
function cellOf(o){
  if(onPerson(o)&&Number.isInteger(o.cell))
    return o.cell<8?{zone:'belt',index:o.cell}:{zone:'pocket',index:o.cell-8};
  if(o.place==='dos')return {zone:'back',index:0};
  if(inCase(o))return {zone:'case',index:loan(o)?socket(o):o.cell};
  return supportCell(o.place);
}
function assignCell(o,cell){
  if(cell.zone==='pocket')o.cell=8+cell.index;
  else if(cell.zone==='belt'||cell.zone==='case')o.cell=cell.index;
  else delete o.cell;
}
function annotate(o){
  o.provenance??=loan(o)?'Casier 004':o.place;
  if(!o.owner&&!/^(shelf|counter)\//.test(o.place))o.owner=loan(o)?'company':'player';
  if(!o.ref)o.ref=o.id;
  o.damaged??=false;
  if(o.kind==='fuse')o.checked??=o.used?'inconnu':'neuf';
}

// La trousse reste dans safety.kit côté sauvegarde pour les anciennes parties.
// En mémoire les deux lecteurs renvoient exactement les mêmes objets.
export function organizePack(s,inv){
  const h=s.safety,{kit,object,at}=inv,{items,slots}=kit;
  for(const tool of h.kit){
    const i=items.findIndex(o=>o.id===tool.id);
    if(i<0)items.push(tool);
    else items[i]=tool;
  }
  Object.defineProperty(kit,'toJSON',{configurable:true,value:()=>({...kit,items:items.filter(o=>!loan(o))})});
  const base={...inv};
  let storage=null;
  const fail=text=>{inv.reason=text;return false;};
  const clear=()=>{inv.reason='';};
  const accessible=o=>(!o.area||o.area===area(s))&&(!o.ground?.zone||o.ground.zone===area(s));
  const carriedCase=()=>!!h.loan&&(onPerson(object(caseId))||['dos','coffret','trousse'].includes(object(caseId)?.place));
  const reachable=()=>!!h.loan&&(carriedCase()||storage==='case'&&accessible(object(caseId)));
  const allowed=z=>z==='belt'||z==='pocket'||z==='back'||(z==='case'?reachable():support(z)&&storage===z);
  const loaded=()=>!!s.line?.hands?.length;
  function openStorage(z){storage=z==='case'||support(z)?z:null;return storage;}
  function grid(zone){
    if(!Object.hasOwn(shape,zone))return [];
    const n=zone==='pocket'?Math.max(shape.pocket,...items.map(o=>onPerson(o)?(o.cell??0)-7:0)):shape[zone];
    const cells=Array.from({length:n},()=>[]);
    for(const o of items){
      const pos=cellOf(o);
      if(pos?.zone!==zone||!cells[pos.index]||!accessible(o))continue;
      if(o.place==='main')cells[pos.index].unshift(o);
      else cells[pos.index].push(o);
    }
    return cells;
  }
  function stack(id){
    const o=object(id),pos=o&&cellOf(o);
    return pos?grid(pos.zone)[pos.index]||[]:[];
  }
  function sync(){
    const held=at('main');
    h.held=loan(held)&&held.id!==caseId&&h.loan?held.id.slice(5):null;
    kit.active=held?.cell>=0&&held.cell<8?held.cell+1:0;
    s.equipment.tool=h.held||held?.kind||'hand';
    const line=grid('belt');
    for(let i=0;i<8;i++)slots[i]=line[i][0]?.id||'';
  }
  function quick(i){
    const id=slots[i-1]||'',o=object(id);
    if(!o||!onPerson(o)||o.cell!==i-1)return {id:'',kind:'empty',label:'Case libre',detail:'',available:false,active:false};
    const available=!loaded()&&(!loan(o)||!!h.loan);
    const n=stackable(o)?stack(id).length:0;
    return {id,kind:o.kind,label:o.ref,detail:n>1?'×'+n:Number.isInteger(o.count)?'×'+o.count:'',
      available,active:available&&o.place==='main'};
  }
  function first(zone,o,skip){
    const cells=grid(zone),offset=zone==='case'?toolOrder.length:0;
    let index=cells.findIndex((a,i)=>i>=offset&&i!==skip&&a.length&&fits(o,a[0])&&a.length<limit(o));
    if(index<0)index=cells.findIndex((a,i)=>i>=offset&&i!==skip&&!a.length);
    return index<0?null:{zone,index};
  }
  function loop(o,place){
    const visited=new Set([o.id]);
    while(place){
      const parent=inCase({place})?caseId:place.startsWith('carton/')?place.slice(7):place==='bucket'?'bucket':null;
      if(!parent)return false;
      if(visited.has(parent))return true;
      visited.add(parent);place=object(parent)?.place;
    }
    return false;
  }
  function accepts(o,to){
    if(to.zone==='back')return o.id===caseId;
    if(to.zone==='case'){
      if(o.id===caseId||o.kind==='parcel'||o.kind==='order')return false;
      return loan(o)?socket(o)===to.index:to.index>=toolOrder.length;
    }
    return !(to.zone==='pocket'&&o.id===caseId);
  }
  function stow(){
    const o=at('main');if(!o)return false;
    base.move(o,'ceinture');sync();return true;
  }
  // Rien ne prévient le rendu ou la sauvegarde entre deux écritures.
  // Seules des destinations déjà contrôlées arrivent ici.
  function set(o,to,held=false,angle=0){
    const place=placeOf(to,o,held);
    if(o.id===caseId&&storage==='case')storage=null;
    if(held&&place==='main'&&at('main')!==o)stow();
    base.move(o,place,angle);assignCell(o,to);
    if(support(to.zone))o.area=area(s);else delete o.area;
  }
  function transferCell(from,to,count=Infinity){
    clear();
    if(loaded())return fail('Pose ta charge avant de ranger.');
    if(!from||!to||!Number.isInteger(from.index)||!Number.isInteger(to.index)||!validCount(count))return false;
    if(!allowed(from.zone)||!allowed(to.zone))return fail(away);
    const source=grid(from.zone)[from.index],dest=grid(to.zone)[to.index];
    if(!source?.length||!dest||same(from,to))return false;
    if(!h.loan&&(source.some(loan)||dest.some(loan)))return fail('Emprunte la trousse au casier 004.');
    const merge=dest.length&&fits(source[0],dest[0]);
    const n=Math.min(count,source.length,merge?limit(source[0])-dest.length:Infinity);
    if(!n)return fail('Pile complète.');
    const batch=source.slice(0,n),swap=merge?[]:dest;
    if(swap.length&&n!==source.length)return fail('Choisis un emplacement libre pour séparer la pile.');
    if(batch.some(o=>!accepts(o,to))||swap.some(o=>!accepts(o,from)))return fail('Cette pièce ne va pas dans ce logement.');
    for(const o of batch)set(o,to,o.place==='main');
    for(const o of swap)set(o,from,o.place==='main');
    sync();return true;
  }
  function plan(id,count,capacityOnly=false){
    clear();
    const o=object(id);
    if(loaded())return fail('Pose ta charge avant de prendre un objet.');
    if(!o||!validCount(count)||o.place==='tenue')return false;
    if(!accessible(o)||inCase(o)&&!reachable())return fail(away);
    const src=cellOf(o);
    if(src?.zone.startsWith('tiroir/')&&!allowed(src.zone))return fail(away);
    if(loan(o)&&(!h.loan||!src&&!o.place.startsWith('sol/')))return fail('Objet absent du prêt disponible.');
    if(!capacityOnly&&/^(poste|carton|counter|shelf|archive)\//.test(o.place))return fail(away);
    if(src?.zone==='belt')return [[o,src]];
    const selected=[o,...stack(id).filter(other=>o!==other&&fits(o,other))].slice(0,count);
    const slots=grid('belt'),batch=[];
    for(const item of selected){
      let i=slots.findIndex(a=>a.length&&fits(item,a[0])&&a.length<limit(item));
      if(i<0)i=slots.findIndex(a=>!a.length);
      if(i<0)break;
      slots[i].push(item);batch.push([item,{zone:'belt',index:i}]);
    }
    return batch.length?batch:fail(full);
  }
  function pickup(id,count=1){
    const batch=plan(id,count);if(!batch)return false;
    for(const [item,pos] of batch)set(item,pos);
    set(...batch[0],true);sync();return true;
  }
  function equipSlot(i){
    const q=quick(i);
    if(!q.available)return false;
    return q.active?stow():pickup(q.id);
  }
  function hold(o){
    if(!o||object(o.id)!==o)return false;
    if(!o.place.startsWith('carton/'))return pickup(o.id)&&o;
    if(!onPerson(object(o.place.slice(7)))||loaded())return false;
    const dest=first('belt',o);if(!dest)return fail(full);
    set(o,dest,true);sync();return o;
  }
  function put(place,angle=0){
    clear();
    const o=at('main'),pos=supportCell(place);
    if(!o||loaded()||!pos||!Number.isFinite(angle)||grid(pos.zone)[pos.index].length)return false;
    if(pos.zone.startsWith('tiroir/')&&!allowed(pos.zone))return fail(away);
    set(o,pos,false,angle);sync();return true;
  }
  function drop(x,z,angle=x*2+z){
    clear();
    const o=at('main');
    if(!o||loaded()||![x,z,angle].every(Number.isFinite)||
       items.some(p=>p.ground&&accessible(p)&&Math.hypot(x-p.ground.x,z-p.ground.z)<.2))return false;
    let i=0;while(at('sol/'+i))i++;
    if(o.id===caseId&&storage==='case')storage=null;
    base.move(o,'sol/'+i,angle);o.ground={x,z,zone:area(s)};delete o.cell;delete o.area;
    sync();return true;
  }
  function move(o,place,angle=0){
    clear();
    if(!o||object(o.id)!==o||!place||o.place==='tenue'||loop(o,place))return false;
    if(place==='main')return hold(o);
    let pos=supportCell(place);
    if(pos&&grid(pos.zone)[pos.index].some(p=>p!==o))return false;
    if(place==='dos'){
      if(o.id!==caseId||!h.loan||!onPerson(o))return false;
      pos={zone:'back',index:0};
    }else if(place==='ceinture'){
      pos=onPerson(o)&&cellOf(o);
      if(!pos)pos=loan(o)?first('belt',o):first('pocket',o)||{zone:'pocket',index:grid('pocket').length};
      if(!pos)return fail(full);
    }else if(inCase({place})){
      if(!reachable())return fail(away);
      pos=loan(o)?{zone:'case',index:socket(o)}:first('case',o);
      if(!pos||!accepts(o,pos))return fail('Trousse pleine.');
    }
    if(pos)set(o,pos,false,angle);
    else{
      if(o.id===caseId&&storage==='case')storage=null;
      base.move(o,place,angle);delete o.cell;delete o.area;
    }
    sync();return o;
  }
  function add(id,kind,place,ref='',angle=0){
    if(object(id))return object(id);
    if(!id||!place||loop({id},place))return false;
    if(place==='main'&&(!slots.includes('')||loaded()))return fail(full);
    const target=supportCell(place);
    if(target&&grid(target.zone)[target.index].length)return fail('Emplacement occupé.');
    if(inCase({place})&&(!reachable()||!first('case',{id,kind,ref})))return fail('Trousse indisponible ou pleine.');
    const o=base.add(id,kind,place==='main'?'dépose':place,ref,angle);annotate(o);
    if(place==='main')hold(o);
    else if(onPerson(o)||inCase(o)||supportCell(place))move(o,place,angle);
    return o;
  }
  function assign(i,id){
    if(!Number.isInteger(i)||i<1||i>8)return false;
    const to={zone:'belt',index:i-1};
    if(!id){
      const o=grid('belt')[i-1][0];
      if(!o)return true;
      const dest=first('pocket',o);
      return dest?transferCell(to,dest):false;
    }
    const o=object(id),from=o&&cellOf(o);
    return !!from&&(same(from,to)||transferCell(from,to));
  }
  function inspect(id,checked,detail=''){
    const o=object(id);
    if(!o||!['part','fuse'].includes(o.kind)||!['ok','hs','inconnu'].includes(checked))return false;
    const pos=cellOf(o),members=stack(id);
    if(pos&&members.length>1&&condition(o)!==checked){
      const dest=first(pos.zone,{...o,checked},pos.index);
      if(!dest)return fail(pos.zone==='belt'?full:'Sépare une unité avant de la tester.');
      set(o,dest,o.place==='main');
    }
    o.checked=checked;o.lastCheck=detail;sync();return true;
  }
  // Migration. Les anciennes cases désignaient aussi la main vide, des
  // outils dans leur mousse ou un dossier déjà rendu. Seul un objet porté
  // peut reprendre sa case. Aucun nouvel exemplaire n'est fabriqué ici.
  const legacy=!kit.layout,bag=object(caseId);
  if(h.loan&&bag&&['poste A','coffret','trousse'].includes(bag.place))bag.place='dos';
  const carried=items.filter(onPerson).sort((a,b)=>Number(b.place==='main')-Number(a.place==='main'));
  for(const o of items){
    annotate(o);
    if(legacy)delete o.cell;
    if(inCase(o)&&o.id!==caseId&&!Number.isInteger(o.cell)){
      const pos=loan(o)?{zone:'case',index:socket(o)}:first('case',o);
      if(pos)assignCell(o,pos);
    }
  }
  if(legacy)for(const o of carried)if(slots.includes(o.id))o.cell=slots.indexOf(o.id);
  for(const o of carried){
    if(o.place==='main'&&!Number.isInteger(o.cell)){
      const pos=first('belt',o);
      if(pos)assignCell(o,pos);else o.place='ceinture';
    }
    if(!Number.isInteger(o.cell)){
      const pos=first('pocket',o)||{zone:'pocket',index:grid('pocket').length};
      assignCell(o,pos);
    }
  }
  kit.layout=1;delete kit.loanShortcuts;
  Object.assign(inv,{add,move,hold,drop,dropFuse:drop,put,stow,pickup,grid,transferCell,openStorage,
    quick,equipSlot,stack,assign,sync,inspect,caseReachable:reachable,caseCarried:carriedCase,
    canPickup:(id,count=1)=>!!plan(id,count,true),hasSpace:()=>!loaded()&&(slots.includes('')||fail(full)),
    equip:id=>id==='hand'?stow():onPerson(object(id))&&pickup(id),
    arrange:(id,index,count)=>!!object(id)&&transferCell(cellOf(object(id)),{zone:'pocket',index},count)});
  bindKit(h,inv);
  sync();
  return inv;
}
