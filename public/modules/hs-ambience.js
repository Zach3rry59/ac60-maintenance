// Short synthesized cues and a filtered, continuously mixed rain bed.
export function ambience(options){
  let ctx,bus,filter,rain,motor,volume,muted=false;
  function start(){
    if(muted)return;
    if(ctx){if(ctx.state==='suspended')ctx.resume();return;}
    if(!window.AudioContext)return;
    try{ctx=new AudioContext();}catch{return;}
    bus=ctx.createGain();bus.gain.value=options.ambient;bus.connect(ctx.destination);
    const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
    filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=2700;
    rain=ctx.createGain();rain.gain.value=.18;
    source.connect(filter).connect(rain).connect(bus);source.start();
    motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=68;
    volume=ctx.createGain();volume.gain.value=0;motor.connect(volume).connect(bus);motor.start();
  }
  function note(hz,end,level,duration,delay=0,wave='sine'){
    if(!ctx||muted)return;
    const t=ctx.currentTime+delay,voice=ctx.createOscillator(),gain=ctx.createGain();
    voice.type=wave;voice.frequency.setValueAtTime(hz,t);voice.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(level,t+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);voice.connect(gain).connect(bus);voice.start(t);voice.stop(t+duration+.01);
  }
  function sound(id){
    if(id==='rain'||id==='drip'){note(1510,420,.15,.31);note(1820,1610,.08,.28,.07);}
    else if(id==='glass'||id==='coin'||id==='deposit'||id==='withdraw'){note(1710,1780,.11,.21);note(2240,2070,.085,.38,.068);}
    else if(id==='phone'){note(196,162,.09,.19,0,'triangle');note(195,160,.09,.18,.27,'triangle');}
    else if(id==='step')note(120,51,.13,.12,0,'triangle');
    else if(id==='rollers')note(172,77,.105,.63,0,'triangle');
    else if(id==='paper')for(let i=0;i<8;i++)note(280+85*i,128,.05,.077,i*.02,'triangle');
    else {note(990,144,.08,.053);note(242,101,.12,.083,.045,'triangle');}
  }
  let previous='';
  return {start,sound,update(indoor,dry,running){
    if(!ctx)return;
    const key=[indoor,dry,running,options.ambient].join('/');
    if(previous===key)return;
    previous=key;const t=ctx.currentTime;
    bus.gain.setTargetAtTime(options.ambient,t,.09);
    filter.frequency.setTargetAtTime(indoor?550:dry?1300:3200,t,.16);
    rain.gain.setTargetAtTime(indoor?.047:dry?.09:.18,t,.21);
    volume.gain.setTargetAtTime(indoor?(running?.087:.021):0,t,.16);
  },pause(value){
    if(muted===value)return;
    muted=value;
    if(ctx){if(value)ctx.suspend();else ctx.resume();}
  },destroy(){ctx?.close();ctx=null;}};
}
