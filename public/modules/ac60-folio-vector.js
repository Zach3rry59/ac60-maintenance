// Bornes, équipotentielles et renvois des folios redessinés en coordonnées de plan.
import {esc} from './schema-sheet-builder.js';
import {ac60FolioHref,ac60CrossReference} from './ac60-pilot-navigation.js';

export const t=(x,y,s,cls='dp-note',align='start')=>
  `<text class="dp-text ${cls}" x="${x}" y="${y}" style="text-anchor:${align}">${esc(String(s))}</text>`;
export const path=(d,cls='dp-stroke')=>`<path class="${cls}" d="${d}"/>`;
export const rect=(x,y,w,h,cls='dp-symbol')=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
export const circle=(x,y,r,cls='dp-terminal')=>`<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
export const earth=(x,y)=>path(`M${x} ${y}v6m-10 0h20m-16 4h12m-9 4h6`);
export function contact(x,y,closed,nc=false){
  return path(`M${x} ${y}v7 M${x} ${y+35}v-6l${closed?0:-11} -22`)+
    (nc?path(`M${x-4} ${y+7}h8`):'');
}
export function apparatus(id,name,art,{active=false,action=false}={}){
  return `<g class="acn-point dp-device${active?' dp-live':''}" data-schema-part="${esc(id)}" data-sheet-symbol="${esc(name)}" tabindex="0" role="button" aria-label="${esc(id+' · '+name)}"${action?' data-ac60-actuate="'+esc(id)+'"':''}><title>${esc(id+' · '+name)}</title>${art}</g>`;
}

export function vectorSheet(page,width,height,title,{simple=false,edges=null,endId=null}={}){
  const rows=[],wires=[],ink=[],parts=[],pins=[],joints=[];
  const anchors=new Map(), renderedPins=new Set();
  const key=(a,b,no)=>JSON.stringify([a,b,String(no)]);
  const available=edges?new Set(edges.map(s=>key(endId(s.a,true),endId(s.b),s.number))):null;
  const add=mark=>ink.push(mark);
  function group(id,name,art,opts){parts.push(apparatus(id,name,art,opts));}
  function pin(id,p,x,y,options={}){
    const identity=id+':'+p,{name=id,shown=p,dx=7,dy=-4,align='start',square=false}=options;
    anchors.set(identity,{point:[id,p,name],x,y,label:shown});
    if(renderedPins.has(identity))throw new Error('Borne en double : '+identity);
    renderedPins.add(identity);
    const shape=square?rect(x-3.8,y-3.8,7.6,7.6,'dp-terminal'):circle(x,y,2.7);
    const hit=id==='U3'?rect(x-14,y-12,28,dy>0?34:27,'dp-ref-area'):circle(x,y,7.5,'dp-ref-area');
    pins.push(`<g class="acn-point" role="button" tabindex="0" data-schema-part="${esc(id)}" data-pin="${esc(p)}" data-ac60-pin="${esc(identity)}" data-sheet-symbol="${esc(name)}" aria-label="${esc(identity)}"><title>${esc(identity+' · '+name)}</title>${hit}${shape}${simple||!shown?'':t(x+dx,y+dy,shown,'dp-pin',align)}</g>`);
    return identity;
  }
  function placeholder(id,p,x,y,description){
    const k=id+'|'+p+'|'+x+'|'+y;
    anchors.set(k,{point:[id,p,description],x,y});return k;
  }
  function reference(mark,num,x,y,{align='start',vertical=false,column=null,wireForLink=num,part=null,pin=null}={}){
    const [folio,col]=mark.split('-').map(Number);
    const origin=ac60CrossReference(page,String(num));
    const href=origin?.href||ac60FolioHref(folio+1,{wire:wireForLink,part,pin,column:col,origin:page,originColumn:column});
    const shape=vertical?path(`M${x-4} ${y+8}l4 -8 4 8`,'dp-ref'):path(`M${x} ${y}l-8 -4v8z`,'dp-arrow');
    const label=vertical?t(x,y-7,mark,'dp-ref-label','middle'):t(x+(align==='end'?-13:6),y+5,mark,'dp-ref-label',align);
    ink.push(`<a href="${esc(href)}" data-ac60-crossref="${esc(String(num||''))}" aria-label="Suivre le renvoi ${esc(mark)}${num?' du fil '+esc(String(num)):''}"><title>Renvoi ${esc(mark)}</title>${rect(x-(align==='end'?48:10),y-(vertical?23:10),57,25,'dp-ref-area')}${shape}${label}</a>`);
    return placeholder('',mark,x,y,'Renvoi '+mark);
  }
  function wire(number,from,to,via=[],opt={}){
    const a=anchors.get(from),b=anchors.get(to);
    if(!a||!b)throw Error('Borne absente sur le folio '+page+' : '+[from,to]);
    const aName=a.point[0]?a.point[0]+':'+a.point[1]:a.point[1];
    const bName=b.point[0]?b.point[0]+':'+b.point[1]:b.point[1],num=String(number);
    rows.push({label:opt.caption||[aName,bName].join(' → '),points:[a.point,b.point],wires:[num]});
    if(available&&!available.has(key(aName,bName,num)))return;
    const coords=[opt.start||[a.x,a.y],...via,opt.end||[b.x,b.y]];
    const d=coords.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
    let numberLabel='';
    if(opt.tag&&num&&(!simple||opt.keep)){
      const [x,y,angle]=opt.tag;
      numberLabel=`<g transform="translate(${x} ${y}) rotate(${angle||0})">${t(0,0,num,'dp-wire-no','middle')}</g>`;
    }
    wires.push(`<g class="acn-wire" role="button" tabindex="0" aria-label="${esc([num,aName,bName].filter(Boolean).join(' · '))}"><path data-ac60-conductor="${esc(num)}" data-from="${esc(aName)}" data-to="${esc(bName)}" d="${d}"/>${path(d,'acn-hit-line')}${numberLabel}</g>`);
  }
  function joint(x,y,num){joints.push(`<circle class="dp-junction" data-junction="${esc(String(num))}" cx="${x}" cy="${y}" r="3.3"/>`);}
  function output(){
    const used=new Set(rows.flatMap(r=>r.points.map(pt=>pt[0]+':'+pt[1])));
    const singles=[...anchors.values()].filter(a=>a.point[0]&&!used.has(a.point[0]+':'+a.point[1])).map(a=>({label:'Borne libre',points:[a.point],wires:[]}));
    return {groups:[{title,rows:[...rows,...singles]}],html:`<figure class="ts-sheet acn-sheet dp-sheet"><div class="acn-drawing-scroll" tabindex="0" aria-label="${esc(title)}, dessin déplaçable avec le zoom"><svg xmlns="http://www.w3.org/2000/svg" role="group" data-ac60-vector="${page}" aria-label="${esc(title)}" viewBox="0 0 ${width} ${height}">${wires.join('')}${joints.join('')}${ink.join('')}${parts.join('')}${pins.join('')}</svg></div></figure>`};
  }
  return {pin,reference,placeholder,wire,group,add,joint,output,simple};
}
