// Common primitives for the native network and pneumatic sheets. A single
// connection record describes both the drawn route and its row in the table.
import {esc} from './schema-sheet-builder.js';
import {ac60FolioHref} from './ac60-pilot-navigation.js';

export const line=(d,cls='dp-stroke')=>`<path class="${cls}" d="${d}"/>`;
export const box=(x,y,w,h,cls='dp-symbol')=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
export const label=(x,y,value,cls='dp-note',anchor='start')=>
  `<text class="dp-text ${cls}" style="text-anchor:${anchor}" x="${x}" y="${y}">${esc(value)}</text>`;
export const at=(x,y,body)=>`<g transform="translate(${x} ${y})">${body}</g>`;
export const dot=(x,y,wire)=>`<circle class="dp-junction" data-junction="${wire}" cx="${x}" cy="${y}" r="3.3"/>`;
export function pin(id,x,y,shape='circle'){
  const ink=shape==='socket'?box(x-5,y-6,10,12,'dp-terminal'):`<circle class="dp-terminal" cx="${x}" cy="${y}" r="2.8"/>`;
  return `<g data-ac60-pin="${esc(id)}"><title>${esc(id)}</title>${ink}</g>`;
}
export function part(id,desc,bounds,ink,active=false){
  return `<g class="acn-point dp-device${active?' dp-live':''}" data-schema-part="${esc(id)}" data-sheet-symbol="${esc(desc)}" role="button" tabindex="0" aria-label="${esc(id+' · '+desc)}"><title>${esc(id+' · '+desc)}</title>${box(...bounds,'acn-hit')}${ink}</g>`;
}
function terminalName(name,devices){
  const i=name.indexOf(':');
  if(i<0)return ['',name];
  const id=name.slice(0,i);
  return [id,name.slice(i+1),devices[id]];
}
export function linkGroups(title,devices,links,spares=[]){
  const rows=links.map(([from,to,wire])=>({label:title,points:[terminalName(from,devices),terminalName(to,devices)],wires:[wire]}));
  for(const spare of spares)rows.push({label:title,points:[terminalName(spare,devices)],wires:[]});
  return [{title,rows}];
}
export function drawLinks(links,edges,endId,simple){
  const present=new Map(edges.map(s=>[[endId(s.a,true),endId(s.b)].join('|'),s]));
  return links.map(([a,b,num,d,mark,mode])=>{
    const edge=present.get([a,b].join('|'));if(!edge)return '';
    const title=[num,a,b].filter(Boolean).join(' · ');
    const style=mode==='pilot'?' style="stroke-dasharray:4 4"':'';
    const caption=num&&mark&&(!simple||/^[A-Z]/.test(num))?label(mark[0],mark[1],num,'dp-wire-no',mark[2]||'middle'):'';
    return `<g class="acn-wire" role="button" tabindex="0" aria-label="${esc(title)}"><path data-ac60-conductor="${esc(edge.number)}" data-from="${esc(a)}" data-to="${esc(b)}" d="${d}"${style}/>${line(d,'acn-hit-line')}${caption}<title>${esc(title)}</title></g>`;
  }).join('');
}
export function jump(page,target,options,x,y,caption,alignment='start'){
  const href=ac60FolioHref(target,{origin:page,...options});
  const w=Math.max(50,caption.length*8.3),left=alignment==='end'?x-w:x;
  return `<a href="${esc(href)}" aria-label="${esc(caption)}" data-folio-jump="${target}">${box(left-3,y-17,w+6,25,'dp-ref-area')}${label(x,y,caption,'dp-ref-label',alignment)}</a>`;
}
export function figure(page,title,w,h,ink){
  return `<figure class="ts-sheet acn-sheet dp-sheet"><div class="acn-drawing-scroll" tabindex="0" aria-label="${esc(title)}"><svg data-ac60-plan="${page}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${esc(title)}" viewBox="0 0 ${w} ${h}">${ink}</svg></div></figure>`;
}
