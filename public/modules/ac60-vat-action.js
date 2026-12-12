// The primary mouse action belongs to the tester. E remains the reticle
// action, including when a terminal is under the held instrument.
export function vatPress(tool,event){
  if(tool!=='vat'&&tool!=='tester')return false;
  return event.pointerType==='mouse'&&event.button===0||
    event.code==='KeyF'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey;
}
