import {buildActors} from './hs-actors.js';
import {employee,distance} from './hs-actors-path.js';
import {shiftTick,staff} from './hs-actors-shift.js';
import {residents,neighboursTick,streetActors,neighbourLine} from './hs-actors-neighbours.js';
import {installBreakRoom,breakSigns,breakRoom,streetDetails,animateBreakRoom} from './hs-actors-places.js';
import {banter} from './hs-actors-banter.js';
import {mentorReply} from './hs-mentor.js';
import {escortIds,escortCast,finalScene,buildEscortDoor,animateEscortDoor} from './hs-escort.js';
export {placeBubble} from './hs-actors-banter.js';

const idle={id:'jo',x:-2.85,z:-.87,yaw:0};
const alerted=s=>['shock','fuse'].includes(s.safety?.alert?.kind);
function warn(a,pose){
  if(a.distance>7||(pose.z<5.12&&a.z>5.3&&a.x> -3.55))return;
  a.alarm=true;
  a.lookTarget=[pose.x,pose.y,pose.z];
  if(a.gesture==='carry'||a.busy)return;
  // The left palm is free. Keep a cup or a receiver in the other hand.
  a.gesture=a.id==='sylvie'?'search':'stop';
  a.progress=1;
  if(a.id==='sylvie')a.receiver=true;
  if(a.distance>.32)a.yaw=Math.atan2(pose.x-a.x,pose.z-a.z);
}
function initial(s){
  const seed=s.seed??Math.floor(Math.random()*4294967296);
  const jo=!s.contract&&s.zone==='street'?{...employee('jo',-1.84,3.90,0,'street'),task:'intro'}:null;
  return {day:s.day,clock:0,seed,slots:{},bags:{},rest:{},silence:0,quiet:0,scan:0,jo,
    sylvie:employee('sylvie',-2,6.12),bernard:employee('bernard',1.41,6.13,-.17),
    residents:residents(seed),wc:null,cups:0,jet:0,door:1,window:0,paper:0,calling:0};
}
export function createLife({s,inv,sound=()=>{},notify=()=>{},speak=()=>{}}){
  const v=s.life??=initial(s);
  let world,targets,solids,attention;
  const outside=()=>s.zone==='street';
  const ids=()=>outside()?['jo','momo','dede',...Object.keys(v.residents)]:['jo','sylvie','bernard'];
  const can=()=>inv.at('busShelf');
  function install(scene){
    world=scene;
    if(outside()){
      for(const a of Object.values(v.residents))world.targets.push({
        id:a.id,label:'Parler à '+a.name,p:[a.x,1.43,a.z],r:.373,range:2.396,solid:a.id,hidden:true
      });
      world.targets.push({id:'savedCan',label:'Ramasser la canette de Jo',p:[3.664,.606,7.146],r:.225,range:2.37,hidden:!can()});
      world.solids.push({id:'ashtray',box:[5.05,5.35,0,.8,7.073,7.378]});
    }else if(!world.targets.some(t=>t.id==='wc'))installBreakRoom(world);
    targets=Object.fromEntries(world.targets.map(t=>[t.id,t]));
    solids=Object.fromEntries(world.solids.map(b=>[b.id,b]));
    world.acoustics={solids:world.solids.filter(b=>!ids().includes(b.id))};
    for(const id of ids()){
      if(!solids[id]){
        solids[id]={id,box:[0,0,-1,-1,0,0]};
        world.solids.push(solids[id]);
      }
    }
  }
  function actors(plant=[],{pose=world.spawn,dialog,introJo}={}){
    const jo=plant.find(a=>a.id==='jo')||idle;
    const escort=finalScene(s);
    const cast=escort?(outside()?[]:escortCast(s.finale)):
      s.finale?.stage==='summons'&&!outside()?[
        {id:'sylvie',x:-2,z:6.12,yaw:0,gesture:'wave',lookTarget:[pose.x,pose.y,pose.z]},
        {id:'bernard',x:1.41,z:6.13,yaw:-.17,gesture:'tie',lookTarget:[1.32,.93,6.84]},
        {...jo}
      ]:staff(s,jo,introJo,pose);
    if(outside())cast.push(...streetActors(v,pose,dialog));
    for(const id of ids()){
      const a=cast.find(p=>p.id===id),body=solids[id],t=targets[id];
      if(t)t.hidden=!a||escort;
      if(!a){body.box=[0,0,-1,-1,0,0];continue;}
      a.distance=distance(a,pose);
      if(escort){body.walkThrough=true;continue;}
      if(!outside()&&alerted(s))warn(a,pose);
      else if(id==='jo'||id==='bernard'){
        // The last reply stays on screen after closing the errand sheet.
        if(dialog===id)attention={id,until:v.clock+4.4};
        if(attention?.id===id&&v.clock<attention.until&&a.distance<3){
          a.lookTarget=[pose.x,pose.y,pose.z];
          a.facePlayer=!a.busy&&!a.handTarget&&a.gesture!=='carry'&&
            !(id==='jo'?v.jo:v.bernard.plan.length);
        }
      }
      const h=id==='bernard'?1.86:id==='sylvie'?1.64:1.75;
      if(t){
        t.p[0]=a.x;t.p[1]=h*.81;t.p[2]=a.z;
        if(id==='jo')t.label=v.jo?.task==='beer'?'Écouter Jo':'Parler à Jo';
      }
      // A walker yields if the player is already on their path. Otherwise an
      // overlap can wedge the player's collision circle against the counter.
      body.box=[a.x-.182,a.x+.182,0,h,a.z-.161,a.z+.161];
      body.walkThrough=a.distance<.423;
    }
    if(outside())targets.savedCan.hidden=!can();
    else{
      targets.wc.label=v.wc||v.reserved?'WC · Occupé':'Utiliser les WC';
      targets.bell.label=v.sylvie.plan.length?'Rappeler Sylvie':'Sonner';
    }
    return cast;
  }
  function tick(dt,pose,{jo=idle,busy=false,invite}={}){
    if(s.finale?.stage==='summons'||finalScene(s)){
      v.conversation=null;v.officeReady=false;
      return;
    }
    if(s.scene!=='walk'||!Number.isFinite(dt)||dt<=0||dt>.5)return;
    v.clock+=dt;
    if(alerted(s)){
      v.conversation=null;v.silence=v.quiet=v.clock+8;
      return;
    }
    mentorReply(s,speak);
    const fx=id=>{if(!outside())sound(id);};
    shiftTick(s,dt,pose,{jo,sound:fx,inv,invite});
    neighboursTick(s,dt,sound,pose);
    if(world){
      const cast=actors([jo],{pose});
      banter(s,dt,{pose,cast,world,speak,busy});
    }
  }
  function use(id,{satisfy}={}){
    if(s.finale?.stage==='summons'||finalScene(s))return false;
    const a=v.residents[id];
    if(a){
      speak(id,neighbourLine(s,a),{name:a.name});
      v.rest[id]=v.clock+18;
    }else if(id==='wc'){
      if(v.wc||v.reserved)notify('Occupé · Le verrou passe au vert dès que la place se libère.');
      else{
        sound('click');satisfy(s,'wc');v.wc='player';v.relief=3.55;
        notify('Verrou tiré. Pense au lavabo à côté de la porte.');
      }
    }else if(id==='sink'){
      if(v.wc==='player')notify('Une seconde, la chasse se remplit.');
      else{sound('wash');satisfy(s,'sink');v.jet=2.3;notify('Les mains sont propres. Le robinet goutte encore.');}
    }else if(id==='savedCan'){
      if(inv.at('main'))notify('Range d’abord ton objet.');
      else if(can()&&inv.hold(can())!==false)notify('Canette vide de Jo · Recyc’Thune la reprend.');
    }else if(id==='bell'&&v.sylvie.plan.length&&v.sylvie.task!=='invite'){
      if(!s.facts.recallSylvie)sound('glass');
      s.facts.recallSylvie=true;notify('Sylvie revient à l’accueil.');
    }else if(id==='jo'&&v.jo?.mentorBreak&&s.safety?.loan){
      speak('jo','Là, je surveille le niveau de café. Le reste, c’est toi.');
    }else if(id==='jo'&&v.jo?.task==='beer'){
      const atShelter=v.jo.zone==='street'&&v.jo.z>5.6;
      speak('jo',atShelter?'Et devine qui c’est qui m’a formé ? Personne. J’ai eu le poste tout de suite.':'Je te raconte à l’abri du bus. Viens.');
    }else return false;
    return true;
  }
  return {install,tick,actors,use,
    signs:()=>outside()?[]:breakSigns,
    build(g){
      buildActors(g,outside()?ids():[...ids(),...escortIds],v.residents);
      if(outside())streetDetails(g);
      else{breakRoom(g);buildEscortDoor(g);}
    },
    animate(parts){
      if(outside())parts.savedCan.visible=!!can();
      else{animateBreakRoom(parts,v);animateEscortDoor(parts,s.finale);}
    }
  };
}
