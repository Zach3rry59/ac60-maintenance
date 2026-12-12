import {ink,iron,lamp} from './hs-street-kit.js';

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>clamp(n)**2*(3-2*clamp(n));
const stop=[4.35,1.38,3.82];
export const busReady=4.5;
const active=f=>['bus','aboard','end'].includes(f?.stage);

// The vehicle slips past the parked van and the lamppost before pulling in.
function transit({stage,elapsed:t=0}){
  if(stage==='bus'){
    const x=-20*(1-clamp(t/3.6))**2;
    return {x,z:-.59*ease(-x/1.6)-.94*ease((-x-1.6)/5.5),door:ease((t-3.6)/.9)};
  }
  const u=Math.max(0,t-2.4);
  return {x:stage==='end'?32:.77*u*u,z:-.58*ease(u/3),door:1-ease((t-1.2)/.9)};
}

export function busCamera(finale){
  const {x,z}=transit(finale),t=finale.elapsed;
  const step=ease(t/1.14);
  return {x:x+4.35-.34*ease((t-1)/1.28),y:1.62+.32*ease((t-.35)/.56),
    z:z+5.46-3*step,yaw:-.31*ease((t-.8)/1.1)-.37*ease((t-2.65)/2.53),pitch:-.11};
}

export function syncBus(world,finale){
  const aim=world.targets.find(t=>t.id==='bus');
  if(!aim)return;
  const i=world.solids.findIndex(s=>s.id==='line4');
  if(!active(finale)){
    if(i>=0){
      world.solids.splice(i,1);
      Object.assign(aim,{label:'Lire l’horaire',solid:'bus',p:[4.35,1.45,7.49]});
    }
    return;
  }
  // Keep the boarding bay clear even if guidance starts before the arrival.
  if(i<0)world.solids.push({id:'line4',box:[-2.38,5.48,0,2.95,1.38,3.78]});
  aim.p=stop;aim.solid='line4';
  aim.label=finale.stage==='bus'&&finale.elapsed<busReady?'Ligne 4 · Attendre l’ouverture':'Monter dans le bus · Ligne 4';
}

const blue='126f72',cream='f5eacc',gold='ffb62c',trim='97adad';
export function buildBus({group,box,cyl,line}){
  // Continue the road through the opening left by the site fences.
  group('line4Road');
  for(const d of [-1,1]){
    box(21*d,-.16,0,15,.27,12,'39444b');
    for(let i=0;i<5;i++){
      const x=d*(18.65+3.21*i),h=4.8+i%3;
      box(x,h/2,-7.42,3.23,h,3.62,i%2?'856151':'6a5654');
      box(x,h,-7.42,3.32,.19,3.891,iron);
      for(const y of [1.32,3.64])for(const u of [-.77,.77]){
        box(x+u,y,-5.58,.81,1.289,.115,ink);
        box(x+u,y,-5.514,.681,1.138,.036,i%3?'798f98':'d9945e');
      }
    }
  }
  group('line4');
  box(1.55,.29,2.58,7.77,.16,2.32,iron);
  box(1.55,.378,2.58,7.69,.035,2.23,'52606a');
  box(1.55,2.713,2.58,7.79,.325,2.36,cream);
  box(1.48,2.918,2.58,4.38,.139,1.61,trim);
  for(let i=0;i<14;i++)box(.63+i*.118,2.992,2.58,.042,.018,1.3,iron);
  // The door aperture is cut out of both the sill and the belt line.
  for(const d of [-1,1]){
    const z=2.58+1.147*d;
    const belt=(a,b)=>{
      box((a+b)/2,.835,z,b-a,1.034,.085,blue);
      box((a+b)/2,1.173,z,b-a,.25,.096,cream);
      box((a+b)/2,1.015,z,b-a,.057,.105,gold);
      box((a+b)/2,.461,z,b-a,.086,.091,iron);
    };
    belt(-2.328,d>0?3.69:5.397);
    if(d>0)belt(5.01,5.397);
    box(1.55,2.485,z,7.752,.268,.093,ink);
    for(const x of [-2.27,-1.23,.02,1.27,2.52,3.65,5.2]){
      box(x,1.879,z,.108,1.207,.083,ink);
      box(x,1.865,z-d*.048,.054,1.176,.041,trim);
    }
    box(.665,2.19,z,5.86,.049,.067,ink);
    for(const x of [-1.17,2.955]){
      const cap=z+d*.137;
      cyl([x,.451,z-d*.21],[x,.451,cap],.453,ink,20);
      cyl([x,.451,cap],[x,.451,cap+.025*d],.277,trim,16);
      cyl([x,.451,cap],[x,.451,cap+.036*d],.145,iron,14);
      for(let j=0;j<6;j++){
        const u=x+.19*Math.cos(j*Math.PI/3),v=.451+.19*Math.sin(j*Math.PI/3);
        cyl([u,v,cap],[u,v,cap+.044*d],.028,ink,6);
      }
    }
    for(const x of [-1.785,-.566,.64,1.895]){
      const v=2.58+.744*d;
      box(x,.66,v,.117,.528,.228,iron);
      box(x,.913,v,.482,.129,.607,'c06a39');
      box(x-.217,1.158,v,.113,.628,.61,'b05c38');
      box(x-.216,1.485,v,.094,.069,.439,gold);
    }
    line([-2.12,2.298,z-d*.379],[3.59,2.298,z-d*.379],gold,.034);
    for(const x of [-1.23,1.27,3.23])line([x,.401,z-d*.37],[x,2.547,z-d*.37],gold,.026);
    for(let i=0;i<6;i++)box(-1.73+i*.828,2.523,z-d*.765,.505,.031,.087,lamp);
    // A raised route digit travels with the destination display.
    const side=z+.063*d;
    box(3.008,2.505,side,.695,.433,.041,ink);
    for(const [x,y,w,h] of [[-.105,.044,.046,.202],[0,-.041,.277,.049],[.067,0,.048,.314]])
      box(3.008+x,2.505+y,side+.033*d,w,h,.018,gold);
    for(const x of [-2.31,5.38])box(x,1.793,z,.122,1.598,.082,ink);
    box(5.47,.73,z-d*.239,.055,.171,.392,lamp);
    box(-2.392,.824,z-d*.15,.073,.336,.143,'df523e');
    line([5.08,2.372,z],[5.385,2.372,z+.239*d],ink,.031);
    box(5.385,2.23,z+.239*d,.112,.341,.148,iron);
  }
  for(const x of [-2.31,5.38]){
    box(x,.761,2.58,.138,1.09,2.26,blue);
    box(x,.38,2.58,.186,.171,2.293,iron);
    box(x,1.135,2.58,.161,.156,2.305,cream);
  }
  box(5.372,2.435,2.58,.121,.348,2.251,ink);
  box(-2.282,2.433,2.58,.151,.293,2.28,ink);
  for(const [z,y,w,h] of [[.092,.045,.045,.19],[0,-.033,.257,.042],[-.061,0,.047,.269]])
    box(5.455,2.435+y,2.58+z,.035,h,w,gold);
  for(let i=0;i<6;i++)box(5.47,.638+i*.048,2.58,.032,.024,.98,ink);
  box(4.35,.336,3.741,1.304,.083,.194,gold);
  for(const x of [3.696,5.004])line([x,.387,3.563],[x,2.489,3.563],gold,.031);
  box(4.869,1.178,1.895,.468,.272,.729,ink);
  box(4.198,.867,1.956,.536,.914,.566,iron);
  cyl([4.266,1.16,1.947],[4.266,1.61,1.947],.218,'254563',10);
  cyl([4.292,1.621,1.947],[4.292,1.868,1.947],.136,'bf865f',10);
  cyl([4.292,1.818,1.947],[4.292,1.94,1.947],.149,'243746',10);
  for(const d of [-1,1])line([4.268,1.494,1.947+d*.203],[4.67,1.395,1.947+d*.169],'254563',.078);
  for(const d of [-1,1]){
    group(d>0?'line4Right':'line4Left');
    const x=4.35+d*.323;
    box(x,.695,3.788,.646,.693,.049,blue);
    box(x,1.019,3.791,.646,.052,.054,gold);
    for(const dir of [-1,1])box(x+dir*.297,1.367,3.789,.058,2.064,.068,ink);
    box(x,2.352,3.789,.64,.082,.062,ink);
    box(x-d*.19,1.293,3.831,.035,.373,.037,gold);
  }
}

export function animateBus(p,finale){
  const show=active(finale);
  p.line4Road.visible=p.line4.visible=p.line4Left.visible=p.line4Right.visible=show;
  p.hsBarricades.visible=p.hsEndWindows.visible=!show;
  p.hsEndWindows.tint=p.hsDownpipe.tint=p.hsArchitecture.tint;
  p.hsLampPost.tint=p.hsArchitecture.tint;
  p.hsBarricades.tint=p.hsArchitecture.tint;
  if(!show)return;
  const {x,z,door}=transit(finale);
  p.line4.shift=[x,0,z];
  p.line4Left.shift=[x-.682*door,0,z+.096*door];
  p.line4Right.shift=[x+.682*door,0,z+.096*door];
  p.hsClouds.tint=[1.58,1.64,1.73];
  for(const name of ['hsArchitecture','hsRoad','hsWorks','hsBus','hsBox','hsYard'])p[name].tint=[1.22,1.16,1.04];
}
