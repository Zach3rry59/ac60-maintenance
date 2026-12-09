import {atelierIcon} from './ac60-icons.js';
import {mountInterventionTablet} from './ac60-mission-report.js';
import {missionDefinition} from './ac60-mission-palette.js';
import {readingLabel} from './ac60-mission-engine.js';

const apps=[
  ['ordre','Ordre de travail','panels'],['carnet','Carnet','book'],['gmao','GMAO','circuit'],
  ['ressources','Ressources','cube'],['reglages','Réglages','sliders']
];

function probeRecordForm(mission,notify){
  const form=document.createElement('form');form.className='fps-record-meter';
  form.innerHTML='<label>Relevés du multimètre<select data-probe-record-select></select></label>'+
    '<label>Observation<textarea data-probe-record-note rows="2" maxlength="400" placeholder="Ce que tu as constaté sur la machine"></textarea></label>'+
    '<button type="submit" data-probe-record-save>Consigner la mesure</button><output data-probe-record-message role="status"></output>';
  const select=form.querySelector('select'),note=form.querySelector('textarea'),save=form.querySelector('button'),message=form.querySelector('output');
  let signature='';
  const logged=()=>mission.state.measures.find(r=>r.id===select.value);
  function showSelected(){
    const row=logged();save.disabled=!!row;note.readOnly=!!row;
    note.value=row?.observation||'';message.textContent=row?'Mesure consignée dans '+mission.state.workOrder.id+'.':'';
  }
  function refresh(){
    const rows=mission.state.probeMemory;form.hidden=!rows.length;
    const next=JSON.stringify(rows.map(r=>r.id));
    if(signature!==next){
      signature=next;select.replaceChildren(...rows.slice().reverse().map(r=>new Option(readingLabel(r),r.id)));
      showSelected();
    }else save.disabled=!!logged();
  }
  select.onchange=showSelected;
  form.onsubmit=e=>{
    e.preventDefault();e.stopPropagation();
    if(save.disabled)return;
    const result=mission.recordReading(select.value,note.value);
    if(result.ok)showSelected();
    message.textContent=result.message;notify(result.message);
  };
  return {form,refresh};
}

export function mountFpsTablet(post,options){
  const {mission,getWorkOrder,saveWorkOrder,notify}=options;
  const refreshShared=mountInterventionTablet(post,options);
  const pages=new Map([...post.querySelectorAll('[data-ms-page]')].map(n=>[n.dataset.msPage,n]));
  const gmao=document.createElement('section');gmao.dataset.msPage='gmao';
  const deepLink=post.querySelector('a[href^="#gmao"]');
  gmao.innerHTML='<p class="fps-record-id"></p><form class="fps-gmao-form"><label>Énergies et consignation<textarea name="safety" rows="2"></textarea></label><label>Constats, mesures et actions<textarea name="actions" rows="3"></textarea></label><label>Compte rendu et essai de Jo<textarea name="report" rows="3"></textarea></label><button type="submit">Enregistrer l’intervention</button></form>';
  deepLink.textContent='Ouvrir la GMAO complète';gmao.append(deepLink);pages.set('gmao',gmao);
  const record=()=>getWorkOrder?.()||mission.state.workOrder;
  const form=gmao.querySelector('form');
  const fieldNames=['safety','actions','report'];
  let opened={};
  if(!saveWorkOrder){form.querySelector('button').hidden=true;for(const input of form.querySelectorAll('textarea'))input.readOnly=true;}
  form.onsubmit=async e=>{
    e.preventDefault();const submit=form.querySelector('button');submit.disabled=true;
    const entered=Object.fromEntries(new FormData(form));
    try{
      const saved=await saveWorkOrder(entered,opened);
      opened={};
      for(const key of fieldNames){
        opened[key]=saved?.[key]??entered[key];
        if(form.elements[key].value===entered[key])form.elements[key].value=opened[key];
      }
      notify('Intervention enregistrée dans la GMAO.');
    }catch{notify('L’enregistrement a échoué. Les champs saisis sont encore disponibles.');}
    finally{submit.disabled=false;}
  };
  const ordre=pages.get('ordre'),scope=document.createElement('p');scope.textContent=missionDefinition.zone;
  const readings=probeRecordForm(mission,notify);
  ordre.insertBefore(scope,ordre.querySelector('[data-ms-rule-tasks]'));
  const machine=document.createElement('strong');machine.textContent='Multitec AC60';
  ordre.prepend(machine);
  const shell=document.createElement('section');shell.className='fps-tablet';
  shell.innerHTML='<div class="fps-tablet-screen"><div class="fps-tablet-top"><span>Atelier TSMI</span><span class="fps-tablet-status"></span></div><div class="fps-tablet-home"><div class="fps-tablet-banner"><span></span><strong>Multitec AC60</strong></div><nav aria-label="Applications de la tablette" class="fps-tablet-apps"></nav></div><div class="fps-tablet-app"><header><button type="button" class="fps-tablet-back" aria-label="Revenir à l’accueil de la tablette">‹ Accueil</button><h3></h3></header><div class="fps-tablet-page"></div></div></div><button type="button" class="fps-tablet-home-key" aria-label="Accueil de la tablette"></button>';
  const home=shell.querySelector('.fps-tablet-home'),app=shell.querySelector('.fps-tablet-app'),nav=home.querySelector('nav');
  const name=app.querySelector('h3'),page=app.querySelector('.fps-tablet-page');
  for(const node of pages.values())page.append(node);
  shell.querySelector('.fps-tablet-banner span').textContent=mission.state.workOrder.id;
  post.replaceChildren(shell);
  function show(id){
    if(id==='gmao'&&!mission.state.rules.gmao)id='';
    home.hidden=!!id;app.hidden=!id;
    for(const [key,section] of pages)section.hidden=key!==id;
    if(id){
      name.textContent=apps.find(a=>a[0]===id)[1];page.scrollTop=0;
      if(id==='ordre'||id==='carnet'){
        const area=pages.get(id);
        area.insertBefore(readings.form,id==='ordre'?area.querySelector('[data-ms-rule-tasks]'):area.querySelector('.ms-journal'));
        readings.refresh();
      }
      if(id==='gmao'){
        const order=record(),state=mission.state;
        gmao.querySelector('.fps-record-id').textContent=order.id+' · '+order.title+' · '+(order.status==='done'?'clôturé':'en cours');
        form.elements.safety.value=order.safety||'';form.elements.actions.value=order.actions??[...state.notes,...state.hypotheses].join('\n');
        form.elements.report.value=order.report||'';
        opened=Object.fromEntries(new FormData(form));
      }
      app.querySelector('header button').focus({preventScroll:true});
    }else if(nav.children.length && shell.isConnected)nav.firstElementChild.focus({preventScroll:true});
  }
  for(const [id,title,icon] of apps){
    if(id==='gmao'&&!mission.state.rules.gmao)continue;
    const b=document.createElement('button');b.type='button';b.dataset.tabletApp=id;
    b.innerHTML='<span class="fps-app-tile">'+atelierIcon(icon)+'</span><span></span>';
    b.lastElementChild.textContent=title;b.onclick=()=>show(id);nav.append(b);
  }
  app.querySelector('.fps-tablet-back').onclick=()=>show('');
  shell.querySelector('.fps-tablet-home-key').onclick=()=>show('');
  const refresh=()=>{
    refreshShared();
    readings.refresh();
    shell.querySelector('.fps-tablet-status').textContent=mission.state.workOrder.status==='done'?'Intervention clôturée':'Intervention en cours';
  };
  show('');refresh();
  return refresh;
}
