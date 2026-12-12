// Render leads in screen space, from the meter's sockets to the projected
// terminal centres. Geometry remains in the same moving 3D assembly.
const ns='http://www.w3.org/2000/svg';
function curve(x,y,tx,ty){
  const swing=Math.max(55,Math.abs(tx-x)*.28);
  return 'M'+x+' '+y+' C'+x+' '+(y+swing)+' '+(tx-55)+' '+(ty+swing)+' '+tx+' '+ty;
}
export function attachLeads(host){
  const svg=document.createElementNS(ns,'svg');svg.classList.add('probe-leads');host.append(svg);
  const cords=['red','black','wire'].map(id=>{
    const g=document.createElementNS(ns,'g');
    g.innerHTML='<path class="sheath"/><path class="'+id+'"/><circle class="'+id+'" r="5"/>';
    svg.append(g);return g;
  });
  const point=el=>{
    const r=el.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  function draw(index,from,to){
    const g=cords[index];g.style.display=from&&to?'':'none';
    if(!from||!to)return;
    const rect=host.getBoundingClientRect(),x=to[0]-rect.x,y=to[1]-rect.y;
    const d=curve(from[0]-rect.x,from[1]-rect.y,x,y);
    for(const p of g.querySelectorAll('path'))p.setAttribute('d',d);
    g.lastChild.setAttribute('cx',x);g.lastChild.setAttribute('cy',y);
  }
  let drag=null;
  function refresh(){
    ['red','black'].forEach((color,index)=>{
      const socket=host.querySelector('[data-probe-key="'+color+'"]');
      const terminal=host.querySelector('[data-contact~="'+color+'"]:not([hidden])');
      const target=drag?.index===index?drag.xy:terminal&&point(terminal);
      const plug=host.probeSockets?.[index];
      draw(index,socket&&point(socket),host.probeSockets?plug:target);
    });
    if(drag?.index===2)draw(2,point(drag.source),drag.xy);
    else draw(2);
  }
  const abort=new AbortController();
  host.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const source=e.target.closest('[data-probe-key],[data-operation^="lead-"]');
    if(!source)return;
    drag={source,index:source.dataset.probeKey==='red'?0:source.dataset.probeKey==='black'?1:2,
      origin:[e.clientX,e.clientY],xy:[e.clientX,e.clientY],id:e.pointerId};
    source.setPointerCapture(e.pointerId);
  },{signal:abort.signal});
  host.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    drag.xy=[e.clientX,e.clientY];
    if(Math.hypot(e.clientX-drag.origin[0],e.clientY-drag.origin[1])>7)drag.moved=true;
    if(drag.moved){host.leadPoint=drag;refresh();}
  },{signal:abort.signal});
  function stop(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {source,moved}=drag;drag=null;host.leadPoint=null;refresh();
    if(!moved||e.type!=='pointerup')return;
    // Keep an invalid drop inert, including the browser's subsequent click.
    const swallow=event=>{if(event.detail){event.preventDefault();event.stopImmediatePropagation();}};
    source.addEventListener('click',swallow,true);
    setTimeout(()=>source.removeEventListener('click',swallow,true),400);
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-port],[data-rail-port]');
    if(!host.contains(target))return;
    if(source.dataset.operation&&(
      host.dataset.heldTool!=='pliers'||target.dataset.occupied!=='false'||target.dataset.tight!=='false'
    ))return;
    const pin=target.dataset.port??target.dataset.railPort;const attr=target.dataset.port?'port':'rail-port';
    source.click();
    host.querySelector('[data-'+attr+'="'+CSS.escape(pin)+'"]')?.click();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(name,stop,{signal:abort.signal});
  return {refresh,cancel(){
    if(!drag)return false;
    const {source,id}=drag;drag=null;host.leadPoint=null;refresh();
    if(source.hasPointerCapture(id))source.releasePointerCapture(id);
    return true;
  },destroy(){abort.abort();svg.remove();}};
}
