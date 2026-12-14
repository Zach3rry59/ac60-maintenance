import {buildLoose,animateLoose,isDetailed} from './hs-bench-view.js';
import {canalWorld,canalSigns,buildCanal,animateCanal,canalActors,syncCanal} from './hs-canal-street.js';
import {worldId,siteNames} from './hs-canal.js';
import {syncBus,busCamera} from './hs-bus.js';
import {raining} from './hs-shelter-state.js';
import {buildLoad,animateLoad} from './hs-load-view.js';
import {installSafety} from './hs-intervention.js';
import {buildBarriers,barrierSigns,animateBarriers} from './hs-barriers.js';
import {syncShops,shopFrame} from './hs-errands-state.js';
import {streetView,joIntro} from './hs-street.js';
import {createFpsRenderer} from './ac60-fps-renderer.js';
import {buildHands} from './ac60-hands.js';
import {kitHands,buildKitHands} from './hs-toolkit-view.js';
import {vatGesture,meterRange} from './hs-meter-motion.js';
import {buildActors,animateActors} from './hs-actors.js';
import {streetSigns,streetWorld,buildStreet,animateStreet,isSheltered} from './hs-street.js';
import {face,looseObjects} from './hs-walk.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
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
  if(kind==='beer'||kind==='can'||kind==='soda'||kind==='plastic'||kind==='bottle'){
    g.cyl([0,-.045,0],[0,.087,0],.04,kind==='beer'?'d5a522':kind==='can'?'ae5833':kind==='soda'?'ed9939':'357864',12);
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
const kinds=['phone','badge','paper','book','can','beer','bread','smokes','bottle','plastic','parcel','order','sandwich','soap','soda','tarp','board','staple6','staple8','measure','sign','bucket','broom'];
function objects(g){
  buildHands(g);buildKitHands(g);
  for(const kind of kinds){
    Object.assign(g.group('view:'+kind),{viewModel:true,castsShadow:false,visible:false});prop(g,kind);
  }
  for(let i=0;i<12;i++){
    for(const k of ['book','can','parcel','badge','sign']){
      g.group('dropped'+i+k);
      if(k==='sign'){
        g.box(0,0,0,.77,.082,.319,'efc969');
        for(const z of [-.088,-.03,.026,.087])g.box(0,.044,z,.52,.008,.021,'48332a');
      }else prop(g,k);
    }
  }
}

export function mountScene(host,{s,inv,opt,plant,voices,life}){
  const outside=s.zone==='street',city=!!s.canal,quay=city&&outside;
  const world=outside?structuredClone(quay?canalWorld:streetWorld):plant.world;
  if(quay)syncCanal(world,s);else if(outside)syncBus(world,s.finale);
  world.targets=world.targets.filter(t=>!t.item);
  const inLine=!!s.canal?.production;
  const syncSafety=inLine?plant.update:installSafety(world,s);
  if(!city)life.install(world);
  const canvas=document.createElement('canvas');canvas.tabIndex=0;
  canvas.ariaLabel=plant.recipe?.name||(city?(quay?'Le Canal':siteNames[s.canal.site]):outside?'Rue des Ateliers':'Atelier de Bernard');host.replaceChildren(canvas);
  const hands=kitHands(host,s,inv,{vatGesture,meterRange}),items=looseObjects(inv,worldId(s),world);
  const renderer=createFpsRenderer(canvas,{
    assembly(g){
      if(quay)buildCanal(g);else if(outside)buildStreet(g);else plant.assembly(g);
      if(!city)life.build(g);
      objects(g);buildLoose(g);buildLoad(g);
      if(!outside&&!inLine)buildBarriers(g);
    },
    signs:[...(quay?canalSigns:outside?streetSigns:plant.signs),...(city?[]:life.signs()),...(outside||inLine?[]:barrierSigns())],populate:parts=>hands.register(parts),quality:()=>opt.quality,
    animate(p,f,pose,_,cam){
      if(quay)animateCanal(p,f,pose);else if(outside)animateStreet(p,f,pose);else plant.animate(p,f,pose);
      if(!city)life.animate(p,f);
      animateActors(p,f,f.actors,cam);
      animateLoad(p,s,f,pose,world,cam);
      if(!outside&&!inLine)animateBarriers(p,s,pose,f);
      animateLoose(p,inv,items.ground,!outside&&!city,f.aim);
      for(let i=0;i<12;i++){
        const target=items.ground[i],kind=target?.item.kind;
        const show=isDetailed(kind)?'':outside&&!city&&['phone','can'].includes(kind)&&['can','phone'].includes(target?.item.id)?'':kind==='book'?'book':
          kind==='sign'?'sign':['beer','can','soda','plastic','bottle'].includes(kind)?'can':['badge','phone','paper'].includes(kind)?'badge':'parcel';
        for(const k of ['book','can','parcel','badge','sign']){
          const part=p['dropped'+i+k];part.visible=!!target&&show===k;
          if(part.visible&&k==='sign'){
            const angle=target.item.angle||0,c=Math.cos(angle),v=Math.sin(angle);
            part.matrix=[c,0,-v,0,0,1,0,0,v,0,c,0,target.p[0],target.p[1]-.052,target.p[2],1];
          }else if(part.visible)part.shift=target.p;
        }
      }
      hands.draw(cam,f,pose,!f.dropView&&!['cinema','ending','tracking'].includes(f.dialog)&&!f.invitation&&!s.line.hands.length&&s.scene==='walk'&&!f.dawn?.busy&&!f.workbench&&!f.measuring,false);
    }
  });
  const targets=Object.fromEntries(world.targets.map(t=>[t.id,t]));
  function setTargets(){
    if(quay)return syncCanal(world,s);
    if(!outside)return syncSafety();
    syncBus(world,s.finale);
    syncShops(s,inv,targets);
    if(targets.phone)targets.phone.hidden=inv.object('phone').place!=='home';
    targets.can.hidden=inv.object('can').place!=='street';
    targets.coins.hidden=!(s.recycler.coins>0);
    targets.bed.label=s.shift==='active'?'Finir le service et dormir':'Se coucher';
  }
  setTargets();
  const physical=(id,place)=>inv.object(id)?.place===place||items.ground.find(t=>t.item.id===id)?.p||false;
  function draw(pose,{t,dt,talk,dawn,dialog,aim}){
    setTargets();items.step(dt);
    const actors=city?(quay?canalActors(s,pose):plant.actors()):life.actors(plant.actors(),{pose,dialog,introJo:s.scene==='intro'?joIntro(dawn):null})
      .filter(actor=>dialog!=='roof'||actor.id!=='jo');
    const f={aim,canal:s.canal,t,dt,dawn,actors,dialog,finale:s.finale,workbench:dialog==='roof',measuring:dialog==='meter',low:opt.quality==='low',reduced:opt.reduced,night:s.minute>=1080,rain:raining(s),
      ...s.home,...shopFrame(s,inv),phone:physical('phone','home'),can:physical('can','street'),coins:s.recycler.coins>0,
      cents:s.recycler.pending,binOpen:dialog==='bin',liftRoof:dialog==='roof'?1:0};
    // The pair have left their desks. The player's stored pose stays at the door.
    f.invitation=!outside&&talk?.scene==='invitation';
    const portrait=canvas.clientWidth<canvas.clientHeight;
    f.dropView=!outside&&!dialog&&!opt.reduced&&s.line.fallen?.length&&s.line.fallTime<1;
    const camera=plant.focus?.(portrait)|| (f.dropView?looking(-2.01,1.67,1.54,[-3.35,1.17-.83*s.line.fallTime,-2.14]):
      s.finale?.stage==='escort'?looking(-4.85,1.95,10.10,[-1.60,1.20,8.50]):
      outside&&['aboard','end'].includes(s.finale?.stage)?busCamera(s.finale):
      quay?pose:outside?streetView(f,s,pose):f.invitation?
      looking(-2,1.52,portrait?10.28:9.78,[-2,1.19,7.94]):pose);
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
  return {world,canvas,hands,items,targets,draw,renderer,dry:pose=>city||!outside||isSheltered(pose.x,pose.z),
    destroy(){renderer.destroy();canvas.remove();}};
}
