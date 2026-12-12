import {behindSolid} from './ac60-fps-controls.js';
import {drawLine,topicFor} from './hs-actors-lines.js';
import {neighbourLine} from './hs-actors-neighbours.js';
import {distance} from './hs-actors-path.js';

function audible(world,pose,a){
  const from=[pose.x,pose.y,pose.z],p=[a.x,1.56,a.z];
  const d=Math.hypot(...p.map((x,i)=>x-from[i]));
  // Someone crossing in front of the speaker does not silence the whole
  // conversation. A closed door or the office partition still does.
  return d<8.6&&!behindSolid(from,{p,r:.47,solid:a.id},d,world.acoustics||world);
}
function options(pose,a){
  const d=distance(pose,a);
  return {ambient:true,distance:d,volume:Math.min(1,3/Math.max(1,d)),
    pan:Math.max(-1,Math.min(1,((a.x-pose.x)*Math.cos(pose.yaw)+(a.z-pose.z)*Math.sin(pose.yaw))/Math.max(1,d))),muffled:d>5};
}
const delivery=[
  ['bernard','Vous avez vu, Sylvie ? On tourne à quatre palettes par jour.'],
  ['sylvie','Oui, j’ai vu la facture. À l’unité, le chauffeur gagne plus que nous trois.']
];
const first=[
  ['bernard','Sylvie, j’ai réservé la salle de réunion.'],
  ['sylvie','Vous pouvez aussi me dire bonjour ici.'],
  ['bernard','C’est ici que j’ai réservé.']
];
const pay=[
  ['bernard','Le fixe, c’est cinq. Après, ça dépend de votre implication.'],
  ['sylvie','L’implication, c’est le nombre de palettes dans le camion. Il a découvert le mot hier.']
];
const story=[
  ['jo','Mon premier jour, j’ai demandé où on mettait les palettes vides.'],
  ['jo','Le gars m’a dit « tu verras demain ».'],
  ['jo','C’était moi le gars du lendemain.']
];
const helped=[
  ['jo','Si on est deux à faire mon boulot, je fais quoi de l’autre moitié de ma journée ?'],
  ['jo','C’est bon, j’ai trouvé.']
];
const shared=[
  ['jo','Attends, faut que je revienne les chercher, celles-là.'],
  ['player','Je les ai déjà mises au stock.'],
  ['jo','Oui mais sur le papier j’ai deux voyages.']
];
const emptyCup=[
  ['bernard','Vous avez encore pris une pause ?'],
  ['jo','Non, là j’attends qu’elle commence.']
];
function event(s,v,actors,pose){
  const l=s.line;
  const nearby=id=>actors.find(a=>a.id===id&&distance(a,pose)<5.4);
  const jo=nearby('jo'),boss=nearby('bernard'),sylvie=nearby('sylvie');
  if(v.officeReady&&!v.officeSeen&&boss&&sylvie){
    v.officeSeen=true;
    return l.arrived===s.day?delivery:first;
  }
  if(jo&&v.jo?.plan[0]?.action==='story'&&v.slots.anecdote!==s.day){
    v.slots.anecdote=s.day;
    return story;
  }
  if(jo&&l.helped===s.day&&v.slots.shared!==s.day&&s.zone==='plant'&&!jo.busy){
    v.slots.shared=s.day;
    return l.shared===s.day?shared:helped;
  }
  if(jo&&boss&&v.jo?.task==='coffee'&&v.slots.coffeeTalk!==s.day&&distance(jo,boss)<3.9){
    v.slots.coffeeTalk=s.day;return emptyCup;
  }
  if(jo&&v.jo?.task==='roof'&&s.home.tarp&&v.slots.roof!==s.day){
    v.slots.roof=s.day;
    return [['jo','C’est où que t’as mis la pluie ?'],['jo','Ah oui. Dehors.']];
  }
  if(boss&&sylvie&&v.slots.pay!==s.day&&s.envelopes.some(e=>e.day===s.day)){
    v.slots.pay=s.day;
    return pay;
  }
}
function say(s,v,pose,a,text,speak){
  const opts=options(pose,a);
  opts.name=v.residents[a.id]?.name||(a.id==='player'?'Moi':undefined);
  speak(a.id,text,opts);
  v.rest[a.id]=v.clock+18;
  v.quiet=v.clock+Math.max(4.5,text.length/15)+.25;
}
export function banter(s,dt,{pose,cast,world,speak,busy}){
  const v=s.life;
  if(v.clock<5||busy||v.clock<v.quiet||!world||v.clock<v.scan)return;
  v.scan=v.clock+.44;
  const actors=cast.filter(a=>audible(world,pose,a));
  if(v.conversation?.zone!==s.zone)v.conversation=null;
  if(!v.conversation){
    const script=event(s,v,actors,pose);
    if(script)v.conversation={zone:s.zone,script,next:0};
  }
  const c=v.conversation;
  if(c){
    const [id,text]=c.script[c.next];
    const a=id==='player'?{...pose,id}:actors.find(p=>p.id===id);
    if(!a||distance(a,pose)>6){
      v.conversation=null;
      return;
    }
    say(s,v,pose,a,text,speak);
    c.next++;
    if(c.next===c.script.length){v.conversation=null;v.silence=v.quiet+6;}
    return;
  }
  if(v.clock<8||v.clock<v.silence||s.zone==='plant'&&(!s.contract||v.bernard.task==='office'))return;
  const nearest=actors.filter(a=>!(v.rest[a.id]>v.clock)&&distance(a,pose)<5.5)
    .sort((a,b)=>distance(a,pose)-distance(b,pose));
  for(const a of nearest){
    const resident=v.residents[a.id];
    const line=resident?neighbourLine(s,resident):drawLine(v,a.id,topicFor(s,a,cast));
    if(!line)continue;
    say(s,v,pose,a,line,speak);
    v.silence=v.quiet+8+(v.seed%6);
    break;
  }
}

export function placeBubble({bubble,root,scene,pose,actors,lines}){
  const speaker=actors.find(a=>a.id===lines.id);
  if(speaker&&!lines.mentor&&!audible(scene.world,pose,speaker)||!speaker&&lines.ambient&&lines.id!=='player'){
    bubble.hidden=true;
    return;
  }
  const p=speaker&&scene.renderer.project([speaker.x,1.95,speaker.z]);
  const w=root.clientWidth,h=root.clientHeight;
  const half=bubble.offsetWidth/2+12;
  const x=Math.max(half,Math.min(w-half,p?.visible?p.x:w*.5));
  const top=bubble.offsetHeight+(h<520?48:w<550?79:88);
  const y=Math.max(top,Math.min(h*.494,p?.visible?p.y-12:h*.32));
  bubble.style.left=x+'px';bubble.style.top=y+'px';
  if(speaker&&!p?.visible){
    const side=(speaker.x-pose.x)*Math.cos(pose.yaw)+(speaker.z-pose.z)*Math.sin(pose.yaw);
    bubble.dataset.side=side<0?'left':'right';
  }else delete bubble.dataset.side;
  bubble.classList.toggle('hs-anchored',!!p?.visible&&y<p.y+31);
  bubble.style.setProperty('--tail',Math.max(24,Math.min(2*half-48,(p?.x||x)-x+half-12))+'px');
}
