// Physical pages of SCAC6000001G. The two drawing sets restart their printed folio numbers.
const documentaryPages=new Map([[1,'Couverture électrique'],[15,'Couverture pneumatique']]);
// Libellés des cartouches SCAC6000001G, dans l'ordre des pages physiques.
const printedTitles=[
  '', 'Page de garde', 'Schéma électrique – Distribution des alimentations',
  'Schéma électrique – Puissance', 'Schéma électrique – Sécurité', 'Schéma électrique – Réseau Ethernet',
  ...Array(4).fill('Schéma électrique – Entrées automate'), ...Array(2).fill('Schéma électrique – Sorties automate'),
  'Bornier : X1', 'Bornier : X2', 'Bornier : X2', 'Page de garde',
  'Schéma pneumatique – Distribution et taquets', 'Schéma pneumatique – Élévateur'
];
const locations={
  908:{3:{part:'U3',pin:'LI1',column:7},10:{part:'Q0.2.6',column:15}},
  909:{3:{part:'U3',pin:'LI2',column:8},10:{part:'Q0.2.7',column:16}}
};
const extraKeys={wire:'fil',part:'repere',pin:'borne',column:'colonne',origin:'origine',originColumn:'colOrigine'};
const node=(tag,text='',attributes={})=>{
  const el=document.createElement(tag);el.textContent=text;
  for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);
  return el;
};
export function ac60FolioHref(page,{wire,part,pin,column,origin,originColumn,view='full'}={}){
  const query=new URLSearchParams({poste:'commande',schema:'ac60:'+page,vueSchema:view});
  for(const [key,value] of Object.entries({wire,part,pin,column,origin,originColumn})){
    if(value)query.set(extraKeys[key],value);
  }
  return '#electric?'+query;
}
export function ac60ArchiveEntry(id,base){
  const page=Number(id?.split(':')[1]);
  if(!id?.startsWith('ac60:')||!base||!documentaryPages.has(page))return;
  const title=documentaryPages.get(page);
  return {...base,id,sourceId:String(page),page,title,folioTitle:title,documentationOnly:true,
    circuitKey:null,pdf:base.pdf.split('#')[0]+'#page='+page};
}
export function ac60ArchiveEntries(base){
  return base?[...documentaryPages.keys()].map(page=>ac60ArchiveEntry('ac60:'+page,base)):[];
}
function folioNumber(page){
  if(page===1||page===15)return 'couverture sans numéro imprimé';
  return page<15?'folio électrique '+(page-1)+'/13':'folio pneumatique '+(page-15)+'/2';
}
export function ac60CrossReference(page,wire){
  const here=locations[wire]?.[page];
  if(!here)return;
  const target=page===3?10:3,there=locations[wire][target];
  return {here,there,target,mark:(target-1)+'-'+there.column,
    href:ac60FolioHref(target,{wire,part:there.part,column:there.column,origin:page,originColumn:here.column})};
}
const normalized=text=>String(text).toUpperCase().replace(/\s/g,'');
let indexed;
async function buildIndex(){
  const [{powerFolios},{ioFolios},{stripFolios}]=await Promise.all([
    import('./ac60-native-power.js'),import('./ac60-native-io.js'),import('./ac60-native-strips.js')
  ]);
  const index=new Map(),add=(page,value,kind,part)=>{
    if(!value)return;
    const key=[page,kind,value].join('/');
    index.set(key,{page,value:String(value),kind,part});
  };
  for(const [physical,groups] of Object.entries({...powerFolios,...ioFolios,...stripFolios})){
    const page=Number(physical);
    for(const group of groups)for(const row of group.rows){
      for(const wire of row.wires)add(page,wire,'wire');
      for(const [part,pin] of row.points){
        if(!part)continue;
        add(page,part,'part',part);
        if(pin)add(page,part+':'+pin,'pin',part);
      }
    }
  }
  return [...index.values()];
}
export function mountAc60DossierNav(before,selected,entries,params){
  const page=selected.page;
  const titles={...Object.fromEntries(entries.filter(e=>e.kind==='ac60').map(e=>[e.page,e.folioTitle])),
    ...Object.fromEntries(documentaryPages)};
  const nav=node('nav','',{class:'ac-dossier','aria-label':'Dossier constructeur AC60','data-ac60-dossier':''});
  const controls=node('div','',{class:'ac-dossier-bar'});
  const position=node('span','',{'data-ac60-location':''});
  const updatePosition=(column,wire)=>{position.textContent='PDF '+page+'/17 · '+folioNumber(page)+' · '+printedTitles[page]+(column?' · colonne '+column:'')+(wire?' · fil '+wire:'');};
  updatePosition(params.get('colonne'),params.get('fil'));
  controls.append(position);
  for(const [delta,text] of [[-1,'Précédent'],[1,'Suivant']]){
    const target=page+delta;
    const el=target>=1&&target<=17?node('a',text,{href:ac60FolioHref(target),'aria-label':text+' · '+titles[target]}):node('span',text,{'aria-disabled':'true'});
    el.setAttribute(delta<0?'data-ac60-prev':'data-ac60-next','');controls.append(el);
  }
  const origin=Number(params.get('origine')),wire=params.get('fil');
  if(origin>=1&&origin<=17&&origin!==page){
    const pin=locations[wire]?.[origin];
    controls.append(node('a','Retour au départ · PDF '+origin,{href:ac60FolioHref(origin,{wire,part:pin?.part,column:params.get('colOrigine')}),'data-ac60-ref-return':''}));
  }
  const details=node('details','',{'data-ac60-index':''});
  details.append(node('summary','Sommaire et recherche dans le dossier'));
  const searchLabel=node('label','Repère, borne ou numéro de fil');
  const search=node('input','',{type:'search','data-ac60-index-search':'',placeholder:'Ex. Q1, U3:LI1, 908'});searchLabel.append(search);
  const result=node('div','',{'data-ac60-index-results':'','aria-live':'polite'});
  const list=node('ol','',{class:'ac-dossier-list'});
  for(let n=1;n<=17;n++){
    const li=node('li'),a=node('a','PDF '+n+' · '+folioNumber(n)+' · '+titles[n]+(documentaryPages.has(n)?' · page documentaire':''),{href:ac60FolioHref(n),'data-ac60-index-page':n});
    if(n===page)a.setAttribute('aria-current','page');
    li.append(a);list.append(li);
  }
  search.oninput=async()=>{
    const query=normalized(search.value);result.replaceChildren();list.hidden=!!query;
    if(!query)return;
    const index=await (indexed??=buildIndex());
    if(normalized(search.value)!==query)return;
    const exact=index.filter(row=>normalized(row.value)===query);
    const hits=exact.length?exact:index.filter(row=>row.kind!=='pin'&&normalized(row.value).startsWith(query));
    if(!hits.length){result.textContent='Aucun repère ni fil trouvé.';return;}
    for(const hit of hits){
      const landmark=hit.kind==='wire'&&locations[hit.value]?.[hit.page];
      const target=ac60FolioHref(hit.page,{wire:hit.kind==='wire'?hit.value:null,part:landmark?.part||hit.part,
        pin:hit.kind==='pin'?hit.value.slice(hit.part.length+1):null,column:landmark?.column});
      const link=node('a','PDF '+hit.page+' · '+folioNumber(hit.page)+' · '+titles[hit.page]+' · '+(hit.kind==='wire'?'Fil ':'')+hit.value,{href:target});
      result.append(link);
    }
  };
  details.append(searchLabel,result,list);nav.append(controls,details);before.before(nav);
  return {nav,updatePosition};
}
export function mountAc60Archive(host,entry){
  const heading=node('h3',entry.folioTitle),img=node('img','',{src:'https://jeu-ac60.atelier-tsmi.pages.dev/assets/multitec/folios/p-'+String(entry.page).padStart(2,'0')+'.webp',alt:entry.folioTitle+' · page PDF '+entry.page+' du dossier SCAC6000001G',class:'ac-dossier-original'});
  host.replaceChildren(heading,img);
}
