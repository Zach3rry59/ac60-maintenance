import {createFpsRenderer} from './ac60-fps-renderer.js';
import {buildHands,firstPerson} from './ac60-hands.js';
import {buildActors,animateActors} from './hs-actors.js';
import {streetSigns,streetWorld,buildStreet,animateStreet,isSheltered} from './hs-street.js';
import {face,looseObjects} from './hs-walk.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,k)=>a+(b-a)*ease(k);
const looking=(x,y,z,p)=>({x,y,z,...face({x,y,z},p)});
const people=[{id:'momo',x:-7,y:0,z:-10.28,yaw:.07},{id:'dede',x:-13,y:0,z:-10.28,yaw:-.16}];

export function cover(canvas,opt){
  const renderer=createFpsRenderer(canvas,{assembly(g){buildStreet(g);buildActors(g,['jo','momo','dede']);},signs:streetSigns,
    populate(){},quality:()=>opt.quality,animate(p,f,pose){
      const k=ease((f.t-1.6)/3.2);
      animateStreet(p,f,pose);
      animateActors(p,f,[...people,{id:'jo',x:-1.45-3.68*k,z:-4.98,walk:k>0&&k<1?1:0,
        yaw:k>0&&k<1?-1.57:Math.PI,gesture:k===1&&f.t<6?'press':'check',progress:ease((f.t-4.8)/.5),
        handTarget:f.t>4.8&&f.t<6?[-5.2,2.14,-5.61]:null}]);
    }});
  let raf,last=0,start=performance.now();
  function draw(now){
    raf=requestAnimationFrame(draw);
    if(document.hidden||now-last<(opt.reduced?200:48))return;
    last=now;const t=(now-start)/1000,pan=opt.reduced?0:Math.sin(t*.16)*.36;
    const portrait=canvas.clientWidth<canvas.clientHeight;
    const pose=portrait?looking(.6,1.52,6.16,[-1.28,1.11,-5.2]):looking(.36+pan,1.47,6.28,[-5.19,1.35,-4.88]);
    renderer.draw(pose,{}, {t,phone:true,can:true,night:true,reduced:opt.reduced,low:opt.quality==='low'});
  }
  raf=requestAnimationFrame(draw);
  return ()=>{cancelAnimationFrame(raf);renderer.destroy();};
}

function prop(g,kind){
  if(kind==='can'||kind==='soda'||kind==='plastic'||kind==='bottle'){
    g.cyl([0,-.045,0],[0,.087,0],.04,kind==='can'?'ae5833':kind==='soda'?'ed9939':'357864',12);
    g.cyl([0,.086,0],[0,.094,0],.038,'e6ddc9',12);
    if(kind==='plastic'||kind==='bottle')g.cyl([0,.09,0],[0,.153,0],.02,'5e9575',12);
  }else if(kind==='phone'||kind==='badge'||kind==='paper'||kind==='book'){
    const mobile=kind==='phone',book=kind==='book',w=mobile?.089:book?.18:.125;
    g.box(0,.045,0,w,.17,book?.044:.013,mobile?'1a2636':book?'a9552f':'ebdcbc');
    const z=book?.024:.008;
    g.box(0,.07,z,w*.88,.06,.003,mobile?'398996':'23565e');
    for(let i=0;i<3;i++)g.box(0,.02-.015*i,z,w*.77,.006,.003,'92876d');
    if(mobile)g.rod([-.032,.12,.011],[.02,.024,.011],.002,'dae4e6');
  }else{
    const c=({tarp:'2d878f',soap:'9aedc6',sign:'e1a025',sandwich:'c89451',bucket:'7f8988'})[kind]||'b3865a';
    g.box(0,.045,0,.168,.151,.078,c);g.box(0,.07,.041,.132,.052,.003,'efdbaf');
    g.box(-.038,.045,.045,.014,.15,.003,'904d2a');
  }
}
const kinds=['phone','badge','paper','book','can','bottle','plastic','parcel','sandwich','soap','soda','tarp','board','staple6','staple8','measure','sign','bucket','broom'];
function objects(g){
  buildHands(g);
  for(const kind of kinds){
    Object.assign(g.group('view:'+kind),{viewModel:true,castsShadow:false,visible:false});prop(g,kind);
  }
  for(let i=0;i<12;i++){
    for(const k of ['book','can','parcel','badge']){
      g.group('dropped'+i+k);prop(g,k);
    }
  }
}

export function introCamera(t,f,skipMotion){
  if(skipMotion)return streetWorld.spawn;
  if(t<5){
    const shift=ease((t-2.6)/1.07)*.39;
    f.tinShift=[shift,0,0];
    const dt=t<1.6?t-.49:t<3.6?t-1.86:t-3.78;
    f.drop=dt>=0&&dt<.76?[-.87+(t<1.6?0:t<3.6?.36:.18),1.37-2.14*dt*dt,6.52]:null;
    return looking(-1.11,.42,5.79,[-.84+shift*.5,.37,6.55]);
  }
  if(t<8)return looking(mix(.86,.28,(t-5)/3),1.01, mix(5.52,3.55,(t-5)/3),[-1.75,.79,7.15]);
  if(t<11.5)return looking(-1.63,1.43,-2.16,[-.99,1.58,-5.22]);
  return looking(mix(-1.63,0,(t-11.5)/3),1.62,mix(-2.16,7.15,(t-11.5)/3),[-.92,1.54,-5.22]);
}

export function mountScene(host,{s,inv,opt,plant,voices}){
  const outside=s.zone==='street';
  const world=outside?structuredClone(streetWorld):plant.world;
  world.targets=world.targets.filter(t=>!t.item);
  const canvas=document.createElement('canvas');canvas.tabIndex=0;
  canvas.ariaLabel=outside?'Rue des Ateliers':'Atelier de Bernard';host.replaceChildren(canvas);
  const hands=firstPerson(host,inv),items=looseObjects(inv,s.zone,world);
  const renderer=createFpsRenderer(canvas,{
    assembly(g){
      if(outside)buildStreet(g);else plant.assembly(g);
      buildActors(g,outside?['jo','momo','dede']:['jo','bernard','sylvie']);objects(g);
    },
    signs:outside?streetSigns:plant.signs,populate:parts=>hands.register(parts),quality:()=>opt.quality,
    animate(p,f,pose,_,cam){
      if(outside)animateStreet(p,f,pose);else plant.animate(p,f,pose);
      animateActors(p,f,f.actors);
      for(let i=0;i<12;i++){
        const target=items.ground[i],kind=target?.item.kind;
        const show=outside&&['phone','can'].includes(kind)&&['can','phone'].includes(target?.item.id)?'':kind==='book'?'book':
          ['can','soda','plastic','bottle'].includes(kind)?'can':['badge','phone','paper'].includes(kind)?'badge':'parcel';
        for(const k of ['book','can','parcel','badge']){
          const part=p['dropped'+i+k];part.visible=!!target&&show===k;
          if(part.visible)part.shift=target.p;
        }
      }
      hands.draw(cam,f,pose,!f.invitation&&(s.scene==='walk'||s.scene==='intro'&&f.intro>2.42&&f.intro<3.78),false);
    }
  });
  const targets=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  function setTargets(){
    if(!outside)return;
    targets.phone.hidden=inv.object('phone').place!=='home';
    targets.can.hidden=inv.object('can').place!=='street';
    targets.coins.hidden=!(s.recycler.coins>0);
    targets.jo.hidden=!!s.contract;
    targets.bed.label=s.shift==='active'?'Finir le service et dormir':'Se coucher';
  }
  setTargets();
  const physical=(id,place)=>inv.object(id)?.place===place||items.ground.find(t=>t.item.id===id)?.p||false;
  function draw(pose,{t,dt,talk,intro,dialog}){
    setTargets();items.step(dt);
    const actors=outside?[...people]:plant.actors();
    if(outside&&!s.contract){
      actors.push({id:'jo',x:-.68,y:0,z:-4.88,yaw:intro>7&&intro<11.8?Math.PI:0,
        gesture:intro>8&&intro<11.8?'staple':intro>0?'check':'idle',progress:ease((intro-9)/1.5),coffee:intro<9});
    }
    const f={t,dt,intro,actors,low:opt.quality==='low',reduced:opt.reduced,night:s.minute>=1080,rain:true,
      ...s.home,phone:physical('phone','home'),can:physical('can','street'),coins:s.recycler.coins>0,
      cents:s.recycler.pending,binOpen:dialog==='bin',liftRoof:dialog==='roof'?1:0};
    // The pair have left their desks. The player's stored pose stays at the door.
    f.invitation=!outside&&talk?.scene==='invitation';
    const portrait=canvas.clientWidth<canvas.clientHeight;
    const camera=s.scene==='intro'?introCamera(intro,f,opt.reduced):f.invitation?
      looking(-2,1.52,portrait?10.28:9.78,[-2,1.19,7.94]):pose;
    for(let i=0;i<actors.length;i++){
      const actor=actors[i];
      if(f.invitation&&['sylvie','bernard'].includes(actor.id)){
        const side=actor.id==='bernard'?1:-1;
        Object.assign(actor,{x:-2+side*.49,z:7.94,yaw:-side*1.04,receiver:false,handTarget:null,
          lookTarget:[-2-side*.49,side>0?1.50:1.62,7.94]});
      }
      actors[i]={...actor,...talk?.pose?.(actor.id),talk:voices.amplitude(actor.id),lookTarget:actor.lookTarget||actor.handTarget||[camera.x,camera.y,camera.z]};
    }
    renderer.draw(camera,{},f);
    return actors;
  }
  return {world,canvas,hands,items,targets,draw,renderer,dry:pose=>!outside||isSheltered(pose.x,pose.z),
    destroy(){renderer.destroy();canvas.remove();}};
}
