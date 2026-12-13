import {cabinetKeys,variant} from './hs-catalog.js';
import {heldTool} from './hs-toolkit.js';
import {fitContactor,stock} from './ac60-contactors.js';

// Les repères et le modèle d'installation sont immuables. Seules les pièces
// mobiles suivent leur identifiant jusque dans les mains ou sur un autre rail.
const cartridgeKeys=['Q4','Q8'];
const contactors=['KM3','KM4'];
const ok=text=>({ok:true,text}),no=text=>({ok:false,text});
const movement=(s,k)=>'poste/'+(s.canal?.site?s.canal.site+'/':'')+k;
const record=(p,s,action,item)=>{
  const h=p.history??=[];
  h.push({day:s.day,minute:Math.floor(s.minute),action,item});
  if(h.length>80)h.shift();
};
const contactState=['damaged','coilFault','stuck','contactFaults'];
const describeContact=p=>Object.fromEntries(contactState.filter(k=>Object.hasOwn(p,k)).map(k=>[k,structuredClone(p[k])]));

export function prepareAppliances(s,inv,m,id){
  if(s.canal&&!s.canal.site)return;
  const entries=m.appliances??={};
  for(const key of cabinetKeys){
    if(key==='Q2')continue;
    const slot=movement(s,id+'/'+key),d=variant(key);
    if(contactors.includes(key)){
      const p=m.reverser[key];
      if(!p.mounted)continue;
      p.objectId??=slot+'/origine';
      if(!inv.object(p.objectId)){
        const item=inv.add(p.objectId,'contactor',slot,key+' · '+stock[p.ref].label);
        Object.assign(item,{owner:'company',used:true,checked:'inconnu',model:p.ref,...describeContact(p)});
      }
      continue;
    }
    const p=entries[key]??={id:slot};
    if(cartridgeKeys.includes(key)){
      p.open??=false;
      p.fuses??=d.contacts.map((pins,i)=>({id:slot+'/'+i+'/origine',blown:key==='Q4'&&i===1&&m.faultIds.includes('q4-fuse'),rating:d.rating}));
      for(const [i,f] of p.fuses.entries())if(f&&!inv.object(f.id)){
        const o=inv.add(f.id,'fuse',slot+'/'+i,'Cartouche · '+f.rating);
        Object.assign(o,{owner:'company',used:true,rating:f.rating,type:'aM',format:'10×38',checked:'inconnu',blown:f.blown,damaged:f.blown});
      }
    }else if(key==='R1')p.setting??=100;
    else if(key==='Q3'||key==='Q5'){p.open??=false;p.tripped??=false;}
    else if(key==='XM1')p.open??=false;
  }
}
function liftOff(inv,o){
  const before=o.place;
  if(inv.canPickup&&!inv.canPickup(o.id))return false;
  if(!inv.move(o,'dépose'))return false;
  if(inv.pickup?inv.pickup(o.id):inv.hold(o))return true;
  inv.move(o,before);return false;
}
function cartridge(s,inv,key,p,op,index){
  if(op==='pull'||op==='shut'){
    const opening=op==='pull';
    if(p.open===opening)return no('La poignée est déjà en butée.');
    p.open=opening;
    return ok(opening?'Tiroir ouvert.':'Tiroir fermé.');
  }
  if(!p.open||!Number.isInteger(index)||index<0||index>=p.fuses.length)return no('Logement inaccessible.');
  const slot=p.id+'/'+index,f=p.fuses[index];
  if(op==='remove'&&f){
    const o=inv.object(f.id);
    if(o?.place!==slot)return no('Cartouche absente du support.');
    if(inv.at('main'))return no('Libère ta main pour sortir la cartouche.');
    if(!liftOff(inv,o))return no('Barre pleine · I pour ranger');
    o.blown=o.damaged=!!f.blown;
    p.fuses[index]=null;
    return ok('Cartouche en main · '+f.rating+'.');
  }
  if(op==='insert'&&!f){
    const o=inv.at('main');
    if(o?.kind!=='fuse'||!['1 A aM','2 A aM','6 A aM'].includes(o.rating)||o.format?.replaceAll(' ','')!=='10×38')
      return no('Présente une cartouche compatible de 10 × 38 mm.');
    if(!inv.move(o,slot))return no('Pose refusée.');
    o.used=true;
    p.fuses[index]={id:o.id,blown:!!(o.blown||o.damaged),rating:o.rating};
    return ok(o.rating===variant(key).rating?'Cartouche en place.':'Cartouche en place · calibre différent du folio.');
  }
  return no('Vérifie le logement.');
}

function contactor(s,inv,m,id,key,op){
  const pair=m.reverser,p=pair[key],slot=movement(s,id+'/'+key);
  if(op==='latch'){
    if(heldTool(s.safety)?.kind!=='driver')return no('Le clip se manœuvre au tournevis.');
    return fitContactor(pair,key,'latch',null,'driver');
  }
  if(op!=='holder')return no('Vise le corps du contacteur.');
  if(p.mounted){
    if(p.latched||Object.values(p.positions).some(Boolean))return no('Gare les fils et libère le clip de rail au tournevis.');
    if(inv.at('main'))return no('Libère ta main.');
    const o=inv.object(p.objectId);
    if(o?.place!==slot)return no('La pièce n’est plus sur ce rail.');
    if(!liftOff(inv,o))return no('Barre pleine · I pour ranger');
    Object.assign(o,describeContact(p),{used:true});
    p.mounted=false;p.objectId=null;
    return ok('Contacteur déposé. Les fils restent au parking.');
  }
  const o=inv.at('main'),spec=stock[o?.model];
  if(o?.kind!=='contactor'||spec?.poles!==3)return no('Présente un contacteur de l’empreinte tripolaire.');
  if(!inv.move(o,slot))return no('Pose refusée.');
  for(const name of contactState)delete p[name];
  Object.assign(p,{mounted:true,latched:false,ref:o.model,objectId:o.id,damaged:false},describeContact(o));
  o.used=true;
  return ok('Contacteur sur rail. Verrouille le clip au tournevis puis rétablis les liaisons.');
}

// Les incidents passent par la même instance que la manœuvre et la mesure.
// La vue peut lire la position sans connaître le défaut qui la provoque.
export function damageAppliance(s,inv,m,key,fault,index=0){
  // Q2 conserve son incident dédié et le suivi de ses deux cartouches dans la ligne.
  if(key==='Q2'||!variant(key)?.faults.includes(fault))return false;
  const p=contactors.includes(key)?m.reverser[key]:m.appliances[key];
  if(!p)return false;
  if(fault==='trip')(key==='Q6'?m.reverser:p).tripped=true;
  else if(fault==='blown'){
    const f=p.fuses[index];if(!f)return false;
    f.blown=true;
    const o=inv.object(f.id);
    if(o)Object.assign(o,{blown:true,damaged:true,checked:'inconnu'});
  }else if(contactors.includes(key)){
    if(!p.mounted)return false;
    if(fault==='coil')p.damaged=true;
    else if(fault==='low'||fault==='short')p.coilFault=fault;
    else if(fault==='stuck')p.stuck=true;
    else (p.contactFaults??={})['1-2']=fault;
  }else p.fault=fault;
  record(p,s,'incident',fault);
  return true;
}
export function operateAppliance(s,inv,m,id,key,op,index){
  const d=variant(key),c=s.cabinets?.[id];
  const p=contactors.includes(key)?m?.reverser?.[key]:m?.appliances?.[key];
  if(!d||!p||s.zone!=='plant'||!c?.open||c.progress!==1||s.safety.alert||s.line.hands?.length)
    return no('Approche-toi de l’armoire ouverte, les mains libres.');
  if(m.power||m.q1Closed&&m.supplyConnected)return no('Intervention bloquée · alimentation présente.');
  if(op!=='latch'&&heldTool(s.safety))return no('Range ton outil.');
  if(op!=='insert'&&op!=='holder'&&op!=='latch'&&inv.at('main'))return no('Libère ta main.');
  let r;
  const from=inv.at('main')?.id;
  if(cartridgeKeys.includes(key))r=cartridge(s,inv,key,p,op,index);
  else if(contactors.includes(key))r=contactor(s,inv,m,id,key,op);
  else if(['breaker','differential'].includes(d.family)){
    const model=key==='Q6'?m.reverser:p;
    if(op==='off'&&(!model.open||model.tripped)){
      model.open=true;model.tripped=false;r=ok('Commande ouverte.');
    }else if(op==='on'&&model.open&&!model.tripped){
      model.open=false;r=ok('Commande fermée.');
    }
  }else if(['XF1','XM1'].includes(key)&&op==='plug'){
    const cap=m.appliances.XM1;
    cap.open=!cap.open;
    r=ok(cap.open?'Bouchon retiré de XF1 et retenu par son attache.':'Bouchon en place sur XF1.');
  }else if(key==='R1'&&op==='dial'&&Number.isFinite(index)){
    p.setting=Math.max(0,Math.min(100,p.setting+Math.sign(index)*10));
    r=ok('Consigne · '+p.setting+' %.');
  }
  if(!r)return no('Geste indisponible sur ce modèle.');
  if(r.ok)record(p,s,op,from??inv.at('main')?.id);
  return r;
}
