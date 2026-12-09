import {overview, closeup, screwdriver, trayPiece, endTags} from './ac60-cabinet-surface.js';

export function newBench(){
  const part=n=>({step:'original',bolts:Array(n).fill(true),ends:Array.from({length:n},(_,i)=>i)});
  return {tab:'wire',wire:part(2),km:part(10),held:'',message:''};
}
export function boardWires(state){
  const wire=state.bench.wire;
  const intact=wire.ends.every((end,i)=>end===i&&wire.bolts[i]);
  return {wires:[...(intact?[['FEED_OUT','LI1']]:[]),['EJECT_OUT','LI2'],['X2_33','KM4_21'],['X2_42','KM3_21']]};
}
const names={km:'Contacteur KM3',wire:'Conducteur 908'};
const button=(key,title)=>'<button type="button" data-op="'+key+'">'+title+'</button>';
const guides={
 original:'Dessers une vis au tournevis, puis tire le fil par sa bague. Répète le geste sur les autres bornes.',
 held:'La pièce est en main. Dépose-la dans le bac de rebut.',
 empty:'Prends la bonne référence dans le casier de rechange.',
 carrying:'La pièce neuve est en main. Touche son emplacement pour la monter.',
 new:'Prends un fil par sa bague, insère-le sur sa borne puis serre la vis. Tu peux aussi glisser la bague sur la vis.',
 done:'Raccordement contrôlé.'
};
export function mountBoard(host,mission,notify,visit){
  const b=mission.state.bench;
  let zone='overview',info='',drag=null;
  const save=message=>{info=message;mission.save();draw();};
  function draw(){
    const detail=zone!=='overview',kind=b.tab,part=b[kind], wire=kind==='wire';
    const safe=mission.safety.canRepair(), name=names[kind];
    const editing=mission.state.stage==='diagnostic'&&safe;
    const guide=!detail?'Choisis un appareil sur la platine pour l’examiner.':!editing&&mission.state.stage==='diagnostic'?'Inspection visuelle. Les outils sont disponibles après consignation et vérification d’absence de tension.':guides[part.step];
    const sample=detail?trayPiece(wire):'';
    const bin=button('bin','<i class="cb-bin" aria-hidden="true"></i>Bac de rebut');
    const spare=wire?'Fil 908 · bleu':'Contacteur 3P · 24 V CC + NF';
    let tray='';
    if(detail){
      if(part.step==='held')tray=button('item',sample+(wire?'Fil 908 déposé':'KM3 déposé'))+bin;
      if(part.step==='empty')tray=button('spare',sample+spare)+button('wrong',wire?'Conducteur PE':'Contacteur 3P · 230 V CA');
      if(part.step==='carrying')tray=button('item',sample+'En main · '+spare);
      if(part.step==='new')tray=button('check','Contrôler le raccordement');
    }
    if(b.km.step==='done'&&b.wire.step==='done'&&mission.state.stage==='diagnostic')tray+=button('finish','Valider la fin des travaux');
    host.innerHTML='<section class="cb-work"><header><b>'+(detail?name:'AC60 · Vue de face')+'</b><div>'+(detail?button('back','Vue d’ensemble'):'')+button('plan','Classeur')+button('safe','Consignation')+'</div></header><div class="cb-workplane">'+(detail?closeup(kind,part,b.held):overview(b))+'</div><p class="cb-guide">'+guide+'</p><div class="cb-tray">'+tray+'</div><output role="status"></output></section>';
    host.querySelector('output').textContent=info;
  }
  function turnScrew(i,message){
    save(message);host.querySelector('.cb-picture').insertAdjacentHTML('beforeend',screwdriver(b.tab,i));
  }
  function select(kind){b.tab=kind;b.held='';zone='detail';save('');}
  function use(target){
    const {part:id,op,pin,lead}=target.dataset;
    const kind=b.tab,p=b[kind],wire=kind==='wire';
    if(id){
      if(id==='KM3')return select('km');
      if(['MOD3','U3'].includes(id))return select('wire');
      return save(id+' · Appareil en place. Aucune intervention prévue sur cet appareil dans cette mission.');
    }
    if(op==='back'){zone='overview';b.held='';return save('');}
    if(op==='plan'){mission.state.folio=wire?10:11;mission.save();return visit('classeur');}
    if(op==='safe')return visit('etabli');
    if(!mission.safety.canRepair()||mission.state.stage!=='diagnostic')return save('Intervention verrouillée. Vérifie la consignation et la VAT.');
    if(p.step==='done'&&op!=='finish')return save('Ce raccordement est validé.');
    if(lead!==undefined){
      const i=Number(lead),at=p.ends.indexOf(i);
      if(at>=0){
        if(p.bolts[at])return save('Le fil est serré. Dessers d’abord sa vis.');
        p.ends[at]=null;b.held='';return save('Fil '+endTags[kind][i]+' retiré de sa borne.');
      }
      if(p.step!=='new')return save('Ce fil est dégagé.');
      b.held=lead;return save('Fil '+endTags[kind][i]+' en main. Choisis sa borne.');
    }
    if(pin!==undefined){
      const i=Number(pin);
      if(p.bolts[i]){p.bolts[i]=false;return turnScrew(i,'Vis desserrée. Tire le fil par sa bague.');}
      if(b.held!==''&&p.step==='new'){
        if(p.ends[i]!==null)return save('La borne est occupée.');
        p.ends[i]=Number(b.held);b.held='';return save('Embout engagé. Serre la vis.');
      }
      if(p.ends[i]!==null){p.bolts[i]=true;return turnScrew(i,'Vis serrée.');}
      return save('Borne vide.');
    }
    if(op==='remove'&&p.step==='original'){
      if(p.ends.some(n=>n!==null))return save('Il reste des fils raccordés.');
      p.step='held';return save(wire?'Conducteur dégagé.':'Loquet libéré. Tu tiens le contacteur.');
    }
    if(op==='bin'&&p.step==='held'){p.step='empty';return save('Pièce déposée au rebut.');}
    if(op==='wrong')return save('Référence incompatible. Vérifie le repère et les caractéristiques.');
    if(op==='spare'&&p.step==='empty'){p.step='carrying';return save('Pièce prise dans le casier.');}
    if(op==='mount'&&p.step==='carrying'){p.step='new';return save(wire?'Conducteur neuf en place.':'Contacteur encliqueté sur le rail DIN.');}
    if(op==='item')return save(guides[p.step]);
    if(op==='check'&&p.step==='new'){
      if(p.ends.some((v,i)=>v!==i||!p.bolts[i]))return save('Contrôle refusé. Vérifie les repères et le serrage.');
      const fault=wire?'feed-wire':'up-coil';
      if(mission.simulation.hiddenFaults().includes(fault))mission.simulation.repairFault(fault);
      p.step='done';b.held='';
      if(b.km.step==='done'&&b.wire.step==='done')return save(mission.repair('908').message);
      return save('Contrôle réussi. Reviens à la vue d’ensemble pour poursuivre.');
    }
    if(op==='finish')return save(mission.repair('908').message);
  }
  const station=document.createElement('div');host.replaceChildren(station);
  const surface=host;host=station;
  const hit=el=>el?.closest?.('[data-part],[data-lead],[data-pin],[data-op]');
  host.onclick=e=>{const target=hit(e.target);if(target)use(target);};
  host.onkeydown=e=>{
    const target=hit(e.target);
    if(target?.namespaceURI==='http://www.w3.org/2000/svg'&&['Enter',' '].includes(e.key)){e.preventDefault();use(target);}
  };
  host.onpointerdown=e=>{
    const el=hit(e.target);if(!el||!(el.hasAttribute('data-lead')||el.dataset.op==='item'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,el};
  };
  host.onpointercancel=()=>{drag=null;};
  host.onpointerup=e=>{
    const d=drag;drag=null;if(!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
    const to=hit(document.elementFromPoint(e.clientX,e.clientY));
    if(!to||!surface.contains(to)||to===d.el)return;
    host.addEventListener('click',ev=>{ev.stopImmediatePropagation();ev.preventDefault();},{capture:true,once:true,signal:AbortSignal.timeout(140)});
    if(d.el.dataset.lead!==undefined&&to.dataset.pin!==undefined){
      const part=b[b.tab];if(part.step!=='new'||part.ends.includes(Number(d.el.dataset.lead)))return;
      use(d.el);if(b.held===d.el.dataset.lead)use(to);
    }else if(d.el.dataset.op==='item'&&['bin','mount'].includes(to.dataset.op))use(to);
  };
  draw();
}
