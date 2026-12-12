// Short synthesized cues and a filtered, continuously mixed rain bed.
export function ambience(options){
  let ctx,bus,filter,rain,motor,volume,noise,muffle,muted=false;
  function start(){
    if(muted)return;
    if(ctx){if(ctx.state==='suspended')ctx.resume();return;}
    if(!window.AudioContext)return;
    try{ctx=new AudioContext();}catch{return;}
    bus=ctx.createGain();bus.gain.value=options.ambient;
    muffle=ctx.createBiquadFilter();muffle.type='lowpass';muffle.frequency.value=17000;
    bus.connect(muffle).connect(ctx.destination);
    const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    noise=buffer;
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
  function rush(from,to,level,duration,delay=0){
    if(!ctx||muted)return;
    const t=ctx.currentTime+delay,source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=noise;band.type='bandpass';band.Q.value=.72;
    band.frequency.setValueAtTime(from,t);band.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+duration*.22);
    gain.gain.linearRampToValueAtTime(0,t+duration);
    source.connect(band).connect(gain).connect(bus);source.start(t);source.stop(t+duration);
  }
  function sound(id){
    if(id==='beep'){note(2180,2180,.09,.13);note(2260,2260,.09,.105,.15);}
    else if(id==='shock'){rush(3200,290,.48,.21);note(142,71,.10,.26,0,'sawtooth');note(85,42,.13,.31,.15,'triangle');}
    else if(id==='fuse'){rush(2000,310,.52,.11);note(413,87,.13,.095,.04,'triangle');}
    else if(id==='tin'){note(1070,1780,.16,.12);note(672,661,.099,.46,.026);note(2234,2062,.068,.36,.04);}
    else if(id==='rain'||id==='drip'){note(1510,420,.15,.31);note(1820,1610,.08,.28,.07);}
    else if(id==='truck'){note(49,87,.125,2.4,0,'triangle');rush(170,389,.52,2.55);}
    else if(id==='reverse')for(let i=0;i<3;i++)note(806,803,.079,.32,i*.68,'square');
    else if(id==='flush'||id==='wash'){
      const flush=id==='flush';rush(flush?1080:2990,flush?280:2450,flush?.59:.31,flush?2.45:1.75);
      if(flush)for(let i=0;i<7;i++)note(197+i*31,115,.07,.155,.38+i*.185);
    }
    else if(id==='gust')rush(370,1580,.66,2.19);
    else if(id==='wipe'){rush(1250,3280,.37,.45);rush(2250,1020,.41,.42,.49);}
    else if(id==='burp'){note(137,71,.16,.37,0,'triangle');rush(250,110,.48,.42);}
    else if(id==='glass'||id==='coin'||id==='deposit'||id==='withdraw'){note(1710,1780,.11,.21);note(2240,2070,.085,.38,.068);}
    else if(id==='phone'){note(196,162,.09,.19,0,'triangle');note(195,160,.09,.18,.27,'triangle');}
    else if(id==='step')note(120,51,.13,.12,0,'triangle');
    else if(id==='rollers')note(172,77,.105,.63,0,'triangle');
    else if(id==='paper')for(let i=0;i<8;i++)note(280+85*i,128,.05,.077,i*.02,'triangle');
    else {note(990,144,.08,.053);note(242,101,.12,.083,.045,'triangle');}
  }
  let previous='';
  return {start,sound,update(indoor,dry,running,{rain:wet=true,muffled=false}={}){
    if(!ctx)return;
    const key=[indoor,dry,running,wet,muffled,options.ambient].join('/');
    if(previous===key)return;
    previous=key;const t=ctx.currentTime;
    bus.gain.setTargetAtTime(options.ambient,t,.09);
    filter.frequency.setTargetAtTime(indoor?550:dry?1300:3200,t,.16);
    muffle.frequency.setTargetAtTime(muffled?365:17000,t,.084);
    rain.gain.setTargetAtTime(!wet?0:indoor?.047:dry?.12:.23,t,.21);
    volume.gain.setTargetAtTime(indoor?(running?.087:.021):0,t,.16);
  },pause(value){
    if(muted===value)return;
    muted=value;
    if(ctx){if(value)ctx.suspend();else ctx.resume();}
  },destroy(){ctx?.close();ctx=null;}};
}
