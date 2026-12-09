import {showOriginal} from './ac60-original.js';
import {boardWires} from './ac60-repair-board.js';
import {AC60DiagnosticModel} from './ac60-electrical.js';
import {missionDefinition} from './ac60-mission-palette.js';
import {ac60Links} from './multitec-wiring.js';
import {mountAc60NativeSheet} from './ac60-native-sheet.js';
import {diagramSources} from './ac60-exercises.js';
import {ac60ProbeForTerminal} from './ac60-workshop-state.js';

const folios=new Map(diagramSources.map(f=>[f.page,f.title]));
folios.set(1,'Couverture électrique');folios.set(15,'Couverture pneumatique');
const points=new Map(AC60DiagnosticModel.points.filter(p=>missionDefinition.probeIds.includes(p.id)).map(p=>[p.id,p]));
const labels={preparation:'Les instruments attendent la préparation du chantier sur la tablette.',live:'Circuit alimenté · mesure en Ω bloquée',unsafe:'Mesure en Ω bloquée · terminer la consignation du poste et la VAT.',incomplete:'Choisir les deux pointes',mixed:'Références incompatibles',floating:'Potentiel indéterminé',open:'Circuit ouvert',unavailable:'Point de mesure indisponible'};
export const pointLabel=id=>points.get(id)?.label||'—';
export const valueLabel=r=>r?.status==='value'?Number(r.value).toLocaleString('fr-FR')+' '+r.unit:labels[r?.status]||'—';
const printed=p=>p===1||p===15?'Couverture':p<15?'Élec. '+(p-1)+'/13':'Pneu. '+(p-15)+'/2';

export function mountMissionMeter(target,kit,measure,notify){
  target.innerHTML='<fieldset class="ms-meter"><legend>Multimètre</legend><div class="ms-meter-inputs"><label>Calibre<select data-ms-range><option value="VDC">V ⎓ continu</option><option value="VAC">V ~ alternatif</option><option value="Ω">Ω résistance</option></select></label><label>Pointe rouge<select data-ms-point="red"></select></label><label>Pointe noire<select data-ms-point="black"></select></label></div><div class="ms-actions"><button type="button" data-ms-measure>Mesurer et consigner</button><output aria-live="polite"></output></div></fieldset>';
  const range=target.querySelector('[data-ms-range]'),result=target.querySelector('output');
  range.value=kit.mode;
  range.onchange=()=>{kit.mode=range.value;kit.value=null;refresh();};
  for(const select of target.querySelectorAll('[data-ms-point]')){
    const color=select.dataset.msPoint;
    select.add(new Option('Choisir une borne',''));
    for(const id of missionDefinition.probeIds)select.add(new Option(pointLabel(id),id));
    select.onchange=()=>{kit[color]=select.value;delete kit.pins[color];kit.value=null;refresh();kit.refreshPins?.();};
  }
  function refresh(){
    target.querySelectorAll('[data-ms-point]').forEach(s=>s.value=kit[s.dataset.msPoint]||'');
    result.textContent=kit.value?valueLabel(kit.value):'—';
  }
  target.querySelector('[data-ms-measure]').onclick=()=>{
    if(!kit.red||!kit.black){notify('Choisis la borne de chaque pointe.');return;}
    kit.value=measure(kit.mode,kit.red,kit.black);refresh();
    notify(['value','open'].includes(kit.value.status)?'Mesure inscrite au carnet.':valueLabel(kit.value));
  };
  refresh();return refresh;
}

export function mountMissionCabinet(target,mission,notify,visit){
  target.innerHTML='<h2>Armoire de câblage</h2><p>Repère les deux extrémités, puis choisis la liaison sur laquelle intervenir.</p><fieldset class="ms-wires"><legend>Liaisons sur la platine</legend></fieldset><div class="ms-actions"><button type="button" data-ms-repair>Remplacer le conducteur choisi</button><button type="button" data-ms-safe>Accéder à la consignation</button></div>';
  const field=target.querySelector('fieldset');
  for(const link of ac60Links){
    const label=document.createElement('label'),radio=document.createElement('input');
    radio.type='radio';radio.name='ms-conducteur';radio.value=link.wire;
    label.append(radio);
    for(const [cls,txt] of [['pin',link.left],['wire',link.wire],['pin',link.right]]){
      const span=document.createElement('span');span.className='ms-'+cls;span.textContent=txt;label.append(span);
    }
    radio.setAttribute('aria-label','Fil '+link.wire+' entre '+link.left+' et '+link.right);
    field.append(label);
  }
  target.querySelector('[data-ms-repair]').onclick=()=>{
    const wire=field.querySelector(':checked')?.value;
    if(!wire){notify('Choisis d’abord un conducteur.');return;}
    notify(mission.repair(wire).message);
  };
  target.querySelector('[data-ms-safe]').onclick=()=>visit('etabli');
}

export function mountMissionBinder(target,{mission,kit,notify,readState,replay=false,splitTools=false,initialFocus}){
  target.innerHTML='<div class="ms-binder-title"><h2>Classeur AC60</h2><a target="_blank" rel="noopener" data-ms-original>Document constructeur</a></div><div class="ms-binder-controls"><label>Folio<select data-ms-folio></select></label><label>Dessin<select data-ms-detail><option value="original">Original constructeur</option><option value="full">Interactif complet</option><option value="simple">Simplifié</option></select></label><label data-ms-probe-label>Outil<select data-ms-tool><option value="">Inspecter et manœuvrer</option><option value="red">Poser la pointe rouge</option><option value="black">Poser la pointe noire</option></select></label></div><div data-ms-drawing></div><div data-ms-drawing-meter></div>';
  const pageSelect=target.querySelector('[data-ms-folio]'),detail=target.querySelector('[data-ms-detail]'),tool=target.querySelector('[data-ms-tool]'),drawing=target.querySelector('[data-ms-drawing]');
  if(splitTools){
    tool.options[0].text='Inspecter un repère';
    tool.add(new Option('Manœuvrer une commande','act'),1);
  }
  for(let page=1;page<=17;page++)pageSelect.add(new Option(printed(page)+' · '+folios.get(page),String(page)));
  let page=replay?10:Number(mission.state.folio)||10,focus={},selected='',unmount=null;
  detail.value=kit.detail;tool.value=replay?'':kit.tool;
  const meter=target.querySelector('[data-ms-drawing-meter]');meter.hidden=replay;
  target.querySelector('[data-ms-probe-label]').hidden=replay;
  const syncMeter=replay?()=>{}:mountMissionMeter(meter,kit,mission.measure,notify);
  // During replay the drawing reads the same recorded frame as the machine.
  const controller={get state(){return readState();},setControl:(action,down)=>!replay&&mission.command(action,down).ok};
  function load(n,next={}){
    if(!folios.has(n))return;
    unmount?.();unmount=null;page=n;pageSelect.value=String(page);
    if(!replay){mission.state.folio=n;mission.save();}
    selected=next.part||'';focus=next;
    const pdf='https://jeu-ac60.atelier-tsmi.pages.dev/assets/multitec/SCAC6000001G.pdf#page='+n;
    target.querySelector('[data-ms-original]').href=pdf;
    const entry={id:'ac60:'+n,sourceId:String(n),page:n,folioTitle:folios.get(n),pdf};
    if(detail.value==='original'||n===1||n===15){
      unmount=showOriginal(drawing,n,{pins:[...points.values()],tool:()=>tool.value,selection:()=>kit,command:action=>{if(!replay){mission.command(action,true);mission.command(action,false);}},onPin(pin){
        if(replay||!['red','black'].includes(tool.value))return;
        kit[tool.value]=pin.id;kit.pins[tool.value]=pin.label;kit.value=null;syncMeter();
      }});return;
    }
    unmount=mountAc60NativeSheet(drawing,entry,{view:detail.value,getAc60State:readState,getAc60:()=>controller,getAc60Wires:()=>replay?{}:boardWires(mission.state),partId:selected,ac60Focus:focus,
      onSelectPart:id=>{selected=id;kit.selected={page,part:id};},ac60Probes:()=>kit.pins,ac60Probing:()=>['red','black'].includes(tool.value),
      ac60CanAct:()=>!replay&&(!splitTools||tool.value==='act'),
      onAc60Pin(pin){
        if(replay)return;
        const id=ac60ProbeForTerminal(page,pin);
        if(!points.has(id)){notify('Cette borne se consulte sur le dessin. Le poste de mesure du scénario couvre les bornes repérées dans le multimètre.');return;}
        kit[tool.value]=id;kit.pins[tool.value]=pin;kit.value=null;syncMeter();notify('Pointe '+(tool.value==='red'?'rouge':'noire')+' sur '+pin+'.');
      }});
  }
  function follow(e){
    const a=e.target.closest('a[href^="#electric?"]');if(!a)return;
    const p=new URLSearchParams(a.getAttribute('href').split('?')[1]),id=p.get('schema')||'';
    const n=Number(id.split(':')[1]);
    if(!id.startsWith('ac60:')||!folios.has(n))return;
    e.preventDefault();e.stopPropagation();load(n,{part:p.get('repere'),pin:p.get('borne'),wire:p.get('fil')});
  }
  target.addEventListener('click',follow,true);
  pageSelect.onchange=()=>load(Number(pageSelect.value));
  detail.onchange=()=>{kit.detail=detail.value;load(page,{...focus,part:selected});};
  tool.onchange=()=>{kit.tool=tool.value;unmount?.refreshProbes?.();};
  kit.refreshPins=()=>unmount?.refreshProbes?.();
  load(page,initialFocus||(kit.selected?.page===page?kit.selected:{}));
  return ()=>{target.removeEventListener('click',follow,true);unmount?.();kit.refreshPins=null;};
}
