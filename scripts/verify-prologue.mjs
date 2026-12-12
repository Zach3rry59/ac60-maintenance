import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const srv=await serve(process.env.CAREER_BUILD||'dist'),b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const errors=[],touch=process.argv.includes('--touch'),record=process.argv.includes('--record');
const viewport=touch?{width:390,height:844}:{width:1280,height:720};
const ctx=await b.newContext({viewport,locale:'fr-FR',hasTouch:touch,isMobile:touch,...(record?{recordVideo:{dir:'artifacts/hs-recordings',size:viewport}}:{})});
const page=await ctx.newPage();page.setDefaultTimeout(45000);
const started=Date.now();const log=(...args)=>console.log(((Date.now()-started)/1000).toFixed(1),...args);
page.on('pageerror',err=>{errors.push(err.message);if(errors.length<4)log('ERREUR',err.stack);});
page.on('response',r=>{if(r.status()>=400)log('HTTP',r.status(),r.url());});
const hit=async t=>{const el=typeof t==='string'?page.locator(t):t;if(touch)await el.tap();else await el.click();};
const label=t=>hit(page.getByRole('button',{name:t,exact:true}));
const wait=ms=>page.waitForTimeout(ms);
const snap=id=>page.screenshot({path:'artifacts/r7-'+(touch?'phone-':'')+id+'.jpg',quality:85});
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ac60:usine:v1:formation:les-ateliers')));
const aim=async(target='goal')=>{
  await hit('[data-help]');await hit('[data-choice="'+target+'"]');
  await wait(480);
  await page.waitForFunction(()=>{const t=document.querySelector('.hh-use span');return t?.innerText&&!t.textContent.includes('Interrompre')},null,{timeout:50000});
  log('Cible',await page.locator('.hh-use span').textContent());
};
const act=async target=>{await aim(target);await hit('.hh-use');await wait(250);};
try{
 await page.goto(srv.url);await hit('[data-new-career]');
 await page.waitForSelector('.les-skip');await wait(600);if(touch)await hit('.les-skip');else await page.keyboard.press('Escape');await wait(700);await snap('rue');
 await act();await act();await wait(550);await snap('accueil');assert.equal((await saved()).zone,'plant');
 await act();await label('Continuer');await label('Présenter l’annonce');await label('Prendre la préinscription');
 await act();await wait(470);await snap('entretien');
 for(let i=0;i<3;i++)await label('Continuer');
 await label('J’ai déjà travaillé sous pression.');await label('Continuer');await label('Continuer');
 await label('Prendre le contrat');await snap('contrat');await label('Retourner');await snap('horaires');
 await label('Retourner');await page.getByLabel('Pseudo fictif').fill('Alex');await label('Signer');
 await page.locator('[data-panel=talk]').waitFor({state:'detached'});
 assert.equal((await saved()).contract.name,'Alex');log('Contrat signé.');
 await act();await act();await hit('[data-choice=in]');await act();await act();await act();
 const until=(expression,timeout=60000)=>page.waitForFunction(expression,undefined,{timeout});
 await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.connected);
 log('A raccordée');await act();
 await aim();await snap('jo');await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.jo>=6.1);
 log('Arrêt de Jo');await act();await act();await act();
 const line=(await saved()).line;assert.equal(line.running,true);
 await snap('cycle');log('Cycle démarré');
 await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.units>=1,180000);
 log('Première palette');await snap('palette');
 if(process.argv.includes('--checkpoint'))await writeFile('artifacts/first-shift.json',JSON.stringify(await saved()));
 const exitShift=async()=>{
   await act('clock');await hit('[data-choice=finish]');await hit('[data-choice=pay]');
   await act('exit');
   if(await page.locator('[data-panel=talk]').count()){await wait(record?2600:100);await snap('invitation');await label('Passer');}
   await act('bed');await hit('[data-choice=sleep]');await wait(1250);await snap('bilan');
 };
 if(process.argv.includes('--night')){
   await exitShift();
   const savedDay=await saved();assert.equal(savedDay.contract.name,'Alex');assert.equal(savedDay.wallet.cash,3000);assert.equal(savedDay.line.units,1);
   await page.reload();await hit('[data-resume-career]');await label('Jour suivant');
   await act('door');await act('clock');await hit('[data-choice=in]');
   const resumed=await saved();assert.equal(resumed.day,2);assert.equal(resumed.wallet.cash,3000);assert.equal(resumed.line.units,1);assert.equal(resumed.contract.name,'Alex');assert.equal(resumed.line.order,line.order);assert.equal(resumed.line.running,false);
   await act();log('Reprise jour 2');
 }
 await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.stage==='ready',180000);
 log('Lot formé');await act();await act();await act();
 await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.stage==='gone',90000);
 log('Livré');await snap('quai');await exitShift();
 const settled=await saved();assert.equal(settled.line.shipped,1);
 assert.equal(settled.wallet.cash,settled.day*3000);assert.ok(settled.facts.invited);
 log('Bilan',settled.day,settled.wallet.cash);
 assert.deepEqual(errors,[]);
} catch(e){await snap('error');console.log((await page.locator('body').innerText()).slice(-800),errors.slice(0,4));throw e;}
finally{await ctx.close();await b.close();await srv.close();}
