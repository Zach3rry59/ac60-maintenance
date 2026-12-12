import {prepareLocks} from '../scripts/test-equipment.mjs';
import {releaseMouse} from './shift-controls.mjs';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {serve} from './serve.mjs';
import {siteAction} from '../public/modules/ac60-site-assets.js';
import {createFactory} from '../public/modules/ac60-factory.js';
import {newPair} from '../public/modules/ac60-contactors.js';
import {newQ2} from '../public/modules/ac60-q2.js';
const phase=process.argv[2]||'apres',root=process.env.BENCH_ROOT||'dist';
const server=await serve(root),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const mobile=process.argv.includes('--mobile'),km=process.argv.includes('--km3'),cpu4=process.argv.includes('--cpu4');
const duration=30000,rows=[];
try{
for(const count of [1,5,10]){
 const factory=createFactory({rng:()=>0});factory.configure(count,{mode:'endless',limit:3});
 for(let i=0;i<1000;i++)factory.advance(.1);
 const first=factory.machines[0];first.sim.state.q2=newQ2();first.sim.state.q2.blown[1]=true;first.order.defects[0]='q2-fuse';first.sim.setHiddenFaults(first.order.defects);
 prepareLocks(factory);siteAction(factory.inventory,first,'rack');
  for(const id of 'begin stop secure-load separate lock-electric separate-air lock-air vent check-air identify prove-before vat prove-after'.split(' ')){if(id==='prove-before')factory.inventory.equip('vat');factory.stage(first,id);}
 if(km){first.order.physical='KM3';first.order.defects[0]='up-coil';first.sim.state.reverser=newPair();first.sim.state.q2=null;first.sim.setHiddenFaults(first.order.defects);}
 const activeDefects=factory.machines.reduce((n,m)=>n+m.sim.hiddenFaults().length,0);
 const snap=factory.snapshot();factory.destroy();
 const page=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:800}});
 if(cpu4)await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:4});await page.addInitScript(saved=>{
 localStorage.setItem('ac60:usine:v1:formation',JSON.stringify(saved));
 const bind=WebGLRenderingContext.prototype.bindFramebuffer,clear=WebGLRenderingContext.prototype.clear,fb=new WeakMap();
 window.framesDrawn=[];window.inputTimes=[];
 WebGLRenderingContext.prototype.bindFramebuffer=function(t,v){fb.set(this,v);return bind.call(this,t,v);};
 WebGLRenderingContext.prototype.clear=function(mask){if(!fb.get(this)&&(mask&this.COLOR_BUFFER_BIT))framesDrawn.push([performance.now(),(this.canvas.closest('.hw-stage')||this.canvas.closest('.v2-world')?.querySelector('.v2-workspace:not([hidden])'))?'detail':'hall']);return clear.call(this,mask);};
 for(const k of ['pointermove','keydown','keyup'])window.addEventListener(k,()=>inputTimes.push(performance.now()),true);
 },snap);
 if(process.env.BENCH_PDF)await page.route('**/SCAC6000001G.pdf',r=>r.fulfill({path:process.env.BENCH_PDF,contentType:'application/pdf',headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.goto(server.url);const hit=s=>page.locator(s).filter({visible:true}).first().click(),act=k=>hit('[data-do="'+k+'"]');
 await hit('[data-fps-factory]');await hit('.v2-primary');await releaseMouse(page);await page.locator('.v2-world canvas[data-renderer]').waitFor();
 async function run(kind){
  const r=await page.evaluate(async({kind,duration})=>{
   const begin=performance.now(),canvas=document.querySelector('.hw-stage canvas, .v2-workspace .hw-stage'),box=canvas?.getBoundingClientRect();
   let index=0,held='';const delays=[],intervals=[];framesDrawn.length=inputTimes.length=0;
   const interval=setInterval(()=>{
    if(kind==='detail'){canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:box.x+box.width*.5+38*Math.sin(index*.045),clientY:box.y+55,bubbles:true}));}
    else {const code=Math.floor(index/55)%2?'KeyS':'KeyW';if(held!==code){if(held)window.dispatchEvent(new KeyboardEvent('keyup',{code:held,key:held.slice(-1).toLowerCase()}));held=code;}window.dispatchEvent(new KeyboardEvent('keydown',{code:held,key:held.slice(-1).toLowerCase()}));}
    index++;
   },8);
   await new Promise(ok=>setTimeout(ok,duration));clearInterval(interval);if(held)window.dispatchEvent(new KeyboardEvent('keyup',{code:held,key:held.slice(-1).toLowerCase()}));
   const ms=performance.now()-begin,frames=framesDrawn.filter(f=>f[1]===kind).map(f=>f[0]);let i=0;
   for(const time of inputTimes){while(i<frames.length&&frames[i]<time)i++;if(i<frames.length)delays.push(frames[i]-time);}
   for(let j=1;j<frames.length;j++)intervals.push(frames[j]-frames[j-1]);
   const p=(a,k)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*k)]??0;
   return {ms,hz:frames.length*1000/ms,events:index*1000/ms,p95:p(intervals,.95),long:intervals.filter(x=>x>50).length,latency:p(delays,.95)};
  },{kind,duration});if(!r.hz)throw Error('Aucun dessin mesuré pendant '+kind);return {count,kind,...r};
 }
 rows.push(await run('hall'));await act('directions');await hit('[data-guide="1"]');await page.waitForTimeout(300);await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
 const times={};async function timed(label,job){const start=performance.now();await job();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));(times[label]??=[]).push(Math.round(performance.now()-start));}
 await hit('[data-post="1"][data-object=door]');
 for(let i=0;i<2;i++){
 await timed('armoire',async()=>{await hit('[data-post="1"][data-object=cabinet]');await hit(km?'[data-device=KM3]':'[data-device=Q2]');await page.evaluate(()=>new Promise(requestAnimationFrame));await page.waitForFunction(()=>document.querySelector('.hw-stage')?.getAttribute('aria-busy')!=='true');});
 if(!i){const box=await page.locator('.hw-stage canvas, .v2-workspace .hw-stage').first().boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+55);await page.mouse.down();rows.push(await run('detail'));await page.mouse.up();}
 await hit('[data-tool=""]');
 for(const p of ['3','4'])await timed('selection',()=>hit('[data-port="'+p+'"]'));
 const apply=async()=>{await hit('[data-port="4"]');const confirm=page.locator('[data-apply-pin="4"]');if(mobile&&await confirm.isVisible())await confirm.tap();};
 await hit('[data-tool=driver]');await timed('desserrer',apply);await hit('[data-tool=pliers]');await timed('retirer',apply);await hit(km?'[data-operation=lead-221]':'[data-operation=lead-120]');await timed('raccorder',apply);await hit('[data-tool=driver]');await apply();
 await timed('tablette',()=>act('orders'));await timed('classeur',async()=>{await page.keyboard.press('c');await page.locator('[data-bookmode]').selectOption('pdf');await page.locator('.original-page canvas[data-ready]').waitFor();});await act('close');
 }
 rows.push({count,activeDefects,times});console.log(JSON.stringify(rows.slice(-3)));await page.close();
}
await fs.mkdir('artifacts',{recursive:true});await fs.writeFile('artifacts/perf-'+phase+'.json',JSON.stringify({mobile,km,cpu4,browser:browser.version(),pdfSource:process.env.BENCH_PDF?'copie locale de référence':'source distante',rows},null,2));
}finally{await browser.close();await server.close();}
