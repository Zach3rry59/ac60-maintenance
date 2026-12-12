import {openKit,heldTool,stowTool} from './hs-toolkit.js';
import {ranges} from './ac60-instruments.js';
import {selfTest,meterRange} from './hs-meter-motion.js';
import {showPart} from './hs-part.js';
import {openMeter} from './hs-meter.js';
import {openLock} from './hs-lock.js';
import {lockStep} from './hs-lock-state.js';
import {isParcel} from './hs-parcel-state.js';
import {openParcel} from './hs-parcel-view.js';
import {openCarrier} from './hs-cartridge.js';

// One dispatcher for the reticle, the belt and the tactile controls. Instruments
// report a completed gesture. The intervention owns the resulting machine state.
export function workbench({s,inv,plant,safety,modal,close,notify,save,sound,pose,walking,incident}){
  const h=s.safety;
  let testing,drag;
  const held=()=>heldTool(h);
  const cancel=()=>{testing?.destroy();testing=null;};
  function stow(){
    cancel();
    if(!stowTool(h))return false;
    sound('click');save();notify('Outil rangé dans la trousse 004.');return true;
  }
  function kit(){
    if(!h.loan){
      notify(h.complete?'La trousse est au casier 004.':'Demande la trousse à Jo.');
      return;
    }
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
    testing=selfTest({s,tool:h.held,station:'A',sound,save,notify,onResult:r=>{
      testing=null;
      if(!safety.measurement(r))notify('Autotest du VAT réussi · voyants et signal sonore.');
    }});
  }
  function dial(){
    if(held()?.kind!=='meter')return;
    h.range=ranges[(ranges.indexOf(meterRange(s))+1)%ranges.length];
    sound('click');save();notify('Multimètre · '+({VDC:'V ⎓',VAC:'V ~',CONT:'Continuité',Ω:'Ω'})[h.range]+' · vise deux bornes dans l’armoire.');
  }
  function probe(station='A',component='Q2',mode='probe'){
    if(!['tester','meter'].includes(h.held)||!held())return notify('Prends le VAT ou le multimètre dans la trousse.');
    if(testing)return notify('Attends la fin de l’autotest.');
    modal('meter',host=>openMeter(host,{s,inv,plant:plant(),station,component,mode,tool:h.held,save,close,notify,sound,onResult:r=>{
      if(!host.isConnected)return;
      if(safety.measurement(r)){
        close('Q2 · Recontrôle le VAT en main au clic gauche.');
        return true;
      }
      return false;
    }}));
  }
  function energy(id){
    if(!h.loan)return false;
    h.returning=false;
    if(h.cleared&&!h.complete&&(s.cabinets.A.open||s.cabinets.A.progress>0)){
      notify('Ferme la porte de A avant de restituer le poste.');return true;
    }
    if(lockStep(h,id)==='blocked'){
      notify(({cutA:'Puissance A déjà séparée.',airCutA:'Circuit d’air A déjà isolé.',restraintA:'Retenue A engagée.',lockA:'Cadenas et étiquette en place.'})[id]);
      return true;
    }
    cancel();
    modal('lock',host=>openLock(host,{id,s,inv,plant:plant(),save,close,notify,sound,onChange:safety.begin,onResult(){
      if(!host.isConnected)return false;
      const before=h.cleared;
      safety.use(id);
      if(before&&h.locked)return false;
      if(h.alert)incident();else close();
      return true;
    }}));
    return true;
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
    if(id==='toolCase'){kit();return true;}
    if(id==='manometer') {
      notify('Circuit A · '+Number(h.pressure).toFixed(1).replace('.',',')+' bar · '+(h.valveClosed?'vanne fermée':'vanne ouverte'));
      return true;
    }
    if(id==='airA'&&h.loan&&!h.air)return energy('airCutA');
    if(['cutA','restraintA','airCutA','lockA'].includes(id))return energy(id);
    if(/^door[AB]$/.test(id)){
      const k=id.at(-1);
      if(canSwing(k))swing(k,!s.cabinets[k].open);
      return true;
    }
    if(t.component||/^cabinet[AB]$/.test(id)){
      const station=t.station||id.at(-1);
      if(['tester','meter'].includes(h.held)){probe(station,t.component||'Q2');return true;}
      if(id==='cab/A/Q2'&&h.blown&&h.authorized&&!h.bent&&h.loan){
        if(!['driver','pliers'].includes(h.held))stow();
        modal('carrier',host=>openCarrier(host,{s,inv,plant:plant(),save,close,sound,complete(){
          safety.use(id);close();
        }}));
      }else if(t.component){
        modal('part',host=>showPart(host,{s,t,kit,close,plant:plant()}));
      }else notify('Vise un appareil sur le rail.');
      return true;
    }
    return false;
  }
  return {kit,dial,held,stow,cancel,self,probe,use,parcel,grip,slide,release,get testing(){return !!testing;}};
}
