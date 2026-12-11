import {releaseMouse} from './shift-controls.mjs';
import {chromium} from 'playwright';
import os from 'node:os';
import {writeFile,mkdir} from 'node:fs/promises';
import {serve} from './serve.mjs';
import {createFactory} from '../public/modules/ac60-factory.js';
const server=await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const result={browser:browser.version(),cpu:os.cpus()[0].model,ramGiB:Math.round(os.totalmem()/2**30),os:os.version(),rows:[]};
try{
for(const mobile of [false,true])for(const count of [1,10]){
  const size=mobile?{width:390,height:844}:{width:1280,height:800};
  const page=await browser.newPage({viewport:size,deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile});
  // Reproducible starting shift, advanced through normal incidents before the sampled interval.
  const f=createFactory({rng:()=>.31});f.configure(count,{mode:'endless',limit:3});
  for(let i=0;i<1000;i++)f.advance(.1);const faults=f.numberOfFaults(),snapshot=f.snapshot();f.destroy();
  await page.addInitScript(saved=>{
    localStorage.setItem('ac60:usine:v1:formation',JSON.stringify(saved));
    const proto=WebGLRenderingContext.prototype,bind=proto.bindFramebuffer,clear=proto.clear,framebuffers=new WeakMap();
    window.sampleFrames={hall:0,detail:0};
    proto.bindFramebuffer=function(target,fb){framebuffers.set(this,fb);return bind.call(this,target,fb);};
    proto.clear=function(mask){if(!framebuffers.get(this)&&(mask&this.COLOR_BUFFER_BIT)){
      const key=(this.canvas.closest('.hw-stage')||this.canvas.closest('.v2-world')?.querySelector('.v2-workspace:not([hidden])'))?'detail':this.canvas.closest('.v2-world')?'hall':'';
      if(key)window.sampleFrames[key]++;
    }return clear.call(this,mask);};
  },snapshot);
  await page.goto(server.url);const hit=s=>page.locator(s).filter({visible:true}).first().click(),act=k=>hit('[data-do="'+k+'"]');
  await hit('[data-fps-factory]');await hit('.v2-primary');await releaseMouse(page);await page.locator('.v2-world canvas[data-renderer]').waitFor();
  const hw=await page.locator('.v2-world>canvas').evaluate(canvas=>{
    const gl=canvas.getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):canvas.dataset.renderer,width:canvas.width,height:canvas.height,antialias:gl?.getContextAttributes().antialias};
  });
  async function sample(name,gesture){
    const sampling=page.evaluate(async()=>{
      const initial={...sampleFrames},deltas=[];let last=performance.now(),start=last;
      await new Promise(resolve=>{function tick(t){if(t>last)deltas.push(t-last);last=t;if(t-start>=2600)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);});
      const sec=(last-start)/1000;deltas.sort((a,b)=>a-b);
      return {uiHz:Math.round(deltas.length/sec),p95ms:+deltas[Math.floor(.95*deltas.length)].toFixed(1),hallHz:Math.round((sampleFrames.hall-initial.hall)/sec),detailHz:Math.round((sampleFrames.detail-initial.detail)/sec)};
    });if(gesture)await gesture();
    result.rows.push({device:mobile?'mobile émulé':'ordinateur',count,faults,name,...size,dpr:mobile?2:1,...hw,...await sampling});
  }
  await act('directions');await hit('[data-guide="1"]');await sample('Trajet vers le poste');await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
  await hit('[data-post="1"][data-object=door]');await hit('[data-device=Q2]');
  await sample('Armoire · rotation de Q2',async()=>{const r=await page.locator('.hw-stage canvas, .v2-workspace .hw-stage').first().boundingBox();const x=r.x+r.width*.5,y=r.y+r.height*.66;await page.mouse.move(x,y);await page.mouse.down();
    for(let i=0;i<70;i++){await page.mouse.move(x+1+i,y);await page.waitForTimeout(30);}await page.mouse.up();});
  await act('orders');await sample('Tablette · accueil');await page.keyboard.press('c');await page.locator('[data-bookmode]').selectOption('pdf');
  await page.locator('.original-page canvas[data-ready]').waitFor();await sample('PDF · lecture');
  await page.locator('[data-bookmode]').selectOption('native');await sample('Schéma natif · lecture');await page.close();
}
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/fluidite.json',JSON.stringify(result,null,2));console.table(result.rows.map(({device,count,name,uiHz,p95ms,hallHz,detailHz})=>({device,count,name,uiHz,p95ms,hallHz,detailHz})));
}finally{await browser.close();await server.close();}
