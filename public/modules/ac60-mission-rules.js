import {missionDefinition} from './ac60-mission-palette.js';

const settings=[
  ['hints',true,'Autoriser les trois indices de Jo'],
  ['preparation',false,'Préparer le poste et réunir les instruments sur la tablette'],
  ['incident',false,'Interrompre l’essai si un chariot occupe l’allée'],
  ['gmao',true,'Reporter les observations et la clôture dans la GMAO'],
  ['score',true,'Calculer le score et conserver le record pour ces règles']
];
export function missionRules(options={}){
  return Object.fromEntries(settings.map(([id,standard])=>[id,typeof options?.[id]==='boolean'?options[id]:standard]));
}
export function rulesRecord(base,rules){
  const standard=settings.every(([id,value])=>rules[id]===value);
  return standard?base+':record':base+':record:'+settings.map(([id])=>Number(rules[id])).join('');
}
const element=(doc,tag,text)=>{const node=doc.createElement(tag);node.textContent=text;return node;};

export function mountMissionRules(host,mission,onNewGame){
  const doc=host.ownerDocument,form=element(doc,'form','');
  form.className='ms-mission-rules';
  const fields=element(doc,'fieldset','');fields.append(element(doc,'legend','Règles de la nouvelle partie'));
  const inputs=[];
  for(const [id,,label] of settings){
    const row=element(doc,'label',''),input=element(doc,'input','');
    input.type='checkbox';input.name=id;input.checked=mission.state.rules[id];
    row.append(input,doc.createTextNode(' '+label));row.style.display='block';fields.append(row);inputs.push(input);
  }
  const confirm=element(doc,'button','Confirmer la nouvelle partie');confirm.type='submit';confirm.dataset.msRestart='';
  form.append(fields,confirm);form.onsubmit=e=>{
    e.preventDefault();onNewGame(missionRules(Object.fromEntries(inputs.map(input=>[input.name,input.checked]))));
  };
  host.replaceChildren(form);
}

export function mountMissionTasks(host,mission,notify){
  const {state}=mission,doc=host.ownerDocument;
  const needsPrep=state.rules.preparation&&state.preparation.length<missionDefinition.preparation.length;
  const blocked=state.rules.incident&&state.incident==='signalled';
  // The tablet redraws when the notebook changes. Keep focus when the list
  // of available tasks is unchanged.
  const sig=JSON.stringify([needsPrep,state.preparation,blocked]);
  if(host.dataset.tasksSignature===sig)return;
  host.dataset.tasksSignature=sig;host.replaceChildren();
  function button(label,id,fn){
    const b=element(doc,'button',label);b.type='button';b.dataset.msTask=id;
    b.onclick=()=>{const r=fn();notify(r.message);mountMissionTasks(host,mission,notify);};host.append(b);
  }
  if(needsPrep){
    host.append(element(doc,'h3','Préparer le chantier'));
    for(const [id,label] of missionDefinition.preparation){
      if(state.preparation.includes(id))host.append(element(doc,'p','✓ '+label));
      else button(label,id,()=>mission.prepare(id));
    }
  }
  if(blocked){
    host.append(element(doc,'h3','Allée occupée'),element(doc,'p','Jo attend la fin du passage du chariot avant l’essai.'));
    button('Demander à Jo de vérifier que le chariot a quitté l’allée','clear-aisle',()=>mission.clearAisle());
  }
}
