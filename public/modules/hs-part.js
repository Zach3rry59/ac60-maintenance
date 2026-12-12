import {inspectMeter} from './hs-meter-view.js';
import {meterTerminals} from './hs-meter-model.js';

// The reticle, the close-up and the instruments address the same component.
export function showPart(host,{s,t,kit,close,plant}){
  const pins=meterTerminals(t.component),targets=new Map();
  const part=document.createElement('section');
  part.className='hs-part';
  part.innerHTML='<header><b></b><button type="button" data-return>Retour</button></header><div class="hs-detail"><canvas></canvas></div><footer><span></span><button data-left>←</button><button data-right>→</button><button data-tools>O · Trousse</button></footer>';
  host.replaceChildren(part);
  const el=k=>part.querySelector(k),stage=el('.hs-detail');
  el('b').textContent='Poste '+t.station+' · '+t.label;
  const station=plant.machines[t.station],q=station.q2;
  const description=t.component==='Q2'?(q.closed?'Porte-fusible fermé':'Porte-fusible ouvert')+' · ':'';
  el('footer span').textContent=description+(pins.length?pins.length+' bornes repérées · prends un appareil pour mesurer.':'Repère du dossier · mesure indisponible sur ce modèle.');
  for(const pin of pins){
    const tag=document.createElement('b');tag.textContent=pin.name;
    stage.append(tag);targets.set(pin.ref,tag);
  }
  const view=inspectMeter(stage,{s,component:t.component,pins,targets,inspect:true});
  const exit=()=>close(),tools=()=>s.safety.loan?kit():close('La trousse se trouve auprès de Jo ou au casier 004.');
  el('[data-return]').onclick=exit;
  el('[data-tools]').onclick=tools;
  for(const [key,d] of [['left',-1],['right',1]]){
    const b=el('[data-'+key+']');b.hidden=t.component!=='X2';
    b.onclick=()=>{view.scroll(d);view.draw();};
  }
  const observer=new ResizeObserver(()=>view.draw());observer.observe(stage);view.draw();
  return {back:exit,key:e=>{if(e.code==='KeyO'){tools();return true;}return false;},destroy(){observer.disconnect();view.destroy();}};
}
