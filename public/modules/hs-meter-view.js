import {createFpsRenderer,fpsProjection} from './ac60-fps-renderer.js';
import {makeModel,canvasPainter} from './ac60-machine.js';
import {meterModel} from './ac60-tool-models.js';
import {device,hardwareShape} from './ac60-hardware.js';
import {buildHands,firstPerson} from './ac60-hands.js';
import {heldTool} from './hs-toolkit.js';

function closeUp(g,item,pins){
  // The same housing, screws and terminal centres as the mounted cabinet.
  const {group,box,cyl}=g;
  group('backplate');
  box(0,0,-.31,20,10,.12,'577273');
  for(const d of [-1,1]){
    box(0,d*.102,-.204,12,.044,.075,'b4bfba');
    box(0,d*1.04,-.11,12,.237,.2,'849b99');
    for(let i=-38;i<=38;i++)box(.113*i,d*.963,.006,.052,.09,.045,'344948');
  }
  if(item){
    group('component');hardwareShape(g,item,0,0,0);
    group('leads');
    if(item.id!=='X2')for(const pin of pins){
      const [x,y]=pin.p,d=Math.sign(y);
      if(Math.abs(y)<.2)continue;
      cyl([x,y,.04],[x,d*.963,.04],.012,pin.node.includes('DC')?'3a6785':'24363a',9);
      cyl([x,y*1.48,.04],[x,y*1.68,.04],.017,'eee7cd',12);
      cyl([x,y*1.26,.04],[x,y*1.44,.04],.017,'226c75',12);
    }
  }
  buildHands(g);
}

// Project the actual yellow case once, then align the live LCD, dial and
// sockets with it. This small, static asset needs no extra WebGL context.
export function paintMeter(canvas){
  const {parts}=makeModel(g=>{g.group('meter');meterModel(g);});
  const paint=canvasPainter(canvas,parts);
  canvas.width=432;canvas.height=740;
  paint({forward:[0,0,1],project:([x,y,z])=>[216+x*4000,370-y*4000,z]},1);
}

export function inspectMeter(root,{s,component,pins,targets,inspect=false}){
  const item=device(component),canvas=root.querySelector('canvas');
  const hands=firstPerson(root,{kit:{},at:()=>heldTool(s.safety)});
  const renderer=createFpsRenderer(canvas,{
    quality:()=>'high',assembly:g=>closeUp(g,item,pins),populate:parts=>hands.register(parts),
    animate(parts,f,pose,state,cam){
      for(const pin of pins){
        const el=targets.get(pin.ref),p=cam.project(pin.p);
        el.style.left=p.x+'px';el.style.top=p.y+'px';
        el.hidden=!p.visible||p.x<14||p.x>cam.w-14;
      }
      if(!inspect)hands.draw(cam,f,pose,true,false);
    }
  });
  const wide=component==='X2';
  let x=0,limit=0;
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const lens=fpsProjection({x:0,y:0,z:0,pitch:0,yaw:0},w,h);
    const width=wide?Math.min(6.34,w*.233/42):1.06;
    const height=wide?1.89:1.04;
    const distance=Math.max(lens.fx*width,lens.fy*height)/2;
    limit=wide?Math.max(0,3.18-distance/lens.fx):0;
    x=Math.min(limit,Math.max(-limit,x));
    renderer.draw({x,y:wide?.06:0,z:.213+distance,yaw:0,pitch:0},{},{idle:true});
  }
  return {draw,signal:hands.signal,destroy:renderer.destroy,
    scroll(direction){x=Math.min(limit,Math.max(-limit,x+direction*1.25));}};
}
