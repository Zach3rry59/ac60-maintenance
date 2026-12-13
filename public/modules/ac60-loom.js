import {device,links,terminalPosition} from './ac60-hardware.js';
import {leads} from './ac60-q2.js';
import {kmLeads} from './ac60-contactors.js';

// Routing is a visual reconstruction. Links, conductor numbers and both ends
// come from the folios. Mutable ferrules stay attached to their own wire.
const movable={Q2:leads,...kmLeads};
const mid=(a,b)=>(a+b)*.5;
export function channels(layout){
  const axes=layout.rows.map(row=>layout.positions.get(row[0])[1]);
  return [axes[0]+.59,...axes.slice(1).map((y,i)=>mid(y,axes[i])),axes.at(-1)-.932];
}
export function harness(layout){
  const {positions,width}=layout,ports=new Map(),ways=channels(layout);
  for(const [id,[x,y]] of positions){
    const d=device(id);
    for(const [i,pin] of d.pins.entries()){
      const [dx,dy,dz]=terminalPosition(i,d.pins.length);
      const dir=dy>=0?1:-1,ref=id+':'+pin.name;
      const lane=ways.filter(v=>(v-y)*dir>0).sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];
      const info={id,ref,tip:[x+dx,y+dy,dz],lane,dir,attached:movable[id]?.find(v=>v.pin===pin.name)};
      ports.set(ref,info);
      if(/^[IQ]0\./.test(pin.name))ports.set(pin.name,info);
    }
  }
  const harness=[],used=new Set();
  for(const link of links){
    if(link.page>14)continue;
    const find=key=>ports.get(key)||ports.get(key.replace(/:(?:amont|aval)$/,''));
    const a=find(link.a),b=find(link.b);
    if(!a&&!b||!link.wire||a&&a===b)continue;
    const code=[link.a,link.b].sort().join('/')+'/'+link.wire;
    if(used.has(code))continue;
    used.add(code);
    const n=Number.parseInt(link.wire)||0;
    const insulation=n===112?'4d83ba':n===111?'b94735':n<300?['333e49','554035','677984'][n%3]:n<600?'c85a31':'3966a3';
    const offset=((n%9)-4)*.019;
    const junction=end=>end?[end.tip[0],end.lane+offset,.045+(n%4)*.019]:null;
    const trunk=(a||b).tip[0]<0?-width/2+.102:width/2-.102;
    const u=junction(a),v=junction(b);
    const route=[u||[trunk,v[1],v[2]]];
    if(a&&b&&a.lane!==b.lane)route.push([trunk,u[1],u[2]],[trunk,v[1],v[2]]);
    route.push(v||[trunk,u[1],u[2]]);
    harness.push({a,b,wire:link.wire,insulation,route,from:link.a,to:link.b,page:link.page});
  }
  return harness;
}
export function tails(layout,item,lead){
  const [x,y]=layout.positions.get(item.id);
  const i=item.pins.findIndex(p=>p.name===lead.pin);
  const [dx,dy]=terminalPosition(i,item.pins.length);
  const lane=channels(layout).filter(v=>(v-y)*dy>0).sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];
  const n=Number.parseInt(lead.id)||0;
  return [x+dx,lane+((n%9)-4)*.019,.045+(n%4)*.019];
}
export function buildLoom(g,layout,detailed=true,include=()=>true){
  const {width,positions}=layout,ways=channels(layout);
  const run=(p,q,r,color)=>{
    if(Math.hypot(...p.map((v,i)=>v-q[i]))<.001)return;
    g.cyl(p,q,r,color,5);
  };
  const joined=new Set();
  for(const runSpec of harness(layout)){
    if(!include(runSpec))continue;
    const {a,b,wire,insulation,route}=runSpec;
    const radius=Number(wire)<300?.012:.009;
    for(const [pin,end] of [[a,route[0]],[b,route.at(-1)]]){
      if(!pin||joined.has(pin.ref))continue;
      joined.add(pin.ref);
      if(detailed&&pin.attached)continue;
      const [x,y,z]=pin.tip;
      const s=pin.dir,adapter=[x,y+s*.085,z+.01];
      run([x,y+s*.02,z],adapter,radius*1.35,'d3c7a0');
      run(adapter,[x+.029,y+s*.14,z-.008],radius,insulation);
      run([x+.029,y+s*.14,z-.008],end,radius,insulation);
    }
    for(let i=1;i<route.length;i++)run(route[i-1],route[i],radius,insulation);
  }
  for(const row of layout.rows){
    const y=positions.get(row[0])[1];
    g.box(0,y,-.09,width-.36,.19,.076,'77878a');
    for(const d of [-1,1])g.box(0,y+d*.087,-.046,width-.32,.022,.063,'c1ceca');
    for(let x=-width/2+.27;x<width/2-.21;x+=.132)g.box(x,y,-.05,.075,.05,.009,'445257');
  }
  for(const side of [-1,1]){
    const x=side*(width/2-.107);
    g.box(x,mid(ways[0],ways.at(-1)),.127,.211,ways[0]-ways.at(-1)+.26,.072,'829291');
    g.box(x-.078,mid(ways[0],ways.at(-1)),.164,.012,ways[0]-ways.at(-1)+.26,.008,'afbfbd');
  }
  for(const y of ways){
    g.box(0,y,-.054,width-.31,.29,.042,'586869');
    for(const s of [-1,1]){
      g.box(0,y+s*.135,.031,width-.35,.015,.176,'95a7a5');
      for(let x=-width/2+.25;x<width/2-.15;x+=.094)
        g.box(x,y+s*.147,.134,.061,.041,.134,'acb9b6');
    }
  }
}
export function buildLid(g,layout,i){
  const y=channels(layout)[i],w=layout.width-.398;
  g.box(0,y,.19,w,.265,.074,'8f9e9d');
  g.box(0,y+.004,.23,w-.012,.216,.013,'b2bfbb');
  g.box(0,y+.094,.238,w-.018,.012,.008,'d7dcd5');
  g.box(-w*.433,y,.24,.191,.076,.02,'576e73');
  g.box(-w*.433,y,.253,.107,.016,.009,'e1c277');
}
export function mountedLoom(g,layout,origin,scale,include){
  const local=p=>p.map((v,i)=>origin[i]+v*scale);
  const helper={
    box:(x,y,z,w,h,d,c)=>g.box(...local([x,y,z]),w*scale,h*scale,d*scale,c),
    cyl:(a,b,r,c,n)=>g.cyl(local(a),local(b),r*scale,c,n)
  };
  g.group('kitLoom');buildLoom(helper,layout,false,include);
  for(const [i] of channels(layout).entries()){
    g.group('kitLid'+i);buildLid(helper,layout,i);
  }
}
