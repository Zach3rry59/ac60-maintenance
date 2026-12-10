import {actualTerminal,stock,pairIds,kmLeads} from './ac60-contactors.js';
import {ac60FolioHref} from './ac60-pilot-navigation.js';
const svgNS='http://www.w3.org/2000/svg';
function node(tag,attrs,label){
 const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
 if(label)el.textContent=label;return el;
}
// Retain the manufacturer's drawings. Replace only the installed segments whose endpoints changed.
export function showInstalledContacts(paper,page,pair){
 if(!pair||![3,11].includes(page))return;
 const svg=paper.querySelector('svg'),pins=new Map();
 for(const p of svg.querySelectorAll('[data-ac60-pin]')){
   const dot=p.querySelector('circle');if(dot)pins.set(p.dataset.ac60Pin,[Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy'))]);
 }
 const sheetOf=pin=>/^[1-6]$/.test(pin)?3:11;
 for(const id of pairIds){
   if(!pair[id].mounted)for(const symbol of svg.querySelectorAll('[data-schema-part="'+id+'"]'))symbol.style.opacity='.32';
   for(const lead of kmLeads[id]){
     const pin=pair[id].positions[lead.id],origin=sheetOf(lead.pin);
     if(!pin||origin===page||sheetOf(pin)!==page||!pins.has(id+':'+pin))continue;
     const [x,y]=pins.get(id+':'+pin),end=x+46;
     const group=node('g',{class:'acn-wire',tabindex:'0',role:'button'});
     const d='M'+x+' '+y+'h46';group.append(node('path',{d,'data-ac60-conductor':lead.id,'data-from':'Folio '+(origin-1),'data-to':id+':'+pin}),node('path',{d,class:'acn-hit-line'}));
     const ref=node('a',{href:ac60FolioHref(origin,{part:id,pin:lead.pin,wire:lead.id})});
     ref.append(node('text',{x:end,y:y-3,class:'dp-ref-label'},lead.id+' ↗ '+(origin-1)));group.append(ref);svg.append(group);
   }
 }
 for(const p of svg.querySelectorAll('path[data-ac60-conductor]')){
   const wire=p.dataset.ac60Conductor,oldA=p.dataset.from,oldB=p.dataset.to;
   const a=actualTerminal(pair,wire,oldA),b=actualTerminal(pair,wire,oldB),g=p.closest('.acn-wire');
   if(!a||!b){g.remove();continue;}
   // A parallel branch in the reference drawing starts on its neighbour's line.
   const km4=page===3&&[oldA,oldB].some(end=>end.startsWith('KM4:'));
   const paired=km4&&kmLeads.KM3.find(l=>l.id===wire);
   const floatingTee=paired&&pair.KM3.positions[wire]!==paired.pin;
   if(a===oldA&&b===oldB&&!floatingTee)continue;
   const coords=(name,old,at)=>{
     if(name===old&&(!floatingTee||!pins.has(name)))return [at.x,at.y];if(pins.has(name))return pins.get(name);
     const xy=[at.x+45,at.y-15],dest=/:[1-6]$/.test(name)?3:11;
     const link=node('a',{href:ac60FolioHref(dest,{part:name.split(':')[0],pin:name.split(':')[1],wire})});
     link.append(node('text',{x:xy[0],y:xy[1]-3,class:'dp-ref-label'},name+' ↗ '+(dest-1)));svg.append(link);return xy;
   };
   const [x,y]=coords(a,oldA,p.getPointAtLength(0)),[u,v]=coords(b,oldB,p.getPointAtLength(p.getTotalLength()));
   const mid=(v+y)/2,d='M'+x+' '+y+' V'+mid+' H'+u+' V'+v;
   g.replaceChildren(node('path',{d,'data-ac60-conductor':wire,'data-from':a,'data-to':b}),node('path',{d,class:'acn-hit-line'}),node('text',{x:(x+u)/2+5,y:mid-4,class:'dp-wire-no'},wire));
   g.setAttribute('aria-label',[wire,a,b].join(' · '));
 }
 const legend=node('text',{x:35,y:24,class:'dp-note'});
 legend.textContent=pairIds.map(id=>id+' · '+(pair[id].mounted?stock[pair[id].ref].label:'rail libre')).join('     /     ');svg.append(legend);
}
