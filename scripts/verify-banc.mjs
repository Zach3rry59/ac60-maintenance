// Rejoue l'essai sur le fichier livré, sans amorçage d'inventaire ou de sauvegarde.
// npm run build && node scripts/preview.mjs && node scripts/verify-banc.mjs
import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const file=process.argv.find(v=>v.endsWith('.html'))||'artifacts/preview/Hors-Service-R18.html';
const touch=!process.argv.includes('--mouse');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch,locale:'fr-FR'});
page.setDefaultTimeout(45000);
const errors=[];
page.on('pageerror',err=>errors.push(err.message));
const saveKey='ac60:usine:v1:formation:les-ateliers:libre';
const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
const meter='A004/meter';
const wait=ms=>page.waitForTimeout(ms);
async function tap(sel){
  const button=page.locator(sel);
  if(touch)await button.tap();else await button.click();
  await wait(340);
}
async function bag(){
  if(!touch)return page.keyboard.press('i');
  await tap(await page.locator('.hs-bag').count()?'.hs-bag header button':'.hh-keys [title^=Inventaire]');
}
const drop=()=>touch?tap('[data-drop]'):page.keyboard.press('x');
async function second(){
  if(!touch)return page.keyboard.press('2');
  if(await page.locator('.hs-probes').count())
    await page.getByText('Retour',{exact:true}).filter({visible:true}).first().tap();
  await wait(300);await tap('.hh-expand');await tap('.hh-slot:nth-child(2)');
}
async function start(resume=false){
  if(resume)await page.reload();else await page.goto(pathToFileURL(resolve(file)).href);
  await tap('[data-play-free]');
  await tap(resume?'[data-choice=resume-free]':'[data-choice=line-ready]');
  await page.locator('[data-help]').waitFor();await wait(700);
}
async function guide(id){
  await tap('[data-help]');await tap('[data-choice="'+id+'"]');
  await page.waitForFunction(()=>{
    const target=document.querySelector('.hh-use span');
    return target?.innerText&&!target.textContent.includes('Interrompre');
  });
  await wait(480);
}
const cab=part=>tap('[data-cab="banc/'+part+'"]');
async function probe(a,b,expected){
  await tap('[data-ref="'+a+'"]');await tap('[data-ref="'+b+'"]');
  await page.locator('.hs-dmm output').filter({hasText:expected}).waitFor();
  console.log(a,b,await page.locator('.hs-dmm output').innerText());
}
try{
  await start();
  await bag();await page.locator('[data-quick="8"]').waitFor();await bag();
  await tap('[data-kit]');await tap('[data-kit-tool=meter]');await wait(600);
  assert.equal((await read()).equipment.kit.slots[0],meter);
  await drop();await wait(600);
  assert.ok(!(await read()).equipment.kit.slots.includes(meter));
  await start(true);
  await guide('lost/'+meter);
  if(touch)await tap('.hh-use');else await page.keyboard.press('e');
  await wait(350);assert.equal((await read()).safety.held,'meter');
  await guide('banc/plateau/1');await drop();await wait(350);
  assert.equal((await read()).safety.kit.find(o=>o.id===meter).place,'plateau/1');
  await cab('plateau/1');await bag();
  await tap('[data-cargo="'+meter+'"]');await tap('[data-pouch="3"]');await bag();
  await start(true);await bag();await tap('[data-pouch="3"]');await tap('[data-quick="2"]');await bag();
  await second();await wait(400);
  assert.equal((await read()).equipment.kit.slots[1],meter);
  assert.equal((await read()).safety.held,'meter');
  await guide('banc/K');await cab('K');await wait(520);
  for(let i=0;i<4&&(await read()).safety.range!=='Ω';i++)await tap('[data-dial]');
  await probe('K:A1','K:A2',/240[.,]2/);
  await second();await wait(350);
  if(touch)await guide('banc/F2');
  await cab('F2');await wait(500);
  const original=(await read()).bench004.holders.F2.ids[0];
  await cab('F2/0');
  if(touch)await guide('banc/TRAY');
  await cab('TRAY');
  assert.equal((await read()).bench004.trayId,original);
  await second();await wait(400);await cab('TRAY');
  await probe('TRAY:1','TRAY:2',/OL/);
  assert.deepEqual(errors,[]);
  console.log('Même multimètre après deux reprises. Cartouche identifiée entre les pinces.');
}finally{
  await browser.close();
}
