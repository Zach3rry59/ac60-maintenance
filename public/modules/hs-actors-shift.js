import {assign,step,employee,walk,wait,doorway,distance,poseOf} from './hs-actors-path.js';

const toHall=[walk(-4.42,8.1),walk(-4.56,4.27),walk(-4.56,1.31)];
const toDoor=[walk(-4.56,1.31),walk(-4.56,4.27),walk(-4.42,8.1),walk(-2,10.03)];
// Rejoindre le côté convoyeur depuis le vestiaire, sans traverser les plots de A.
const enter=[doorway('plant',-2,10.03,Math.PI),...toHall.slice(0,2),walk(-2.85,1.52)];
const backInside=[walk(.62,-5.43),...enter];
const lobby={sylvie:[walk(-4,6.1),walk(-4,8.12)],bernard:[walk(3.783,6.09),walk(3.79,8.12)]};
const desk={sylvie:[...lobby.sylvie.slice().reverse(),walk(-2,6.12)],bernard:[...lobby.bernard.slice().reverse(),walk(1.41,6.13)]};
const host=(actor,dt)=>step(actor,dt,1.42);
const hallCorner=walk(-4.583,2.77);
const toilet=[walk(4.137,9.428),wait('knock',.87,Math.PI/2),walk(5.688,9.424),
  wait('wc',4.9,Math.PI/2),walk(4.084,9.429),walk(4.038,8.355),
  wait('wash',2.52,Math.PI/2,{lookTarget:[4.658,.892,8.356]})];
const coffee=[
  walk(3.8,3.55),wait('press',.747,0,{handTarget:[3.8,1.38,4.134]}),
  wait('cup',1.72,0,{gesture:'inspect',lookTarget:[3.8,.89,4.1]}),
  wait('collect',.88,0,{coffee:true,handTarget:[3.8,.789,4.117]}),walk(3.069,3.499,{coffee:true}),
  wait('sip',2.17,-2.16,{coffee:true}),wait('chat',5.38,-1.69,{gesture:'glance',coffee:true}),
  wait('sip',1.8,-1.87,{coffee:true}),wait('leaveCup',.9,-.31,{coffee:true,handTarget:[2.886,.8,4.027]})
];
function startCoffee(a,returnPath){
  assign(a,'coffee',[...coffee,...returnPath]);
}
function flush(v,remaining,after,sound){
  // The lever sticks from time to time. Crossing the same threshold on
  // either side of a save must not play the failed attempt twice.
  const count=(v.flushes||0)+1;
  if(count%3===0&&remaining>1.14&&after<=1.14){
    sound('click');sound('drip');
  }
  if(remaining>0&&after<=0){
    v.flushes=count;
    if(count%3===0)sound('click');
    sound('flush');
  }
}
function washroom(v,a,dt,sound){
  const at=a.plan[0];
  if(at?.action==='knock'){
    if(v.wc){
      a.elapsed+=dt;
      if(a.elapsed>3.2)a.plan.splice(0,toilet.length-1);
      return;
    }
    v.reserved=a.id;
  }
  if(at?.action==='wc'){
    if(!v.wc){v.wc=a.id;v.reserved=null;sound('click');}
    flush(v,3.51-a.elapsed,3.51-(a.elapsed+dt),sound);
  }
  if(at?.action==='wash'){
    if(!a.elapsed)sound('wash');
    v.jet=.39;
  }
  const done=host(a,dt);
  if(done?.action==='wc'){v.wc=null;v.reserved=a.id;}
  if(v.reserved===a.id&&a.plan[0]?.x===4.038)v.reserved=null;
}
function handleCup(v,a,done,sound){
  if(done?.action==='press'){v.cup=0;sound('click');}
  if(done?.action==='cup'){sound('glass');v.cup=null;}
  if(done?.action==='leaveCup'){v.cups++;sound('step');}
  if(a.plan[0]?.action==='cup')v.cup=Math.max(0,Math.min(1,(a.elapsed-.4)*2));
}
function visit(a,task){
  const out=lobby[a.id],home=desk[a.id];
  if(task==='wc')assign(a,task,[...out,...toilet,...home]);
  if(task==='countCups')assign(a,task,[...out,walk(-4.42,8.11),hallCorner,walk(1.98,3.18),
    wait('watch',2.21,1.34),wait('point',6.43,1.33,{lookTarget:[3.06,1.539,3.499]}),
    hallCorner,walk(-4.42,8.11),...home]);
  if(task==='coffee')assign(a,task,[...out,hallCorner,...coffee,hallCorner,...home]);
  if(task==='rounds')assign(a,task,[...out,...toHall,walk(2.62,.78),wait('watch',2.64,Math.PI),
    walk(4.478,-.709),wait('inspect',3.31,Math.PI),wait('point',2.14,-1.29),
    ...toHall.slice().reverse(),...home]);
  if(task==='floor'){
    const boss=a.id==='bernard',x=boss?2.185:.86,z=boss?2.236:2.762;
    assign(a,task,[...out,walk(-4.49,8.225),hallCorner,walk(x,z),
      wait('meet',boss?15:19,boss?-1.196:1.946,{gesture:boss?'watch':'wave',lookTarget:[boss?.86:2.185,boss?1.47:1.62,boss?2.762:2.236]}),
      hallCorner,walk(-4.49,8.225),...home]);
  }
  if(task==='invite'||task==='office'){
    const boss=a.id==='bernard',x=boss?-1.51:-2.49;
    assign(a,task,[...out,wait(boss?'tie':'search',1.1,boss?-1.58:1.58),walk(x,7.94),
      wait('meet',task==='invite'?60:11.2,boss?-1.04:1.04,{gesture:boss?'tie':'glance',lookTarget:[-4-x,boss?1.5:1.62,7.94]}),...home]);
  }
}
function returnSylvie(s,v,sound){
  const a=v.sylvie;
  if(!s.facts.recallSylvie)return;
  if(a.task==='wc'||a.task==='invite')return;
  if(a.task==='coffee'||a.task==='floor'){
    // Reverse the traversed aisle. Never return through the partition.
    const holding=a.plan[0]?.coffee;
    if(holding)v.cups++;
    if(a.task==='coffee')v.cup=null;
    const path=a.z<5?[hallCorner,walk(-4.42,8.12)]:a.z>6.34?[walk(-4,8.12)]:[];
    assign(a,'recall',[...path,walk(-4,6.1),walk(-2,6.12)]);
  }
  if(!a.plan.length){
    s.facts.recallSylvie=false;
    v.calling=6.9;
    sound('phone');
  }
}
function nextSlot(v,s,key,start,length=39){
  if(v.slots[key]===s.day||s.minute<start||s.minute>=start+length)return false;
  v.slots[key]=s.day;
  return true;
}
function office(s,v,pose,dt,{invite,sound}){
  const {bernard:b,sylvie:y}=v,f=s.facts;
  if(!f.invited&&s.line.shipped&&(s.shift==='closed'||s.minute>=1020||s.day>1&&!s.today.shipped))f.dinnerPending=true;
  const dinner=!f.invited&&f.dinnerPending;
  if(dinner&&v.retry&&s.zone==='street')v.retry=0;
  if(s.line.pickup&&v.pickup!==s.line.pickup){
    v.pickup=s.line.pickup;v.calling=7;f.recallSylvie=true;
  }
  returnSylvie(s,v,sound);
  v.calling=Math.max(0,v.calling-dt);
  if(s.contract&&!b.plan.length&&!y.plan.length){
    if(dinner){
      visit(b,'invite');visit(y,'invite');
    }else if(!f.invited&&s.today.shipped&&v.slots.comb!==s.day){
      v.slots.comb=s.day;
      visit(b,'invite');visit(y,'invite');
    }else if(!v.officeSeen&&s.zone==='plant'&&pose.z>5.28&&v.slots.desk!==s.day){
      v.slots.desk=s.day;
      visit(b,'office');visit(y,'office');
    }else if(s.shift==='active'&&s.minute<1020){
      if(v.jo?.task==='coffee'&&v.slots.countCups!==s.day){
        v.slots.countCups=s.day;visit(b,'countCups');
      }else if(!v.officeSeen&&s.zone==='plant'&&pose.z<5&&!s.safety?.loan&&v.slots.floor!==s.day){
        v.slots.floor=s.day;visit(b,'floor');visit(y,'floor');
      }else if(nextSlot(v,s,'firstWC',435,70)||nextSlot(v,s,'lunchWC',723)||nextSlot(v,s,'lateWC',943))visit(y,'wc');
      else if(nextSlot(v,s,'check',468,81)||nextSlot(v,s,'afternoon',791,57))visit(b,'rounds');
      else if(nextSlot(v,s,'wash',541)||nextSlot(v,s,'wash2',866))visit(b,'wc');
      else if(v.jo?.task!=='coffee'&&!v.calling&&(nextSlot(v,s,'call',580)||nextSlot(v,s,'call2',742)))visit(y,'coffee');
    }
  }
  const atTable=b.plan[0]?.action==='meet'&&y.plan[0]?.action==='meet';
  if(dinner&&atTable&&b.task==='invite'&&!v.retry&&s.zone==='plant'&&pose.z>6.9&&Math.hypot(pose.x+2,pose.z-7.94)<3.15){
    v.retry=12;
    invite?.();
    return;
  }
  for(const a of [b,y]){
    if(a.task==='wc')washroom(v,a,dt,sound);
    else if(a.task==='invite'&&a.plan[0]?.action==='meet'&&dinner){
      a.elapsed=Math.min(a.elapsed+dt,1.23);
      a.yaw=a.plan[0].yaw;
    }else{
      const faster=a===b&&s.zone==='plant'&&Math.sin(pose.yaw)*(b.x-pose.x)-Math.cos(pose.yaw)*(b.z-pose.z)>.91*distance(b,pose);
      const done=step(a,dt,a===b?(faster?1.79:1.26):1.57);
      if(a.task==='coffee')handleCup(v,a,done,sound);
      if(a.task==='invite'&&!dinner&&a.plan[0]?.action==='meet'&&(f.invited||a.elapsed>18))a.plan.shift();
    }
    if(!a.plan.length)a.task=null;
  }
  const passing=b.task==='office'&&(b.plan[0]?.action==='tie'||b.plan[1]?.action==='meet');
  v.officeReady=!dinner&&s.zone==='plant'&&distance(pose,b)<5.4&&
    (passing||atTable&&(b.task==='floor'||b.task==='office'));
  v.retry=Math.max(0,(v.retry||0)-dt);
}
function joTime(s,v,dt,lineJo,sound,inv,pose){
  const f=s.facts,l=s.line;
  const mentor=s.mentor;
  if(mentor?.pending&&mentor.day===s.day&&v.jo?.task==='coffee'&&v.jo.plan.some(p=>p.action==='sip')){
    v.jo.mentorBreak=true;
    mentor.pending=false;
  }
  // Le porteur peut s’interrompre entre deux voyages, même s’il reste du stock.
  // Sa route reprendra au même point. On ne suspend jamais une prise en cours.
  const pause=mentor?.pending&&mentor.day===s.day&&s.shift==='active'&&
    v.sylvie.task!=='coffee'&&(!lineJo.busy||l.porter&&!lineJo.handTarget);
  // trip belongs to the moving feed tray. Only the porter and his physical
  // load determine whether Jo can leave, including while that tray retracts.
  const needed=l.runA&&l.stock?.length||l.runB&&!l.baseB&&!l.manualBase;
  const safe=!l.joLoad?.length&&!l.joBase&&!l.carrier&&(pause||!lineJo.busy&&(!needed||f.beerId));
  if(!v.jo&&safe){
    const actor=employee('jo',lineJo.x,lineJo.z,lineJo.yaw);
    const home=[walk(lineJo.x,.363),walk(lineJo.x,lineJo.z),wait('idle',.38,lineJo.yaw)];
    const beer=!!f.beerId&&inv.object(f.beerId)?.place==='jo';
    const outside=beer||!pause&&s.shift==='active'&&nextSlot(v,s,'smoke',905,24);
    if(outside){
      const prop=beer?{beer:true}:{smoke:true};
      const shelter=[walk(.13,2.94),walk(3.204,5.697),walk(4.46,6.71)];
      const rest=beer?[wait('sip',2.14,-2.61,prop),wait('story',13.84,-1.97,{...prop,gesture:'glance'}),
        wait('sip',2.58,-2.72,prop),walk(3.996,6.64,prop),wait('empty',1.05,-.912,{...prop,handTarget:[3.664,.606,7.146]})]:
        [wait('sip',1.56,2.86,prop),wait('inspect',4.4,2.46,{...prop,lookTarget:[4.33,1.04,6.339]}),
          walk(4.728,6.924,prop),wait('stub',1.22,1.12,{...prop,handTarget:[5.206,.785,7.197]})];
      assign(actor,beer?'beer':'smoke',[
        walk(lineJo.x,.363),...toDoor,doorway('street',.62,-5.43,0),...shelter.map(p=>({...p,beer})),...rest,
        walk(3.204,5.697),walk(.13,2.94),...backInside,...home]);
    }else if(s.shift==='active'&&v.sylvie.task!=='coffee'&&!l.joLoad?.length){
      const early=v.slots.first!==s.day&&(l.helped===s.day||s.today?.units>0);
      if(nextSlot(v,s,'midAM',565)||nextSlot(v,s,'midday',716)||nextSlot(v,s,'midPM',884)||early||pause){
        if(early||pause)v.slots.first=s.day;
        startCoffee(actor,[walk(2.47,2.927),...home]);
        actor.plan.unshift(walk(lineJo.x,.363));
        if(pause){
          actor.mentorBreak=true;
          mentor.pending=false;
          if(s.zone==='plant')actor.plan.unshift(wait('stop',1.25,Math.atan2(pose.x-actor.x,pose.z-actor.z),
            {lookTarget:[pose.x,pose.y,pose.z]}));
        }
      }
    }
    if(actor.plan.length)v.jo=actor;
  }
  const a=v.jo;
  if(!a)return;
  if(a.task==='intro'&&(s.zone==='plant'||s.contract||f.joMet||v.clock>32)){
    assign(a,'arrival',[...backInside,walk(lineJo.x,lineJo.z),wait('idle',.4,lineJo.yaw)]);
  }
  if(a.task==='intro')return;
  const done=step(a,dt,1.7);
  if(a.task==='coffee')handleCup(v,a,done,sound);
  if(done?.action==='empty'){
    const can=inv.object(f.beerId);
    if(can?.place==='jo'){
      can.kind='can';can.ref='Canette vide de Jo';inv.move(can,'busShelf');
    }
    delete f.beerId;
  }
  if(!a.plan.length)v.jo=null;
}
export function shiftTick(s,dt,pose,context){
  const v=s.life,{jo,sound,inv}=context;
  if(v.day!==s.day){
    v.day=s.day;v.officeSeen=false;v.officeReady=false;v.cups=0;
    if(!v.jo&&!jo.busy&&!s.line.joLoad?.length&&!s.line.joBase&&s.contract){
      const a=employee('jo',-2.332,5.537,.53,'street');
      assign(a,'roof',[wait('inspect',5.25,.53,{lookTarget:[-1.802,1.39,6.596]}),
        walk(-1.6,3.71),...backInside,walk(jo.x,jo.z),wait('idle',.44,jo.yaw)]);
      v.jo=a;
    }
  }
  joTime(s,v,dt,jo,sound,inv,pose);
  office(s,v,pose,dt,context);
  if(v.jo?.zone==='plant'&&v.jo.z>5.5&&distance(v.jo,v.sylvie)<3.16)v.draft=13;
  v.draft=Math.max(0,(v.draft||0)-dt);
  v.window=Math.max(0,Math.min(1,v.window+dt*(v.draft?1:-.42)));
  v.paper=Math.max(0,Math.min(1,((v.clock%16)-3.4)*1.3));
  v.jet=Math.max(0,v.jet-dt);
  if(v.wc==='player'){
    flush(v,v.relief,v.relief-dt,sound);
    v.relief-=dt;
    if(v.relief<=0)v.wc=null;
  }
  v.door=Math.max(0,Math.min(1,v.door+dt*(v.wc?-4:3)));
}
export function staff(s,lineJo,introJo,pose){
  const v=s.life,actors=[];
  if(s.zone==='plant'){
    const y=poseOf(v.sylvie),b=poseOf(v.bernard),t=v.clock;
    if(!v.sylvie.plan.length){
      if(v.calling>0)Object.assign(y,{gesture:v.calling<2?'wave':'phone',receiver:true,lookTarget:[-3,1.63,5.34]});
      else if(v.draft>9)Object.assign(y,{gesture:'press',receiver:false,yaw:-2.5,handTarget:[-3.056,1.516,5.423]});
      else if(!s.facts.welcome||t%16<3)Object.assign(y,{gesture:'phone',receiver:true});
      else if(t%16<6)Object.assign(y,{gesture:'stamp',receiver:false,progress:Math.abs(Math.sin(t*4)),handTarget:[-1.635,1.107,6.597]});
      else if(t%16<9)Object.assign(y,{gesture:'wave',receiver:true});
      else if(t%16<11)Object.assign(y,{gesture:'search',receiver:true});
      else Object.assign(y,{gesture:'glance',receiver:false});
    }
    if(!v.bernard.plan.length)Object.assign(b,{yaw:-.17,gesture:t%14<5?'tie':t%14<9?'watch':'inspect'});
    if(v.wc!=='sylvie')actors.push(y);
    if(v.wc!=='bernard')actors.push(b);
    if(!v.jo){
      const jo={...lineJo,atControl:['press','point','unplug'].includes(lineJo.gesture)};
      if(s.facts.joLookUntil>s.minute&&!s.facts.closet&&!jo.busy)jo.lookTarget=[5.74,1.33,4.23];
      actors.push(jo);
    }
  }
  if(v.jo?.zone===s.zone){
    if(v.jo.task==='intro'){
      actors.push(introJo||{...poseOf(v.jo),near:v.clock<2.8,beer:true,
        lookTarget:v.clock<1.6?[-1.8,.68,6.65]:[pose.x,pose.y,pose.z]});
    }else actors.push(poseOf(v.jo));
  }
  return actors;
}
