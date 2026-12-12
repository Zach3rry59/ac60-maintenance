import {buildFpsJo,animateFpsJo,JO} from './ac60-fps-jo.js';
import {behindSolid} from './ac60-fps-controls.js';

const amber={teal:'b4532d',turquoise:'df6a30',deep:'492939',shell:'f1e7c9',orange:'e79b42',hair:'5d3229'};
const violet={teal:'514572',turquoise:'8071a4',deep:'232841',shell:'49b5b4',gold:'8bc8bd',orange:'297375',stripes:'b3ece0'};
const blue={teal:'26548b',turquoise:'408cb9',deep:'1a3656',shell:'e89b35'};
const dark={skin:'91523c',nose:'a15e48',blush:'703329',hair:'322632',brow:'282029'};
const steel={teal:'34505d',turquoise:'42788a',deep:'25384a',shell:'ebeade',gold:'ddba68',hair:'736261'};
export const team={
  Jo:{role:'Conducteur',kit:{}},
  Inès:{role:'Conductrice',kit:{...violet,tail:true,hair:'492735',eye:'406865',blush:'cd7c5e'}},
  Malik:{role:'Régleur',kit:{...amber,...dark,beard:true}},
  Léa:{role:'Conductrice',kit:{...blue,tail:true,specs:true,hair:'a04b27'}},
  Sam:{role:'Conducteur',kit:{...steel,specs:true}},
  Nora:{role:'Régleuse',kit:{...amber,...dark,tail:true}},
  Hugo:{role:'Conducteur',kit:{...blue,beard:true}},
  Maya:{role:'Conductrice',kit:{...steel,tail:true,hair:'412514'}},
  Luis:{role:'Conducteur',kit:{...violet,specs:true,beard:true}},
  Zoé:{role:'Conductrice',kit:{...blue,...dark,tail:true,shell:'faf3d1'}},
  Fatou:{role:'Cheffe de quart',kit:{...steel,...dark,tail:true,specs:true}},
  René:{role:'Magasinier',kit:{...amber,beard:true,hair:'938675',specs:true}},
  Pascal:{role:'Cariste',kit:{...blue,smoker:true,beard:true,hair:'5c3833'}}
};
const staff=[
  {name:'René',position:[3.93,0,3.99],face:-.92},
  {name:'Fatou',position:[2.62,0,4.77],face:1.88},
  {name:'Pascal',position:[5.87,0,9.30],face:2.41}
];
const lines=[
  ['René','Qui a encore mélangé les 1 A et les 2 A ?'],
  ['Fatou','Tu as essayé une étiquette ?'],
  ['René','Oui. Je l’ai rangée quelque part.'],
  ['Fatou','La machine à café vient de faire un bruit bizarre.'],
  ['René','C’est le seul équipement qui tourne en trois-huit.'],
  ['Fatou','Et le seul où tout le monde sait faire le plein.'],
  ['René','J’ai commandé cent fusibles.'],
  ['Fatou','On a grillé les cent ?'],
  ['René','Non, mais j’ai perdu le carton.'],
  ['Fatou','C’est quoi, ce café ? Il est froid !'],
  ['René','La résistance est en pause.'],
  ['Fatou','Ben qu’elle pointe en sortant, comme tout le monde.'],
  ['René','J’ai trouvé la panne du distributeur.'],
  ['Fatou','Le filtre ?'],
  ['René','Non. Le type qui a coché « déca » sur le bon de commande.']
];
// Time since arrival controls the exchange. Walking in on a punchline
// without its setup made the jokes hard to follow.
export function breakDialogue(index,visitor,smoking){
  const turn=index%3,scene=Math.floor(index/3);
  if(smoking)return turn===1?null:['Pascal',[
    'La baie est libre. Les palettes sont encore en réunion ?',
    'À ce rythme-là, je vais livrer le bon de livraison.',
    'On me dit de faire remonter les problèmes.',
    'J’ai un chariot. Je les monte à quelle hauteur ?'
  ][(scene*2+Number(turn===2))%4]];
  if(visitor&&scene%2===0){
    return [[visitor,'J’ai laissé mon poste cinq minutes…'],
      ['Fatou','Ça fait un peu plus, d’après la tablette.'],
      [visitor,'Ah. Elle aussi, elle rapporte tout ?']][turn];
  }
  return lines[index%lines.length];
}
export function breakSpot(id){
  // Free the dispenser and the route from the door to the yard.
  const slot=id-1;
  return [4.87+(slot%4)*.79,0,4.52-Math.floor(slot/4)*.83];
}
// The last section of the walk goes past the second spout. Recalling a
// worker reverses that path, so the cup also goes back onto the drip tray.
export function coffeeVisit(m){
  const u=m.coffee||0;
  if(u<.74)return null;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const reach=smooth((u-.74)/.047);
  const lift=smooth((u-.803)/.059);
  const step=smooth((u-.86)/.14);
  const place=breakSpot(m.id);
  const point=[4.81+(place[0]-4.81)*step,0,4.02+(place[2]-4.02)*step];
  return {point,cup:reach,fetch:1-lift,step,pour:u>=.768&&u<.803,
    cupSource:[JO.position[0]+4.83-point[0],.81,JO.position[2]+4.48-point[2]],
    facing:Math.atan2(4-place[0],4.7-place[2])*step};
}
export function breakCounter(g){
  g.group('hall:counter');
  g.box(4.83,.354,4.95,.75,.70,.65,'365760');
  g.box(4.83,.704,4.9,.825,.06,.91,'c9c9b9');
  g.box(4.83,1.012,4.94,.535,.57,.45,'253e4a');
  g.box(4.83,1.205,4.736,.54,.208,.43,'dd7744');
  g.box(4.83,1.23,4.514,.30,.087,.017,'263a43');
  for(const s of [-1,0,1])g.box(4.83+s*.071,1.23,4.50,.041,.045,.02,s?'d8e6e3':'8cdebb');
  g.cyl([4.83,1.118,4.569],[4.83,1.047,4.49],.036,'c8ceca',12);
  for(let n=0;n<6;n++)g.box(4.72+n*.044,.74,4.568,.017,.016,.174,'293841');
  g.group('hall:secondPour');
  g.cyl([4.83,1.057,4.49],[4.83,.871,4.49],.005,'562b1f',8);
}
export function buildCast(g,names,training){
  for(const name of new Set([...names,...(training?[]:staff.map(p=>p.name))])){
    buildFpsJo({...g,group:key=>g.group('crew:'+name+':'+key)},
      {...team[name].kit,worker:true,genericBadge:name!=='Jo'});
  }
}
export function breakPose(t,n,smoker=false){
  const u=(t+n*2.7)%9.8;
  const sip=u>3.1&&u<6.1?Math.sin(Math.PI*(u-3.1)/3)**2:0;
  return {cup:1,sip,smoker};
}
export function createCrew(host,world,training){
  const extras=training?[]:staff.map(v=>({...v,parts:{}}));
  let talking='',last='',anchor=null,visible=false,elapsed=0,zone='',scene=0,visitor;
  let previousArea='',lastScene=-1;
  const balloon=document.createElement('aside');
  balloon.className='break-talk';balloon.hidden=true;
  const name=document.createElement('b'),line=document.createElement('span');
  balloon.append(name,line);
  if(!training)host.append(balloon);
  const speech={
    say(msg,kind,who){name.textContent=who;line.textContent=msg;},
    skip(){balloon.hidden=true;},get visible(){return !!talking;},
    position(p){
      balloon.hidden=false;
      const x=Math.max(14,Math.min(host.clientWidth-balloon.offsetWidth-14,p.x-balloon.offsetWidth/2));
      balloon.style.left=x+'px';balloon.style.top=Math.max(20,p.y-balloon.offsetHeight-10)+'px';
    },destroy(){balloon.remove();}
  };
  function add(parts){
    for(const actor of extras)for(const p of parts){
      if(p.name.startsWith('crew:'+actor.name+':'))actor.parts[p.name.split(':')[2]]=p;
    }
  }
  function animate(frame,camera,muted,workers){
    if(training)return;
    const time=frame.t,cycle=time%24;
    const distance=Math.hypot(camera.x-4,camera.z-4.25);
    const area=camera.z>7.05&&camera.x>4.65?'yard':distance<3.75&&camera.z<6.9?'coffee':'';
    if(area!==zone){
      if(area){elapsed=0;lastScene=-1;scene=previousArea===area?(scene+1)%5:0;previousArea=area;}
      zone=area;
    }
    const interrupted=muted||host.closest('.v2')?.querySelector('.uf-toast:not([hidden])');
    if(area&&!interrupted)elapsed+=frame.dt;
    const beat=Math.floor(elapsed/4.15);
    if(lastScene!==Math.floor(beat/3)){
      lastScene=Math.floor(beat/3);
      visitor=workers.length?workers[(scene+lastScene)%workers.length].operator:undefined;
    }
    const colleague=workers.find(m=>m.operator===visitor);
    const line=breakDialogue(beat+scene*3,colleague?.operator,area==='yard');
    talking=area&&!interrupted&&elapsed%4.15<3.82&&line?line[0]:'';
    // Put the cup on the tray, wait for the pour, then lift it off.
    const fetch=cycle<1.6?(1+Math.cos(cycle*Math.PI/1.6))/2:
      cycle>22?(1-Math.cos((cycle-22)*Math.PI/2))/2:0;
    for(const [i,actor] of extras.entries()){
      const [x,,z]=actor.position,smoker=i===2;
      const seen=smoker?camera.z>3.7&&camera.x>2:distance<7;
      for(const p of Object.values(actor.parts))p.visible=seen;
      if(!seen)continue;
      const chat=Number(talking===actor.name),get=i===0?fetch:0;
      const source=[JO.position[0]+4-x,.81,JO.position[2]+4.48-z];
      const pose=breakPose(time,i,smoker);
      if(!i)pose.sip*=1-get;
      actor.chat=(actor.chat||0)+(chat-(actor.chat||0))*Math.min(1,frame.dt*7);
      pose.sip*=1-actor.chat;
      animateFpsJo(actor.parts,{age:time+i,...pose,fetch:get,cupSource:source,chat,
        facing:actor.face*(1-get),happy:chat*.57,shrug:chat*Math.max(0,Math.sin(time*3))*.16});
      if(smoker){
        const puff=(time+i*2.7)%9.8-4.95;
        for(let j=0;j<3;j++){
          const wisp=actor.parts['joWisp'+j],t=(puff-j*.23)/1.44;
          wisp.visible=t>0&&t<1&&actor.chat<.2;
          if(!wisp.visible)continue;
          const r=.031*Math.sin(Math.PI*t);
          wisp.matrix=[r,0,0,0,0,r*.73,0,0,0,0,r,0,
            JO.position[0]+.15+.18*t,1.448+.33*t,JO.position[2]-.176-.116*t,1];
        }
      }
      for(const p of Object.values(actor.parts))p.shift=[x-JO.position[0],0,z-JO.position[2]];
      if(chat)anchor=[x,1.96,z];
    }
    if(colleague&&talking===colleague.operator){const [x,,z]=colleague.point;anchor=[x,1.94,z];}
    const token=talking?talking+line[1]:'';
    if(last!==token){
      if(talking)speech.say(line[1],'greeting',talking+' · '+team[talking].role);else speech.skip();
      last=token;
    }
    visible=!!talking;
  }
  function show(renderer,camera){
    if(!visible||!anchor||!speech.visible){speech.skip();return;}
    const eye=[camera.x,camera.y,camera.z],p=renderer.project(anchor);
    if(!p.visible||behindSolid(eye,{p:anchor,r:0},Math.hypot(...anchor.map((v,i)=>v-eye[i])),world)){speech.skip();return;}
    speech.position(p);
  }
  return {add,animate,show,speaker:()=>talking,destroy(){speech?.destroy();}};
}
