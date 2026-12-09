import {pointLabel,valueLabel} from './ac60-mission-instruments.js';
import {mountMissionRules,mountMissionTasks} from './ac60-mission-rules.js';
import {readingLabel} from './ac60-mission-engine.js';

function node(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function entries(target,rows,empty){
  const items=rows.length?rows:[empty];
  target.replaceChildren(...items.map(text=>node('li',text)));
}
function journal(state){
  return [...state.measures.map(m=>m.id?readingLabel(m)+(m.observation?' — '+m.observation:''):pointLabel(m.red)+' / '+pointLabel(m.black)+' · '+valueLabel(m.result)),
    ...state.hypotheses.map(s=>'Hypothèse · '+s),...state.notes.map(s=>'Observation · '+s)];
}

export function mountInterventionReport(target,mission,startReplay){
  const {state}=mission,scored=state.rules?.score!==false;
  const report=node('section','');report.className='ms-debrief';report.dataset.msDebrief='';
  report.innerHTML='<h3>Débrief de l’intervention</h3><strong data-ms-result></strong><p data-ms-best></p><ul data-ms-breakdown></ul><h4>Essai observé</h4><ol data-ms-observations></ol><h4>Ton carnet</h4><ul data-ms-carnet></ul><button type="button" data-ms-action="replay">Revoir l’essai au ralenti</button>';
  report.querySelector('[data-ms-result]').textContent=(scored?state.score+' / 100':'Entraînement sans score')+' · '+(state.autonomous?'Résolution en autonomie':'Résolution accompagnée');
  report.querySelector('[data-ms-best]').textContent=scored&&state.best!=null?'Record personnel · '+state.best+' / 100':'';
  const breakdown=report.querySelector('[data-ms-breakdown]');breakdown.hidden=!scored;
  if(scored)entries(breakdown,state.breakdown.map(b=>b.label+' · '+b.value+' / '+b.max),'');
  entries(report.querySelector('[data-ms-observations]'),state.trial,'Aucun essai enregistré.');
  entries(report.querySelector('[data-ms-carnet]'),journal(state),'Aucune observation consignée.');
  const btn=report.querySelector('[data-ms-action="replay"]');btn.onclick=startReplay;btn.disabled=!state.trialFrames.length;
  target.append(report);
}

export function mountInterventionTablet(post,{mission,notify,onNewGame}){
  const {state}=mission;
  post.innerHTML=`<h2>Tablette · ordre de travail</h2>
    <section data-ms-page="ordre"><p data-ms-ot></p><div data-ms-rule-tasks></div></section>
    <section data-ms-page="carnet"><h3>Carnet d’intervention</h3><form class="ms-journal"><label>Type<select name="kind"><option value="note">Observation</option><option value="hypothesis">Hypothèse</option></select></label><label>Texte<textarea name="entry" rows="2" maxlength="400" required></textarea></label><button>Inscrire au carnet</button></form><ul data-ms-journal></ul></section>
    <section data-ms-page="ressources"><h3>Ressources de l’atelier</h3><div class="ms-actions"><a href="#gmao?mission=ac60-palette">GMAO</a><a href="#documents">Bibliothèque</a><a href="#courses">Cours</a></div></section>
    <section data-ms-page="reglages"><form class="ms-profile"><label>Pseudo<input maxlength="35" autocomplete="off" name="pseudo"></label><button>Enregistrer le pseudo</button></form><details class="ms-restart"><summary>Recommencer la mission</summary><p>Une nouvelle intervention remplace la partie en cours. Ton record est conservé.</p><div data-ms-rules></div></details></section>`;
  const profile=post.querySelector('.ms-profile'),form=post.querySelector('.ms-journal');
  profile.elements.pseudo.value=state.pseudo;profile.onsubmit=e=>{
    e.preventDefault();mission.setPseudo(profile.elements.pseudo.value);notify('Pseudo enregistré.');
  };
  form.onsubmit=e=>{
    e.preventDefault();const r=mission[form.elements.kind.value](form.elements.entry.value);
    if(r.ok)form.elements.entry.value='';notify(r.message);
  };
  post.querySelector('a[href^="#gmao"]').hidden=state.rules?.gmao===false;
  const tasks=post.querySelector('[data-ms-rule-tasks]');
  mountMissionRules(post.querySelector('[data-ms-rules]'),mission,onNewGame);
  let lastJournal;
  return ()=>{
    const order=state.workOrder;
    post.querySelector('[data-ms-ot]').textContent=order.id+' · '+order.title+' · '+(order.status==='done'?'clôturé':'en cours');
    const rows=journal(state),signature=JSON.stringify(rows);
    if(signature!==lastJournal){
      lastJournal=signature;
      entries(post.querySelector('[data-ms-journal]'),rows,'Ton carnet est vide.');
    }
    mountMissionTasks(tasks,mission,notify);
  };
}
