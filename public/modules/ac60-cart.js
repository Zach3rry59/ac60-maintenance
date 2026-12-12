import {lockModel,rounded,meterModel,driverModel,pliersModel,testProbe} from './ac60-tool-models.js';
import {homeCart} from './ac60-inventory.js';

const dark='233941',steel='bacac8',paint='c94b34';
const clamp=(v,n)=>Math.max(-n,Math.min(v,n));
const topSlot=i=>[(i-1.5)*.216,1.005,.014];
const traySlot=(i,n)=>[(i-(n-1)/2)*Math.min(.172,.82/n),.035,.058];
const drawerY=i=>.967-.206*i;
const tools=['meter','vat','driver','pliers'];
const type=o=>tools.includes(o.kind)||['book','lock','brick','restraint'].includes(o.kind)?o.kind:
  o.kind==='part'&&o.ref.includes('aM')?'fuse':o.kind==='part'?'device':'kit';
function contents(g,name){
  if(name==='lock'){
    lockModel(g,0,0,0,1.14,true);
  }else if(name==='fuse'){
    g.cyl([0,0,-.084],[0,0,.084],.027,'f5f0d7',14);
    for(const dir of [-1,1])g.cyl([0,0,dir*.061],[0,0,dir*.09],.029,steel,14);
  }else if(name==='restraint'){
    g.box(0,0,0,.108,.055,.29,'ffbc30');
    for(const z of [-.106,.106]){
      g.box(0,.044,z,.113,.035,.038,steel);
      for(const x of [-.046,.046])g.rod([x,.061,z],[x,.094,z],.007,dark);
      g.rod([-.046,.094,z],[.046,.094,z],.009,dark);
    }
  }else if(name==='book'){
    g.box(0,0,0,.137,.024,.193,'244e77');g.box(0,.014,0,.118,.004,.176,'f2eddb');
    for(let i=0;i<4;i++)g.box(0,.017,-.052+.014*i,.094,.002,.006,dark);
  }else if(name==='brick'){
    g.box(0,0,0,.094,.069,.184,'b35234');
    for(const z of [-.06,0,.06])g.box(0,.035,z,.057,.003,.026,'79321d');
  }else if(name==='device'){
    g.box(0,0,0,.116,.08,.165,dark);g.box(0,.045,0,.072,.013,.081,steel);
    for(const x of [-.04,0,.04])g.box(x,.042,.062,.015,.006,.015,'e5bc7e');
  }else{
    g.box(0,0,0,.122,.084,.184,'db9733');g.box(0,.043,0,.09,.007,.08,dark);
    g.box(0,.048,-.018,.07,.004,.03,steel);
  }
}
export function cartMesh(g){
  g.group('cart:body');
  rounded(g,0,.543,0,.955,.706,.548,.036,paint);g.box(0,.512,.272,.893,.667,.03,dark);
  g.box(0,.195,0,1.014,.078,.602,dark);
  for(const x of [-.398,.398])for(const z of [-.212,.212]){
    g.box(x,.139,z,.044,.08,.088,steel);
    g.cyl([x-.034,.083,z],[x+.034,.083,z],.081,'192933',16);
    g.cyl([x-.038,.083,z],[x+.038,.083,z],.045,steel,12);
    g.cyl([x-.046,.083,z],[x+.046,.083,z],.019,'667782',6);
    for(const d of [-1,1])g.box(x+d*.041,.12,z,.007,.102,.049,'81999d');
  }
  g.box(0,.91,0,1.05,.072,.645,dark);g.box(0,.952,0,.973,.024,.57,'526568');
  for(const d of [-1,1]){
    g.box(0,.957,d*.311,1.05,.038,.029,'1a2c31');
    g.box(d*.484,.55,.278,.047,.681,.09,'a73628');
    g.rod([.44,.853,d*.206],[.634,.853,d*.206],.022,steel);
  }
  g.rod([.634,.853,-.21],[.634,.853,.21],.032,'e5b448');
  for(let i=0;i<16;i++)g.cyl([.634,.853,-.187+i*.024],[.634,.853,-.18+i*.024],.033,dark,10);
  for(const d of [-1,1]){
    for(const y of [.23,.86])g.cyl([d*.478,y,.321],[d*.478,y,.327],.013,steel,6);
    for(let i=0;i<8;i++)g.box(d*.478,.712-i*.03,0,.005,.009,.32,'982c26');
    g.box(d*.496,.953,0,.025,.048,.61,'122127');
    g.box(d*.48,.6,.324,.008,.37,.003,'e47857');
  }
  for(let i=0;i<4;i++){
    const [x]=topSlot(i);
    rounded(g,x,.971,0,.206,.014,.47,.006,'293d47');
    for(let j=0;j<12;j++)g.box(x,.979,-.20+.036*j,.184,.004,.006,'435258');
  }
  for(const i of [1,2,3]){
    g.group('cart:tray'+i);const y=drawerY(i);
    g.box(0,y-.071,.016,.868,.033,.518,dark);
    g.box(0,y-.028,.021,.862,.055,.519,'40505a');
    for(const d of [-1,1]){
      g.box(d*.427,y+.003,.018,.009,.075,.518,'657984');
      g.box(d*.442,y-.009,.018,.009,.029,.527,'859499');
      g.cyl([d*.402,y-.04,.326],[d*.402,y-.04,.331],.009,steel,6);
    }
    if(i===1){
      for(const d of [-1,1]){
        g.box(d*.086,y+.004,.036,.142,.009,.25,'192835');
        g.box(d*.086,y+.01,.182,.128,.004,.013,'f2b854');
      }
    }
    for(const d of [-1,1])g.box(d*.439,y-.013,.012,.017,.127,.53,steel);
    g.box(0,y,.307,.884,.192,.041,paint);
    g.box(0,y+.045,.333,.856,.051,.035,dark);
    g.box(0,y+.054,.354,.836,.016,.016,steel);
    g.box(-.33,y-.031,.332,.158,.048,.016,'f3e7c6');
    for(let j=0;j<i;j++)g.box(-.392+j*.018,y-.03,.341,.012,.03,.004,dark);
    for(const a of [-1,1])g.box(-.305,y-.03+a*.007,.341,.074,.005,.004,dark);
    g.box(0,y+.024,.354,.72,.01,.004,i===1?'ffcb5b':'978587');
  }
  // A tool exists once on the top surface, wherever the player left it.
  for(const id of tools){
    g.group('cart:tool-'+id);
    if(id==='vat'){
      // Two probes laid side by side in the same recess, joined by the cord.
      const probe=(x,main)=>{
        const shift=([a,b,c])=>[a+x,b,c];
        testProbe({
          face:(points,...rest)=>g.face(points.map(shift),...rest),
          cyl:(a,b,...rest)=>g.cyl(shift(a),shift(b),...rest),
          box:(a,b,c,...rest)=>g.box(a+x,b,c,...rest)
        },main);
      };
      probe(-.043,false);probe(.043,true);
      for(const d of [-1,1])g.rod([d*.043,-.102,0],[d*.023,-.163,0],.004,dark);
      g.rod([-.023,-.163,0],[.023,-.163,0],.004,dark);
    }else ({meter:meterModel,driver:driverModel,pliers:pliersModel})[id](g);
  }
  for(const t of ['device','kit','lock','fuse','book','brick','restraint']){
    g.group('cart:tool-'+t);contents(g,t);
  }
}

// The long clearance in front of the drawers turns with the chassis.
// Keep the corner of the handle clear even half way through a tight turn.
function canRoll(x,z,yaw,world){
  const [left,right,rear,front]=world.bounds,c=Math.cos(yaw),s=Math.sin(yaw);
  const w=Math.hypot(.68*c,.99*s),d=Math.hypot(.68*s,.99*c);
  const handleX=x+.668*c,handleZ=z-.668*s;
  return x-.68>=left&&x+.68<=right&&z-.68>=rear&&z+.68<=front&&
    handleX-.245*Math.abs(s)>=left&&handleX+.245*Math.abs(s)<=right&&
    handleZ-.245*Math.abs(c)>=rear&&handleZ+.245*Math.abs(c)<=front&&
    world.solids.every(({box:b,cart})=>cart||x+w<b[0]||x-w>b[1]||z+d<b[4]||z-d>b[5]);
}

export function moveCart(cart,dx,dz,world){
  const clear=(x,z)=>canRoll(x,z,cart.yaw??0,world);
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.064));
  for(let i=0;i<steps;i++){
    if(clear(cart.x+dx/steps,cart.z))cart.x+=dx/steps;
    if(clear(cart.x,cart.z+dz/steps))cart.z+=dz/steps;
  }
}
export function mountCart(inventory,target,world){
  const {kit,at}=inventory,cart=kit.cart;
  cart.yaw??=0;
  let attached=false,open=[0,0,0,0],parts={},grip=null;
  const models=new Map();
  const point=([x,y,z])=>[cart.x+x*Math.cos(cart.yaw)+z*Math.sin(cart.yaw),y,cart.z-x*Math.sin(cart.yaw)+z*Math.cos(cart.yaw)];
  const picks=new Map();
  function mark(key,label,pos,r=.088){
    const t=target('cart/'+key,point(pos),label,null,r,2.38);t.cart=true;picks.set(key,t);return t;
  }
  mark('handle','Poignée · pousser ou tirer',[.63,.85,0],.17);
  for(let i=1;i<=3;i++)mark('drawer'+i,['','Cadenas','Protection','Rechanges'][i],[0,drawerY(i),.36],.099);
  for(let i=0;i<10;i++)mark('item'+i,'Emplacement',[0,0,0]);
  const solid={cart:true,occludes:false,box:[]};world.solids.push(solid);
  function footprint(){
    const c=Math.cos(cart.yaw),s=Math.sin(cart.yaw),a=Math.abs(s),b=Math.abs(c);
    const w=b*.525+a*.326,d=a*.525+b*.326;
    const hx=.668*c,hz=-.668*s,front=.365+Math.max(...open);
    solid.box=[
      cart.x+Math.min(-w,hx-a*.245,front*s-b*.445),
      cart.x+Math.max(w,hx+a*.245,front*s+b*.445),0,.97,
      cart.z+Math.min(-d,hz-b*.245,front*c-a*.445),
      cart.z+Math.max(d,hz+b*.245,front*c+a*.445)
    ];
    solid.walkThrough=attached;
  }
  footprint();
  function release(){attached=false;grip=null;footprint();}
  function use(t,p){
    if(t.key==='cart/handle'){
      if(attached){release();return 'Servante stationnée.';}
      grip={x:p.x,z:p.z,yaw:p.yaw};attached=true;cart.drawer=0;footprint();
      return globalThis.matchMedia?.('(pointer:coarse)').matches?'Tourne et avance · reprends la poignée pour stationner.':'Tourne avec la souris · ZQSD pour rouler · Clic droit pour stationner.';
    }
    const drawer=Number(t.key.split('drawer')[1]);
    if(drawer){if(drawer===1)inventory.restockLocks();cart.drawer=cart.drawer===drawer?0:drawer;return cart.drawer?t.label:'Tiroir fermé.';}
    if(t.item){
      const o=inventory.object(t.item);
      if(inventory.transfer(t.item,'main'))return o.ref+' en main.';
    }else if(t.place&&at('main')&&inventory.transfer(at('main').id,t.place,t.trayIndex))
      return t.place.startsWith('tiroir/')?'Objet rangé dans le tiroir.':'Objet posé sur le plateau.';
    return 'Prends un objet avant de le poser.';
  }
  function follow(p){
    if(!attached)return;
    // The hand remains at the same horizontal offset from the player. FPS
    // yaw and the model's Y rotation have opposite signs. Sweep the entire
    // arc so a quick U-turn cannot pass through an obstacle between frames.
    const x=cart.x-grip.x,z=cart.z-grip.z,yaw=cart.yaw;
    const delta=p.yaw-grip.yaw,turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    const steps=Math.ceil(Math.abs(turn)*(Math.hypot(x,z)+.72)/.035);
    for(let i=1;i<=steps;i++){
      const angle=turn*i/steps,c=Math.cos(angle),s=Math.sin(angle);
      const nx=grip.x+x*c-z*s,nz=grip.z+x*s+z*c;
      if(!canRoll(nx,nz,yaw-angle,world)){
        p.yaw=grip.yaw+turn*(i-1)/steps;
        break;
      }
      cart.x=nx;cart.z=nz;cart.yaw=yaw-angle;
    }
    const beforeX=cart.x,beforeZ=cart.z;
    moveCart(cart,p.x-grip.x,p.z-grip.z,world);
    p.x=grip.x+(cart.x-beforeX);p.z=grip.z+(cart.z-beforeZ);
    grip.x=p.x;grip.z=p.z;grip.yaw=p.yaw;
    footprint();
  }
  function update(dt){
    for(let i=1;i<=3;i++)open[i]+=clamp((cart.drawer===i?.422:0)-open[i],dt*1.35);
    footprint();
    const contents=kit.items.filter(o=>o.place==='tiroir/'+cart.drawer);
    const used=new Set(contents.map(o=>o.trayIndex));
    for(const o of contents)if(!Number.isInteger(o.trayIndex)){
      o.trayIndex=[0,1,2,3,4,5].find(i=>!used.has(i));used.add(o.trayIndex);
    }
    for(const [key,t] of picks){
      const i=Number(key.slice(4));t.disabled=attached&&key!=='handle'||key.startsWith('drawer')&&cart.drawer!==0&&key!=='drawer'+cart.drawer;
      if(key==='handle')t.p=point([.634,.853,0]);
      else if(key.startsWith('drawer')){
        const j=Number(key.slice(-1));t.p=point([0,drawerY(j),.365+open[j]]);
      }else{
        const top=i<4,o=top?at('plateau/'+i):contents.find(o=>o.trayIndex===i-4);
        t.item=o?.id;t.place=top?'plateau/'+i:'tiroir/'+cart.drawer;t.trayIndex=top?undefined:i-4;
        t.disabled||=!o&&!at('main')||!top&&open[cart.drawer]<.397;
        t.label=o?.ref||(top?'Poser ici':'Ranger dans le tiroir');
        const [x,h,z]=traySlot(i-4,6);
        t.p=point(top?topSlot(i):[x,h+drawerY(cart.drawer),z+open[cart.drawer]]);
      }
    }
  }
  function animate(){
    const c=Math.cos(cart.yaw),s=Math.sin(cart.yaw);
    for(const [name,part] of Object.entries(parts)){
      const i=Number(name.slice(-1)),tray=name.startsWith('tray');
      if(name.startsWith('tool-'))continue;
      part.matrix=[c,0,-s,0,0,1,0,0,s,0,c,0,cart.x,0,cart.z,1];part.shift=tray?[open[i]*s,0,open[i]*c]:[0,0,0];
    }
    // One instance per serial number. World drops use the same mesh as a drawer
    // or tray, even when the cart and the player are in different rooms.
    for(const [id,p] of models)p.visible=false;
    function show(id,pos,yaw=0){
      const part=models.get(id);
      if(!part)return;
      const a=Math.cos(yaw),b=Math.sin(yaw);
      part.visible=true;
      part.matrix=part.flat?[a,0,-b,0,-b,0,-a,0,0,1,0,0,...pos,1]:[a,0,-b,0,0,1,0,0,b,0,a,0,...pos,1];
    }
    for(const t of picks.values())if(t.item)show(t.item,t.p,cart.yaw);
    for(const t of world.cargo||[])if(t.item)show(t.item,t.drawAt||t.p,t.angle);
  }
  function approach(narrow=false){
    const [x,,z]=point([0,0,narrow?1.98:1.55]);
    return {end:[x,z],look:point([narrow?.135:0,.66,0])};
  }
  function pickup(key){
    if(key==='cart-vat')return [...picks.values()].find(t=>t.item==='vat');
    const lock=[...picks.values()].find(t=>{
      if(!t.item)return false;
      const item=inventory.object(t.item);
      return item?.kind==='lock'&&!inventory.carried(item);
    });
    if(lock)return lock;
    return picks.get('drawer'+(cart.drawer||1));
  }
  return {update,animate,follow,release,approach,use,pickup,get attached(){return attached;},
    populate(fixed){
      parts=Object.fromEntries(fixed.filter(p=>p.name.startsWith('cart:')).map(p=>[p.name.slice(5),p]));
      for(const [name,p] of Object.entries(parts))if(name.startsWith('tool-'))p.visible=false;
      for(const o of kit.items)if(o.kind!=='key'){
        const p={...parts['tool-'+type(o)],name:'cargo:'+o.id,flat:tools.includes(o.kind)};
        models.set(o.id,p);fixed.push(p);
      }
    },
    rescue(p){release();Object.assign(cart,homeCart,{drawer:0});if(Math.hypot(cart.x-p.x,cart.z-p.z)<1.2)cart.x=1.55;footprint();}};
}

// Preserve the marked aisles whenever possible. Route around a parked cart
// using the visible corners of obstacles enlarged by the player's clearance.
export function planWalk(p,path,world){
  const boxes=world.solids.map(({box:[a,b,,,c,d]})=>[a-.26,b+.26,c-.26,d+.26]);
  const [l,r,f,b]=world.bounds;
  const inside=([x,z])=>x>l+.23&&x<r-.23&&z>f+.23&&z<b-.23&&!boxes.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  function clear([x,z],[u,v]){
    return boxes.every(([a,b,c,d])=>{
      let low=0,high=1;
      for(const [pos,delta,min,max] of [[x,u-x,a,b],[z,v-z,c,d]]){
        if(!delta){if(pos<=min||pos>=max)return true;continue;}
        const n=(min-pos)/delta,m=(max-pos)/delta;
        low=Math.max(low,Math.min(n,m));high=Math.min(high,Math.max(n,m));
      }
      return low>=high;
    });
  }
  const start=[p.x,p.z];
  if(path.every((a,i)=>clear(i?path[i-1]:start,a)))return path;
  const [x,z]=path.at(-1),end=[[x,z],[x+.83,z],[x-.83,z],[x,z+.62],[x,z-.62]].find(inside);
  if(!end)return path;
  const corners=boxes.flatMap(([a,b,c,d])=>[[a-.1,c-.1],[b+.1,c-.1],[a-.1,d+.1],[b+.1,d+.1]]).filter(inside);
  const nodes=[start,end,...corners],dist=nodes.map(()=>Infinity),prev=[],seen=new Set();
  dist[0]=0;
  while(seen.size<nodes.length){
    let i=-1;
    for(let n=0;n<nodes.length;n++)if(!seen.has(n)&&dist[n]<(i<0?Infinity:dist[i]))i=n;
    if(i===-1)break;
    if(i===1){
      const result=[];for(let j=i;j;j=prev[j])result.unshift(nodes[j]);
      return result;
    }
    seen.add(i);
    for(const [j,node] of nodes.entries()){
      if(seen.has(j)||!clear(nodes[i],node))continue;
      const via=dist[i]+Math.hypot(node[0]-nodes[i][0],node[1]-nodes[i][1]);
      if(via<dist[j]){dist[j]=via;prev[j]=i;}
    }
  }
  return path;
}
