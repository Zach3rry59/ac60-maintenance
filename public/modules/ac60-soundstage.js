// Short mechanical clicks, the workshop hum and a two-note shift whistle.
// Audio is created only on a user gesture and released with the scene.
export function soundstage(){
  let ctx,bus,motor,drive,muted=false;
  function start(){
    if(!window.AudioContext||ctx)return;
    try{ctx=new AudioContext();}catch{return;}
    bus=ctx.createGain();bus.gain.value=.45;bus.connect(ctx.destination);
    motor=ctx.createOscillator();drive=ctx.createGain();drive.gain.value=.012;
    motor.type='triangle';motor.frequency.value=55;
    motor.connect(drive);drive.connect(bus);motor.start();
  }
  function note(hz,end,vol,duration,delay=0,wave='sine'){
    if(!ctx||muted)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay;
    osc.type=wave;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+duration+.01);
  }
  let phase='';
  return {start,
    click(){note(840,210,.17,.055,0,'triangle');note(198,72,.19,.09,.04);},
    step(){note(138,55,.16,.12,0,'triangle');},
    positive(){note(523,523,.12,.32);note(784,784,.13,.43,.09);},
    win(){[392,523,659,784,1046].forEach((hz,i)=>note(hz,hz,.16,.68,i*.105,'triangle'));},
    machine(s){
      if(!ctx)return;
      const key=s.running?(s.conveyor||s.lift||s.dogs):'';
      if(phase===key)return;
      phase=key;this.click();
      drive.gain.setTargetAtTime(key?.085:.012,ctx.currentTime,.12);
      motor.frequency.setTargetAtTime(s.conveyor?131:key?92:55,ctx.currentTime,.16);
    },
    toggle(){muted=!muted;if(ctx)bus.gain.value=muted?0:.45;return muted;},
    pause(paused){if(ctx){if(paused)ctx.suspend();else ctx.resume();}},
    destroy(){ctx?.close();ctx=null;}
  };
}
