import {firstPerson} from './ac60-hands.js';
import {testProbe} from './ac60-tool-models.js';
import {heldTool} from './hs-toolkit.js';
import {cone,chain,tag,keyRing,label,dial,plugs} from './hs-toolkit-models.js';

// Le jeu libre fournit déjà les gants, les deux pointes, les instruments, le
// cadenas et les outils à main. Ces pièces s'ajoutent à la même passe WebGL.
export function buildKitHands(g){
  const part=id=>Object.assign(g.group('view:'+id),{viewModel:true,castsShadow:false,visible:false});
  part('marker');cone(g);
  part('chain');chain(g);
  part('warning');tag(g,true);
  part('tag');tag(g);
  part('keyRing');keyRing(g);
  part('airLabel');label(g,true);
  part('powerLabel');label(g,false);
  part('meterDial');dial(g);
  part('meterPlugs');plugs(g);
  part('meterRed');testProbe(g,false,true);
  part('meterBlack');testProbe(g,false);
  part('selfTest');
  g.cyl([0,.005,.028],[0,.005,.035],.009,'ea4124',16);
  g.cyl([0,.005,.035],[0,.005,.036],.004,'f3aa4d',16);
}
// Translation et rotation dans le repère du poignet, à l'échelle de la main.
function local(m,x,y,z=0,a=0,k=1){
  const c=Math.cos(a)*k,s=Math.sin(a)*k;
  return [m[0]*c+m[4]*s,m[1]*c+m[5]*s,0,0,m[4]*c-m[0]*s,m[5]*c-m[1]*s,0,0,0,0,m[10]*k,0,
    m[12]+x*m[0]+y*m[4],m[13]+x*m[1]+y*m[5],m[14]+z*m[10],1];
}
function lead(a,b){
  const [x,y,z]=b.map((v,k)=>v-a[k]),d=Math.hypot(x,y,z)||1;
  const r=Math.hypot(x,y)||1,ux=y/r,uy=-x/r;
  return [ux,uy,0,0,x,y,z,0,uy*z/d,-ux*z/d,(ux*y-uy*x)/d,0,...a,1];
}
export function kitHands(host,s,inv,{vatGesture,meterRange}={}){
  const hands=firstPerson(host,{kit:inv.kit,at:where=>(where==='main'&&heldTool(s.safety))||inv.at(where)});
  const parts={};
  function show(key,matrix){
    const p=parts[key];p.visible=true;p.matrix=matrix;
  }
  function probes({contact=0,light=false,press=0}){
    const ends=[];
    for(const side of [-1,1]){
      const key=side===1?'vat':'return',m=parts[key].matrix;
      if(contact>0){
        const scale=m[10],a=side*.86,c=scale*Math.cos(a),r=scale*Math.sin(a);
        // Les deux extrémités, à 193 mm des poignets, se rejoignent en un seul point.
        const target=[c,r,0,0,-r,c,0,0,0,0,scale,0,.193*r,.021-.193*c,m[14],1];
        const move=m.map((v,i)=>v+(target[i]-v)*contact);
        show(key,move);
        ends.push(local(move,0,-.104).slice(12,15));
      }
      // Prise sur le manche strié. Le pouce remonte seulement pendant l'appui.
      show('glove'+side+'1',local(parts[key].matrix,0,side===1?-.046+.022*press:-.036));
    }
    const vat=parts.vat.matrix;
    show('selfTest',local(vat,0,0,-.006*press));
    if(light){show('signal',vat);parts.signal.glow=.9;}
    if(!contact)return;
    const [a,b]=ends;
    let last=a;
    for(let i=0;i<14;i++){
      const t=(i+1)/14,sag=Math.sin(t*Math.PI);
      const next=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])-.125*sag,a[2]-.06*sag];
      show('wire'+i,lead(last,next));last=next;
    }
  }
  function meter(cam){
    // Garder les deux pointes clipsées à droite du réticule en portrait.
    const k=cam.w<cam.h?Math.max(.63,Math.min(.78,cam.w/cam.h*1.56)):1;
    const m=local(parts.meter.matrix,-.058*k,.066*k,0,0,k);
    const angle=({VAC:1.17,VDC:.39,'Ω':-.39,CONT:-1.17})[meterRange?.(s)]??1.17;
    show('meter',m);
    show('meterDial',local(m,0,-.013,0,angle));
    show('meterPlugs',m);
    show('meterRed',local(m,-.071,.003,0,0,.67));
    show('meterBlack',local(m,.071,.003,0,0,.67));
  }
  return {...hands,
    register(list){
      hands.register(list);
      for(const p of list)if(p.viewModel)parts[p.name.slice(5)]=p;
    },
    draw(cam,frame,pose,enabled,...args){
      hands.draw(cam,frame,pose,enabled,...args);
      if(host.querySelector('.hs-probes'))return;
      const tool=heldTool(s.safety);
      if(!enabled||!tool||!parts[tool.kind]?.visible)return;
      if(tool.kind==='vat')probes(vatGesture?.(s)||{});
      if(tool.kind==='meter')meter(cam);
      if(tool.kind==='lock')show(s.safety.held+'Label',parts.lock.matrix);
      if(tool.kind==='key')show('keyRing',parts.key.matrix);
    }
  };
}
