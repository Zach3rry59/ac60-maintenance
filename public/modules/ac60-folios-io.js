// SCAC6000001G, pages physiques 6–11. Une colonne correspond à une voie de carte.
// La position des organes vient du folio. Les fils présents viennent de la platine.
import {esc} from './schema-sheet-builder.js';
import {ac60FolioHref,ac60CrossReference} from './ac60-pilot-navigation.js';
import {path as line,rect as box,t} from './ac60-folio-vector.js';

const width=1270;
const col=i=>198+i*141;
const xy=(x,y)=>({x,y});
const text=(x,y,s,cls='dp-note',align='middle')=>t(x,y,s,cls,align);
const captions=(x,y,a,cls='dp-subtitle')=>a.map((s,i)=>text(x,y+i*17,s,cls)).join('');
const dot=(x,y,n)=>`<circle class="dp-junction" data-junction="${esc(n)}" cx="${x}" cy="${y}" r="3.1"/>`;
const point=(x,y,key,round=false)=>`<g data-ac60-pin="${esc(key)}" tabindex="0" role="button" aria-label="${esc(key)}"><title>${esc(key)}</title>${round?`<circle cx="${x}" cy="${y}" r="3.6" class="dp-terminal"/>`:box(x-3.5,y-3.5,7,7,'dp-terminal')}<circle cx="${x}" cy="${y}" r="8" fill="transparent" stroke="none"/></g>`;
const split=pin=>pin.split(/\s*→\s*/);
const conductorKey=(a,b,n)=>[a,b,n].join('|');

function paper(page,groups,endId,simple,state,observe) {
  const railMap=new Map(),pins=new Map(),references=new Map(),routes=new Map(),devices=new Map();
  const back=[],art=[],legends=[],bars=[],edges=[];
  for(const g of groups)for(const r of g.rows){
    if(r.segments.some(seg=>seg.extra))continue;
    for(const [id,pin,name] of r.points){
      if(!id)continue;
      if(!devices.has(id))devices.set(id,new Map());
      devices.get(id).set(pin,name);
    }
    for(const seg of r.segments)if(seg.present)edges.push({a:endId(seg.a,true),b:endId(seg.b),n:seg.number});
  }
  const at=(key,x,y)=>pins.set(key,xy(x,y));
  const setPath=(a,b,n,points)=>routes.set(conductorKey(a,b,n),points);
  const desc=id=>[...(devices.get(id)?.values()||[])].filter(Boolean)[0]||id;
  const value=(id,pin='')=>observe?.(id,state,page,pin)||'';
  function part(id,term,x,y,w,h,ink){
    const stateLabel=value(id,term),name=desc(id),caption=[id,name,stateLabel].filter(Boolean).join(' · ');
    art.push(`<g class="acn-point dp-device" data-schema-part="${esc(id)}" data-pin="${esc(term)}" data-ac60-observation="${esc(stateLabel)}" data-sheet-symbol="${esc(name)}" tabindex="0" role="button" aria-label="${esc(caption)}"><title>${esc(caption)}</title>${box(x,y,w,h,'acn-hit')}${ink}</g>`);
  }
  function terminal(id,term,x,y,side=1){
    const key=id+':'+term;at(key,x,y);
    const label=simple?term:id+'·'+term;
    part(id,term,x-7,y-14,58,27,point(x,y,key,true)+text(x+side*9,y-7,label,'dp-pin',side>0?'start':'end'));
  }
  function refer(ref,n,x,y,{dir='right',column,part,pin,connection=true}={}){
    if(connection)references.set(n+'|'+ref,xy(x,y));
    const [f,c]=ref.split('-').map(Number),known=ac60CrossReference(page,String(n));
    const link=known?.href||ac60FolioHref(f+1,{wire:n,part,pin,column:c,origin:page,originColumn:column});
    const down=dir==='down',left=dir==='left';
    const head=down?'m-4 -8l4 8 4 -8':left?'m8 -4l-8 4 8 4':'m-8 -4l8 4 -8 4';
    const labelX=down?x:left?x+5:x-5,labelY=down?y+18:y-7;
    const title='Suivre le renvoi '+ref+(n?' du fil '+n:'');
    legends.push(`<a href="${esc(link)}" class="acn-cross-link" data-ac60-crossref="${esc(String(n||''))}" aria-label="${esc(title)}"><title>${esc(title)}</title>${box(x-(left?2:down?24:60),y-23,62,down?46:32,'dp-ref-area')}${line('M'+x+' '+y+head,'dp-ref')}${text(labelX,labelY,ref,'dp-ref-label',down?'middle':left?'start':'end')}</a>`);
  }
  function rail(n,y,from,to,left=23,right=1238){
    railMap.set(n,{y,left,right});
    if(from)refer(from,n,left,y,{dir:'left'});
    if(to)refer(to,n,right,y);
    legends.push(text((left+right)/2,y-6,n+(n==='112'?' · 0 V':n==='113'?' · 24 V commuté':' · +24 V'),'dp-bus'));
  }
  function heading(i,words){back.push(captions(col(i),26,words));}
  function module(id,y,h,label,notes){
    back.push(box(40,y,1189,h,'dp-outline'));
    part(id,'',45,y+4,108,27,text(49,y+20,label,'dp-id','start'));
    legends.push(text(id==='MOD3'?210:52,id==='MOD3'?y+20:y+h-10,notes,'dp-note','start'));
  }
  function caption(x,y,s){if(!simple)legends.push(text(x,y,s,'dp-note','start'));}
  function plc(id,x,y,output,core,printedPin=''){
    const term=[...devices.get(id).keys()][0];
    at(id+':'+term,x,y);
    const side=output?-1:1,cy=y+side*30,obs=value(id);
    const active=/^(Entrée active|Sortie active|Active|Actif|Détection)$/i.test(obs);
    const tag=active?' fill="#bbe8c8"':' fill="white"';
    const ink=line(`M${x} ${y}v${side*18}`)+
      `<rect x="${x-13}" y="${cy-12}" width="26" height="24" rx="1" stroke="#1e3442" stroke-width="1.8"${tag}/>`+
      point(x,y,id+':'+term,true)+text(x-17,cy+4,id,'dp-pin','end')+
      (!simple&&printedPin?text(x+8,y+(output?-4:15),printedPin,'dp-pin','start'):'')+
      (!simple&&core?text(x+7,y+(output?19:-9),core,'dp-pin','start'):'');
    part(id,term,x-89,Math.min(y,cy)-15,113,53,ink);
  }
  function supply(id,cable,cores,y){
    for(const [i,core] of cores.entries()){
      const x=83+46*i,term=cable+' · '+core,key=id+':'+term;
      at(key,x,y);
      part(id,term,x-15,y-13,35,27,point(x,y,key,true));
      caption(x+5,y-14,core);
    }
  }
  function contact(id,pair,x,y,type){
    const [top,bottom]=split(pair);const a=id+':'+top,b=id+':'+bottom;
    const t=y-21,u=y+21;at(a,x,t);at(b,x,u);
    const obs=value(id,pair);
    const nc=type==='nf'||type==='limit-nf',closed=obs==='Fermé'||(!obs&&nc);
    const blade=line(`M${x} ${u}v-9l${closed?0:-13} -25`);
    const handle=type.startsWith('limit')?line(`M${x-8} ${y-1}h-14m-7 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0`,'dp-link'):'';
    const symbol=line(`M${x} ${t}v8m0 26v8`)+blade+(nc?line(`M${x-5} ${y-13}h10`):'')+handle;
    part(id,pair,x-59,t-8,90,58,symbol+point(x,t,a,true)+point(x,u,b,true)+text(x-20,y+4,id,'dp-id','end')+
      (simple?'':text(x+7,t-3,top.split('/').at(-1),'dp-pin','start')+text(x+7,u+12,bottom.split('/').at(-1),'dp-pin','start')));
  }
  function statusSensor(id,x,y){
    const a=id+':1',b=id+':2';at(a,x,y-22);at(b,x,y+22);
    const live=value(id)==='Détection';
    const outline=box(x-14,y-19,28,38)+
      `<ellipse cx="${x}" cy="${y-3}" rx="7" ry="12" fill="${live?'#b9e8bf':'white'}" stroke="#1e3442" stroke-width="1.8"/>`+
      line(`M${x} ${y-21}v6m0 29v8m-5 -12l9 -15m-4 0h4v4`);
    part(id,'1 → 2',x-57,y-29,93,61,outline+text(x-19,y+3,id,'dp-id','end')+
      point(x,y-22,a,true)+point(x,y+22,b,true)+(simple?'':text(x+11,y-22,'1','dp-pin')+text(x+11,y+32,'2','dp-pin')));
  }
  function optics(id,x,y){
    const ports=[['+',x,y-23],['-',x+40,y],['P',x+27,y-23],['S',x,y+23]];
    let pins='';
    for(const [p,xx,yy] of ports){at(id+':'+p,xx,yy);pins+=point(xx,yy,id+':'+p,true);}
    const live=value(id)==='Détection';
    part(id,'S',x-76,y-28,133,59,box(x-13,y-23,53,46)+
      line(`M${x-13} ${y-23}l30 46m-50 -35l9 5 -9 5zm0 12l9 5 -9 5z`)+
      text(x-44,y+5,id,'dp-id','end')+text(x+16,y+5,live?'●':'◌')+
      text(x+1,y-9,'+','dp-pin')+text(x+30,y-9,'P','dp-pin')+text(x+29,y+7,'−','dp-pin')+text(x+9,y+19,'S','dp-pin')+pins);
  }
  function coil(id,pins,x,y,symbol='coil'){
    const [up,dn]=split(pins),a=id+':'+up,b=id+':'+dn;
    const t=y-14,u=y+14;at(a,x,t);at(b,x,u);
    const live=/Enclenché|Commandé/.test(value(id,pins));
    const suppression=symbol==='coil'?line(`M${x+19} ${t}h11v28h-11m7 -12h8l-4 -7zm0 -7h8`):'';
    const hydraulic=symbol==='valve'?line(`M${x-17} ${u-1}l34 -26m3 0l11 13 -11 13h20l-9 -13 9 -13z`):'';
    part(id,pins,x-47,t-10,102,57,box(x-18,t,36,28)+
      (live?`<rect x="${x-16}" y="${t+2}" width="32" height="24" fill="#f3d16e"/>`:'')+
      (symbol==='coil'?text(x,y+5,id,'dp-subtitle'):text(x-23,y+4,id,'dp-id','end'))+hydraulic+suppression+
      point(x,t,a,true)+point(x,u,b,true)+(simple?'':text(x+7,t-4,up,'dp-pin','start')+text(x+7,u+13,dn,'dp-pin','start')));
  }
  function resolve(k,other,n){
    const rail=railMap.get(k),otherPoint=references.get(n+'|'+other)||pins.get(other);
    if(rail)return xy(otherPoint&&/^\d+-\d+$/.test(other)?rail.right:otherPoint?.x??rail.left,rail.y);
    const pos=references.get(n+'|'+k)||pins.get(k);
    if(!pos)throw Error('AC60 p.'+page+' · Borne sans emplacement : '+k+' (conducteur '+n+')');
    return pos;
  }
  function wire(e){
    const {a,b,n}=e,A=resolve(a,b,n),B=resolve(b,a,n);
    const vias=routes.get(conductorKey(a,b,n)) || [];
    const pts=[A,...vias,B],orth=[pts[0]];
    for(const p of pts.slice(1)){
      const prev=orth.at(-1);
      if(prev.x!==p.x&&prev.y!==p.y)orth.push(xy(p.x,prev.y));
      orth.push(p);
    }
    const d=orth.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
    const title=[n,a,b].filter(Boolean).join(' · ');
    let number='';
    if(!simple && !railMap.has(n) && n && !n.includes(' · ')){
      const max=orth.slice(1).map((p,i)=>[orth[i],p]).sort((a,b)=>length(b)-length(a))[0];
      if(max&&length(max)>37){const [p,q]=max;number=text((p.x+q.x)/2+(p.x===q.x?-6:0),(p.y+q.y)/2+(p.x===q.x?0:-5),n,'dp-wire-no',p.x===q.x?'end':'middle');}
    }
    for(const [side,op] of [[a,b],[b,a]])if(railMap.has(side)&&refsArePhysical(op))bars.push(dot(resolve(side,op,n).x,railMap.get(side).y,side));
    return `<g class="acn-wire" role="button" tabindex="0" aria-label="${esc(title)}"><title>${esc(title)}</title><path data-ac60-conductor="${esc(n)}" data-from="${esc(a)}" data-to="${esc(b)}" d="${d}"/><path class="acn-hit-line" d="${d}"/>${number}</g>`;
  }
  const refsArePhysical=k=>k.includes(':');
  const length=([a,b])=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  function finish(title){
    const wires=edges.map(wire);
    const height=page===11?780:700;
    return `<figure class="ts-sheet acn-sheet dp-sheet"><figcaption>${esc(title)} · folio ${page-1}/13</figcaption><div class="acn-drawing-scroll" tabindex="0" role="region" aria-label="${esc(title)}"><svg xmlns="http://www.w3.org/2000/svg" data-ac60-io-sheet="${page}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${esc(title)}">${back.join('')}${wires.join('')}${bars.join('')}${art.join('')}${legends.join('')}</svg></div></figure>`;
  }
  return {page,simple,back,art,legends,devices,value,at,setPath,part,terminal,refer,rail,heading,module,caption,plc,supply,contact,statusSensor,optics,coil,finish};
}

const detectorCols=[
  ['B1','WS3',['Taquet gauche','sorti · 1A2 rentré']],
  ['B2','WS4',['Taquet droit','sorti · 1A1 rentré']],
  ['B3','WS5',['Taquet gauche','escamoté · 1A2 sorti']],
  ['B4','WS6',['Taquet droit','escamoté · 1A1 sorti']],
  ['B7','WS8',['Élévateur 2A3','sorti · 160 mm']],
  ['B8','WS9',['Élévateur 2A3','rentré · 160 mm']],
  ['B9','WS10',['Élévateur 3A4','sorti · 100 mm']],
  ['B10','WS11',['Élévateur 3A4','rentré · 100 mm']]
];
const paletteCols=[['Palette sous','l’élévateur'],['Palette à la sortie','du convoyeur'],['Option','supervision'],
  ['Élévateur','en haut'],['Élévateur','intermédiaire'],['Élévateur','en bas'],['Réserve'],['Réserve']];
const feedbackCols=[['Sélection','pneumatique'],['Sélection','hydraulique'],['État de la','chaîne d’arrêt'],['Défaut variateur','du convoyeur'],
  ['Défaut moteur','hydraulique'],['Défaut moteur','élévateur'],['Réserve'],['Réserve']];
const tableCols=[['Présence entrée','de table'],['Présence sortie','de table'],['Appel depuis','le palettiseur'],['Avec table','de transfert'],
  ['Réserve'],['Réserve'],['Réserve'],['Réserve']];
const outputCols=[['Sortir les','taquets'],['Escamoter les','taquets'],['Sortir 2A3','160 mm'],['Rentrer 2A3','160 mm'],['Sortir 3A4','100 mm'],
  ['Rentrer 3A4','100 mm'],['Amener la palette','sous l’élévateur'],['Évacuer la palette','de l’élévateur']];
const liftCols=[['Monter','l’élévateur'],['Descendre','l’élévateur'],['Sortir 4A5','hydraulique'],['Rentrer 4A5','hydraulique'],
  ['Évacuer vers','la table'],['Rentrer depuis','la table'],['Groupe','hydraulique'],['Voyant','de marche']];
function inputBase(p){
  const page=p.page,start=(page-6)*8;
  const cable=page<8?'WS15':'WS16',alt=page===7||page===9;
  p.module('MOD1',544,115,'MOD 1','Schneider Electric · BMX DDI 3202K · API1 · RACK0'+(page===7?'':page===6?' · emplacement 1':' · emplacement 2'));
  p.supply('MOD1',cable,alt?['WH/GY','GY/BN']:['WH/PK','PK/BN'],544);
  // Retour interne de la carte vers sa borne de commun (second brin de WS15/WS16).
  p.back.push(line(`M129 544V601H${col(7)+(page===6?40:0)}`));
  if(page===6)p.back.push(line(`M${col(7)+35} 597l7 4 -7 4`));
  for(let i=0;i<8;i++){
    const id='I0.1.'+(start+i),pin=[...p.devices.get(id).keys()][0];
    const core=pin.includes(' · ')?pin.split(' · ').at(-1):'';
    const printed=page===6?'':page===7?String(Math.min(9+i,14)):page===8?'.'+i:String(8+i);
    p.back.push(line(`M${col(i)} 586v15`));
    p.plc(id,col(i),544,false,core,printed);
  }
  if(!p.simple){
    p.back.push(line('M56 498H1225','dp-link'));
    p.caption(51,488,cable+' · câble '+(page<8?'A':'B'));
  }
}
function taquets(p){
  p.rail('112',88,'3-20','6-2');p.rail('111',120,'3-19','6-2');
  p.back.push(box(135,191,1109,239,'dp-envelope'),box(col(4)-65,262,553,80,'dp-envelope'));
  p.caption(141,183,'LOT 02');p.caption(col(4)-59,252,'Option motorisation pneumatique KP50');
  detectorCols.forEach(([id,cable,title],i)=>{
    const x=col(i),n=17+2*i;
    p.heading(i,title);p.terminal('X2',String(n),x,191);p.terminal('X2',String(n+1),x,430);
    p.statusSensor(id,x,301);p.caption(x+7,230,cable+' · BN');p.caption(x+7,386,cable+' · BK');
  });
  inputBase(p);
}
function palette(p){
  p.rail('111',93,'5-19','7-2');p.rail('112',125,'5-19','7-2');
  paletteCols.forEach((v,i)=>p.heading(i,v));
  p.back.push(box(143,210,270,238,'dp-envelope'),box(col(3)-63,210,407,238,'dp-envelope'));
  p.caption(149,180,'LOT 01');p.caption(col(3)-56,180,'Option électrique KE50 ou hydraulique KH50');
  for(const [i,id,first,cable] of [[0,'B5',43,'WS2'],[1,'B6',46,'WS7']]){
    const x=col(i);
    p.terminal('X2',String(first),x,210,-1);p.terminal('X2',String(first+1),x+40,210);
    p.optics(id,x,316);p.terminal('X2',String(first+2),x,448);
    p.caption(x-52,253,cable+' · BN');p.caption(x+43,280,'BU');p.caption(x+8,401,cable+' · WH');
    // P is strapped to the negative terminal. The lead enters from above
    // and is drawn outside the sensor rectangle exactly as on the folio.
    p.setPath(id+':-',id+':P','',[xy(x+51,316),xy(x+51,279),xy(x+27,279)]);
  }
  p.contact('S1','13 → 14',col(2),317,'no');
  [[3,'S9',35,'W13','10-4'],[4,'S10',37,'W14',null],[5,'S11',39,'W15','10-5']].forEach(([i,id,n,cable,ref])=>{
    const x=col(i);
    p.terminal('X2',String(n),x,210);p.terminal('X2',String(n+1),x,448);
    p.contact(id,'13 → 14',x,316,'limit');p.caption(x+6,258,cable+' · 1');p.caption(x+6,402,cable+' · 2');
    if(ref&&!p.simple)p.refer(ref,'',x-24,349,{part:id,column:i===3?10:13,connection:false});
  });
  inputBase(p);
  p.caption(47,682,'B5/B6 · le fil de sortie est coté WH sur ce folio et BK au bornier, folio 13/13.');
}
function feedback(p){
  p.rail('112',90,'6-18','8-1');p.rail('111',124,'6-18','8-1');
  feedbackCols.forEach((v,i)=>p.heading(i,v));
  const x=col(0),y=305;
  p.contact('S8','II/13 → II/14',x,y,'no');p.contact('S8','I/13 → I/14',col(1),y,'no');
  p.back.push(line(`M${x+5} ${y}H${col(1)-13}`,'dp-link'));
  p.caption(x-38,y+47,'II');p.caption(col(1)-35,y+47,'I');
  if(!p.simple){
    p.refer('7-7','',x-24,y-36,{part:'S8',pin:'I/13',column:5,connection:false});
    p.refer('7-5','',col(1)-24,y-36,{part:'S8',pin:'II/13',column:7,connection:false});
  }
  p.setPath('S8:II/13','S8:I/13','111',[xy(x,y-67),xy(col(1),y-67)]);
  p.legends.push(dot(x,y-67,'111'));
  for(const [i,id,pins,kind,ref] of [[2,'KM1','53 → 54','no','3-14'],[4,'Q5','21 → 22','nf','2-11'],[5,'Q6','21 → 22','nf','2-15']]){
    p.contact(id,pins,col(i),y,kind);
    if(!p.simple)p.refer(ref,'',col(i)-21,y+44,{part:id,column:[0,0,9,0,12,14][i],connection:false});
  }
  p.refer('2-5','225',col(3),362,{part:'U3',pin:'R1C',column:10,dir:'down'});
  inputBase(p);
}
function table(p){
  const x0=col(0),x1=col(1);
  p.rail('112',90,'7-19','9-2');p.rail('111',124,'7-19','',23,x0);
  tableCols.forEach((v,i)=>p.heading(i,v));
  p.back.push(box(x0-61,232,548,139,'dp-envelope'),text(x0+214,285,'OPTION1','dp-id'),
    text(x0+214,311,'Table de transfert · mode dépileur','dp-note'));
  p.terminal('XF1','8',x0,232);p.terminal('XF1','1',x1,232);
  for(let i=0;i<4;i++){p.terminal('XF1',String(4+i),col(i),371);p.terminal('X2',String(59+i),col(4+i),332);}
  p.at('OPTION1',x0+487,261);p.at('PE',x0+511,289);
  p.legends.push(line(`M${x0+502} 289h18m-15 4h12m-9 4h6`,'dp-earth'));
  p.refer('10-10','',x0+193,351,{part:'XF1',column:8,connection:false});
  p.refer('10-12','',x0+276,351,{part:'XF1',column:8,connection:false});
  inputBase(p);
}
function outputBase(p,start){
  const y=122,low=233;
  p.module('MOD3',y,low-y,'MOD 3','Schneider Electric · BMX DRA 1605 · '+(start?'API0':'API1')+' · RACK0 · emplacement 1');
  p.supply('MOD3','WS17',start?['WH/PK','PK/BN']:['BK','VT'],y);
  const cores=start?['GY/PK','RD/BU','WH/GN','BN/GN','WH/YE','YE/BN','WH/GY','GY/BN']:['WH','BN','GN','YE','GY','PK','BU','RD'];
  // Internal connection of the eight relay outputs on the DRA 1605, as printed.
  p.back.push(line(`M${col(0)} ${low-55}H${col(7)}`));
  for(let i=0;i<8;i++){
    p.back.push(line(`M${col(i)} ${low-55}v13`));
    p.plc('Q0.2.'+(start+i),col(i),low,true,cores[i],start?String(start+i):'.'+i);
  }
  if(!p.simple){p.back.push(line('M157 267H1226','dp-link'));p.caption(58,271,'WS17');}
}
function convoyeur(p){
  outputCols.forEach((v,i)=>p.heading(i,v));
  p.rail('113',82,'3-13','10-2');p.rail('112',305,'8-17','10-2',23,154);
  outputBase(p,0);
  const y=346,common=475,manifold=561;
  p.caption(26,336,'Bornier X2');
  p.terminal('X2','63',89,y);
  // The common connects to the return of the manifold, independently of the outputs.
  p.terminal('MOD3','COM',90,638);p.setPath('MOD3:COM','X2:63','112',[xy(60,638),xy(60,526),xy(89,526)]);
  p.back.push(box(68,manifold,1160,90,'dp-outline'));
  p.caption(78,680,'Îlot pneumatique MOD3 · SMC V5QC2 QEI369 · câble WS1');
  const colors=['WH','BN/GN','BN','WH/YE','GN','YE/BN','YE'];
  for(let i=0;i<8;i++){
    const x=col(i),id='YV'+i,pin='Y'+i;
    p.at(id+':'+pin,x,manifold);
    const cy=manifold+35;
    const active=p.value(id,pin)==='Commandé';
    p.part(id,pin,x-63,manifold-8,115,73,line(`M${x} ${manifold}v20`)+
      box(x-12,cy-14,24,28)+(active?`<rect x="${x-10}" y="${cy-11}" width="20" height="22" fill="#f3d16e"/>`:'')+line(`M${x-11} ${cy+13}l22 -26m2 0h14l-7 13 7 13h-14l7 -13z`)+
      text(x-19,cy+3,id,'dp-id','end')+point(x,manifold,id+':'+pin,true)+text(x+8,manifold+15,pin,'dp-pin','start'));
    if(i<6)p.terminal('X2',String(64+i)+(i>1?'b':''),x,y);
    if(i<7)p.caption(x+5,526,colors[i]);
    // The lower bar is the internal common of the island, not another field wire.
    p.back.push(line(`M${x} ${cy+14}V621`,'dp-stroke'));
  }
  p.back.push(line(`M90 638V621H${col(7)}`,'dp-stroke'));
  p.caption(84,525,'WH/GN');
  for(let i=0;i<4;i++){
    const x=col(i+2),xx=x+42,n=66+i;
    p.terminal('X2',n+'h',xx,common);
    const top=395;
    p.part('X2',n+'b → '+n+'h',x+2,y,63,common-y,line(`M${x} ${y}v14h42V${top}m0 14V${common}`)+
      line(`M${xx-7} ${top}h14l-7 14zM${xx-8} ${top+14}h16`));
  }
  p.setPath('X2:69h','YV6:Y6','907',[xy(col(6),common)]);
  p.refer('2-7','908',col(6),375,{dir:'down',column:15});p.refer('2-8','909',col(7),375,{dir:'down',column:16});
  p.caption(col(6)-51,428,'Vers U3 · LI1');p.caption(col(7)-54,428,'Vers U3 · LI2');
}
function elevateur(p){
  liftCols.forEach((v,i)=>p.heading(i,v));
  p.rail('113',82,'9-18','',23,129);p.rail('112',647,'9-4','',23,col(6));
  outputBase(p,8);
  for(const [i,n,m,id,cable,lock,coilId,ref] of [
    [0,34,33,'S9','W13','KM4','KM3','6-10'],[1,41,42,'S11','W15','KM3','KM4','6-13']
  ]){
    const x=col(i);
    p.terminal('X2',String(n),x,306);p.terminal('X2',String(m),x,442);
    p.contact(id,'21 → 22',x,372,'limit-nf');
    p.caption(x+7,338,cable+' · 3');p.caption(x+7,421,cable+' · 4');
    if(!p.simple)p.refer(ref,'',x-34,405,{part:id,column:i?5:4,connection:false});
    p.contact(lock,'21 → 22',x,500,'nf');p.coil(coilId,'A1 → A2',x,580);
    if(!p.simple)p.refer(i?'10-4':'10-5','',x-30,537,{part:lock,pin:'A1',column:i?5:4,connection:false});
  }
  p.back.push(line(`M${col(0)+35} 580H${col(1)-20}`,'dp-link'));
  for(const [i,n,id,cable] of [[2,49,'YV8','W23'],[3,51,'YV9','W24']]){
    const x=col(i);
    p.terminal('X2',String(n),x,392);p.coil(id,'1 → 2',x,480,'valve');p.terminal('X2',String(n+1),x,579);
    p.caption(x+6,442,cable+' · 1');p.caption(x+6,543,cable+' · 2');
    p.back.push(box(x-64,392,127,187,'dp-envelope'));p.caption(x-60,602,'KH50');
  }
  [[4,3],[5,2]].forEach(([i,n])=>{
    const x=col(i);p.terminal('XF1',String(n),x,394);
    p.back.push(box(x-57,394,114,83,'dp-envelope'),text(x,431,'OPTION1','dp-subtitle'));
    if(!p.simple)p.refer('8-3','',x+25,461,{part:'XF1',column:i===4?10:12,connection:false});
  });
  p.coil('KM2','A1 → A2',col(6),579);p.refer('1-18','1012',col(7),501,{dir:'down',column:18});
  if(!p.simple){
    p.caption(47,681,'Répertoire des contacts');
    [[0,'KM3','2-15','10-5'],[1,'KM4','2-17','10-4'],[6,'KM2','2-11','']].forEach(([i,id,power,aux])=>{
      const x=col(i);p.caption(x-18,703,id+' · 3 pôles');
      p.refer(power,'',x+31,725,{part:id,column:[4,5,0,0,0,0,15][i],connection:false});
      if(aux)p.refer(aux,'',x+31,754,{part:id,pin:'21',column:i?5:4,connection:false});
    });
  }
}
const pages={6:[taquets,'Entrées automate · Taquets et vérins'],7:[palette,'Entrées automate · Palettes et positions'],
  8:[feedback,'Entrées automate · Sélection, sécurité et défauts'],9:[table,'Entrées automate · Table de transfert'],
  10:[convoyeur,'Sorties automate · Îlot et convoyeur'],11:[elevateur,'Sorties automate · Élévateur et options']};
export function drawAc60IoFolio(page,groups,endId,simple,state,observe){
  const [layout,title]=pages[page];
  const p=paper(page,groups,endId,simple,state,observe);
  layout(p);
  return p.finish(title);
}
