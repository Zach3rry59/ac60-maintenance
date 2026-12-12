// Original, local source/filter speech sounds. No samples, speech service or TTS.
// The vowel formants, breath and pulse are rendered once per line, never per frame.
const rate=22050;
const profiles={
  agent1:{pitch:189,duration:.131,tract:1.04,air:.08,rasp:.03,accent:[1,.87,.94,.85],vowels:'oeia'},
  agent2:{pitch:121,duration:.147,tract:.94,air:.08,rasp:.05,accent:[1,.9,.98],vowels:'aoue'},
  jo:     {pitch:114,duration:.143,tract:.92,air:.12,rasp:.08,accent:[1,.88,1.08,.82],vowels:'uoaom'},
  sylvie: {pitch:217,duration:.097,tract:1.13,air:.16,rasp:.02,accent:[.92,1.16,.94,1.09,1],vowels:'iemai'},
  bernard:{pitch:148,duration:.185,tract:1,air:.07,rasp:.04,accent:[1.15,.85,1.04],vowels:'aeoau'},
  momo:   {pitch:174,duration:.138,tract:1.06,air:.11,rasp:.03,accent:[.82,1,1.21,1.14,.91],vowels:'aoeia'},
  dede:   {pitch:87,duration:.172,tract:.87,air:.26,rasp:.34,accent:[1.06,.81],vowels:'moum'},
  resident0:{pitch:189,duration:.13,tract:1.04,air:.11,rasp:.05,accent:[.95,1.05,1.12],vowels:'eiae'},
  resident1:{pitch:122,duration:.17,tract:.99,air:.15,rasp:.12,accent:[1,.8,1,.95],vowels:'moau'},
  resident2:{pitch:202,duration:.12,tract:1.09,air:.18,rasp:.11,accent:[1,.95,1.14,.86],vowels:'iaee'}
};
const vowels={
  a:[753,1240,2490],e:[493,1852,2497],i:[290,2200,2840],
  o:[482,868,2400],u:[302,708,2120],m:[253,1010,2020]
};
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
function random(seed){
  let x=seed;
  return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
}
function envelope(s,time){
  const u=(time-s.start)/s.duration;
  return clamp(Math.min(u*6,(1-u)*3))*s.level;
}

export function phrase(id,text,turn=0,mood=''){
  const v=profiles[id];
  let seed=turn+1;
  for(const letter of id+text)seed=Math.imul(seed,31)+letter.charCodeAt(0)|0;
  const rand=random(seed);
  const words=text.trim().split(/\s+/),question=text.includes('?');
  const short=id==='sylvie'&&question&&words.length<=2;
  const laugh=mood==='laugh',nervous=mood==='nervous',surprise=mood==='surprised'||text.includes('!');
  const count=short?1:id==='dede'?(words.length>6?2:1):clamp(Math.round(words.length*.75+rand()*2),2,11);
  const pitch=v.pitch*(.935+.13*rand())*(nervous?1.39:surprise?1.12:mood==='angry'?.87:1);
  const notes=[];
  let time=id==='dede'?.4+.19*rand():.01;
  for(let i=0;i<count+(laugh?2:0);i++){
    const chuckle=i>=count,final=i===count-1;
    const letter=short?'m':chuckle?'a':v.vowels[Math.floor(rand()*v.vowels.length)];
    const duration=v.duration*(.85+.31*rand())*(final?1.26:1)*(nervous?.86:1)*(chuckle?.76:1);
    const accent=v.accent[(i+turn)%v.accent.length];
    const f0=pitch*accent*(.97+.08*rand())*(chuckle?.79:1);
    notes.push({start:time,duration,letter,f0,
      glide:final&&question?.37:final?-.2:chuckle?-.31:.21*rand()-.11,
      level:clamp((letter==='m'?.61:.82)+.17*rand()-(chuckle?.27:0)),
      frication:chuckle?.7:rand()*.45,seed:rand()*1e8});
    const word=words[Math.floor(i*words.length/count)]||'';
    const pause=/[,;:.…]$/.test(word)||(!final&&i===3&&count>=6);
    time+=duration+(pause?.14:chuckle?.043:id==='bernard'?.047:.006);
  }
  return {notes,duration:time,voice:v};
}

// A short glottal pulse train excites three resonant cavities in parallel.
// Narrow bandwidth for nasals, alternating pulse strength for Dédé's gravel.
export function renderPhrase(line){
  const samples=new Float32Array(Math.ceil(line.duration*rate)),v=line.voice;
  let peak=.001;
  for(const s of line.notes){
    const rand=random(s.seed),offset=Math.floor(s.start*rate),length=Math.floor(rate*s.duration);
    const bands=vowels[s.letter].map((f,i)=>{
      const r=Math.exp(-Math.PI*[79,108,155][i]/rate);
      return {a:2*r*Math.cos(2*Math.PI*f*v.tract/rate),b:-r*r,vol:[1,.66,.36][i]*(1-r),prev:0,last:0};
    });
    let cycle=0,parity=1;
    for(let i=0;i<length;i++){
      const u=i/length,noise=rand()*2-1;
      cycle+=s.f0*(1+s.glide*u+.046*Math.sin(u*Math.PI)+v.rasp*.17*noise)/rate;
      if(cycle>=1){cycle--;parity=-parity;}
      const pulse=cycle<.51?Math.sin(2*Math.PI*cycle/.51):0;
      const breath=noise*(v.air*.4+s.frication*clamp(1-u*5));
      const source=pulse*(1+v.rasp*parity)+breath;
      let sound=.026*source;
      for(const band of bands){
        const y=band.vol*source+band.a*band.last+band.b*band.prev;
        band.prev=band.last;band.last=y;sound+=y;
      }
      const sample=sound*envelope(s,s.start+i/rate);
      peak=Math.max(peak,Math.abs(sample));samples[offset+i]=sample;
    }
  }
  for(let i=0;i<samples.length;i++)samples[i]*=.66/peak;
  return samples;
}

// Supply the scene's AudioContext and voice destination if available. An owned
// context follows the same lazy start / pause / destroy lifecycle as soundstage.
export function createVoices({context,destination,volume=1}={}){
  let ctx=context,bus,active,disposed=false,paused=false,away=false;
  const turns=new Map();
  const clock=()=>ctx?.currentTime??performance.now()/1000;
  function start(){
    if(disposed||paused||away)return;
    try{
      if(!ctx&&globalThis.AudioContext)ctx=new AudioContext();
      if(!ctx)return;
      if(!bus){
        bus=ctx.createGain();bus.gain.value=clamp(volume);
        bus.connect(destination||ctx.destination);
      }
      if(ctx.state==='suspended')ctx.resume()?.catch(()=>{});
    }catch{bus=null;}
  }
  function detach(){
    const node=active?.node;
    if(!node)return;
    node.onended=null;
    node.stop();node.disconnect();active.pan.disconnect();active.filter.disconnect();active.gain.disconnect();
    active.node=null;
  }
  function stop(){
    detach();active=null;
  }
  function position({pan=0,volume=1,muffled=false}={}){
    if(!active)return;
    Object.assign(active.opts,{pan,volume,muffled});
    if(!active.node)return;
    active.pan.pan.setTargetAtTime(clamp(pan,-1,1),ctx.currentTime,.015);
    active.filter.frequency.setTargetAtTime(muffled?820:7800,ctx.currentTime,.015);
    active.gain.gain.setTargetAtTime(clamp(volume)*(muffled?.54:1)*(active.opts.ambient?.19:.45),ctx.currentTime,.015);
  }
  function play(offset){
    start();
    active.start=clock()-offset;
    if(!bus||!active.samples)return;
    const {samples,opts}=active;
    const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
    const buffer=ctx.createBuffer(1,samples.length,rate);
    buffer.copyToChannel(samples,0);node.buffer=buffer;
    gain.gain.value=0;filter.type='lowpass';filter.Q.value=.4;
    Object.assign(active,{node,pan,filter,gain});
    position(opts);
    node.connect(filter).connect(pan).connect(gain).connect(bus);
    node.onended=()=>{if(active?.node===node)stop();};
    active.start=clock()-offset;node.start(0,offset);
  }
  function speak(id,text,opts={}){
    if(disposed||paused||away||!text?.trim()||!Object.hasOwn(profiles,id))return 0;
    if(opts.ambient&&active&&!active.opts.ambient&&clock()-active.start<active.line.duration)return 0;
    stop();start();
    const turn=turns.get(id)||0;
    turns.set(id,turn+1);
    const line=phrase(id,text,turn,opts.mood);
    active={id,line,opts:{...opts},samples:bus?renderPhrase(line):null};
    play(0);
    return line.duration;
  }
  function amplitude(id){
    if(!active||active.id!==id||paused||away)return 0;
    const t=clock()-active.start;
    const note=active.line.notes.find(s=>t>=s.start&&t<s.start+s.duration);
    return note?envelope(note,t):0;
  }
  function pause(value=true,focus=false){
    const before=paused||away;
    if(focus)away=value;
    else paused=value;
    if(disposed||before===(paused||away))return;
    if(paused||away){
      if(active){active.offset=clock()-active.start;detach();}
      if(!context)ctx?.suspend()?.catch(()=>{});
    }else if(active&&active.offset<active.line.duration)play(active.offset);
    else stop();
  }
  const blur=()=>pause(true,true),focus=()=>pause(false,true);
  const visibility=()=>document.hidden?blur():focus();
  globalThis.addEventListener?.('blur',blur);
  globalThis.addEventListener?.('focus',focus);
  globalThis.document?.addEventListener('visibilitychange',visibility);
  return {start,speak,amplitude,stop,position,pause,resume:()=>pause(false),
    setVolume(value){volume=clamp(value);if(bus)bus.gain.value=volume;},
    destroy(){
      if(disposed)return;
      disposed=true;stop();bus?.disconnect();
      if(!context)ctx?.close()?.catch(()=>{});
      globalThis.removeEventListener?.('blur',blur);
      globalThis.removeEventListener?.('focus',focus);
      globalThis.document?.removeEventListener('visibilitychange',visibility);
    }
  };
}
