import {mountKit} from './hs-toolkit.js';
import {location} from './ac60-cargo.js';

export function mountFreeKit(host,inv,{change,close}){
  const entries=[];
  for(const key of ['vat','meter','driver','pliers']){
    const o=inv.object(key);
    if(o)entries.push({key:key==='vat'?'tester':key,o,title:key==='vat'?'VAT bipolaire':o.ref});
  }
  // Les cadenas portent un numéro individuel. Leur clé reste solidaire de
  // l’anneau utilisé par les gestes de condamnation dans les exercices.
  const locks=inv.kit.items.filter(o=>o.kind==='lock'&&o.place!=='réserve');
  for(const o of locks)entries.push({key:o.id,o,title:'Cadenas '+o.ref,art:'power'});
  for(const lock of locks){
    const o=inv.object('K'+lock.id);
    if(o)entries.push({key:o.id,o,title:'Clé '+o.ref,art:'keys'});
  }
  const panel=host.closest('.v2-panel');
  panel.classList.add('tk-panel');
  const view=mountKit(host,{entries,stamp:'ATELIER',change,close:()=>close(),
    current:()=>inv.at('main'),available:({o})=>o.kind!=='key'&&inv.carried(o),
    location:o=>o.place==='anneau'?'Au trousseau':location(o),
    take:({o})=>inv.carried(o)&&inv.hold(o),stow:()=>inv.stow()
  });
  host.addEventListener('keydown',view.key);
  return ()=>{
    host.removeEventListener('keydown',view.key);
    panel.classList.remove('tk-panel');view.destroy();
  };
}
