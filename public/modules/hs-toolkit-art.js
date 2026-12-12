// Une empreinte par outil, calculée depuis les mêmes faces que la vue en main.
// Aucun deuxième contexte WebGL, même quand les douze logements sont visibles.
import {makeModel} from './ac60-machine.js';
import {testProbe,driverModel,pliersModel,lockModel,meterModel} from './ac60-tool-models.js';
import {cone,chain,tag,keyRing,label,dial,plugs} from './hs-toolkit-models.js';
const pictures=new Map();
function project(key){
  const canvas=document.createElement('canvas'),faces=[];
  canvas.width=300;canvas.height=200;
  const ctx=canvas.getContext('2d');
  function add(build,x=0,y=0,a=.0,k=1){
    const c=Math.cos(a)*k,s=Math.sin(a)*k;
    const {parts}=makeModel(g=>{g.group('tool');build(g);});
    for(const {points,n,col} of parts[0].faces){
      if(n[2]<-.17)continue;
      const coords=points.map(([u,v,z])=>[x+c*u-s*v+.09*z,y+s*u+c*v+.13*z,k*z]);
      const light=.8+.24*n[2]+.18*n[1]-.12*n[0];
      const rgb=col.map(v=>Math.max(0,Math.min(255,Math.round(v*light*255))));
      faces.push({coords,depth:coords.reduce((sum,p)=>sum+p[2],0)/coords.length,fill:'rgb('+rgb.join(',')+')'});
    }
  }
  switch(key){
    case 'tester':
      add(g=>testProbe(g,false),-.068,0,.2);
      add(g=>testProbe(g,true),.068,0,-.20);
      add(g=>{
        let p;
        for(let i=0;i<=16;i++){
          const a=Math.PI*i/16,next=[.048*Math.cos(a),-.102-.038*Math.sin(a),0];
          if(p)g.rod(p,next,.005,'799199');
          p=next;
        }
      });
      break;
    case 'meter':
      add(g=>{meterModel(g);plugs(g);},0,0,-.24);
      add(dial,-.0031,-.0126,.93);
      add(g=>testProbe(g,false,true),-.073,.02,-.24,.67);
      add(g=>testProbe(g,false),.066,-.013,-.24,.67);
      break;
    case 'power':case 'air':add(g=>{lockModel(g,0,.062,-.002,.96);label(g,key==='air');},0,0,key==='air'?-.32:.32);break;
    case 'driver':add(driverModel,0,0,-.81);break;
    case 'pliers':add(pliersModel,0,0,-.64);break;
    case 'keys':
      add(g=>{
        keyRing(g);
        g.cyl([0,.034,-.006],[0,.034,.006],.027,'b98537',18);
        g.cyl([0,.034,.006],[0,.034,.008],.018,'e9be64',16);
        g.box(0,.086,0,.019,.077,.009,'f2cd7a');
        for(const i of [0,1,3])g.box(.012,.112-i*.009,0,.009,.006,.009,'c39951');
      },0,0,2.38);
      break;
    case 'chain':add(chain,0,0,-.86);break;
    case 'tag':case 'notice':add(g=>tag(g,key==='notice'),0,0,key==='notice'?-.1:-.42);break;
    default:add(cone,0,0,key==='left'?.16:-.16);
  }
  const points=faces.flatMap(f=>f.coords);
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
  const l=Math.min(...x),r=Math.max(...x),b=Math.min(...y),t=Math.max(...y);
  const k=Math.min(275/(r-l),186/(t-b));
  ctx.lineWidth=.86;ctx.lineJoin='round';
  for(const {coords,fill} of faces.sort((a,b)=>a.depth-b.depth)){
    ctx.beginPath();
    for(const [x,y] of coords)ctx.lineTo(150+k*(x-(l+r)/2),100-k*(y-(t+b)/2));
    ctx.closePath();ctx.fillStyle=ctx.strokeStyle=fill;ctx.fill();ctx.stroke();
  }
  return canvas;
}
export function illustration(key){
  if(!pictures.has(key))pictures.set(key,project(key));
  const source=pictures.get(key),canvas=source.cloneNode();
  canvas.setAttribute('aria-hidden','true');
  canvas.getContext('2d').drawImage(source,0,0);
  return canvas;
}
