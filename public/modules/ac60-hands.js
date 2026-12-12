import {rounded,lockModel,testProbe,driverModel,pliersModel,fuseModel,meterModel} from './ac60-tool-models.js';

const cloth='126581',palm='263643',pad='415462',black='142431',stripe='ffab25',seam='7c9295';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function glove(g,side,grasp,pointing=false){
  const at=(x,y,z)=>[x*side,y,z];
  const tube=(a,b,r,c)=>g.cyl(at(...a),at(...b),r,c,10,.035);
  const joint=(p,r,c)=>{
    const [x,y,z]=p;
    const ring=(t,k)=>Array.from({length:10},(_,i)=>at(x+k*r*Math.cos(i*.62832),y+t*r,z+k*r*Math.sin(i*.62832)));
    let a=ring(-1,0);
    for(const [t,k] of [[-.707,.707],[0,1],[.707,.707],[1,0]]){
      const b=ring(t,k);
      for(let j=0;j<10;j++){
        const h=(j+1)%10;
        const face=t===1?[a[j],b[j],a[h]]:t===-.707?[a[j],b[j],b[h]]:[a[j],b[j],b[h],a[h]];
        if(side<0)face.reverse();
        const center=at(x,y,z);
        g.face(face,c,face.map(v=>v.map((n,i)=>(n-center[i])/r)),.03);
      }
      a=b;
    }
  };
  const patch=(x,y,z,w,h,d,c)=>rounded(g,x*side,y,z,w,h,d,.005,c);
  // Tapered sleeve and a knitted wrist with a reflective band.
  const arm=t=>[.045+.15*t,-.056-.26*t,.011+.185*t];
  for(const [a,b,r,c] of [[.25,3.98,.068,cloth],[.20,.31,.069,'0e4c64'],[.32,.42,.069,stripe],[.345,.38,.070,'ffe290'],[.085,.22,.059,cloth],[.04,.105,.054,'0b364d'],[-.018,.06,.044,palm]])
    tube(arm(a),arm(b),r,c);
  for(let i=0;i<5;i++)tube(arm(.004+i*.016),arm(.011+i*.016),.046,pad);
  tube([.042,-.067,.01],[.039,.014,-.012],.043,palm);
  tube([.033,-.046,-.016],[.028,.027,-.023],.038,palm);
  patch(.04,-.044,.045,.051,.035,.012,pad);
  patch(.04,-.045,.052,.04,.019,.004,black);
  for(let i=-1;i<=1;i++)patch(.04+i*.009,-.045,.055,.005,.011,.002,stripe);
  // Four distinct knuckles, middle phalanges and rubber-coated fingertips.
  for(let i=0;i<4;i++){
    const y=.026-.022*i,l=[.085,.09,.08,.063][i],r=[.012,.0125,.0118,.0103][i];
    const a=[.042,y,-.021],b=[.023-l*.53,y+.004,-.025],c=[.02-l*.67,y+.002,grasp?.012:-.004],
      d=grasp?[.007-i*.002,y-.002,.031]:[-.043-i*.002,y-.003,.026];
    if(pointing&&i===0){
      const base=[.01,.04,-.018],middle=[-.017,.067,-.025],tip=[-.041,.087,-.044];
      tube(a,base,.014,palm);tube(base,middle,.013,pad);tube(middle,tip,.011,black);
      joint(base,.014,pad);joint(middle,.013,pad);joint(tip,.011,black);
      continue;
    }
    tube(a,b,r*1.14,palm);tube(b,c,r*1.1,pad);tube(c,d,r,black);
    joint(b,r*1.1,pad);joint(c,r*1.08,pad);joint(d,r,black);
    if(grasp)patch(-.012,y+.002,.034,.014,r*.76,.003,pad);
  }
  const tip=grasp?[-.006,.03,.046]:[.003,.064,.021];
  tube([.054,-.02,.022],[.033,.016,.045],.019,palm);
  tube([.033,.016,.045],tip,.016,pad);
  tube(tip,[tip[0]-.012,tip[1]+.004,tip[2]-.004],.0145,black);
  joint([.033,.016,.045],.018,pad);joint(tip,.016,pad);
  joint([tip[0]-.012,tip[1]+.004,tip[2]-.004],.0145,black);
  tube([.052,-.007,.036],[.036,.016,.061],.004,stripe);
  for(let i=0;i<4;i++)patch(.046+.007*i,-.028,.036,.004,.002,.003,seam);
}
function key(g){
  g.cyl([0,.034,-.006],[0,.034,.006],.027,'b98537',18);
  g.cyl([0,.034,.006],[0,.034,.008],.018,'e9be64',16);
  g.box(0,.086,0,.019,.077,.009,'f2cd7a');
  for(const i of [0,1,3])g.box(.012,.112-i*.009,0,.009,.006,.009,'c39951');
}
export function buildHands(g){
  const group=id=>Object.assign(g.group('view:'+id),{viewModel:true,castsShadow:false,visible:false});
  for(const side of [-1,1])for(const closed of [0,1]){
    group('glove'+side+closed);glove(g,side,closed);
  }
  group('press');glove(g,1,true,true);
  group('lock');lockModel(g,0,.062,-.002,.96);
  group('vat');testProbe(g,true);
  group('return');testProbe(g,false);
  group('leads');testProbe(g,false,true);
  group('driver');driverModel(g);
  group('pliers');pliersModel(g);
  group('fuse');fuseModel(g);
  group('key');key(g);
  group('part');rounded(g,0,.05,0,.091,.131,.068,.006,'ccd5ca');
  g.box(0,.064,.037,.086,.055,.01,'26343e');
  for(const i of [-1,0,1])for(const j of [.013,.109])g.cyl([i*.027,j,.033],[i*.027,j,.038],.008,'637582',10);
  group('meter');meterModel(g);
  group('gear');
  rounded(g,0,.049,0,.115,.126,.041,.016,'f8a424');
  for(const y of [.014,.076])g.box(0,y,.022,.111,.019,.004,'ffeebe');
  group('signal');
  for(let i=0;i<6;i++)g.box(-.012,.063-.008*i,.028,.012,.004,.003,'61ffc8');
  for(const i of [-1,1])g.box(i*.009,.089,.029,.006,.016,.003,'255849');
  for(let i=0;i<14;i++){group('wire'+i);g.cyl([0,0,0],[0,1,0],.0032,'18222c',7);}
}
// View-model transforms live in camera space. The mesh remains independent
// of the world FOV and uses the same depth-tested renderer as the machines.
export function firstPerson(host,inventory){
  const parts={},canvas=host.querySelector('canvas'),kit=inventory.kit;
  const meter=host.querySelector('.ac-hand-meter');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const contactPose=[{},{}];
  let previous='',since=-1,from=null,reach=null,walking=0,old=null,litUntil=0;
  let tapped=null;
  function show(id,m){
    const p=parts[id];if(!p)return;
    p.visible=true;p.matrix=m;
  }
  function link(i,a,b){
    const [x,y,z]=b.map((v,k)=>v-a[k]),d=Math.hypot(x,y,z)||1;
    const r=Math.hypot(x,y)||1,ux=y/r,uy=-x/r;
    show('wire'+i,[ux,uy,0,0,x,y,z,0,uy*z/d,-ux*z/d,(ux*y-uy*x)/d,0,...a,1]);
  }
  function draw(cam,frame,pose,enabled,attached,dial){
    for(const part of Object.values(parts))part.visible=false;
    if(!enabled)return;
    const now=performance.now(),job=kit.gesture,held=inventory.at('main');
    const hardware=host.querySelector('[data-hardware]');
    const tool=hardware?.dataset.heldTool;
    const kind=attached?'push':job?.kind==='key'?'key':job?.key==='meter'?'leads':job?.kind==='tester'?'vat':
      job?.kind==='rotate'?'':hardware&&held?.kind==='meter'?(tool==='red'||tool==='black'?'leads':''):tool==='driver'||tool==='pliers'?tool:
      held?.kind==='part'&&held.ref.includes('aM')?'fuse':held?.kind||'';
    const current=(held?.id||'')+kind+(job?.key||'');
    if(current!==previous){since=now;previous=current;from=reach&&now-reach.at<240?reach:null;}
    const t=reduced?1:clamp((now-since)/350,0,1),blend=(1-t)**3;
    const dt=frame.dt||0,dist=old?Math.hypot(pose.x-old.x,pose.z-old.z):0;
    old={x:pose.x,z:pose.z};
    if(!reduced)walking+=(Math.min(1,dist/Math.max(.001,dt*2.7))-walking)*Math.min(1,dt*10);
    const target=host.querySelector('.hs-guide')?.dataset.target;
    const lookingForContact=!job&&kind==='vat'&&['prover','vat','door'].includes(target)&&!walking;
    const phone=cam.w<cam.h,clock=reduced?0:now/1000;
    const sway=.013*Math.sin(clock*2.45)+.033*walking*Math.sin(clock*10.4);
    const depth=.49,size=Math.min(1.09,cam.w/cam.h*1.46);
    const cords=[];
    const firstDial=dial!=null&&host.querySelector('[data-key=rotate][data-gripped]');
    const pressed=host.querySelector('.hs-surface [data-key]:active')||
      (!reduced&&tapped&&now<tapped.until?tapped.node:null);
    const canvasRect=job||firstDial||pressed?canvas.getBoundingClientRect():null;
    const measuring=hardware&&(kind==='leads'||kind==='vat');
    const contacts=measuring?['red','black'].map((color,index)=>{
      const drag=hardware.leadPoint;
      if(drag?.index===index)return drag.xy;
      const pin=hardware.querySelector('[data-contact~="'+color+'"]:not([hidden])');
      if(!pin)return null;
      const box=pin.getBoundingClientRect();
      return [box.left+box.width/2,box.top+box.height/2];
    }):[];
    const center=measuring?canvas.getBoundingClientRect().left+cam.w*.5:0;
    const swapped=(contacts[0]?.[0]??center)<(contacts[1]?.[0]??center);
    if(hardware)hardware.probeSeated=[false,false];
    if(hardware)hardware.probeSockets=measuring?[]:null;
    for(const side of [-1,1]){
      const other=side<0,blackTip=swapped?!other:other;
      const item=kind==='vat'||kind==='leads'?(blackTip?'return':kind):other?'':kind;
      const carrying=!!item&&parts[item],ready=carrying||attached;
      const idle=hardware||job||!!kind;
      let u=side*(ready?(phone?.68:.64):.85),v=ready?(phone?-.27:-.52):idle?-.96:-.818;
      let roll=side*(ready?.14:.43),scale=size;
      if(lookingForContact){v=phone?-.50:-.74;scale*=.74;roll=side*.16;}
      if(!job&&!hardware&&!attached&&item!=='meter'&&ready){u=side*(phone?.715:.756);v-=.066;scale*=.86;}
      if(hardware){u=side*.85;v=ready?-.73:-1.04;scale*=.52;}
      if(attached){u=side*.41;v=-.69;roll=side*.39;}
      if(item==='meter'){
        u=phone?.715:.71;v=phone?-.285:-.68;
        scale=clamp(670/cam.h,.64,phone?.82:1.04);roll=.11;
      }
      if(now-(reach?.at??-1000)<380&&!other&&!reduced&&!carrying){
        const lift=Math.sin((now-reach.at)/380*Math.PI);
        u+=(reach.u-u)*lift*.77;v+=(reach.v-.16-v)*lift*.78;
      }
      if(!other&&carrying&&from){u+=(from.u-u)*blend;v+=(from.v-v)*blend;scale*=1-.48*blend;}
      else if(carrying&&!job)v-=blend*.55;
      if(!reduced&&item!=='meter'){v+=sway;roll+=.015*walking*Math.cos(clock*7);}
      let x=u*depth/cam.fx,y=v*depth/cam.fy;
      const knob=!other&&(firstDial||pressed||job?.kind==='rotate'&&host.querySelector('.ac-rotor[data-gripped]'));
      const pointing=knob&&['start','reset'].includes(knob.dataset.key);
      if(knob){
        const r=knob.getBoundingClientRect(),a=(firstDial?dial:job?.angle||0)*Math.PI/180;
        const radius=pressed&&!firstDial?0:Math.min(r.width*.3,40);
        x=((r.left+r.width/2-canvasRect.left+radius*Math.sin(a))/cam.w*2-1)*depth/cam.fx;
        y=(1-2*(r.top+r.height/2-canvasRect.top-radius*Math.cos(a))/cam.h)*depth/cam.fy;
        roll=-a*.64+.32;scale=phone?.41:.535;
        if(!pointing&&!firstDial){x+=.031*scale;y-=.05*scale;}
        if(pointing){
          // Keep the palm clear of the display. Align the extended index tip.
          roll=knob.dataset.key==='start'?.15:-.08;
          x+=scale*(.041*Math.cos(roll)+.087*Math.sin(roll));
          y-=scale*(.087*Math.cos(roll)-.041*Math.sin(roll));
          if(knob.dataset.key==='start'){x+=.003*scale;y+=.006*scale;}
        }else if(firstDial){x+=.021*scale;y-=.044*scale;}
      }
      const part=job&&host.querySelector('[data-engage-part="'+(other?0:job.kind==='tester'?1:0)+'"]');
      if(part&&carrying){
        const box=part.getBoundingClientRect();
        const cx=box.left+box.width/2-canvasRect.left,cy=box.top+box.height/2-canvasRect.top;
        const height=item==='lock'?.168:item==='key'?.124:.193;
        scale=Math.min(size,cam.h<550?.48:.615);
        roll=side*(item==='lock'?.15:.23);
        if(item==='key'&&job.turnAt)roll-=1.42*clamp((now-job.turnAt)/335,0,1);
        if(item==='lock'&&job.key==='q1'&&!job.extended)scale*=.68;
        const offset=height*scale;
        x=(cx/cam.w*2-1)*depth/cam.fx+Math.sin(roll)*offset;
        y=(1-2*(cy-(part.classList.contains('seated')?48:0))/cam.h)*depth/cam.fy-Math.cos(roll)*offset;
      }
      if(measuring){
        const drag=hardware.leadPoint;
        const target=contacts[Number(blackTip)];
        const wrist=contactPose[Number(other)],tag=target?target.join('/'):'idle';
        if(wrist.tag!==tag){wrist.start=now;wrist.tag=tag;wrist.origin=wrist.last||[x,y,scale,roll];}
        if(target){
          const box=canvas.getBoundingClientRect();
          roll=side*.46;scale=phone?.28:.39;
          x=((target[0]-box.left)/cam.w*2-1)*depth/cam.fx+Math.sin(roll)*.193*scale;
          y=(1-2*(target[1]-box.top)/cam.h)*depth/cam.fy-Math.cos(roll)*.193*scale;
        }
        const blend=drag||reduced?0:(1-clamp((now-wrist.start)/150,0,1))**2;
        wrist.last=[x,y,scale,roll].map((v,i)=>v+(wrist.origin[i]-v)*blend);
        if(hardware&&target&&!blend&&!drag)hardware.probeSeated[Number(blackTip)]=true;
        [x,y,scale,roll]=wrist.last;
      }else contactPose[Number(other)]={};
      const c=Math.cos(roll)*scale,s=Math.sin(roll)*scale;
      const matrix=[c,s,0,0,-s,c,0,0,0,0,scale,0,x,y,-depth,1];
      show(pointing?'press':'glove'+side+(ready||knob?1:0),matrix);
      if(item==='meter'&&meter){
        // The interactive dial and LCD use the very same projection as the case.
        const mx=x-c*.055-s*.071,my=y-s*.055+c*.071;
        show('meter',[...matrix.slice(0,12),mx,my,-depth,1]);
        const ratio=cam.h*.5*cam.fy/(depth-.034*scale);
        const px=cam.w*.5+mx*ratio,py=cam.h*.5-my*ratio;
        meter.style.transform='translate('+px+'px,'+py+'px) rotate('+(-roll)+'rad) scale('+(scale*ratio/2000)+') translate(-78px,-170px)';
      }else if(carrying)show(item,matrix);
      if(item==='vat'&&now<litUntil)show('signal',matrix);
      if(measuring&&kind==='leads'){
        const box=canvas.getBoundingClientRect();
        hardware.probeSockets[Number(blackTip)]=[
          box.left+cam.w*.5*(1+cam.fx*(x+s*.104)/depth),
          box.top+cam.h*.5*(1-cam.fy*(y-c*.104)/depth)];
      }
      if(kind==='vat')cords.push([x+s*.104,y-c*.104,-depth]);
    }
    if(cords.length===2){
      const [a,b]=cords;let last=a;
      for(let i=0;i<14;i++){
        const f=(i+1)/14,sag=Math.sin(f*Math.PI);
        const point=[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])-.125*sag,-depth-.06*sag];
        link(i,last,point);last=point;
      }
    }
  }
  return {draw,press(node){tapped={node,until:performance.now()+165};},signal(){litUntil=performance.now()+760;},register(list){for(const p of list)if(p.viewModel)parts[p.name.slice(5)]=p;},
    take(p){if(p?.visible)reach={at:performance.now(),u:2*p.x/canvas.clientWidth-1,v:1-2*p.y/canvas.clientHeight};}};
}
