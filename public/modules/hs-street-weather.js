// The same roof footprints exclude rain geometry and determine player exposure.
export function isSheltered(x,z){
  return x>=-16&&x<=-4&&z<=-4.73||
    x>=1.6&&x<=5.7&&z>=6.24&&z<=7.78||
    x>=-3.03&&x<=-.59&&z>=6.45&&z<=8.37;
}

export function weather(k){
  const {group,face,rng,pick,patch}=k;
  // Distant banks stay outside the play area and move with the eye.
  const sky=group('hsClouds');
  sky.castsShadow=false;
  for(let i=0;i<16;i++){
    const ray=(j,y)=>[29*Math.cos(j*Math.PI/8),y,29*Math.sin(j*Math.PI/8)];
    const p=(j,y)=>ray(j,y+Math.sin(j*2.9)*.593);
    face([ray(i,-9),ray(i+1,-9),p(i+1,6),p(i,6)],'657d88');
    face([p(i,6),p(i+1,6),p(i+1,11),p(i,11)],'566976');
    face([p(i,11),p(i+1,11),[0,25,0]],'3f5367');
  }
  // Two staggered bands per density. All drops in one band move in a
  // single draw call. A band wraps when its top has reached the pavement.
  for(let band=0;band<4;band++){
    const rain=group('hsRain'+band);
    rain.castsShadow=false;
    for(let i=0;i<490;i++){
      const x=-17.5+rng()*27,z=-5.821+rng()*15.29,y=rng()*7;
      if(isSheltered(x,z)||isSheltered(x-.2,z)||isSheltered(x+.2,z))continue;
      const d=.105+rng()*.148,w=.004+rng()*.005,c=pick(['849ca8','709097','8aabbd']);
      const a=[x,y,z],b=[x+w,y,z+w],u=[x+.026*d,y+d,z];
      face([a,b,u],c,null,0);
    }
  }
  for(let layer=0;layer<2;layer++){
    const spray=group('hsSplash'+layer);
    spray.castsShadow=false;
    for(const [x,z] of [[-8.19,-3.15],[-2.2,-2.16],[3.137,.138],[1.84,3.54],[-4.53,2.56],[6.88,2.597],[-13.65,-2.664]]){
      for(let j=0;j<4;j++){
        const a=x+(rng()-.5)*.8,b=z+(rng()-.5)*.3;
        for(let i=0;i<5;i++){
          const v=(j,r)=>[Math.cos(j*1.257)*r,Math.sin(j*1.257)*r];
          patch(a,.023,b,[v(i,.055),v(i+1,.055),v(i+1,.042),v(i,.042)],'b3c9c7');
        }
      }
    }
  }
}

export function animateWeather(p,frame,pose){
  const {rain=true,low=false,night=false,reduced=false,t=0}=frame;
  const time=reduced?0:t;
  p.hsClouds.shift=[pose.x,pose.y,pose.z];
  for(let i=0;i<4;i++){
    const band=p['hsRain'+i];
    band.visible=rain&&!reduced&&(!low||i<2);
    const y=7-(time*(i<2?5.8:7.1)+i*7)%14;
    band.shift=[y*.026,y,0];
  }
  for(let i=0;i<2;i++)p['hsSplash'+i].visible=rain&&!reduced&&Math.floor(time*6)%2===i;
  p.hsBasinLeak.visible=rain&&!reduced;
  p.hsDrainLeak.visible=p.hsBasinLeak.visible;
  p.hsDrainLeak.shift=[0,.572+.114-(time*1.942)%.114,0];
  p.hsBasinLeak.shift=[-9.36,.282+.63-(time*2.79)%.63,-5.302];
  p.hsNightLight.glow=night?.49:.08;
  p.hsStreetLight.glow=night?.41:.06;
  p.hsLitDoor.glow=night?.53:.29;
  p.hsEpi.visible=time%8.36<8.23;
  p.hsSputter.visible=time%6.29<6.12;
  p.hsReturnLamp.glow=.29+.21*Math.cos(time*3.46);
  p.hsMomoLights.glow=p.hsDedeLights.glow=night?.38:.13;
  // Cool ambient light leaves the shop interiors, neon and doorway warm.
  const tint=night?[.393,.492,.663]:[.91,.956,1];
  for(const name of ['fpsFloor','hsRoad','hsArchitecture','hsVan','hsWorks','hsDoorTrim','hsYard','hsBox',
    'hsBicycle','hsBus','hsClouds','hsMomoFront','hsDedeFront','hsBasin','hsRecycle','hsBin','hsBinLid','hsRoof']){
    p[name].tint=tint;
  }
}
