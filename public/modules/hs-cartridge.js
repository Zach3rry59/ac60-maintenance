// La platine et le minijeu partagent le tiroir et les cartouches de Q2.
export function openCarrier(host,{plant,save,close,sound,complete}){
  const q=plant.machines.A.q2;
  host.innerHTML=`<section class="fc-tray" role="dialog" aria-label="Porte-fusibles Q2">
    <header><span>POSTE A　/　Q2</span><button type="button" data-leave>Retour</button></header>
    <div class="fc-board">
      <div class="fc-module"><b>1　　 3</b><div class="fc-holes">
        <i class="fc-link"></i><button type="button" data-cell aria-label="Cartouche du second pôle"></button></div>
        <button data-latch>Q2</button><b>2　　 4</b></div>
      <aside><button data-source="insert">Réserve<i class="fc-link"></i><small></small></button>
        <button data-bin>Bac HS</button></aside>
    </div><output aria-live="polite"></output>
  </section>`;
  const at=x=>host.querySelector(x),panel=at('.fc-tray'),cell=at('[data-cell]'),latch=at('[data-latch]'),
    stock=at('[data-source]'),bin=at('[data-bin]'),msg=at('output');
  let chosen=null;
  function show(){
    panel.classList.toggle('open',!q.closed);
    cell.className=q.blown[1]?'fc-link blown':q.fuses[1]?'fc-link':'empty';
    cell.disabled=q.closed;
    latch.textContent=q.closed?'▾　Q2　▾':'▴　Q2　▴';
    latch.dataset.carrier=q.closed?'pull':'shut';
    stock.disabled=!!q.fuses[1];
    at('small').textContent=q.fuses[0];
    const disposed=!q.blown[1];
    bin.textContent=disposed?'Bac · 1 HS':'Bac HS';
    msg.textContent=q.closed?'Tire le tiroir Q2.':q.blown[1]?'Déplace la cartouche abîmée vers le bac.':
      !q.fuses[1]?'Place la cartouche de réserve dans le logement vide.':'Referme le tiroir.';
    for(const b of [stock,cell])b.classList.toggle('chosen',b===chosen);
  }
  function apply(op){
    if(!plant.cartridge(op)){msg.textContent='Vérifie la position du tiroir et de la cartouche.';return;}
    chosen=null;sound('stamp');
    if(op==='shut')return complete();
    show();save();
  }
  function tap(el){
    if(el===latch)return apply(latch.dataset.carrier);
    if(el===bin&&chosen===cell&&q.blown[1])return apply('remove');
    if(el===cell&&chosen===stock&&!q.fuses[1])return apply('insert');
    chosen=el===cell&&q.blown[1]||el===stock&&!stock.disabled?el:null;
    show();
  }
  for(const b of [cell,stock,bin,latch]){
    b.onclick=ev=>{if(!ev.detail)tap(b);};
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      b.setPointerCapture(e.pointerId);
      const x=e.clientX,y=e.clientY;
      const move=ev=>{if(b===cell&&q.blown[1]||b===stock)b.style.translate=(ev.clientX-x)+'px '+(ev.clientY-y)+'px';};
      b.onpointermove=move;
      b.onpointerup=b.onpointercancel=ev=>{
        b.onpointermove=b.onpointerup=b.onpointercancel=null;b.style.translate='';
        if(ev.type==='pointercancel')return;
        if(Math.hypot(ev.clientX-x,ev.clientY-y)<6||b===latch)return tap(b);
        const dst=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('button');
        if(b===cell&&dst===bin||b===stock&&dst===cell){chosen=b;tap(dst);}
      };
    };
  }
  const back=()=>close('Le tiroir conserve sa position.');
  at('[data-leave]').onclick=back;
  if(q.closed&&!q.blown[1]&&q.fuses[1])complete();else show();
  return {back};
}
