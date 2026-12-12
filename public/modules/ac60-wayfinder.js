const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export function wayfinder(host){
  const node=document.createElement('div');node.className='hs-pin';node.hidden=true;
  const text=document.createElement('span'),pointer=document.createElement('i');
  node.append(text,pointer);host.append(node);
  return {
    hide(){node.hidden=true;},
    point(p,label,up=0){
      if(!p){node.hidden=true;return;}
      node.hidden=false;
      const w=host.clientWidth,h=host.clientHeight;
      const left=p.depth<0?p.side<0:p.x<w*.5;
      const off=!p.visible||p.x<40||p.x>w-40;
      const x=off?(left?92:w-92):clamp(p.x,92,w-92);
      const y=off?h*.49:clamp(p.y-up,Math.min(152,h*.35),h*.74);
      node.style.left=x+'px';node.style.top=y+'px';
      const direction=off?left?'left':'right':'';
      if(node.dataset.arrow!==direction)node.dataset.arrow=direction;
      const name=label+(p.distance>2.1?'  ·  '+Math.round(p.distance)+' m':'');
      if(text.textContent!==name)text.textContent=name;
    }
  };
}
