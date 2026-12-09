// Native DIN terminal-strip drawings for SCAC6000001G, printed folios 11–13.
// The same rows supply the connection table. Rail slices retain the order in
// the manufacturer's drawing, including the upper and lower diode terminals.
import {ac60FolioHref} from './ac60-pilot-navigation.js';
import {stripAnnotations} from './ac60-native-strips.js';
import {esc} from './schema-sheet-builder.js';

const txt=(x,y,s,cls='',anchor='middle')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'" style="text-anchor:'+anchor+'">'+esc(String(s))+'</text>';
const line=(d,cls)=>'<path d="'+d+'" class="'+cls+'"/>';
const terminalId=p=>p[0]?p[0]+':'+p[1]:String(p[1]);
const addressOf=t=>t.strip+':'+t.position;
const pitch=80,margin=15;

function bandsFor(groups,limit){
  const bands=[];
  let band=[];
  for(const group of groups){
    const units=[];
    for(const row of group.rows){
      if(!row.terminal)continue;
      const {position,cable}=row.terminal;
      // Keep both levels of the same diode terminal on the same rail slice.
      const unit=/[bh]$/.test(position)?position.slice(0,-1):(cable||group.title);
      if(units.at(-1)?.key===unit)units.at(-1).rows.push(row);
      else units.push({key:unit,rows:[row]});
    }
    for(const {rows} of units){
      if(band.length&&band.length+rows.length>limit){bands.push(band);band=[];}
      band.push(...rows);
    }
  }
  if(band.length)bands.push(band);
  return bands;
}

function conductor(seg,d,caption=''){
  if(!seg?.present)return '';
  const from=terminalId(seg.a),to=terminalId(seg.b);
  const title=seg.number+' · '+from+' ↔ '+to;
  return '<g class="acn-wire" role="button" tabindex="0" aria-label="'+esc(title)+'"><title>'+esc(title)+'</title>'+
    '<path d="'+d+'" data-ac60-conductor="'+esc(seg.number)+'" data-from="'+esc(from)+'" data-to="'+esc(to)+'"/>'+
    line(d,'acn-hit-line')+caption+'</g>';
}
function terminal(t,x,y,absent){
  const ref=addressOf(t);
  const screw=dy=>'<circle class="st-screw" cx="'+x+'" cy="'+(y+dy)+'" r="4.3"/>'+
    line('M'+(x-2.7)+' '+(y+dy+2.7)+'l5.4 -5.4','st-slot');
  return '<g role="button" tabindex="0" class="acn-point st-unit" data-schema-part="'+esc(t.strip)+'" data-pin="'+esc(t.position)+'" data-ac60-pin="'+esc(ref)+'" data-sheet-symbol="'+esc(ref)+'" aria-label="'+esc(ref)+'">'+
    '<title>'+esc(ref+(absent?' · côté armoire libre':''))+'</title>'+
    '<rect class="acn-hit" x="'+(x-pitch/2)+'" y="'+y+'" width="'+pitch+'" height="54"/>'+
    screw(7)+screw(47)+'<rect x="'+(x-20)+'" y="'+(y+15)+'" width="40" height="23" rx="1" class="st-marker"/>'+
    txt(x,y+32,t.position,'st-pin-id')+'</g>';
}
function device(t,x,y,simple){
  if(!t.device)return simple?'':txt(x,y+15,'Libre','st-spare');
  const name=t.device+':'+t.pin;
  const pin=t.pin.replace(' (canal 2)','');
  return '<g role="button" tabindex="0" class="acn-point st-peer" data-schema-part="'+esc(t.device)+'" data-pin="'+esc(t.pin)+'" data-ac60-pin="'+esc(name)+'" data-sheet-symbol="'+esc(name)+'" aria-label="'+esc(name)+'">'+
    '<title>'+esc(name)+'</title><rect class="acn-hit" x="'+(x-33)+'" y="'+(y-8)+'" width="66" height="32"/>'+
    txt(x,y+4,t.device,'st-part')+txt(x,y+19,pin,'st-pin-name')+'</g>';
}

function column(row,x,y,simple,origin){
  const t=row.terminal,top=row.segments[0],bottom=row.segments[1];
  const ref=addressOf(t);
  const href=ac60FolioHref(t.page,{wire:t.net,part:t.strip,pin:t.position,origin});
  const desc='Retrouver '+ref+' sur le folio électrique '+(t.page-1)+' · fil '+t.net;
  const arrow='<a class="st-ref" data-strip-ref="'+esc(ref)+'" href="'+esc(href)+'" aria-label="'+esc(desc)+'"><title>'+esc(desc)+'</title>'+
    '<rect class="st-ref-hit" x="'+(x-29)+'" y="'+(y+45)+'" width="58" height="29" rx="4"/>'+
    txt(x,y+64,'F'+(t.page-1)+' ↗','st-folio')+'</a>';
  const upstream=conductor(top,'M'+x+' '+(y+78)+'v29',
    txt(x+6,y+93,t.net,'st-wire-no','start'));
  const tip=top.present?line('M'+(x-3)+' '+(y+82)+'l3 -4 3 4','st-tip'):'';
  return (!simple&&t.loom?txt(x,y+27,t.loom,'st-loom')+txt(x,y+40,t.address,'st-io'):'')+arrow+upstream+tip+
    terminal(t,x,y+107,!top.present)+
    conductor(bottom,'M'+x+' '+(y+161)+'v33',
      !simple&&t.core?txt(x+7,y+181,t.core,'st-core','start'):'')+
    device(t,x,y+203,simple);
}

function cableLabels(rows,y){
  let svg='';
  // Brackets label the cable jacket; the separate core paths stay isolated.
  for(let i=0;i<rows.length;){
    const {cable,specification}=rows[i].terminal;
    if(!cable){i++;continue;}
    let end=i+1;
    while(end<rows.length&&rows[end].terminal.cable===cable)end++;
    const left=margin+i*pitch+4,right=margin+end*pitch-4,x=(left+right)/2;
    svg+=line('M'+left+' '+y+'v5H'+right+'v-5','st-sheath')+
      txt(x,y+22,cable,'st-cable')+(specification?txt(x,y+36,specification,'st-spec'):'');
    i=end;
  }
  return svg;
}

export function drawAc60Strips(page,groups,simple,compact=false){
  const bands=bandsFor(groups,compact?4:12);
  const strip=page===12?'X1':'X2';
  const bandHeight=simple?239:279;
  const width=2*margin+Math.max(...bands.map(rows=>rows.length))*pitch;
  const drawing=bands.map((rows,index)=>{
    const y=index*bandHeight+5;
    const left=margin-5,right=margin+pitch*rows.length+5;
    const rail='<path d="M'+left+' '+(y+107)+'H'+right+'M'+left+' '+(y+161)+'H'+right+'" class="st-rail"/>';
    return '<g data-strip-band="'+(index+1)+'">'+
      txt(margin,y+15,strip+' · '+rows[0].terminal.position+' – '+rows.at(-1).terminal.position,'st-band-title','start')+
      rail+rows.map((r,i)=>column(r,margin+(i+.5)*pitch,y,simple,page)).join('')+
      (simple?'':cableLabels(rows,y+230))+'</g>';
  }).join('');
  const notes=stripAnnotations[page];
  return '<figure class="ts-sheet acn-sheet st-sheet"><figcaption>Bornier '+strip+' · folio électrique '+(page-1)+'/13</figcaption>'+
    '<div class="acn-drawing-scroll" tabindex="0" aria-label="Bornier '+strip+', du fil d’armoire en haut à l’organe de terrain en bas">'+
    '<svg xmlns="http://www.w3.org/2000/svg" data-ac60-strip="'+strip+'" viewBox="0 0 '+width+' '+(bandHeight*bands.length+8)+'" aria-label="Bornier '+strip+'" role="group">'+drawing+'</svg></div>'+
    (!simple&&notes?.length?'<div class="st-notes">'+notes.map(note=>'<p>'+esc(note)+'</p>').join('')+'</div>':'')+'</figure>';
}
