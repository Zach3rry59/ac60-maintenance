import {machineName} from './ac60-stations.js';

const serial=id=>'RM-'+String(id).padStart(2,'0');
const documentId=id=>'document/'+id;
const slot=(id,place)=>'poste/'+id+'/'+place;
const number=id=>String(id).padStart(2,'0');
export const bookLabel=id=>machineName(id)+' · KE50 · rév. G';
const restLabel=id=>'Retenue '+serial(id)+' · '+machineName(id);
const shelf={rack:'restraint',pocket:'book',brick:'brick'};

function article(inv,id,kind,station,place,ref){
  const o={id,kind,station,place,ref,angle:0};
  inv.kit.items.push(o);
  return o;
}

// One instance per post, shared by the world, hand, tray and safety checks.
// Older saves only recorded the installation through the procedure step.
export function ensureSite(inv,m,shift){
  const id=m.id;
  const legacy=inv.object('book');
  const direct=['q2','km3','voisine'].includes(shift.scenario);
  if(!inv.object(documentId(id))){
    const old=id===1&&legacy?.kind==='book'?legacy:null;
    const place=old?.place|| (direct?'ceinture':slot(id,'pocket'));
    const o=old||article(inv,documentId(id),'book',id,place,'');
    Object.assign(o,{id:documentId(id),station:id,ref:bookLabel(id),revision:'G',model:'AC60',configuration:'KE50',reading:{}});
  }
  m.restraintId=serial(id);
  if(!inv.object(m.restraintId)){
    const fitted=m.safety.state.loadSecured;
    article(inv,m.restraintId,'restraint',id,slot(id,fitted?'retained':'rack'),restLabel(id));
  }
  const brick='decor-brique/'+id;
  if(!inv.object(brick))article(inv,brick,'brick',id,slot(id,'brick'),'Brique · '+number(id));
}

function whereabouts(item){
  if(!item)return 'introuvable';
  const p=item.place;
  if(p==='ceinture')return 'à la ceinture';
  if(p.startsWith('plateau/'))return 'sur la servante';
  if(p.startsWith('tiroir/'))return 'dans le tiroir '+p.split('/')[1]+' de la servante';
  if(p.startsWith('sol/'))return 'au sol dans l’atelier';
  if(p.endsWith('/pocket'))return 'dans la pochette extérieure au-dessus de S7';
  if(p.endsWith('/rack'))return 'au râtelier sous S7, côté convoyeur';
  if(p.endsWith('/retained'))return 'en place sur le bâti';
  return 'hors du poste';
}
export function bookFor(inv,m){
  const hand=inv.at('main');
  const books=inv.kit.items.filter(o=>o.kind==='book'&&inv.carried(o));
  const item=hand?.kind==='book'?hand:books.find(o=>o.station===m.id)||books[0];
  if(item){item.reading??={};return {item,message:item.ref};}
  const source=inv.object(documentId(m.id));
  return {item:null,message:'Dossier '+machineName(m.id)+' · '+whereabouts(source)+'.'};
}
export function restraintHint(inv,m){
  const o=inv.object(serial(m.id));
  if(o?.place==='main')return null;
  const key=o?.place?.startsWith('plateau/')||o?.place?.startsWith('tiroir/')?'cart':'rack';
  return [key,'Prends '+serial(m.id)+' '+whereabouts(o)];
}
export function siteAction(inv,m,key){
  if(!Object.hasOwn(shelf,key))return null;
  const id=m.id,place=slot(id,key),source=inv.at(place),held=inv.at('main');
  if(source){
    inv.hold(source);
    return {ok:true,message:source.ref+' en main'+(key==='pocket'?' · C pour lire':key==='rack'?' · présente-la au support jaune.':'')};
  }
  if(key==='rack'){
    const restraint=inv.object(serial(id));
    if(restraint?.place==='ceinture'){
      inv.hold(restraint);
      return {ok:true,message:restraint.ref+' reprise à la ceinture.'};
    }
  }
  if(held?.kind!==shelf[key]||held.station!==id){
    const missing=key==='rack'?restraintHint(inv,m)?.[1]:key==='pocket'?'Dossier '+machineName(id)+' · '+whereabouts(inv.object(documentId(id))):'Emplacement vide';
    return {ok:false,message:held?.kind===shelf[key]?'Cet objet appartient à '+machineName(held.station)+'.':missing};
  }
  inv.move(held,place);
  inv.kit.active=1;
  return {ok:true,message:held.ref+' · objet rangé.'};
}
export function restraintAt(inv,id,place='retained'){
  const o=inv.object(serial(id));
  if(o?.kind==='restraint'&&o.station===id&&o.place===(place==='main'?place:slot(id,place)))return o;
}
