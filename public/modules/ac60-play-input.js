// The element under the mouse can disappear on back. Handle only the press,
// and consume the browser menu separately on the persistent game root.
export function bindBack(root,active,back,signal){
  const handles=e=>active()&&!e.target.closest('input,textarea,[contenteditable=true]');
  root.addEventListener('pointerdown',e=>{
    if(e.button!==2||!handles(e))return;
    e.preventDefault();e.stopPropagation();back();
  },{signal,capture:true});
  // A second mouse button produces mousedown, without another pointerdown.
  root.addEventListener('mousedown',e=>{
    if(e.button!==2||!(e.buttons&1)||!handles(e))return;
    e.preventDefault();e.stopPropagation();back();
  },{signal,capture:true});
  root.addEventListener('contextmenu',e=>{if(handles(e))e.preventDefault();},{signal});
}

// Android can omit the synthetic click immediately following a captured
// rotation. Resolve short toolbar taps at touchend and cancel that click.
export function bindToolTaps(bar,threshold=12){
  let press=null;
  bar.addEventListener('touchstart',e=>{
    press=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  bar.addEventListener('touchmove',e=>{
    const point=e.touches[0];
    if(press&&(!point||Math.hypot(point.clientX-press.clientX,point.clientY-press.clientY)>threshold))press=null;
  },{passive:true});
  bar.addEventListener('touchcancel',()=>{press=null;});
  bar.addEventListener('touchend',e=>{
    const from=press,to=e.changedTouches[0];press=null;
    const button=e.target.closest('button');
    if(!from||!to||!button||from.identifier!==to.identifier||!e.cancelable)return;
    e.preventDefault();
    if(Math.hypot(to.clientX-from.clientX,to.clientY-from.clientY)<=threshold)button.click();
  },{passive:false});
}
