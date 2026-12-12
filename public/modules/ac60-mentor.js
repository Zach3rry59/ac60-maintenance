import {wayfinder} from './ac60-wayfinder.js';
import {discrepancies,q2Nodes} from './ac60-q2.js';

// Instructions are derived from observable operations. They never write the
// safety state, move a lead, synthesize a measurement or close the work order.
const points={
  exit:'Sortie',cabinet:'Platine',cart:'Servante','cart-vat':'VAT sur le plateau',plate:'Plaque',stop:'Arrêt',rack:'Râtelier',load:'Retenue',
  q1:'Q1',valve:'Vanne',vent:'Purge',gauge:'Manomètre',prover:'Test VAT',
  door:'Poignée',vat:'VAT',reset:'S5',test:'Pupitre'
};
const tasks=[
  'Lis la plaque du poste','Confirme l’arrêt','Pose la retenue sur le support jaune','Ouvre Q1',
  'Pose le cadenas sur Q1','Isole l’air','Condamne la vanne','Purge le circuit',
  'Contrôle le manomètre','Vérifie la plaque','Teste le VAT','Vérifie la zone avec le VAT',
  'Teste à nouveau le VAT','Ferme la porte','Rétablis l’air','Libère la retenue',
  'Déverrouille Q1','Referme Q1'
];
export function fieldTask(m,key,label){
  const st=m.safety.state;
  if(m.order?.testing)return 'Observe le cycle';
  if(m.order?.retry)return 'Reprends la consignation';
  if(key==='cart'||key==='cart-vat'||key==='rack')return label;
  if(key==='door'&&!m.door)return 'Ouvre la porte';
  if(key==='cabinet')return 'Examine la platine';
  if(key==='reset')return 'Réarme avec S5';
  if(key==='test')return 'Rejoins le pupitre';
  return tasks[st.next]||label;
}
function diagnose(root,m,{range}){
  const state=m.safety.state,q=m.sim.state.q2;
  const vat=root.querySelector('[data-vat-probes]');
  if(vat){
    const ref=vat.dataset.need;
    if(!ref)return ['Contrôle du poste…',''];
    const point='[data-vat-pin="'+ref+'"]';
    const [id,pin]=ref.split(':');
    if(!root.querySelector(point+':not([hidden])'))return ['Repère '+id+' dans l’armoire',root.querySelector('[data-device="'+id+'"]')?'[data-device="'+id+'"]':'[data-do=back]'];
    return ['Place la pointe sur '+id+' · '+pin,point];
  }
  const close=['Quitte la platine avec ×','[data-do=close]'];
  if(!m.safety.canRepair()||state.repaired)return close;
  const loose=Object.keys(m.ducts||{}).find(i=>m.ducts[i]);
  if(loose!==undefined)return root.querySelector('[data-overview]')?
    ['Reviens aux rails pour remettre le cache','[data-overview]']:
    ['Reclipse le cache de goulotte','[data-duct="'+loose+'"]'];
  if(m.sim.state.reverser?.open){
    const target=root.querySelector('[data-breaker=unlock], [data-breaker=tab], [data-breaker=toggle]');
    if(target)return ['Décondamne et referme Q6','[data-breaker="'+(root.querySelector('[data-breaker=unlock]')?'unlock':m.sim.state.reverser.tab?'tab':'toggle')+'"]'];
    return root.querySelector('[data-overview]')?['Reviens aux rails','[data-overview]']:['Repère Q6','[data-device="Q6"]'];
  }
  if(!root.querySelector('[data-part="Q2"]')){
    return root.querySelector('[data-device="Q2"]')?['Trouve Q2 sur le rail','[data-device="Q2"]']:
      ['Retourne aux rails','[data-do=back]'];
  }
  const hasOpen=m.order?.measurements.some(r=>r.mode==='Ω'&&r.result.status==='open'&&
    [q2Nodes[3],q2Nodes[4]].every(k=>k===r.a||k===r.b));
  const held=root.querySelector('[data-hardware]').dataset.heldTool;
  const tool=key=>'[data-tool="'+key+'"]';
  if(!hasOpen&&q.closed&&q.blown[1]){
    if(!root.querySelector('.hw-instrument'))return ['Sors le multimètre',tool('')];
    if(range!=='Ω')return ['Sélectionne Ω sur le multimètre','.dial-knob'];
    const pin=(color,n,name)=>held===color?['Pose la pointe sur '+n,'[data-port="'+n+'"]']:
      ['Prends la pointe '+name,'[data-probe-key="'+color+'"]'];
    // The circuit is sampled only after both wrists reach their targets.
    // Guide the second probe as soon as the first one has a physical seat.
    if(!root.querySelector('[data-port="3"][data-contact=red]'))return pin('red',3,'rouge');
    if(!root.querySelector('[data-port="4"][data-contact=black]'))return pin('black',4,'noire');
    return ['Lis la mesure sur le multimètre','.hw-instrument .hw-reading'];
  }
  if(held!=='hand')return [hasOpen&&q.blown[1]?'OL sur 3–4. Prends la main.':'Sélectionne la main',tool('hand')];
  if(!q.mounted||!q.latched)return ['Repose et fixe Q2 au rail','[data-operation="'+(q.mounted?'latch':'holder')+'"]'];
  const issues=discrepancies(q);
  if(issues.some(t=>t.includes('Fil ')||t.includes('Connexion')))return ['Contrôle les fils de Q2 sur le folio 1','[data-do=book]'];
  const drawer='[data-operation=handle]';
  for(const i of [1,0]){
    if(q.fuses[i]==='1 A aM'&&!q.blown[i])continue;
    if(q.closed)return ['Tire le tiroir vers le bas',drawer];
    const part='[data-operation="fuse-'+i+'"]';
    if(q.fuses[i])return ['Tire la cartouche '+(i?'3–4':'1–2')+' vers le bas',part];
    const held=root.querySelector('[data-state=held][data-pocket]');
    if(held&&(held.dataset.rating!=='1 A aM'||held.dataset.removed==='true'))return ['Range la cartouche dans ta poche','[data-state=held][data-pocket]'];
    if(!held){
      const slot='[data-pocket][data-state=new][data-rating="1 A aM"]';
      if(!root.querySelector(slot))return ['Reprends une cartouche à la servante','[data-do=close]'];
      return ['Prends une cartouche 1 A aM dans ta poche',slot];
    }
    return ['Pousse la cartouche neuve vers le haut',part];
  }
  if(!q.closed)return ['Repousse le tiroir vers le haut',drawer];
  return ['Montage vérifié. Libère la zone.','[data-release-q2]'];
}
export function createMentor(world,hall,{status,drive}){
  const pin=wayfinder(world);
  const dock=document.createElement('button');
  dock.type='button';dock.className='hs-guide';dock.hidden=true;world.append(dock);
  dock.onclick=activate;
  let ring=null;
  function show(label='',selector=''){
    dock.hidden=!label;
    if(label&&dock.textContent!==label)dock.textContent=label;
    const target=selector?world.querySelector(selector):null;
    if(target!==ring){
      ring?.classList.remove('hs-next');
      target?.classList.add('hs-next');
      ring=target;
    }
  }
  function next(data){
    if(data.key==='equip-vat'||data.key==='prover')return {reachable:true};
    const {id,key}=data,p=hall.waypoint(id,key);
    const reachable=p?.reachable&&p.visible&&p.clear;
    return {p,reachable};
  }
  function activate(){
    const data=status();
    if(data.busy||data.panel||hall.moving||!data.key)return;
    const {reachable}=next(data);
    drive(data.key,reachable);
  }
  function draw(){
    const data=status(),{m,panel,busy,key,label}=data;
    pin.hide();dock.dataset.target=key||'';
    dock.disabled=!!panel||busy||!key||hall.moving;
    if(busy)return show();
    if(panel==='hardware')return show(...diagnose(world,m,data));
    if(panel==='pulpit')return show('Lance le cycle de validation','[data-do=trial]');
    if(panel==='exit')return show('Valide ton quart','[data-do=finish]');
    if(panel)return show();
    if(!key)return show(label);
    if(hall.moving)return show('En route…');
    const {p,reachable}=next(data);
    dock.dataset.ready=String(!!reachable);
    if(p)pin.point(p,points[key]||label,20);
    const mode=matchMedia('(pointer:coarse)').matches?'':'E   /   ';
    show(mode+(reachable?label:key.startsWith('cart')?'Rejoins la servante':'Me guider'),key==='equip-vat'?'[data-slot="5"]':'');
  }
  return {draw,activate};
}
