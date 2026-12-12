import {assign,step,employee,walk,wait,poseOf,distance} from './hs-actors-path.js';
import {drawLine} from './hs-actors-lines.js';

const names=[['Odette','Mireille','Hélène','Samira'],['Gérard','Abdel','Norbert','René'],['Nadia','Annie','Thérèse','Ginette']];
const temperaments=['handy','frugal','dreamer'];
const frontDoors=[-7,-13,-5.012];
const pick=(a,roll)=>a[Math.floor(roll()*a.length)];

export function residents(seed){
  const first=(seed>>>0)%3;
  return Object.fromEntries(names.map((list,i)=>{
    const id='resident'+i,personal=(seed^Math.imul(i+1,25425853))>>>0;
    let state=personal;
    const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    const home=frontDoors[i],name=pick(list,roll),temper=temperaments[(i+first)%3];
    const profile={height:.926+roll()*.154,width:.228+roll()*.068,tempo:.79+roll()*.38,
      skin:pick(['e9a47e','ad603a','d7955e','b8754e'],roll),hair:pick(['483227','8c5947','888174'],roll),
      lip:'7d413a',shirt:'ebd5a5',coat:pick(['8b3042','697241','56487b','824925','355b69','a27731'],roll),
      hat:pick(['8e322e','427467','b05526','443556'],roll),trim:pick(['d2a252','e28262','86b1ae'],roll),
      pants:pick(['463f43','354a52','3e3150'],roll),shoe:pick(['835234','503334','211f25'],roll),
      longHair:i!==1,bag:roll()<.52};
    const tastes=pick(['foot','coffee','rain'],roll);
    return [id,{...employee(id,home,6.739,Math.PI,'street'),seed:personal,home,name,profile,temper,tastes,
      curiosity:roll(),pace:1.04+roll()*.41,next:3+i*3,inside:true,shopping:0,seen:0}];
  }));
}

const observations={
  handy:{
    ordinary:['Avec deux rayons de vélo et une ficelle, je te fais un séchoir.','Mon parapluie, il a commencé comme antenne.'],
    meal:['Le papier du sandwich, ça fait un bon joint de fenêtre.','La croûte, tu peux caler une porte avec.'],
    shelter:['Ton toit, le secret, c’est d’envoyer la flotte chez le voisin.','Tu devrais garder la ficelle. On sait jamais.']
  },
  frugal:{
    ordinary:['Je laisse mon parapluie fermé. Faut pas user les baleines.','J’ai coupé ma sonnette. Ça prend du courant, les visites.'],
    meal:['Un demi maintenant. L’autre moitié demain, un peu grillée.','Je le coupe en quatre. Ça fait moins cher le repas.'],
    shelter:['Même ton paillasson, tu le retournes, il fait deux ans.','Le loyer, c’est au mètre carré ou au kilo ?']
  },
  dreamer:{
    ordinary:['Il paraît que la pluie revient demain. Elle a dû oublier un truc.','J’ai raté le bus de juillet. Je vise celui du printemps.'],
    meal:['Momo assure que c’est complet. Je vois pas les frites.','On m’avait dit jambon beurre. J’ai eu le pain aussi.'],
    shelter:['C’est toi qui as dessiné les plans ou il était déjà plié ?','Tu peux envoyer ton adresse par la poste, avec la maison.']
  },
  roof:['Bien vu, le toit ! La flotte est passée à côté.','Tu vas devoir arroser le paillasson toi-même.'],
  foot:['Même les canards auraient demandé le report du match.','Le stade a une piscine. À la place du terrain.'],
  coffee:['Je bois mon café sur le pas de la porte, ça l’allonge.','Monter le café chez moi ? Au deuxième il est déjà fini.'],
  rain:['J’avais prévu de sortir après l’averse. C’était mardi.','Du beau temps pour demain, ils disaient. Sans préciser lequel.'],
  yesterday:['Toujours là ? Je t’ai croisé hier, t’étais déjà trempé.','Tu te souviens de moi ? On a partagé la même flaque hier.']
};
export function neighbourLine(s,a){
  const v=s.life,known=a.seen>0&&a.seen===s.day-1;
  const topic=known?'yesterday':a.sawRoof?'roof':a.sawHome?'shelter':
    a.plan[0]?.goods?'meal':a.curiosity>.45?a.tastes:'ordinary';
  a.seen=s.day;a.curiosity=(a.curiosity+.37)%1;
  return drawLine(v,a.id,topic,observations[topic]??observations[a.temper][topic]);
}
function leaveHome(a){
  a.inside=false;
  a.sawHome=false;a.sawRoof=false;
  const shortcut=a.temper==='frugal'?-6.878:-7.324;
  assign(a,'grocer',[walk(a.home,5.687),walk(shortcut,5.42),walk(shortcut,-4.821),walk(-7.317,-6.542),
    walk(-7.85,-7.471),wait('queue',.8,Math.PI)]);
}
function returnHome(a){
  const delay=a.temper==='dreamer'?5:a.temper==='handy'?3:1.7;
  const p={goods:true};
  const home=[walk(-6.516,4.582,p)];
  if(a.temper==='handy'||a.curiosity>.4){
    home.push(walk(-3.28,5.378,p),wait('inspect',delay,1.01,{...p,lookTarget:[-1.947,1.353,6.603]}));
  }
  home.push(walk(a.home,5.643,p),walk(a.home,6.77,p));
  assign(a,'return',[walk(-6.438,-8.51,p),walk(-6.573,-5.354,p),...home]);
}
export function neighboursTick(s,dt,sound,pose){
  const v=s.life;
  for(const a of Object.values(v.residents)){
    if(a.inside){
      if(a.next>v.clock||s.minute>1250)continue;
      leaveHome(a);
    }
    const now=a.plan[0];
    if(now?.action==='queue'&&v.customer&&v.customer!==a.id)continue;
    if(now?.action==='inspect'&&a.task==='return'){
      a.sawHome=true;
      a.sawRoof=!!s.home.tarp;
    }
    const done=step(a,dt,a.pace);
    if(!done)continue;
    if(done.action==='queue'){
      v.customer=a.id;
      assign(a,'pay',[walk(-7.887,-8.846),wait('coin',a.temper==='frugal'?3.014:1.812,Math.PI,{coin:true}),
        wait('receive',1.437,Math.PI,{gesture:'offer'})]);
    }else if(done.action==='coin'){
      if(s.zone==='street'&&distance(pose,a)<4)sound('coin');
    }else if(done.action==='receive'){
      a.shopping++;
      a.lastShop=s.day;
      v.customer=null;
      returnHome(a);
    }else if(!a.plan.length){
      a.inside=true;a.next=v.clock+38+(a.seed%56);
    }
  }
}

export function streetActors(v,pose,dialog){
  const actors=Object.values(v.residents).filter(a=>!a.inside&&distance(a,pose)<19).map(poseOf);
  for(const [id,index] of [['momo',0],['dede',1]]){
    const t=(v.clock+index*7.44)%12;
    const merchant={id,x:index?-13:-7,z:-10.393,yaw:index?-.16:.07};
    const buyer=id==='momo'&&v.residents[v.customer];
    const active=dialog?.startsWith(id);
    const fill=t<5&&!buyer;
    const offset=buyer?-.529:fill?.39*Math.sin(Math.PI*t/5):0;
    merchant.x+=offset;
    if(active)Object.assign(merchant,{gesture:'nod',yaw:0,lookTarget:[pose.x,pose.y,pose.z]});
    else if(buyer){
      merchant.lookTarget=[buyer.x,1.439,buyer.z];
      if(buyer.plan[0]?.action==='receive')Object.assign(merchant,{gesture:'offer',prop:'goods',handTarget:[-7.816,1.194,-9.58]});
      else merchant.gesture='wave';
    }else if(fill)Object.assign(merchant,{gesture:'inspect',goods:true,lookTarget:[merchant.x+.3,1.02,-9.918]});
    else Object.assign(merchant,{gesture:t<7?'wave':t<10?'glance':'idle'});
    actors.push(merchant);
  }
  return actors;
}
