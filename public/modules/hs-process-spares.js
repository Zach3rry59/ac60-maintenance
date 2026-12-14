import {onPerson} from './ac60-cargo.js';

const tray=(f,i,k)=>'poste/'+f.id+'/'+i+'/'+k+'/plateau';
export function spareAt(f,i,k,inv){
  const p=f.stations[i],id=p.reserved?.[k],item=id&&inv?.object(id);
  const ready=!!item&&item.place===tray(f,i,k);
  const label=!id?'Prendre un rechange · '+p.stock[k].length:
    ready?'Reprendre du plateau':item?.place==='main'?'Poser sur le plateau':
    item?.ground?'Au sol · '+item.ground.zone:'Reprendre · '+(item?.place||'indisponible');
  return {id,item,label,ready};
}

// Un retrait déplace le numéro fourni par le magasin. Il reste attribué à ce
// logement, même quand son porteur quitte la ligne ou le dépose ailleurs.
export function handleSpare(f,i,k,inv){
  const p=f.stations[i],d=p.devices[k],stock=p.stock[k];
  const {id,item,ready}=spareAt(f,i,k,inv);
  if(!id){
    if(!stock.length)return 'Casier vide. Demande une livraison.';
    const next=stock[0];
    if(inv.object(next))return 'Rechange déjà sorti.';
    const spare=inv.add(next,'insert','main',d.spec.ref+' · P'+(i+1)+' · '+f.id);
    if(!spare)return inv.reason||'Libère une place à la ceinture.';
    spare.owner='company';spare.provenance='Casier '+f.id+' · P'+(i+1);
    (p.reserved??={})[k]=stock.shift();
    return next+' en main. Pose-le sur le plateau.';
  }
  if(!item||item.ground||item.area)return 'Reprends la pièce là où tu l’as laissée.';
  if(item.place==='main'){
    if(!inv.move(item,tray(f,i,k)))return 'Plateau indisponible.';
    return id+' sur le plateau. Prends la pince pour remplacer la pièce.';
  }
  if(ready){
    if(!inv.hasSpace())return inv.reason;
    // Le rangement physique est verrouillé par l'inventaire général. Le
    // retrait est possible uniquement depuis la platine qui l'a reçu.
    inv.move(item,'retrait');
    if(!inv.pickup(id)){inv.move(item,tray(f,i,k));return inv.reason;}
  }else if(!onPerson(item)&&item.place!=='coffret 004'||!inv.pickup(id)){
    return inv.reason||'Rechange hors de portée.';
  }
  return id+' en main.';
}
export function fitSpare(f,i,k,inv,previous){
  const p=f.stations[i],{item}=spareAt(f,i,k,inv);
  const old=inv.object(previous.id);
  if(old)inv.move(old,'archive/'+f.id+'/dépose/'+previous.id);
  inv.move(item,'poste/'+f.id+'/'+i+'/'+k);
  p.removed.push(previous);
  p.devices[k].id=item.id;
  delete p.reserved[k];
}
