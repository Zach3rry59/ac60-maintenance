// Flat cut edges, bevelled highlights and local decals read even at reduced resolution.
export const ink='172128',iron='344147',rust='814734',brass='cc9647',lamp='ffe19a',wood='96643d';
export function randomSequence(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function streetKit(g){
  const {group,face,box,cyl}=g,rng=randomSequence(467);
  const pick=a=>a[Math.floor(rng()*a.length)];
  const flat=(x,y,z,poly,c,side=1)=>face(poly.map(([u,v])=>[x+side*u,y+v,z]),c,null,0);
  const patch=(x,y,z,poly,c,s=0)=>face(poly.map(([u,v])=>[x+u,y,z-v]),c,null,s);
  function stripe(x,y,z,w,h,angle,c,side=1){
    const a=Math.cos(angle),b=Math.sin(angle);
    flat(x,y,z,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[(i*a*w-j*b*h)/2,(i*b*w+j*a*h)/2]),c,side);
  }
  function board(x,y,z,w,h,d,a,c){
    const p=(s,t)=>[x+s*w*.5*Math.cos(a)-t*h*.5*Math.sin(a),y+s*w*.5*Math.sin(a)+t*h*.5*Math.cos(a)];
    const rim=[p(-1,-1),p(1,-1),p(1,1),p(-1,1)];
    const front=rim.map(pt=>[...pt,z+d/2]),back=rim.map(pt=>[...pt,z-d/2]);
    for(let i=0;i<4;i++){const j=(i+1)%4;face([back[i],back[j],front[j],front[i]],i===2?c:'473733');}
    face(front,c);face(back.reverse(),c);
  }
  function blot(x,y,z,w,h,c,n=8){
    const rim=Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n,k=.57+rng()*.43;
      return [w*Math.cos(a)*k,h*Math.sin(a)*k];
    });
    patch(x,y,z,rim,c);
  }
  const line=(a,b,c=ink,r=.015)=>cyl(a,b,r,c,5,.06);
  function cord(a,b,drop,r=.015,c=ink,n=10){
    let last=a;
    for(let i=1;i<=n;i++){
      const t=i/n,q=a.map((v,j)=>v+(b[j]-v)*t-(j===1?4*t*(1-t)*drop:0));
      line(last,q,c,r);last=q;
    }
  }
  // The head of each rust stain follows a joint or an exposed screw.
  function drip(x,y,z,len,c=rust,side=1){
    const w=.009+rng()*.022;
    flat(x,y,z,[[-w,0],[w,-len],[w*1.25,0],[.01,.016]],c,side);
    flat(x+w*2.6,y,z,[[-w*.8,0],[0,-len*.44],[w*.7,0]],c,side);
  }
  function chips(x,y,z,w,h,n,colors,side=1){
    for(let i=0;i<n;i++){
      const k=.024+.145*rng()**2;
      flat(x+(rng()-.5)*w,y+(rng()-.5)*h,z,[[-k,-.25*k],[.4*k,-.8*k],[k,.35*k],[-.65*k,.63*k]],pick(colors),side);
    }
  }
  function pane(x,y,z,w,h,light=false){
    box(x,y,z,w,h,.091,ink);
    box(x,y,z+.05,w-.09,h-.09,.02,light?'eda461':'4d5e63');
    flat(x,y,z+.061,[[-.4*w,-.4*h],[.35*w,-.45*h],[.45*w,.3*h]],light?'ffdf91':'677679');
    box(x,y,z+.084,.052,h,.05,iron);box(x,y+h*.12,z+.084,w,.058,.05,iron);
    box(x,y-h*.5,z+.073,w+.12,.092,.18,'827769');
    for(let i=0;i<4;i++)drip(x+(rng()-.5)*w,y-h*.5,z+.012,.1+.36*rng(),'573b33');
  }
  function ring(x,y,z,r,c,t=.025,n=14){
    let p=[x+r,y,z];
    for(let i=1;i<=n;i++){
      const a=i*Math.PI*2/n,q=[x+r*Math.cos(a),y+r*Math.sin(a),z];
      line(p,q,c,t);p=q;
    }
  }
  return {...g,group,rng,pick,flat,patch,stripe,board,blot,line,cord,drip,chips,pane,ring};
}

// Original painted shop lettering, sized against each physical sign.
export function placard(text,p,width,height,bg,fg,options={}){
  const {angle=0,wear=1,font='900',sub='',illustrate,...rest}=options;
  return {p,width,height,bg:'#'+bg,...rest,paint(ctx,w,h){
    const rand=randomSequence(text.length*775+p[0]*12);
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);
    function write(str,dy,size,color,weight){
      ctx.font=weight+' '+size+'px Arial, sans-serif';
      ctx.fillStyle='#'+color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(str,0,dy,w*.925);
    }
    write(text,sub?-h*.12:h*.04,h*(sub?.62:.81),fg,font);
    if(sub)write(sub,.30*h,.235*h,fg,'700');
    ctx.restore();illustrate?.(ctx,w,h);
    for(let i=0;i<wear*95;i++){
      const x=rand()*w,y=rand()**3*h*(rand()<.5?1:-1),k=rand()*8;
      ctx.fillStyle=rand()<.47?'#23171270':'#f9d09155';
      ctx.fillRect(x,y<0?h+y:y,k,rand()*3);
    }
    for(let i=0;i<wear*16;i++){
      const x=rand()*w;
      ctx.fillStyle='#23181355';ctx.fillRect(x,0,1.3,rand()*h*.53);ctx.fillRect(x-2,0,6,2.4);
    }
  }};
}
