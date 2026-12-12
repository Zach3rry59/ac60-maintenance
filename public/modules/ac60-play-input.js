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
