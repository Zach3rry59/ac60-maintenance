import {ink,iron,brass} from './hs-street-kit.js';

// Modelled at the origin. The owner of each item supplies its current position.
export function streetProps({group,box,cyl,line,patch}){
  group('hsPhone');
  box(0,0,0,.131,.028,.218,ink);
  box(0,.014,0,.111,.007,.183,'5da1aa');
  for(const z of [-.036,-.025])box(0,.02,z,.003,.002,.003,'e4f8e6');
  box(0,.019,.053,.108,.002,.071,'75905d');
  box(.003,.021,.029,.079,.003,.047,'ffddb2');
  box(-.017,.023,.024,.021,.003,.017,iron);
  box(.021,.023,.035,.012,.003,.033,iron);
  box(-.008,.022,.053,.015,.003,.012,ink);
  for(let i=0;i<2;i++)box(.031+i*.008,.019,-.076,.005,.002,.008+i*.005,'fff1c4');
  for(const [x,z] of [[-.052,-.066],[.035,-.086],[.012,.05],[-.045,.019]]){
    line([-.019,.023,-.031],[x,.024,z],'cbebdf',.0013);
  }
  patch(0,.026,0,[[-.067,-.051],[-.012,-.11],[.02,-.11],[-.067,-.016]],'c9b986');
  box(0,.015,-.099,.028,.002,.005,iron);
  group('hsCan');
  cyl([0,-.071,0],[0,.071,0],.053,'cb4426',10);
  for(const y of [-.076,.067])cyl([0,y,0],[0,y+.01,0],.052,'dddcbb',10);
  for(const y of [-.039,.016])cyl([0,y,0],[0,y+.019,0],.055,'fba53e',10);
  cyl([0,.076,.018],[0,.078,.018],.017,ink,8);
  box(0,.08,-.013,.018,.004,.03,iron);
  group('hsCoins');
  for(const [x,y,z] of [[-.112,-.055,-.002],[.051,-.051,-.008],[-.045,-.04,.015]]){
    cyl([x,y,z],[x,y+.016,z],.05,brass,10);
    cyl([x,y+.016,z],[x,y+.018,z],.033,'ffdf7b',10);
  }
  // One crossing, triggered by proximity. No loot, collision or saved state.
  group('hsRat');
  box(0,.092,0,.242,.11,.134,'654944');
  box(.139,.099,0,.128,.081,.099,'816257');
  box(.212,.1,0,.042,.054,.072,'b57c69');
  for(const s of [-1,1]){
    box(.148,.119,.052*s,.026,.026,.013,ink);
    box(.081,.156,.044*s,.054,.065,.028,'b06b64');
    for(const x of [-.085,.087])box(x,.031,.047*s,.054,.049,.043,'ba7664');
  }
  line([-.111,.063,0],[-.266,.039,-.014],'925854',.016);
  line([-.266,.039,-.014],[-.361,.027,.059],'925854',.012);
  line([.219,.08,-.162],[.228,.133,.206],'edac46',.022);
}

export function positionProps(p,frame,points,pose){
  for(const id of ['phone','can','coins']){
    const part=p['hs'+id[0].toUpperCase()+id.slice(1)];
    const location=frame[id];
    part.visible=!!location;
    if(location)part.shift=Array.isArray(location)?location:points[id];
  }
  const {t=0,reduced}=frame,rat=p.hsRat;
  if(rat.started===undefined&&Math.hypot(pose.x+11.5,pose.z-2.27)<4.4)rat.started=t;
  const age=t-rat.started;
  rat.visible=!reduced&&age>=0&&age<1.46;
  if(rat.visible)rat.shift=[-13.628+2.878*age,.044*Math.abs(Math.sin(age*21)),2.961-.855*Math.sin(age*2.15)];
}
