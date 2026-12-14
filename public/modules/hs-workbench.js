import {panels} from './hs-plant-line.js';
import {openKit,heldTool,stowTool} from './hs-toolkit.js';
import {ranges} from './ac60-instruments.js';
import {selfTest,meterRange} from './hs-meter-motion.js';
import {direct} from './hs-direct.js';
import {isParcel} from './hs-parcel-state.js';
import {openParcel} from './hs-parcel-view.js';


// One dispatcher for the reticle, the belt and the tactile controls. Instruments
// report a completed gesture. The intervention owns the resulting machine state.
export function workbench({s,inv,plant,safety,modal,close,notify,save,sound,pose,walking,incident,scene,free,apply}){
  const h=s.safety;
  let testing,drag;
  const held=()=>heldTool(h);
  const view=direct({s,inv,scene,plant,pose,free,save,sound,notify,incident,safety,grip,use(t){if(walking())apply(t);}});
  const cancel=()=>{view.cancel();testing?.destroy();testing=null;};
  function stow(){
    cancel();
    if(!stowTool(h))return false;
    sound('click');save();notify('Main libre · outil à la ceinture.');return true;
  }
  function kit(){
    if(!h.loan){
      notify(h.complete?'La trousse est au casier 004.':'Demande la trousse à Jo.');
      return;
    }
    if(inv.caseReachable&&!inv.caseReachable())return notify('Reprends la trousse 004 là où tu l’as posée.');
    cancel();
    modal('kit',host=>openKit(host,{s,inv,save,close,sound,notify}));
  }
  function parcel(box=inv.at('main')){
    if(!isParcel(box)||!inv.carried(box)||s.line.hands.length)return;
    stow();
    modal('parcel',host=>openParcel(host,{s,inv,box,done:close,save,sound}));
  }
  function self(){
    if(!walking()||testing||held()?.kind!=='vat')return;
    if(s.canal?.production)return notify('Lance l’autotest au pupitre du poste.');
    // Le TEST en main n’a pas de borne. L’armoire voisine est déterminée
    // au départ du geste, jamais à partir du bon ou de la panne.
    const station=pose().x>(panels.A+panels.B)/2?'B':'A';
    view.cancel();testing=selfTest({s,tool:h.held,station,sound,save,notify,onResult:r=>{
      testing=null;
      if(!safety.measurement(r))notify('Autotest du VAT réussi · voyants et signal sonore.');
    }});
  }
  function dial(){
    if(held()?.kind!=='meter')return;
    h.range=ranges[(ranges.indexOf(meterRange(s))+1)%ranges.length];
    sound('click');save();notify('Multimètre · '+({VDC:'V ⎓',VAC:'V ~',CONT:'Continuité',Ω:'Ω'})[h.range]+' · vise deux bornes dans l’armoire.');
  }
  function canSwing(id){
    if(s.cabinets[id].open)return true;
    if(id==='A'&&s.line.jo>0&&s.line.jo<6.12){notify('Attends que Jo libère le pupitre.');return false;}
    if(plant().machines[id].running){notify('Armoire '+id+' · poste en mouvement.');return false;}
    if(s.line.hands.length){notify('Pose les palettes avant de saisir la poignée.');return false;}
    return true;
  }
  function swing(id,open){
    if(!plant().cabinets.set(id,open,pose())){notify('Laisse un peu de place à la porte.');return;}
    sound('stamp');notify('Armoire '+id+(open?' ouverte · vise un appareil.':' fermée.'));save();
  }
  function grip(e,id,surface){
    if(e.button!==0||drag||!canSwing(id))return;
    drag={id,pointer:e.pointerId,x:e.clientX,from:s.cabinets[id].progress,open:s.cabinets[id].open};
    surface.setPointerCapture?.(e.pointerId);
  }
  function slide(e){
    if(e.pointerId!==drag?.pointer)return false;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>5||drag.moved){
      drag.moved=true;
      const target=drag.from+dx/Math.min(190,innerWidth*.31);
      if(!plant().cabinets.drag(drag.id,target,pose()))notify('Recule pour dégager la poignée.');
    }
    return true;
  }
  function release(e){
    if(e.pointerId!==drag?.pointer)return false;
    const {id,moved,open}=drag;drag=null;
    swing(id,e.type==='pointercancel'?open:moved?s.cabinets[id].progress>=.5:!open);
    return true;
  }
  function use(t){
    const id=t.id;
    if((id==='plugA'||id==='socketA')&&held())stow();
    if(t.bench){view.benchUse(t);return true;}
    if(id==='toolCase'){kit();return true;}
    if(id==='airA'&&h.loan&&!h.air)return view.energy('airCutA');
    if(['cutA','cutB','bowPowerB','lockB','restraintA','airCutA','lockA','manometer','bowPowerA','bowAirA','purgeA'].includes(id))return view.energy(id);
    if(/^door[AB]$/.test(id)){
      view.cancel();const k=id.at(-1);
      if(canSwing(k))swing(k,!s.cabinets[k].open);
      return true;
    }
    if(t.component||/^cabinet[AB]$/.test(id)){
      if(testing)notify('Autotest en cours.');
      else if(t.component)view.select(t);
      else notify('Clique directement sur un appareil du rail.');
      return true;
    }
    return false;
  }
  return {kit,dial,held,stow,cancel,self,use,draw:view.draw,back:view.back,destroy(){cancel();view.destroy();},parcel,grip,slide,release,get testing(){return !!testing;}};
}
