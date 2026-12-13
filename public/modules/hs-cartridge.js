import {canFitFuse,fusePending} from './hs-fuse-shift.js';
import {leads} from './ac60-q2.js';
import {canTakeTool,heldTool,placeTool,stowTool} from './hs-toolkit.js';
import {illustration} from './hs-toolkit-art.js';

const row=(a,b)=>'<div class="fc-clamps">'+[a,b].map(pin=>
  '<button type="button" data-pin="'+pin+'"><span></span><i></i><b>'+pin+'</b></button>'
).join('')+'</div>';

// La platine et le minijeu partagent le tiroir et les cartouches de Q2.
export function openCarrier(host,{s,inv,plant,save,close,sound,complete}){
  const h=s.safety,q=plant.machines.A.q2;
  host.innerHTML=`<section class="fc-tray" role="dialog" aria-label="Porte-fusibles Q2">
    <header><span>POSTE A　/　Q2</span><button type="button" data-leave>Retour</button></header>
    <div class="fc-board">
      <aside class="fc-tools"><b>A-004</b>
        <button data-tool="driver">Tournevis</button><button data-tool="pliers">Pince</button>
      </aside>
      <div class="fc-module">${row(1,3)}<div class="fc-holes">
        <i class="fc-link"></i><button type="button" data-cell aria-label="Cartouche du second pôle"></button></div>
        <button data-latch>Q2</button>${row(2,4)}</div>
      <aside><button data-source="insert">Réserve<i class="fc-link"></i><small></small></button>
        <button data-bin>Bac HS</button></aside>
    </div>
    <div class="fc-park"><b>Fils garés</b>${leads.map(l=>'<button data-lead="'+l.id+'">'+l.id+'</button>').join('')}</div>
    <output aria-live="polite"></output>
  </section>`;
  const at=x=>host.querySelector(x),panel=at('.fc-tray'),cell=at('[data-cell]'),latch=at('[data-latch]'),
    stock=at('[data-source]'),bin=at('[data-bin]'),msg=at('output');
  const pins=[...panel.querySelectorAll('[data-pin]')],parked=[...panel.querySelectorAll('[data-lead]')],
    tools=[...panel.querySelectorAll('[data-tool]')];
  let chosen=null;
  function selectTool(b){
    chosen=null;
    const tool=b.dataset.tool;
    if(!canTakeTool(h,tool)||s.line.hands.length){msg.textContent='Outil indisponible. Vérifie tes mains et la trousse.';return;}
    if(inv.at('main'))inv.stow();
    if(inv.at('main')){msg.textContent='Range ce que tu portes.';return;}
    if(heldTool(h)?.kind===tool)stowTool(h);
    else if(!placeTool(h,tool,'main'))return;
    sound('click');save();show();
    if(h.held==='driver')msg.textContent='Vise une vis pour la serrer ou la desserrer.';
    if(h.held==='pliers')msg.textContent='Vise le fil à retirer ou déplace un fil garé sur une borne.';
  }
  for(const b of tools){
    b.prepend(illustration(b.dataset.tool));
    b.onclick=()=>selectTool(b);
  }
  function fit(op,arg){
    chosen=null;
    const tool=heldTool(h)?.kind;
    if(!['driver','pliers'].includes(tool)||(op==='lead'&&tool!=='pliers')){
      msg.textContent=op==='lead'?'Prends la pince.':'Choisis le tournevis ou la pince dans la trousse A-004.';return false;
    }
    const result=plant.terminal(op,arg,tool);
    show();
    if(result?.ok)sound('click');
    msg.textContent=result?.text||'Vérifie la consignation du poste A.';
    return !!result?.ok;
  }
  function wiringIssue(){
    const misplaced=leads.find(l=>q.positions[l.id]!==l.pin);
    if(misplaced)return 'Repérage du folio · fil '+misplaced.id+' sur Q2:'+misplaced.pin+'.';
    const loose=leads.find(l=>!q.tight[l.pin]);
    return loose?'Connexion desserrée sur Q2:'+loose.pin+'.':'';
  }
  function show(){
    for(const b of tools)b.setAttribute('aria-pressed',String(heldTool(h)?.kind===b.dataset.tool));
    for(const b of pins){
      const pin=b.dataset.pin,lead=leads.find(l=>q.positions[l.id]===pin);
      b.classList.toggle('loose',!q.tight[pin]);
      b.firstChild.textContent=lead?.id||'';
      b.setAttribute('aria-label','Q2:'+pin+(q.tight[pin]?' serrée':' desserrée')+(lead?' · fil '+lead.id:' · libre'));
    }
    at('.fc-park').hidden=parked.every(b=>q.positions[b.dataset.lead]);
    for(const b of parked){
      b.hidden=!!q.positions[b.dataset.lead];
      b.classList.toggle('chosen',q.selectedLead===b.dataset.lead);
    }
    panel.classList.toggle('open',!q.closed);
    cell.className=q.blown[1]?'fc-link blown':q.fuses[1]?'fc-link':'empty';
    cell.disabled=q.closed;
    latch.textContent=q.closed?'▾　Q2　▾':'▴　Q2　▴';
    latch.dataset.carrier=q.closed?'pull':'shut';
    const missing=!canFitFuse(s,'A',1);
    stock.disabled=!!q.fuses[1]||missing;
    at('small').textContent=missing?'Au magasin':fusePending(s)?'Colis de Jo':q.fuses[0];
    const disposed=!q.blown[1];
    bin.textContent=disposed?'Bac · 1 HS':'Bac HS';
    msg.textContent=q.closed?'Tire le tiroir Q2.':q.blown[1]?'Déplace la cartouche abîmée vers le bac.':
      !q.fuses[1]&&missing?'Reprends une cartouche au magasin central.':
      !q.fuses[1]?'Place la cartouche de réserve dans le logement vide.':wiringIssue()||'Referme le tiroir.';
    for(const b of [stock,cell])b.classList.toggle('chosen',b===chosen);
  }
  function apply(op){
    if(op==='shut'&&wiringIssue()){msg.textContent=wiringIssue();return;}
    if(!plant.cartridge(op)){msg.textContent='Vérifie la position du tiroir et de la cartouche.';return;}
    stowTool(h);chosen=null;sound('stamp');
    if(op==='shut')return complete();
    show();save();
  }
  function tap(el){
    if(el.dataset.lead)return fit('lead',el.dataset.lead);
    if(el.dataset.pin)return fit('terminal',el.dataset.pin);
    if(el===latch)return apply(latch.dataset.carrier);
    if(el===bin&&chosen===cell&&q.blown[1])return apply('remove');
    if(el===cell&&chosen===stock&&!q.fuses[1])return apply('insert');
    chosen=el===cell&&q.blown[1]||el===stock&&!stock.disabled?el:null;
    show();
  }
  for(const b of [cell,stock,bin,latch,...pins,...parked]){
    b.onclick=ev=>{if(!ev.detail)tap(b);};
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      b.setPointerCapture(e.pointerId);
      const x=e.clientX,y=e.clientY;
      const move=ev=>{if(b===cell&&q.blown[1]||b===stock||b.dataset.lead)b.style.translate=(ev.clientX-x)+'px '+(ev.clientY-y)+'px';};
      b.onpointermove=move;
      b.onpointerup=b.onpointercancel=ev=>{
        b.onpointermove=b.onpointerup=b.onpointercancel=null;b.style.translate='';
        if(ev.type==='pointercancel')return;
        if(Math.hypot(ev.clientX-x,ev.clientY-y)<6||b===latch)return tap(b);
        const dst=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('button');
        if(b.dataset.lead&&pins.includes(dst)&&tap(b))return tap(dst);
        if(b===cell&&dst===bin||b===stock&&dst===cell){chosen=b;tap(dst);}
      };
    };
  }
  const back=()=>close('Position du tiroir et des fils conservée.');
  at('[data-leave]').onclick=back;
  if(q.closed&&!q.blown[1]&&q.fuses[1]&&!wiringIssue())complete();else show();
  return {back};
}
