import {stationScope} from './hs-coverage.js';
import {dossier} from './ac60-original.js';

const q=selector=>document.querySelector(selector);
const choices=[...document.querySelectorAll('[data-bay]')],search=q('#search'),facet=q('#facet');
const order=new Intl.Collator('fr',{numeric:true});
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const list=rows=>rows.join(' · ');
const pages=(host,ids)=>{
  for(const n of ids)link(host,(n<15?'Élec. '+(n-1):'Pneu. '+(n-15)),dossier+'#page='+n);
};
function el(host,tag,text='',cls=''){
  const item=document.createElement(tag);
  item.textContent=text;
  if(cls)item.className=cls;
  host.append(item);
  return item;
}
function link(host,text,href){
  const a=el(host,'a',text);
  a.href=href;a.target='_blank';a.rel='noopener';
}
function expand(host,title){
  const box=el(host,'details');
  const summary=el(box,'summary');
  el(summary,'span',title).style.flex='1';
  return box;
}
function sheet(host,u){
  const d=u.variant,p=el(host,'div','','inside');
  const title=el(p,'div','','title');
  el(title,'strong',u.id+' · '+d.label);
  if(d.rating)el(title,'span',list([d.rating,d.format].filter(Boolean)));
  const docs=el(p,'div','','pages');
  el(docs,'span',d.source);
  pages(docs,d.pages);
  if(d.notice)link(docs,d.manufacturer+' · '+d.ref,d.notice);
  const fields=el(p,'dl');
  const field=(label,text)=>{el(fields,'dt',label);el(fields,'dd',text);};
  field('Modèle',d.manufacturer?'Référence identifiée sur le folio 4. Façade pédagogique.':'Reconstitution pédagogique · '+d.ref);
  if(d.option)field('Option',d.option+' · Seul le départ figure dans l’armoire.');
  field('Implantation',list([d.mount,d.joint])+' · '+d.size.map(x=>Math.round(x*1000)).join(' × ')+' mm environ dans le jeu.');
  if(d.contacts.length)field(d.poles?'Pôles':'Contacts',list(d.contacts.map(pair=>pair.join('–'))));
  if(d.coil)field('Bobine',d.coil.join('–'));
  if(d.auxiliary.length)field('Auxiliaires',list(d.auxiliary.map(([a,b,label])=>a+'–'+b+' '+label)));
  field('Pointes',u.targets+' cibles sélectionnables sur '+u.pins.length+' repères de face. '+u.points+' avec un nœud électrique.');
  field('Geste',u.gesture);
  field('Remplacement',u.spare);
  field('Raccordement',u.repinnable?'Dépose, parking et permutation de fils sur ce repère.':'Pas de permutation individuelle sur ce repère.');
  field('Défauts du modèle',[u.failure,u.pins.some(pin=>pin.links.length)?'Serrage et interruption sur les liaisons représentées.':'Aucune coupure sur une borne sans fil.'].filter(Boolean).join(' '));
  field('Limites',u.limit);
  field('Vérifications','hs-catalog.test.mjs · repère '+u.key+' sur les deux postes. hs-cabinet.test.mjs et hs-q1-bornes.test.mjs · visée et implantation. Ces tests ne certifient pas chaque paire de mesure.');
  const table=el(p,'table'),tr=table.createTHead().insertRow();
  for(const text of ['Borne ou cible','Fil et renvoi de référence','Mesure'])el(tr,'th',text);
  const tbody=table.createTBody();
  for(const pin of u.pins){
    const row=tbody.insertRow(),cell=row.insertCell();
    el(cell,'b',pin.name);el(cell,'small',pin.role);
    const links=new Set(pin.links.map(l=>(l.wire||'Liaison')+' → '+l.other));
    row.insertCell().textContent=[...links].join(' / ')||'Réserve ou renvoi non renseigné';
    const mark=row.insertCell();
    if(pin.node)el(mark,'strong','Réseau');else mark.textContent=pin.selectable?'Cible seule':'—';
  }
}
function cabinet(parent,row){
  const box=el(parent,'details');
  box.dataset.unit=row.id;
  const summary=el(box,'summary');
  el(summary,'b',row.key,'tag');
  const name=el(summary,'span',row.label);
  const tags=[row.control||'Observation'];
  if(row.variant.option||row.variant.accessory)tags.push(row.group);
  if(row.replaceable)tags.push(row.key.startsWith('KM')?'Corps remplaçable':'Cartouches remplaçables');
  if(row.repinnable)tags.push('Fils permutables');
  if(row.variant.manufacturer)tags.push('Référence identifiée');
  if(tags.length)el(name,'small',list(tags));
  el(summary,'em','Mesure '+row.points+' / '+row.pins.length,row.points?'':'off');
  box.ontoggle=()=>{if(box.open&&!box.querySelector('.inside'))sheet(box,row);};
  return box;
}

const store=new Map();
let station=new URL(location.href).searchParams.get('poste')==='B'?'B':'A';
function draw(){
  for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.bay===station));
  if(!store.has(station))store.set(station,stationScope(station));
  const {units,points,pins,targets,extensions,outside}=store.get(station);
  q('#bay').textContent='Poste '+station+' · '+(station==='B'?'Réception et expédition':'Alimentation de la ligne');
  q('#count').textContent=units.length+' repères dans l’armoire, dont '+units.filter(r=>r.variant.option).length+' liés à des options. '+pins+' repères de face. Les pointes peuvent viser '+targets+' cibles, dont '+points+' reliées au réseau.';
  q('#coverage').textContent=units.filter(u=>u.control).length+' repères avec un geste mécanique, '+
    units.filter(u=>u.replaceable).length+' avec remplacement de pièce et '+
    units.filter(u=>u.repinnable).length+' avec permutation de fils. Ces groupes se recoupent.';
  const criteria=normalize(search.value.trim());
  const include=list=>normalize(list.join(' ')).includes(criteria);
  const results=units.filter(u=>{
    if(facet.value==='control'&&!u.control||facet.value==='leads'&&!u.repinnable||facet.value==='partial'&&u.points===u.pins.length)return false;
    if(facet.value==='probes'&&!u.points||facet.value==='parts'&&!u.replaceable||facet.value==='options'&&!u.variant.option)return false;
    return include([u.key,u.label,u.variant.ref,u.control,u.gesture,u.failure,u.variant.rating,u.variant.option,...u.pins.flatMap(p=>p.links.map(l=>l.wire+' '+l.other))]);
  }).sort((a,b)=>order.compare(a.key,b.key));
  q('#results').textContent=results.length+' / '+units.length+' fiches · Choisis un repère';
  const tray=q('#rows');
  tray.replaceChildren();
  for(const r of results){
    const box=cabinet(tray,r);
    if(criteria&&results.length===1)box.open=true;
  }
  q('#extension').hidden=!extensions.length;
  const refs=q('#links');refs.replaceChildren();
  for(const f of extensions){
    const box=expand(refs,'B'+(f.page-17)+' · '+f.title);
    for(const {from,to,action} of f.links)el(box,'p',from.name+' → '+to.name+' · '+action);
  }
  const rest=q('#outside');rest.replaceChildren();
  const grouped=Map.groupBy(outside.filter(d=>include([d.key,d.label,d.status,d.group])),d=>d.group);
  for(const [group,items] of grouped){
    const box=expand(rest,group+' · '+items.length);
    for(const d of items){
      const line=el(box,'p',d.key+' · '+d.label+' — '+d.status+' ');
      pages(el(line,'span','','pages'),d.pages);
    }
  }
  if(!grouped.size)el(rest,'p','Aucun autre repère correspondant.');
}
q('#pdf').href=dossier;
for(const b of choices)b.onclick=()=>{
  station=b.dataset.bay;
  const url=new URL(location.href);
  url.searchParams.set('poste',station);history.replaceState(null,'',url);
  draw();
};
search.oninput=facet.onchange=draw;
draw();
