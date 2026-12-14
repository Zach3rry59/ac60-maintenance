import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {recipes} from '../public/modules/hs-process-catalog.js';
import {canalKey} from '../public/modules/hs-state.js';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const web=process.env.CHECK_URL?{url:new URL('./',process.env.CHECK_URL).href,close:async()=>{}}:await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const errors=[],samples=[],record=process.argv.includes('--record'),profile=process.argv.includes('--profile');
const seconds=12;
await mkdir('artifacts',{recursive:true});
try{
 for(const touch of [false,true]){
  const name=touch?'mobile':'pc',viewport=touch?{width:390,height:844}:{width:1280,height:800};
  const ctx=await browser.newContext({hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,viewport,
    recordVideo:record?{dir:'artifacts',size:viewport}:undefined});
  const page=await ctx.newPage();
  const shot=async n=>page.screenshot({path:'artifacts/tour-'+name+'-'+n+'.png'});
  const press=async sel=>{const el=page.locator(sel).filter({visible:true}).first();if(touch)await el.tap();else await el.click();};
  const line=k=>press('[data-line="'+k+'"]');
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),canalKey);
  const wait=ms=>page.waitForTimeout(ms);
  const sample=async scene=>{
    if(!profile)return;
    const result=await page.evaluate(async seconds=>{
      const ticks=[],draws=[];
      let frame;
      const raf=t=>{ticks.push(t);frame=requestAnimationFrame(raf);};
      const start=performance.now();frame=requestAnimationFrame(raf);
      window.ac60FrameSample=(canvas,t)=>{if(canvas.closest('.les-view'))draws.push(t);};
      await new Promise(resolve=>setTimeout(resolve,seconds*1000));
      cancelAnimationFrame(frame);delete window.ac60FrameSample;
      const span=(performance.now()-start)/1000;
      const gaps=draws.slice(1).map((t,i)=>t-draws[i]).sort((a,b)=>a-b);
      return {seconds:+span.toFixed(2),game:+(draws.length/span).toFixed(1),raf:+(ticks.length/span).toFixed(1),
        p95ms:Math.round(gaps[Math.floor(gaps.length*.95)]),over100:gaps.filter(v=>v>100).length};
    },seconds);
    assert.ok(result.game>0);
    const row={name,scene,...viewport,...result};samples.push(row);console.log(row);
  };
  page.setDefaultTimeout(process.env.CI||process.env.CHECK_URL?60000:25000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  try{
    await page.goto(web.url+'?parcours=canal');await page.waitForSelector('[data-choice="line-sirop"]');await shot('menu');
    await press('[data-choice="line-sirop"]');
    await page.waitForSelector('.pl-picks');await wait(850);
    if(!record)await sample('ligne');
    await press('[data-track]');await wait(800);
    await shot('dose');await sample('suivi');
    if(record){
      for(const stage of ['bouchage','controle','emballage','lot']){
        await wait(5100);await shot(stage);
      }
      await page.waitForFunction(()=>/Quai|Expédié/.test(document.querySelector('.pl-track strong').textContent),null,{timeout:60000});
      await shot('quai');
      await page.waitForFunction(()=>document.querySelector('.pl-track strong').textContent.includes('Expédié'));
      await wait(900);
    }
    await line('exit-track');
    await press('[data-carnet]');await press('.pl-report [data-line="returnLine"]');
    await page.waitForSelector('[data-line="returnLine"][data-far=false]:visible');await wait(300);await line('returnLine');
    await page.waitForSelector('[data-track]',{state:'hidden'});await wait(1150);await shot('hall');
    await sample('quai R18');
    await press('[data-help]');await press('[data-choice="fabrication"]');
    await page.waitForFunction(()=>document.querySelector('.hh-use')?.textContent.includes('Fabrication')||document.querySelector('.les-hud').innerText.includes('À toi de jouer · Fabrication'));
    await shot('guichet');await press('.hh-use');await press('[data-choice="plant-grain"]');
    await page.waitForSelector('.pl-picks');await wait(1750);await shot('grain');
    const s=await save();
    assert.equal(s.canal.production,'grain');assert.ok(s.line.flows.sirop.serial>0);assert.ok(s.line.flows.grain.serial>0);
    if(!profile&&!record){
      assert.equal(new URL(page.url()).searchParams.get('usine'),'grain');
      await page.reload();await page.waitForSelector('.pl-picks');
      assert.equal((await save()).canal.production,'grain');
      for(const recipe of recipes){
        await page.goto(web.url+'?parcours=canal&usine='+recipe.id);
        await page.waitForSelector('.pl-picks');await wait(1500);await press('[data-track]');await wait(1000);
        await shot(recipe.id+'-suivi');
        assert.equal((await save()).canal.production,recipe.id);
        await line('exit-track');
        if(recipe.id==='sirop'){
          await press('[data-carnet]');await line('faults');await line('shortage');
          await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).line.flows.sirop.stations[1].reason==='Plus de bouchons',canalKey);
          const held=(await save()).line.flows.sirop.stations[1].queue[0].id;
          await press('[data-carnet]');await shot('rupture');
          await press('.pl-report [data-line="stockLine"]');
          await page.waitForSelector('[data-line="stockLine"][data-far=false]:visible');await wait(300);
          await line('stockLine');
          await page.waitForFunction(([k,id])=>{
            const f=JSON.parse(localStorage.getItem(k)).line.flows.sirop;
            return f.packaging.caps>0&&f.stations[1].item?.id===id;
          },[canalKey,held]);
          console.log(name,'bouchons livrés, flacon repris',held);
        }
        await press('[data-carnet]');await line('faults');await line('double');
        const damaged=(await save()).line.flows[recipe.id].stations;
        assert.equal(damaged.filter(p=>p.trial?.result==='à traiter').length,2);
      }
    }
    assert.deepEqual(errors,[]);console.log(name,'OK');
  }catch(e){await shot('erreur');console.error((await page.locator('article').innerText()).slice(-800));throw e;}
  finally{await ctx.close();if(page.video())await page.video().saveAs('artifacts/visite-'+name+'.webm');}
 }
 if(profile)await writeFile('artifacts/mesures-canal.json',JSON.stringify({browser:browser.version(),samples},null,2));
}finally{await browser.close();await web.close();}
