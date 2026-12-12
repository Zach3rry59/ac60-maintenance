// Motion in the work plane, independent of the walking camera and the selected tool.
const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
const moves={KeyA:[-1,0],KeyQ:[-1,0],KeyD:[1,0],KeyW:[0,1],KeyZ:[0,1],KeyS:[0,-1]};
export function workMotion(surface,{initial,pan,orbit,scale,tap,enabled,center}){
  const fingers=new Map(),keys=new Set(),controller=new AbortController(),{signal}=controller;
  let down=null,sliding=false,last=0;
  function reset(){
    for(const id of fingers.keys())if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
    fingers.clear();keys.clear();down=null;
  }
  function frame(now){
    const dt=Math.max(0,Math.min(now-last,50))*.001;last=now;
    if(!enabled()||!keys.size)return;
    const axis=k=>Number(keys.has(k));
    let x=0,y=0;
    for(const k of keys){const [a,b]=moves[k]||[0,0];x+=a;y+=b;}
    const v=Math.min(surface.clientWidth,surface.clientHeight)*.75*dt;
    if(x||y)pan(x*v,y*v);
    const dx=axis('ArrowRight')-axis('ArrowLeft'),dy=axis('ArrowUp')-axis('ArrowDown');
    if(dx||dy)orbit(dx*dt,dy*dt);
  }
  function shortcut(code){
    if(code==='Home'||code==='KeyF'){center();return true;}
    if(!moves[code]&&!/^Arrow(Left|Right|Up|Down)$/.test(code))return false;
    keys.add(code);
    if(moves[code])pan(...moves[code].map(n=>n*12));
    else orbit(code==='ArrowLeft'?-.07:code==='ArrowRight'?.07:0,code==='ArrowUp'?.05:code==='ArrowDown'?-.05:0);
    return true;
  }
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
  window.addEventListener('blur',reset,{signal});
  const rect=()=>surface.getBoundingClientRect();
  function point(e){const r=rect();return [e.clientX-r.left,e.clientY-r.top];}
  surface.addEventListener('wheel',e=>{
    if(e.ctrlKey||!enabled()||fingers.size)return;
    e.preventDefault();
    scale(Math.exp(-clamp(e.deltaY*(e.deltaMode?24:1),120)*.00145),...point(e));
  },{passive:false,signal});
  surface.addEventListener('pointerdown',e=>{
    if(e.button>1||!enabled()||!initial(e.target)||fingers.size>=2)return;
    const p=point(e);fingers.set(e.pointerId,p);
    down=fingers.size===1&&e.button===0?p:null;
    sliding=e.button===1||e.shiftKey;
    surface.setPointerCapture(e.pointerId);e.preventDefault();
  },{signal});
  surface.addEventListener('pointermove',e=>{
    const old=fingers.get(e.pointerId);if(!old)return;
    const p=point(e),dx=p[0]-old[0],dy=p[1]-old[1];
    if(down&&Math.hypot(p[0]-down[0],p[1]-down[1])<4)return;
    down=null;
    if(fingers.size===2){
      const other=[...fingers.values()].find(v=>v!==old);
      const distance=v=>Math.hypot(other[0]-v[0],other[1]-v[1]);
      if(distance(old)>12)scale(distance(p)/distance(old),(other[0]+p[0])/2,(other[1]+p[1])/2);
      pan(-dx/2,dy/2);
    }else if(sliding||e.shiftKey||e.pointerType==='touch'||surface.dataset.zoomed==='true')pan(-dx,dy);
    else orbit(-dx*.006,dy*.005);
    fingers.set(e.pointerId,p);
  },{signal});
  surface.addEventListener('pointerup',e=>{
    if(!fingers.delete(e.pointerId))return;
    if(down&&enabled())tap(...point(e));down=null;
  },{signal});
  surface.addEventListener('pointercancel',reset,{signal});
  surface.addEventListener('lostpointercapture',e=>{if(fingers.has(e.pointerId))reset();},{signal});
  return {frame,shortcut,reset,cancel(){if(!fingers.size)return false;reset();return true;},destroy(){reset();controller.abort();}};
}
