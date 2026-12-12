import {showInstalledContacts} from './ac60-asbuilt.js';
import {actualTerminal} from './ac60-contactors.js';
import {powerFolios} from './ac60-native-power.js';
import {ioFolios} from './ac60-native-io.js';
import {stripFolios} from './ac60-native-strips.js';
import {ac60CrossReference,ac60FolioHref} from './ac60-pilot-navigation.js';
import {ac60EditableLinks,ac60Pin,readAc60Wires,inspectAc60Wires} from './multitec-wiring.js';
import {esc} from './schema-sheet-builder.js';
import {drawAc60Distribution,distributionDeviceInfo} from './ac60-pilot-distribution.js';
import {drawAc60PowerFolio} from './ac60-folios-power.js';
import {drawAc60Network} from './ac60-folios-network.js';
import {drawAc60Pneumatic} from './ac60-folios-pneumatic.js';
import {drawAc60Strips} from './ac60-folios-strips.js';
import {drawAc60IoFolio} from './ac60-folios-io.js';
import {ac60SymbolCommand,bindAc60CommandGestures} from './ac60-workshop-state.js';

const folios={...powerFolios,...ioFolios,...stripFolios};
const text=v=>esc(String(v??''));
function endId([id,terminal],outgoing=false){
  const pair=String(terminal).split(/\s*→\s*/);
  let pin=outgoing?pair.at(-1):pair[0];
  if(id==='Q1'&&pair.length>1&&pair[0]===pair[1])pin+=(outgoing?' aval':' amont');
  return id?id+':'+pin:pin;
}
const netNumber=number=>/^\d+$/.test(number);
const samePair=(a,b)=>a[0]===b[0]&&a[1]===b[1]||a[0]===b[1]&&a[1]===b[0];
export function ac60OriginalLinks(page){
  return (folios[page]||[]).flatMap(group=>group.rows.flatMap(row=>row.wires.map((wire,i)=>({
    a:endId(row.points[i],true),b:endId(row.points[i+1]),wire,description:row.label
  }))));
}
export function ac60NativeDevices(page){
  const devices=new Map();
  for(const g of folios[page]||[])for(const row of g.rows)for(const [id,pin,name] of row.points){
    if(!id)continue;
    if(!devices.has(id))devices.set(id,{id,label:name||id,terminals:[]});
    const item=devices.get(id);
    if(item.label===id&&name)item.label=name;
    if(pin&&!item.terminals.includes(pin))item.terminals.push(pin);
  }
  return [...devices.values()];
}
export function ac60NativeParts(page){
  return ac60NativeDevices(page).map(device=>device.id);
}
function workGroups(page,snapshot){
  const saved=readAc60Wires(snapshot),assessment=inspectAc60Wires(saved),editable=ac60EditableLinks(page);
  const stripWire=page===13?'1002':page===14?'1005':null;
  const links=stripWire?ac60EditableLinks(11).filter(link=>link.wire===stripWire):page===3?ac60EditableLinks(10):editable;
  const exerciseNumber=new Map(links.map(link=>[link.wire,link]));
  const groups=(folios[page]||[]).map(group=>({...group,rows:group.rows.map(row=>({...row,segments:row.wires.map((number,i)=>{
    const ref=exerciseNumber.get(number);
    return {number,present:!ref||saved.some(pair=>samePair(pair,[ref.a,ref.b])),a:row.points[i],b:row.points[i+1]};
  })}))}));
  const local=new Set([...exerciseNumber.values()].flatMap(link=>[link.a,link.b]));
  const extras=assessment.extra.filter(pair=>pair.some(id=>local.has(id)));
  if(extras.length)groups.unshift({title:'Liaisons hors schéma posées sur la platine',rows:extras.map(pair=>{
    const points=pair.map(ac60Pin);
    return {label:'Branchement hors schéma',points,segments:[{a:points[0],b:points[1],number:'Hors schéma',extra:true,present:true}]};
  })});
  return groups;
}
import {ac60Observation as deviceState} from './ac60-workshop-state.js';
export {deviceState as ac60DeviceState};
function glyph([id,pin,name],current){
  const path=d=>'<path d="'+d+'"/>',box=(w=34,h=24)=>`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/>`;
  const terminal=()=>'<circle r="3.5"/>'+path('M-18 0h14.5m7 0H18');
  if(!id){
    if(pin==='⏚'||pin==='PE')return path('M-18 0H18M0 0v5m-8 0H8m-13 3H5m-7 3h4');
    return path('M-18 0H18m-12 -6l7 6-7 6');
  }
  if(/^X/.test(id))return '<circle r="5"/>'+path('M-18 0h13M5 0h13');
  const through=pin.includes('→');
  if(!through&&/^(Q\d+$|S\d+$|KM\d+$|KA\d+$)/.test(id))return terminal();
  if(through&&(/fusible/i.test(name)||id==='Q2'||id==='Q4'||id==='Q8')){
    return box(24,12)+path(current==='Fusible coupé'?'M-18 0h12m12 0h12':'M-18 0H18');
  }
  if(id==='Q3'||/protection moteur/i.test(name)){
    return box(25,19)+path('M-18 0h7l5 -4 5 4 5 -4 5 4h9');
  }
  if(/^H\d/.test(id))return '<circle r="13"/>'+path('M-18 0h5m26 0h5M-9 -9l18 18m0 -18L-9 9');
  if(/^M\d+$/.test(id))return '<circle r="14"/>'+path('M-18 0h4m28 0h4')+'<text class="acn-glyph-letter" y="5">M</text>';
  if(/^\d+A\d/.test(id))return box()+path('M-7 -11v22m0 -11h34');
  if(/^YV/.test(id))return box()+path('M-16 11l32 -22');
  if(id.startsWith('R')&&/^R\d/.test(id))return box(34,12)+path('M-7 14L6 -14');
  if(through&&(id==='Q1'||/^(S\d|KM\d|Q[2-8]|KA\d)/.test(id)&&!/bobine/i.test(name)&&!/^A[12]/.test(pin))){
    const normallyClosed=/NF|porte|urgence/i.test(name)||/^(21|61|71)/.test(pin);
    const closed=['Fermé','Enclenché','Réarmé'].includes(current)||normallyClosed&&!current;
    const trip=closed?'M-12 0H10':'M-12 0L9 -10';
    return path('M-18 0h6m22 0h8')+'<circle cx="-12" r="2"/><circle cx="10" r="2"/>'+path(trip);
  }
  if(/^\d+V\d/.test(id))return box()+path('M0 -12v24m-13 8l9 -15m0 4v-4h-4m13 14l8 -13');
  if(/^B\d/.test(id))return box(32,22)+path('M-11 0h7l5 -7m4 7h6');
  if(/^I0\.|^Q0\./.test(id))return box(32,22)+'<text class="acn-glyph-letter" y="4">'+(id[0]==='I'?'I':'Q')+'</text>';
  return box()+path('M-18 0h1m34 0h1');
}
function wrapLabel(value,x,y,limit){
  const words=String(value||'').split(/\s+/),lines=[''];
  for(const word of words){
    const i=lines.length-1,previous=lines[i];
    if(previous&&previous.length+word.length+1>limit)lines.push(word);
    else lines[i]=previous?previous+' '+word:word;
  }
  return lines.map((line,i)=>`<tspan x="${x}" y="${y+i*12}">${text(line)}</tspan>`).join('');
}
function drawGroup(group,simple,state,page,compact,junctions){
  const maxPoints=Math.max(2,...group.rows.map(r=>r.points.length));
  const width=compact?400:Math.max(620,maxPoints*148),rowHeight=simple?82:91;
  const y0=34;
  const body=group.rows.map((r,j)=>{
    const y=y0+j*rowHeight+9;
    const edge=compact?43:73,gap=(width-2*edge)/Math.max(1,r.points.length-1);
    const xs=r.points.map((_,i)=>edge+i*gap);
    const segments=r.segments.map((seg,i)=>{
      if(!seg.present)return '';
      const start=xs[i]+18,end=xs[i+1]-18,at=(start+end)/2;
      const trace=`M${start} ${y}H${end}`;
      const a=endId(seg.a,true),b=endId(seg.b);
      const joint=(key,x)=>junctions.has(key)?`<circle class="acn-joint" cx="${x}" cy="${y}" r="2.7"/>`:'';
      return `<g class="acn-wire${seg.extra?' acn-extra':''}" tabindex="0" role="button" aria-label="${text([seg.number,a,b].filter(Boolean).join(' · '))}"><path data-ac60-conductor="${text(seg.number)}" data-from="${text(a)}" data-to="${text(b)}" d="${trace}"/><path class="acn-hit-line" d="${trace}"/>${joint(a,start)}${joint(b,end)}${seg.number&&!simple?`<text x="${at}" y="${y-5}">${text(seg.number)}</text>`:''}</g>`;
    }).join('');
    const nodes=r.points.map((p,i)=>{
      const [id,pin,desc]=p,name=desc||id,value=deviceState(id,state,page,pin);
      if(!id&&/^\d+-\d+$/.test(pin)&&page<15){
        const [folio,column]=pin.split('-').map(Number),segment=r.segments[i===0?0:i-1],num=segment?.number;
        const known=ac60CrossReference(page,num);
        const href=known?.href||ac60FolioHref(folio+1,{wire:num,column,origin:page});
        const label='Suivre le renvoi '+pin+(num?' du fil '+num:'')+' · '+desc;
        return `<a class="acn-cross-link" data-ac60-crossref="${text(num)}" href="${text(href)}" aria-label="${text(label)}" transform="translate(${xs[i]} ${y})"><title>${text(label)}</title><rect x="-32" y="-19" width="64" height="38" rx="5"/><text y="4">${text(pin)} ↗</text></a>`;
      }
      const lab=id||pin,cap=id?pin:desc||'';
      return `<g class="acn-point" transform="translate(${xs[i]} ${y})"${id?` data-schema-part="${text(id)}" data-sheet-symbol="${text([id,pin,desc,value].filter(Boolean).join(' · '))}" data-pin="${text(pin)}" role="button" tabindex="0"`:''}><title>${text([id,pin,name].filter(Boolean).join(' · '))}</title><rect class="acn-hit" x="-35" y="-25" width="70" height="51" rx="4"/><g class="acn-glyph">${glyph(p,value)}</g><text class="acn-id" y="-17">${text(lab)}</text>${simple&&id?'':`<text class="acn-pin">${wrapLabel(cap,0,24,compact?12:21)}</text>`}</g>`;
    }).join('');
    return `<g class="acn-branch" data-branch="${text(r.label)}"><title>${text(r.label)}</title><text class="acn-row-title" x="6" y="${j*rowHeight+10}">${text(r.label)}</text>${segments}${nodes}</g>`;
  }).join('');
  return `<figure class="ts-sheet acn-sheet"><figcaption>${text(group.title)}</figcaption><div class="acn-drawing-scroll" tabindex="0" aria-label="${text(group.title)}"><svg xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${text(group.title)}" viewBox="0 0 ${width} ${group.rows.length*rowHeight+17}" style="--acn-width:${width}px">${body}</svg></div></figure>`;
}
export function mountAc60NativeSheet(host,entry,ctx){
  const page=Number(entry.sourceId),simple=(ctx.view||ctx.mode)==='simple';
  const electrical=page!==5&&page<15;
  const terms=page===5?{link:'Câble',pin:'Prise',pins:'Prises',branches:'Autres prises et renvois sur ce câble',scope:'réseau Ethernet'}:
    page>15?{link:'Conduite',pin:'Orifice',pins:'Orifices',branches:'Autres orifices et renvois sur cette conduite',scope:'circuit pneumatique'}:
    {link:'Conducteur',pin:'Borne',pins:'Bornes',branches:'Autres bornes et renvois sur ce potentiel',scope:'câblage'};
  const getState=()=>ctx.getAc60State?.()||ctx.getAc60?.()?.state||null;
  const canAct=()=>!ctx.ac60Probing?.()&&(ctx.ac60CanAct?.()??true);
  const groups=workGroups(page,ctx.getAc60Wires?.());
  const installation=getState()?.q2;
  if(page===2&&installation){
    for(const group of groups)for(const row of group.rows)for(const seg of row.segments){
      const side=seg.a[0]==='Q2'?'a':seg.b[0]==='Q2'?'b':null;
      if(!side)continue;
      seg.design=endId(seg.a,true)+'|'+endId(seg.b);
      const pin=installation.positions[seg.number];seg.present=!!pin;
      if(pin)seg[side]=['Q2',pin,'Borne du montage'];
    }
  }
  const editable=ac60EditableLinks(page).length>0;
  const root=document.createElement('section');root.className='acn-folio schema-full sf-technical';
  root.dataset.ac60NativeFolio=String(page);root.dataset.schemaFull='';root.dataset.source=entry.id;
  root.innerHTML=`<div class="acn-workbar"><span class="acn-caption">${editable?'Câblage de la platine et circuit de référence':'Schéma de référence'} · ${page>15?'Pneumatique '+(page-15):'Électrique '+(page-1)}</span><label>Repérer <select data-sheet-picker aria-label="Repérer un appareil ou une borne"><option value="">Choisir un appareil</option></select></label><label>Échelle <select data-schema-zoom aria-label="Échelle du schéma"><option value="1">Vue entière</option><option value="1.5">150 %</option><option value="2">200 %</option></select></label></div><div class="acn-info" data-ac60-inspection role="status" hidden></div><div data-schema-paper data-technical-sheet="${text(entry.id)}"></div><details class="acn-table"><summary>Table des connexions et des renvois</summary></details>`;
  const paper=root.querySelector('[data-schema-paper]'),picker=root.querySelector('[data-sheet-picker]'),detail=root.querySelector('[data-ac60-inspection]'),table=root.querySelector('.acn-table');
  if(!electrical)picker.setAttribute('aria-label','Repérer un appareil du '+terms.scope);
  {
    const zoom=root.querySelector('[data-schema-zoom]');
    for(const scale of [3,4])zoom.add(new Option(scale*100+' %',String(scale)));
  }
  if(ctx.openMeter&&!ctx.diagnostic&&!ctx.print&&page!==5&&page<15){
    const meter=document.createElement('button');meter.type='button';meter.textContent='Mesurer sur ce folio';
    meter.dataset.ac60OpenMeter='';meter.onclick=ctx.openMeter;root.querySelector('.acn-workbar').append(meter);
  }
  host.replaceChildren(root);
  const devices=new Map();
  for(const g of groups)for(const r of g.rows)for(const p of r.points){
    if(!p[0])continue;
    if(!devices.has(p[0]))devices.set(p[0],{pins:new Set(),names:new Set()});
    const item=devices.get(p[0]);item.pins.add(p[1]);if(p[2])item.names.add(p[2]);
  }
  for(const [id,item] of devices)picker.add(new Option([id,[...item.names][0]].filter(Boolean).join(' · '),id));
  const edges=groups.flatMap(g=>g.rows.flatMap(r=>r.segments.filter(seg=>seg.present)));
  const adj=new Map();
  for(const seg of edges){
    const a=endId(seg.a,true),b=endId(seg.b);
    for(const [aPin,bPin] of [[a,b],[b,a]]){if(!adj.has(aPin))adj.set(aPin,new Set());adj.get(aPin).add(bPin);}
  }
  const junctions=new Set([...adj].filter(([key,neighbors])=>key.includes(':')&&neighbors.size>=2).map(([key])=>key));
  const list=document.createElement('div');list.className='acn-grid';
  const pair=getState()?.reverser;
  const installed=edges.map(seg=>({number:seg.number,a:actualTerminal(pair,seg.number,endId(seg.a,true)),b:actualTerminal(pair,seg.number,endId(seg.b))})).filter(l=>l.a&&l.b);
  list.innerHTML='<table><thead><tr><th>'+terms.link+'</th><th>Départ</th><th>Arrivée</th></tr></thead><tbody>'+installed.map(seg=>`<tr><td>${text(seg.number||'Sans numéro imprimé')}</td><td>${text(seg.a)}</td><td>${text(seg.b)}</td></tr>`).join('')+'</tbody></table>';
  table.append(list);
  let selected=ctx.partId||'',wire=null,signature='';
  const wanted=ctx.ac60Focus?.wire;
  let selectedPin=ctx.ac60Focus?.pin||ac60CrossReference(page,wanted)?.here.pin;
  const savedEdge=wanted&&edges.find(seg=>seg.number===wanted);
  if(savedEdge)wire={number:wanted,from:endId(savedEdge.a,true),to:endId(savedEdge.b)};
  let missingFocus=!!wanted&&!savedEdge;
  function show(){
    picker.value=devices.has(selected)?selected:'';
    paper.querySelectorAll('[data-schema-part]').forEach(n=>{
      const active=selected===n.dataset.schemaPart&&(!selectedPin||selectedPin===n.dataset.pin||
        [...n.querySelectorAll('[data-ac60-pin]')].some(p=>p.dataset.ac60Pin===selected+':'+selectedPin));
      n.classList.toggle('ts-active-part',active);n.setAttribute('aria-pressed',String(active));
    });
    const probes=ctx.ac60Probes?.()||{};
    for(const n of paper.querySelectorAll('[data-ac60-pin]')){
      const pinState=ctx.ac60PinStyle?.(n.dataset.ac60Pin);
      n.classList.toggle('acn-live-pin',!!pinState?.live);
      n.classList.toggle('ac-probe-red',pinState?.red||probes.red===n.dataset.ac60Pin);
      n.classList.toggle('ac-probe-black',pinState?.black||probes.black===n.dataset.ac60Pin);
      n.classList.toggle('ac-pin-selected',!!selectedPin&&n.dataset.ac60Pin===selected+':'+selectedPin);
    }
    paper.querySelectorAll('[data-ac60-conductor]').forEach(p=>{
      const endpoints=wire&&samePair([wire.from,wire.to],[p.dataset.from,p.dataset.to]);
      const hit=wire&&(netNumber(wire.number)?wire.number===p.dataset.ac60Conductor:endpoints);
      p.closest('.acn-wire')?.classList.toggle('acn-highlight',!!hit);
    });
    paper.querySelectorAll('[data-junction]').forEach(dot=>dot.classList.toggle('dp-followed',!!wire&&netNumber(wire.number)&&wire.number===dot.dataset.junction));
    const part=devices.get(selected);
    if(wire){
      const branches=new Set(netNumber(wire.number)?edges.filter(seg=>seg.number===wire.number).flatMap(seg=>[endId(seg.a,true),endId(seg.b)]):[]);
      branches.delete(wire.from);branches.delete(wire.to);
      detail.textContent=(wire.number?terms.link+' '+wire.number:'Liaison sans numéro imprimé')+' · '+wire.from+' ↔ '+wire.to+
        (branches.size?' · '+terms.branches+' : '+[...branches].join(', '):'');
    }else if(missingFocus){
      detail.textContent=terms.link+' '+wanted+' · aucune liaison de ce numéro dans le '+terms.scope+' affiché.';
    }else if(part){
      const states=[...new Set([...part.pins].map(pin=>deviceState(selected,getState(),page,pin)).filter(Boolean))];
      const pins=page===2&&selected==='Q1'?[...part.pins].filter(pin=>pin.includes('→')).map(pin=>pin==='N → N'?'N amont → N aval':pin):[...part.pins];
      const printed=pins.filter(Boolean);
      detail.textContent=[selected,(page===2&&distributionDeviceInfo(selected))||[...part.names].join(' / '),printed.length?terms.pins+' : '+printed.join(' ; '):'',states.length?'État : '+states.join(' / '):'État non simulé'].filter(Boolean).join(' · ');
      if(page===2&&selected==='KM1'){
        const link=document.createElement('a');link.textContent='Voir la bobine KM1 A1/A2 (3-14)';
        link.href=ac60FolioHref(4,{part:'KM1',column:14,origin:2});detail.append(' · ',link);
      }
    }else detail.textContent='';
    detail.hidden=!detail.textContent;
  }
  function render(){
    const s=getState();
    const compact=paper.clientWidth>0&&paper.clientWidth<540&&!ctx.print;
    const sig=compact+JSON.stringify(s&&[s.driveSelector,s.power,s.armed,s.running,s.reverser?.active,s.reverser?.tripped,s.reverser?.open,s.estop,s.lift,s.conveyor,s.dogs,s.commandedLift,s.commandedDogs,s.commandedConveyor,s.height>=.999,s.height<=.001,Math.abs(s.height-.5)<.004,
      page===16?Math.round(s.dogExtension*100):null,s.dogExtension>=.999,s.dogExtension<=.001,s.underSensor,s.exitSensor,s.openGuards,s.heldControls,s.auto,s.cycleType,s.faultIds]);
    if(sig===signature)return;signature=sig;
    const offsets=Array.from(paper.querySelectorAll('.acn-drawing-scroll'),f=>[f.scrollLeft,f.scrollTop]);
    const focus=paper.contains(document.activeElement)?document.activeElement.dataset:null;
    const mainGroups=groups.filter(g=>!g.rows.some(r=>r.segments.some(seg=>seg.extra)));
    const outside=groups.filter(g=>!mainGroups.includes(g));
    let drawing;
    if(page===2)drawing=drawAc60Distribution(edges,endId,simple,s);
    else if(page===3||page===4)drawing=drawAc60PowerFolio(page,edges.filter(seg=>!seg.extra),endId,simple,s);
    else if(page===5)drawing=drawAc60Network(edges,endId,simple,s);
    else if(page>=6&&page<=11)drawing=drawAc60IoFolio(page,mainGroups,endId,simple,s,deviceState);
    else if(page>=12&&page<=14)drawing=drawAc60Strips(page,mainGroups,simple,compact);
    else drawing=drawAc60Pneumatic(page,edges,endId,simple,s);
    paper.innerHTML=drawing+outside.map(g=>drawGroup(g,simple,s,page,compact,junctions)).join('');
    showInstalledContacts(paper,page,pair);
    for(const node of paper.querySelectorAll('[data-ac60-actuate]')){
      const command=ac60SymbolCommand(node.dataset.ac60Actuate);
      if(command)node.dataset.ac60Act=command.action;
    }
    if(ctx.diagnostic)for(const a of paper.querySelectorAll('a[href^="#electric?"]')){
      const url=new URLSearchParams(a.getAttribute('href').split('?')[1]);url.set('vueSchema','diagnosis');
      a.setAttribute('href','#electric?'+url);
    }
    if(ctx.onAc60Pin)for(const pin of paper.querySelectorAll('[data-ac60-pin]')){
      pin.setAttribute('tabindex','0');pin.setAttribute('role','button');pin.setAttribute('aria-label',terms.pin+' '+pin.dataset.ac60Pin);
    }
    paper.querySelectorAll('.acn-drawing-scroll').forEach((f,i)=>{if(offsets[i])f.scrollTo(...offsets[i]);});
    if(focus){
      for(const key of ['ac60Actuate','ac60Pin','schemaPart'])if(focus[key]){
        [...paper.querySelectorAll('[tabindex]')].find(el=>el.dataset[key]===focus[key])?.focus({preventScroll:true});break;
      }
    }
    show();
  }
  const select=(id,emit=false)=>{selected=id||'';selectedPin=null;wire=null;missingFocus=false;show();if(emit)ctx.onSelectPart?.(selected,selectedPin);};
  function use(e){
    if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
    if(e.target.closest('a'))return;
    const pin=e.target.closest('[data-ac60-pin]');
    if(ctx.ac60Probing?.()&&pin){e.preventDefault();e.stopPropagation();ctx.onAc60Pin?.(pin.dataset.ac60Pin);show();return;}
    if(e.target.closest('[data-ac60-act]')&&canAct())return;
    const node=e.target.closest('[data-schema-part],.acn-wire');
    if(!node||!paper.contains(node))return;
    if(e.type==='keydown')e.preventDefault();
    if(node.dataset.schemaPart){select(node.dataset.schemaPart);selectedPin=pin?.dataset.ac60Pin?.split(':').slice(1).join(':')||'';show();ctx.onSelectPart?.(selected,selectedPin);return;}
    const p=node.querySelector('[data-ac60-conductor]');
    wire={number:p.dataset.ac60Conductor,from:p.dataset.from,to:p.dataset.to};
    const terminal=pair&&[wire.to,wire.from].find(end=>/^KM[34]:/.test(end));
    const here=terminal?{part:terminal.split(':')[0],pin:terminal.split(':')[1]}:ac60CrossReference(page,wire.number)?.here;
    if(here){selected=here.part;selectedPin=here.pin;}
    missingFocus=false;show();ctx.onAc60Wire?.(wire.number,here);
  }
  picker.onchange=()=>select(picker.value,true);
  root.querySelector('[data-schema-zoom]').onchange=e=>root.style.setProperty('--acn-zoom',e.target.value);
  paper.addEventListener('click',use);paper.addEventListener('keydown',use);
  const unbind=ctx.print?null:bindAc60CommandGestures(paper,()=>ctx.getAc60?.(),render,canAct);
  render();
  if((wanted||selectedPin||ctx.ac60Focus?.part)&&!ctx.print){
    const point=ac60CrossReference(page,wanted)?.here||(selected?{part:selected,pin:selectedPin}:null);
    const target=point?Array.from(paper.querySelectorAll('[data-schema-part]')).find(el=>el.dataset.schemaPart===point.part&&(!point.pin||point.pin===el.dataset.pin)):paper.querySelector('.acn-highlight');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  const clock=ctx.print?null:setInterval(render,240);
  const cleanup=()=>{unbind?.();clearInterval(clock);root.remove();};
  return Object.assign(cleanup,{select,refreshInspection:show,refreshProbes:show});
}
