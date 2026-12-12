// Coordinates in metres, Y up. Yaw zero looks towards -Z.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const radius=.23, speed=2.35, pitchLimit=Math.PI*.47;
const physicalKeys={KeyW:'front',KeyA:'left',KeyS:'back',KeyD:'right'};
const letterKeys={z:'front',w:'front',q:'left',a:'left',s:'back',d:'right'};

export function fpsDirection(pose){
  const c=Math.cos(pose.pitch);
  return [Math.sin(pose.yaw)*c,Math.sin(pose.pitch),-Math.cos(pose.yaw)*c];
}

// First intersection with a solid along a ray. Includes parallel rays and
// the case where the eye is inside an object (for instance during a door swing).
function enterBox(origin,dir,box){
  let low=0,high=Infinity;
  for(let i=0;i<3;i++){
    const min=box[i*2],max=box[i*2+1];
    if(Math.abs(dir[i])<1e-8){
      if(origin[i]<min||origin[i]>max)return Infinity;
      continue;
    }
    const a=(min-origin[i])/dir[i],b=(max-origin[i])/dir[i];
    low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
    if(high<low)return Infinity;
  }
  return low;
}

export function behindSolid(from,target,distance,world){
  if(distance<.001)return false;
  const ray=target.p.map((p,i)=>(p-from[i])/distance);
  return world.solids.some(s=>{
    if(s.occludes===false)return false;
    const clearance=s.id===target.solid?target.r+.04:.045;
    return enterBox(from,ray,s.box)<distance-clearance;
  });
}

export function fpsAim(pose,world,camera=pose){
  const player=[pose.x,pose.y,pose.z],eye=[camera.x,camera.y,camera.z],dir=fpsDirection(camera);
  let chosen=null,best=Infinity;
  for(const t of world.targets){
    if(t.hidden)continue;
    const reach=Math.hypot(t.p[0]-pose.x,t.p[1]-pose.y,t.p[2]-pose.z);
    if(reach>t.range)continue;
    const dx=t.p[0]-camera.x,dy=t.p[1]-camera.y,dz=t.p[2]-camera.z;
    const distance=Math.hypot(dx,dy,dz);
    if(distance<.02)continue;
    const depth=dx*dir[0]+dy*dir[1]+dz*dir[2];
    if(depth<=0)continue;
    const missSquared=Math.max(0,distance*distance-depth*depth);
    if(missSquared>t.r*t.r)continue;
    // The reticle follows the camera. The learner still has to be able to
    // reach the same point: orbiting past a cabinet edge cannot bypass it.
    if(behindSolid(eye,t,distance,world)||(pose!==camera&&behindSolid(player,t,reach,world)))continue;
    // Nested targets (Q1 on the cabinet, a button on the HMI) should win
    // when sighted precisely. A broad cabinet remains selectable around them.
    const score=Math.sqrt(missSquared)/distance+t.r*.012+distance*.002;
    if(score<best){best=score;chosen=t;}
  }
  return chosen;
}

function freeAt(pose,x,z,world){
  const feet=pose.y-1.62,top=pose.y+.12;
  return !world.solids.some(s=>{
    const [x0,x1,y0,y1,z0,z1]=s.box;
    if(s.walkThrough||y1<=feet+.06||y0>=top)return false;
    const dx=x-clamp(x,x0,x1),dz=z-clamp(z,z0,z1);
    return dx*dx+dz*dz<radius*radius;
  });
}

// Small, axis-separated steps keep frame drops from passing through a wall
// and let the body slide along the machine when holding a diagonal.
export function walkFps(pose,dx,dz,world){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(.35*radius)));
  const [x0,x1,z0,z1]=world.bounds;
  for(let i=0;i<n;i++){
    const x=clamp(pose.x+dx/n,x0+radius,x1-radius);
    if(freeAt(pose,x,pose.z,world))pose.x=x;
    const z=clamp(pose.z+dz/n,z0+radius,z1-radius);
    if(freeAt(pose,pose.x,z,world))pose.z=z;
  }
}

/** Mount on the viewing surface; panels call suspend()/resume() to keep
 * their own mouse, keyboard and scroll. Caller owns the render loop. */
export function createFpsControls({surface,stick,stickKnob,world,allowPointerLock=true,captureOnClick=true,handleInteractKey=true,onLookMode=()=>{},getAimCamera,getTool,toolCount=4,canCycle=()=>true,getSensitivity=()=>1,onDirect=()=>false,onUse=()=>{},onRelease=()=>{},onPause=()=>{},onTool=()=>{},onAim=()=>{}}){
  const doc=surface.ownerDocument,win=doc.defaultView;
  const pose={...world.spawn},keys=new Map();
  const cleanup=[];
  let freeLook=false,mouseUse=false,lockTime=-Infinity;
  let active=false,heldLock=false,lockPending=false,disposed=false,lockGeneration=0;
  let drag=null,thumb=null,strafe=0,advance=0,vx=0,vz=0,wheelGate=0;
  let aimed=null,heldUse=null,tool=1;
  const listen=(target,type,fn,opts)=>{
    if(!target)return;
    target.addEventListener(type,fn,opts);
    cleanup.push(()=>target.removeEventListener(type,fn,opts));
  };
  const textEntry=()=>doc.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
  const capture=(el,id)=>{try{el.setPointerCapture(id);}catch{/* Pointer may have left or been cancelled. */}};
  const release=p=>{try{if(p?.el.hasPointerCapture(p.id))p.el.releasePointerCapture(p.id);}catch{/* No active pointer. */}};
  function reticle(){
    const next=active?fpsAim(pose,world,getAimCamera?.(pose)||pose):null;
    if(next!==aimed){aimed=next;onAim(next);}
    return next;
  }
  function interact(){
    if(heldUse)return heldUse;
    if(active&&onDirect()){heldUse={};return heldUse;}
    const target=reticle();
    if(active&&(target||!captureOnClick)){heldUse=target||{};onUse(target);}
    return target;
  }
  function releaseUse(){
    if(!heldUse)return;
    const target=heldUse;heldUse=null;onRelease(target);
  }
  function setTool(slot){
    if(!Number.isInteger(slot)||slot<1||slot>toolCount)return;
    tool=slot;onTool(slot);
  }
  function look(dx,dy,sensitivity){
    pose.yaw=(pose.yaw+dx*sensitivity*getSensitivity())%(Math.PI*2);
    pose.pitch=clamp(pose.pitch-dy*sensitivity*getSensitivity(),-pitchLimit,pitchLimit);
    reticle();
  }
  function resetThumb(){
    strafe=advance=0;
    if(stickKnob)stickKnob.style.transform='translate(0px,0px)';
  }
  function clearMotion(){
    keys.clear();vx=vz=0;
    const oldDrag=drag,oldThumb=thumb;drag=thumb=null;
    release(oldDrag);release(oldThumb);resetThumb();
  }
  function suspend(){
    active=false;lockGeneration++;lockPending=false;heldLock=false;
    mouseUse=false;freeLook=false;onLookMode('off');
    releaseUse();clearMotion();
    if(doc.pointerLockElement===surface)doc.exitPointerLock();
    reticle();
  }
  function pause(){if(active){suspend();onPause();}}
  function lock(){
    if(!allowPointerLock||!active||lockPending||doc.pointerLockElement===surface)return;
    if(win.matchMedia?.('(pointer:coarse)').matches)return;
    freeLook=true;onLookMode('free');
    const refused=()=>{if(!disposed&&active&&freeLook)onLookMode('fallback');};
    if(!surface.requestPointerLock){refused();return;}
    const token=++lockGeneration;
    lockPending=true;
    try{
      // Older browsers return void and signal completion via pointerlockchange.
      const promise=surface.requestPointerLock();
      promise?.catch(()=>{if(token===lockGeneration)refused();}).finally(()=>{if(token===lockGeneration)lockPending=false;});
    }catch{lockPending=false;refused();}
  }
  function resume({lock:shouldLock=true}={}){
    if(disposed)return;
    active=true;surface.focus?.({preventScroll:true});reticle();
    if(shouldLock)lock();
    if(!freeLook)onLookMode('cursor');
  }
  function restore(value){
    if(!value||!['x','z','yaw','pitch'].every(k=>Number.isFinite(value[k])))return false;
    const [x0,x1,z0,z1]=world.bounds;
    if(value.x<x0+radius||value.x>x1-radius||value.z<z0+radius||value.z>z1-radius||!freeAt(pose,value.x,value.z,world))return false;
    Object.assign(pose,{x:value.x,z:value.z,yaw:value.yaw%(2*Math.PI),pitch:clamp(value.pitch,-pitchLimit,pitchLimit)});
    clearMotion();reticle();return true;
  }
  listen(doc,'pointerlockchange',()=>{
    lockPending=false;
    if(doc.pointerLockElement===surface){
      if(!active||!freeLook){doc.exitPointerLock();return;}
      heldLock=true;lockTime=win.performance.now();drag=null;onLookMode('locked');
    }else if(heldLock){heldLock=false;pause();}
  });
  listen(doc,'pointerlockerror',()=>{lockPending=false;if(active&&freeLook)onLookMode('fallback');});
  listen(doc,'mousemove',e=>{
    if(!active||!freeLook)return;
    const locked=doc.pointerLockElement===surface;
    if(locked){
      // Some platforms emit a warp from the free pointer to the centre on
      // recapture. A right-button return must never rotate the player's head.
      if(!heldLock||(e.buttons&2))return;
      if(e.timeStamp-lockTime<120&&Math.hypot(e.movementX,e.movementY)>85)return;
    }else if(lockPending||e.target!==surface)return;
    look(e.movementX||0,e.movementY||0,.0024);
  });
  listen(win,'keydown',e=>{
    if(!active||textEntry()||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
    const key=e.key.toLowerCase(),move=physicalKeys[e.code]||letterKeys[key];
    if(e.code==='ShiftLeft'||e.code==='ShiftRight'){keys.set(e.code,'fast');return;}
    if(move){e.preventDefault();keys.set(e.code||key,move);return;}
    if(key==='escape'||handleInteractKey&&(key==='e'||e.code==='KeyE')||/^Digit[1-8]$/.test(e.code)||/^[1-8]$/.test(key)){
      e.preventDefault();if(e.repeat)return;
      if(key==='escape')pause();
      else if(key==='e'||e.code==='KeyE')interact();
      else setTool(Number(/^Digit/.test(e.code)?e.code.slice(-1):key));
    }
  });
  listen(win,'keyup',e=>{
    keys.delete(e.code||e.key.toLowerCase());
    if(handleInteractKey&&(e.code==='KeyE'||e.key.toLowerCase()==='e'))releaseUse();
  });
  listen(win,'blur',pause);
  listen(doc,'visibilitychange',()=>{if(doc.hidden)pause();});
  listen(surface,'wheel',e=>{
    if(!active||e.ctrlKey)return;
    e.preventDefault();
    if(!e.deltaY||e.timeStamp<wheelGate)return;
    wheelGate=e.timeStamp+145;
    const current=getTool?getTool():tool;
    for(let n=1;n<=toolCount;n++){
      const candidate=(current-1+n*Math.sign(e.deltaY)+toolCount)%toolCount+1;
      if(canCycle(candidate)){setTool(candidate);break;}
    }
  },{passive:false});
  function startThumb(e,el){
    if(thumb)return;
    const rect=stick?.getBoundingClientRect();
    const overPad=el===stick&&rect?.width;
    thumb={id:e.pointerId,el,x:overPad?rect.left+rect.width/2:e.clientX,y:overPad?rect.top+rect.height/2:e.clientY,
      size:Math.max(20,(rect?.width||96)*.35)};
    capture(el,e.pointerId);moveThumb(e);
  }
  function moveThumb(e){
    const dx=e.clientX-thumb.x,dy=e.clientY-thumb.y;
    const length=Math.hypot(dx,dy),n=Math.max(length,thumb.size);
    strafe=dx/n;advance=-dy/n;
    if(stickKnob)stickKnob.style.transform='translate('+(strafe*thumb.size)+'px,'+(-advance*thumb.size)+'px)';
  }
  if(surface.tabIndex<0)surface.tabIndex=-1;
  surface.style.touchAction='none';if(stick)stick.style.touchAction='none';
  listen(stick,'pointerdown',e=>{
    if(!active||e.button!==0)return;
    e.preventDefault();e.stopPropagation();startThumb(e,stick);
  });
  listen(surface,'pointerdown',e=>{
    if(!active||e.button!==0)return;
    e.preventDefault();
    if(e.pointerType==='touch'){
      const rect=surface.getBoundingClientRect();
      if(e.clientX<rect.left+rect.width*.46){startThumb(e,surface);return;}
    }else if(e.pointerType==='mouse'&&allowPointerLock){
      if(freeLook){mouseUse=true;interact();return;}
      if(captureOnClick){lock();return;}
      // In explicit cursor mode a left drag aims without capturing the pointer.
    }
    if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY,el:surface};capture(surface,e.pointerId);}

  });
  listen(win,'pointermove',e=>{
    if(!active)return;
    if(thumb?.id===e.pointerId){moveThumb(e);return;}
    if(drag?.id!==e.pointerId||doc.pointerLockElement===surface)return;
    look(e.clientX-drag.x,e.clientY-drag.y,e.pointerType==='touch'?.0045:.0034);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  function end(e){
    if(mouseUse&&e.pointerType==='mouse'&&e.type!=='lostpointercapture'&&e.button!==2){
      mouseUse=false;releaseUse();
    }
    if(thumb?.id===e.pointerId){thumb=null;resetThumb();}
    if(drag?.id===e.pointerId)drag=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(win,event,end);
  function update(dt){
    if(!active||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(.10,dt);
    let sx=strafe,sz=advance;const pressed=new Set(keys.values());
    sx+=Number(pressed.has('right'))-Number(pressed.has('left'));
    sz+=Number(pressed.has('front'))-Number(pressed.has('back'));
    const n=Math.max(1,Math.hypot(sx,sz)),c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    const pace=speed*(pressed.has('fast')?1.5:1);
    const tx=(sx*c+sz*s)*pace/n,tz=(sx*s-sz*c)*pace/n;
    const gain=1-Math.exp(-dt*17);
    vx+=(tx-vx)*gain;vz+=(tz-vz)*gain;
    if(Math.abs(vx)+Math.abs(vz)>.003)walkFps(pose,vx*dt,vz*dt,world);
    reticle();
  }
  return {pose,update,suspend,resume,setTool,interact,aim:reticle,release:releaseUse,restore,snapshot:()=>({...pose}),
    get looking(){return freeLook;},get active(){return active;},get locked(){return doc.pointerLockElement===surface;},
    destroy(){disposed=true;suspend();for(const remove of cleanup)remove();}
  };
}
