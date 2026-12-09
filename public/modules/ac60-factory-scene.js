import {machineName,coffeeAt} from './ac60-factory.js';
import {createFpsRenderer} from './ac60-fps-renderer.js';
import {buildFpsJo,animateFpsJo} from './ac60-fps-jo.js';

const shirts=['#306d87','#944e36','#427c61','#755ba0','#94593b','#2d7778','#995c71','#40669a','#74773d','#765a44'];
const project=(x,y,z)=>[x+.48*z,y-.30*z];
function block(x,y,z,w,h,d,front,top,side){
  const pt=(a,b,c)=>project(a,b,c).join(',');
  return '<polygon fill="'+front+'" points="'+[pt(x,y,z),pt(x+w,y,z),pt(x+w,y-h,z),pt(x,y-h,z)].join(' ')+'"/><polygon fill="'+side+'" points="'+[pt(x+w,y,z),pt(x+w,y,z+d),pt(x+w,y-h,z+d),pt(x+w,y-h,z)].join(' ')+'"/><polygon fill="'+top+'" points="'+[pt(x,y-h,z),pt(x+w,y-h,z),pt(x+w,y-h,z+d),pt(x,y-h,z+d)].join(' ')+'"/>';
}
const palette=(x,y)=>block(x,y,0,40,5,21,'#b67c44','#e9b97a','#906535');
function stationArt(m,x,y){
  let art=block(0,0,0,127,7,38,'#485c63','#92a3a2','#30464c');
  for(let i=0;i<11;i++)art+=block(3+11*i,-7,0,3,2,37,'#b5c3c0','#e4e6d9','#768a89');
  for(const a of [5,71])art+=block(a,-7,21,4,58,4,'#596f70','#c2d2c8','#314a4e');
  for(let j=0;j<3;j++)art+=palette(14,-12-6*j);
  art+='<g data-lift="'+m.id+'">'+palette(17,-6)+'</g>';
  for(const a of [1,68])art+=block(a,-5,0,5,56,4,'#7b9595','#c6d6c9','#415a61');
  art+=block(1,-60,0,72,5,25,'#788f91','#c2d2ca','#526d70');
  for(let i=0;i<8;i++)art+='<path d="M'+(7+i*8)+' -56v43" stroke="#af9659" stroke-width="1"/>';
  for(let i=0;i<5;i++)art+='<path d="M6 '+(-53+i*8)+'h60" stroke="#af9659" stroke-width="1"/>';
  for(const a of [5,71,121])art+=block(a,10,0,3,11,4,'#596f70','#c2d2c8','#314a4e');
  art+=block(-22,-1,0,18,37,11,'#d0d5c8','#eef2e5','#8c9f96')+'<rect x="-20" y="-32" width="13" height="10" rx="1" fill="#334e56"/>';
  art+='<circle data-lamp="'+m.id+'" cx="-13" cy="-19" r="3" fill="#6fe0af"/>';
  return '<g data-machine="'+m.id+'" tabindex="0" role="button" aria-label="Ouvrir '+machineName(m.id)+'" transform="translate('+x+' '+y+')"><rect x="-29" y="-78" width="180" height="119" rx="8" fill="transparent"/>'+art+'<rect x="3" y="12" width="104" height="24" rx="5" fill="#203638"/><text x="55" y="29" text-anchor="middle" fill="white">'+machineName(m.id)+'</text></g>';
}
function worker(m){return '<g data-operator="'+m.id+'" pointer-events="none"><ellipse rx="8" ry="3" fill="#39464455"/><path d="M-3 -8l-1 7m6-7 2 7" stroke="#223941" stroke-width="4"/><path d="M-5 -18v11H5v-11z" fill="'+shirts[m.id-1]+'"/><circle cy="-23" r="4.3" fill="#d79b71"/><path d="M-5 -24q0-9 10 0z" fill="#ffd166"/><text x="10" y="-7" class="uf-nametag">'+m.operator+'</text></g>';}
export function hall(host,factory){
  const machines=factory.machines,cols=Math.min(host.clientWidth<540?2:3,machines.length),rows=Math.ceil(machines.length/cols);
  const w=Math.max(360,cols*207+84),h=rows*135+118;
  const slot=i=>({x:57+(i%cols)*207,y:104+Math.floor(i/cols)*135});
  const cafe={x:w-116,y:h-29};
  host.innerHTML='<svg class="uf-floor" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMin meet" aria-label="Plan de l’usine"><defs><pattern id="uf-grid" width="30" height="24" patternUnits="userSpaceOnUse"><path d="M30 0H0V24" fill="none" stroke="#8ca09d" opacity=".3"/></pattern></defs><rect width="100%" height="100%" fill="#bbc7bf"/><rect width="100%" height="100%" fill="url(#uf-grid)"/><path d="M18 '+(h-50)+'H'+(w-20)+'" stroke="#fff4b1" stroke-width="4" stroke-dasharray="14 8"/>'+machines.map((m,i)=>{const p=slot(i);return stationArt(m,p.x,p.y);}).join('')+'<g transform="translate('+cafe.x+' '+cafe.y+')">'+block(12,0,0,42,45,17,'#374c50','#6c8082','#263a3e')+'<rect x="20" y="-36" width="26" height="11" fill="#b9c693"/><rect x="26" y="-18" width="12" height="12" fill="#e1dfc8"/><text x="35" y="19" text-anchor="middle" class="uf-nametag">Café</text></g>'+machines.map(worker).join('')+'</svg>';
  return ()=>machines.forEach((m,i)=>{
    const p=slot(i),fraction=Math.min(1,Math.max(0,((m.order?.age||0)-coffeeAt)/6));
    const x=(p.x+119)*(1-fraction)+(cafe.x-15-(i%5)*24)*fraction;
    const y=(p.y+13)*(1-fraction)+(cafe.y-Math.floor(i/5)*17)*fraction;
    host.querySelector('[data-operator="'+m.id+'"]').setAttribute('transform','translate('+x+' '+y+')');
    host.querySelector('[data-lift="'+m.id+'"]').setAttribute('transform','translate(0 '+(-m.sim.state.height*39)+')');
    host.querySelector('[data-lamp="'+m.id+'"]').setAttribute('fill',m.order?'#e34236':'#19875b');
  });
}
export function machineView(canvas,m){
  const renderer=createFpsRenderer(canvas,{
    buildWorld(g){
      g.group('factoryFloor');g.box(0,-.08,0,18,.15,18,'aab8ad');
      g.group('factoryCoffee');g.box(3.55,.76,-1.2,.72,1.52,.62,'405459');g.box(3.55,1.2,-.875,.51,.22,.025,'bdc999');
      g.box(3.55,.78,-.874,.34,.33,.028,'273539');g.box(3.55,.68,-.84,.13,.14,.08,'e9e9d8');buildFpsJo(g,{teal:shirts[m.id-1].slice(1)});
    },
    animate(parts,frame){
      animateFpsJo(parts,{age:frame.t,shrug:m.order&&m.order.age>35?.8:0,turn:.24});
      const k=Math.max(0,Math.min(1,((m.order?.age||0)-coffeeAt)/6));
      for(const [name,part] of Object.entries(parts))if(name.startsWith('jo'))part.shift=[6.25*k,0,-2.16*k];
    }
  });
  return {draw(time){const asp=canvas.clientWidth/Math.max(1,canvas.clientHeight),d=Math.max(1,1.25/asp);renderer.draw({x:3.4*d,y:3*d,z:6.7*d,yaw:-.46,pitch:-.27},m.sim.state,{t:time});},destroy:()=>renderer.destroy()};
}
