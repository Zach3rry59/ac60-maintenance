// Optional, local-only 30 s capture. The renderer calls the hook after drawing.
const panel=document.createElement('details');
panel.className='ac60-field';
panel.innerHTML='<summary>Chrono terrain</summary><button type="button">Mesurer 30 s</button> <button type="button" disabled>Copier</button><output></output>';
document.body.append(panel);
const [start,copy]=panel.querySelectorAll('button'),output=panel.querySelector('output');
let report='';
copy.onclick=async()=>{try{await navigator.clipboard.writeText(report);copy.textContent='Copié';}catch{output.textContent=report;}};
start.onclick=()=>{
 const startTime=performance.now(),frames={hall:[],armoire:[]},inputs=[];
 const scene=()=>document.querySelector('.hw-stage')?'armoire':'hall';
 const input=()=>inputs.push([scene(),performance.now()]);
 const drawnInteractions=[];
 const timings=globalThis.PerformanceObserver?.supportedEntryTypes?.includes('event')?new PerformanceObserver(list=>{
   for(const e of list.getEntries())if(e.startTime>=startTime&&e.interactionId)drawnInteractions.push(e.duration);
 }):null;
 timings?.observe({type:'event',durationThreshold:16});
 const events=['pointerdown','pointermove','keydown'];
 for(const ev of events)window.addEventListener(ev,input,true);
 globalThis.ac60FrameSample=(canvas,time)=>{frames[canvas.closest('.hw-stage')?'armoire':'hall'].push(time);};
 start.disabled=true;panel.open=false;panel.querySelector('summary').textContent='Mesure en cours…';
 setTimeout(()=>{
  const duration=(performance.now()-startTime)/1000;
  delete globalThis.ac60FrameSample;for(const ev of events)window.removeEventListener(ev,input,true);
  const p95=a=>a.length?a.sort((x,y)=>x-y)[Math.floor((a.length-1)*.95)].toFixed(1):'—';
  const lines=[navigator.userAgent,innerWidth+' × '+innerHeight+' CSS · DPR '+devicePixelRatio+' · '+duration.toFixed(1)+' s'];
  for(const [name,ts] of Object.entries(frames)){
   if(!ts.length)continue;
   const gaps=ts.slice(1).map((t,i)=>t-ts[i]),lags=[];let i=0;
   const gestures=inputs.filter(e=>e[0]===name);
   for(const [,t] of gestures){while(i<ts.length&&ts[i]<t)i++;if(i<ts.length)lags.push(ts[i]-t);}
   lines.push(name+' · '+(ts.length/duration).toFixed(1)+' i/s · '+gestures.length+' entrées · p95 image '+p95(gaps)+' ms · '+gaps.filter(x=>x>50).length+' pauses >50 ms · p95 entrée→dessin '+p95(lags)+' ms');
  }
  timings?.disconnect();if(drawnInteractions.length)lines.push('Interactions ≥16 ms, entrée → présentation navigateur (p95) '+p95(drawnInteractions)+' ms');
  report=lines.join('\n');output.textContent=report;panel.open=true;panel.querySelector('summary').textContent='Chrono terrain';start.disabled=false;copy.disabled=false;copy.textContent='Copier';
 },30000);
};