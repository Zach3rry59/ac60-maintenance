import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {canalKey,key,freeKey} from '../public/modules/hs-state.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const web=process.env.CHECK_URL?{url:new URL('./',process.env.CHECK_URL).href,close:async()=>{}}:await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const errors=[];
await mkdir('artifacts',{recursive:true});
try{
for(const touch of [false,true]){
 const name=touch?'mobile':'pc';
 const viewport=touch?{width:412,height:860}:{width:1366,height:768};
 const ctx=await browser.newContext({hasTouch:touch,isMobile:touch,viewport,recordVideo:process.argv.includes('--record')?{dir:'artifacts',size:viewport}:undefined});
 const page=await ctx.newPage();
 page.setDefaultTimeout(process.env.CI||process.env.CHECK_URL?60000:25000);
 page.on('pageerror',err=>{errors.push(err);console.error(err.message);});
 const shot=async n=>page.screenshot({path:'artifacts/line-'+name+'-'+n+'.png'});
 const press=async selector=>{
   const el=page.locator(selector).first();
   if(touch)await el.tap();else await el.click();
 };
 const line=id=>press('[data-line="'+id+'"]');
 const wait=ms=>page.waitForTimeout(ms);
 const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),canalKey);
 const station=async()=> (await save()).line.flows.sirop.stations[0];
 const follow=async id=>{
   await press('[data-carnet]');await press('.pl-report [data-line="'+(id==='process/0'?'walk-0':id)+'"]');
   await page.waitForSelector('[data-line="'+id+'"][data-far=false]:visible');await wait(400);
   await line(id);
 };
 try{
   await page.goto(web.url+'?parcours=canal&usine=sirop');
   await page.waitForSelector('.pl-picks');await wait(1700);await shot('start');
   await press('[data-carnet]');await line('faults');
   await page.locator('.pl-report select').nth(2).selectOption({label:'Pôle ouvert'});
   await line('fault');await line('loose');await wait(200);
   await follow('borrow004');await wait(300);
   assert.ok((await save()).safety.loan);
   await follow('process/0');
   await line('isolate');await line('power');await line('lock');await line('secure');await line('tester');await line('self');
   await wait(1450);await shot('lock');
   assert.equal((await station()).vat,1);
   await line('device-0');await line('measure');
   await press('[data-port="1"]');await press('[data-port="3"]');
   await page.waitForSelector('.hs-probes[data-measured]');await shot('vat');
   await press('[data-leave-meter]');await line('self');await wait(1500);
   assert.equal((await station()).vat,3);
   await line('meter');await line('measure');
   await press('[data-range="Ω"]');await press('[data-port="F1"]');await press('[data-port="1"]');
   await page.waitForSelector('.hs-probes[data-measured]');await shot('meter');assert.equal(await page.locator('.hs-dmm output').innerText(),'OL');
   await press('[data-leave-meter]');await line('drawing');await shot('schema');await line('back-book');
   await page.goto(web.url+'?parcours=canal&usine=sirop');
   await page.waitForSelector('.pl-picks');assert.equal((await station()).vat,3);
   await follow('process/0');await line('device-0');await line('driver');await line('pin-0');await wait(320);
   await shot('fixed');assert.equal((await station()).devices[0].tight['1'],true);
   await line('meter');await line('measure');
   await press('[data-range="Ω"]');await press('[data-port="F1"]');await press('[data-port="1"]');
   await page.waitForSelector('.hs-probes[data-measured]');await shot('recheck');
   assert.equal(await page.locator('.hs-dmm output').innerText(),'0,2 Ω');
   await press('[data-leave-meter]');
   const spare=(await station()).stock[0][0];
   assert.ok((await station()).devices[0].faults.includes('contact'));
   await line('spare');await wait(400);await shot('rechange');
   assert.equal((await station()).reserved[0],spare);
   await line('spare');await wait(300);await shot('plateau');
   await page.reload();await page.waitForSelector('.pl-picks');
   await follow('process/0');await line('device-0');await line('pliers');await line('replace');
   assert.equal((await station()).devices[0].id,spare);
   assert.equal((await station()).stock[0].length,1);
   await line('back');await line('secure');await line('lock');await line('isolate');await line('reset');
   assert.equal((await station()).enabled,false);
   await line('start');await line('back');await press('[data-track]');await wait(3200);await shot('tracking');
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).line.flows.sirop.stations[0].trial.result==='validé',canalKey,{timeout:100000});
   await line('exit-track');await press('[data-carnet]');await line('report');await shot('proof');
   assert.equal(await page.evaluate(keys=>keys.every(k=>!localStorage.getItem(k)),[key,freeKey]),true);
   const trial=(await station()).trial;
   await line('faults');
   const choices=page.locator('.pl-report select');
   await choices.nth(2).selectOption({label:'Vis desserrée'});
   await choices.nth(3).selectOption({label:'F4 (4)'});
   await line('fault');await shot('raccord');
   const updated=(await station()).devices[0];
   assert.ok(updated.tight['1']&&!updated.tight['4']);
   assert.equal(errors.length,0);
   console.log(name,'OK',trial,'puis borne 4 desserrée seule');
 }catch(e){await shot('failed');console.log((await page.locator('article').innerText()).slice(-900));throw e;}
 finally{await ctx.close();if(page.video())console.log(await page.video().path());}
}
}finally{await browser.close();await web.close();}
