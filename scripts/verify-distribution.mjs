import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,copyFile} from 'node:fs/promises';
import {serve} from './serve.mjs';

const record=process.argv.includes('--record'),server=process.env.CHECK_URL?null:await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader'],slowMo:record?95:0});
const viewport={width:1280,height:800};
const context=await browser.newContext({viewport,...(record?{recordVideo:{dir:'artifacts/recordings',size:viewport}}:{})});
const page=await context.newPage(),video=page.video(),errors=[];
page.setDefaultTimeout(process.env.CI?60000:30000);
page.on('pageerror',e=>{errors.push(String(e));console.error(e.message);});
const visible=s=>page.locator(s).filter({visible:true}).first(),click=s=>visible(s).click(),act=id=>click('[data-do="'+id+'"]'),at=id=>'[data-object="'+id+'"][data-post="1"]';
const guide=async()=>{await act('workpoint');await page.waitForTimeout(170);await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));};
const use=async(id,g=true)=>{if(g)await guide();await click(at(id));};
const tool=t=>click('[data-tool="'+t+'"]'),op=k=>click('[data-operation="'+k+'"]'),port=p=>click('[data-port="'+p+'"]');
const pulse=async()=>{if(record)await page.waitForTimeout(650);};
const inspect=async()=>{await use('cabinet');await click('[data-device=Q2]');};
const changeFuse=async()=>{await tool('hand');await op('handle');await op('fuse-1');await op('fuse-1');await op('handle');};
const detach=async p=>{await tool('driver');await port(p);await tool('pliers');await port(p);};
const attach=async(p,id)=>{await tool('pliers');await op('lead-'+id);await port(p);await tool('driver');await port(p);};
const measure=async(range,expected)=>{
  await tool('');await page.getByLabel('Calibre du multimètre').selectOption(range);
  await page.getByRole('button',{name:'Pointe rouge',exact:true}).click();await port('3');
  await page.getByRole('button',{name:'Pointe noire',exact:true}).click();await port('4');
  assert.match(await page.locator('.hw-reading').innerText(),expected);await pulse();
};
async function isolate(){
  for(const key of ['plate','stop','load','q1','rack','q1','valve','rack','valve','vent','gauge','plate','prover','door','vat','prover'])await use(key);
  await inspect();
}
async function trial(){
  await tool('hand');await click('[data-release-q2]');await act('close');
  for(const key of ['door','valve','load','q1','q1'])await use(key);
  await use('reset',false);await use('test',false);await act('trial');await pulse();
}
async function native(){
  await page.getByRole('button',{name:'Élec. 1',exact:true}).click();
  await page.locator('[data-bookmode]').selectOption('native');await page.locator('[data-ac60-native-folio="2"]').waitFor();
}
async function backToPart(){
  await page.locator('[data-sheet-picker]').selectOption('Q2');await click('[data-locate]');
}
try{
  await page.goto((server?.url||process.env.CHECK_URL).split('?')[0]+'?parcours=distribution');
  await click('.v2-primary');await act('orders');await click('[data-guide="1"]');
  await page.waitForTimeout(200);await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
  await use('door',false);await click('[data-device=Q2]');await measure('VAC',/400 V/);
  await act('orders');await click('[data-tablet-app=carnet]');await page.locator('textarea').fill('400 V aux bornes 3–4 de Q2. Contrôler la continuité de la cartouche hors énergie.');await act('close');
  await use('door',false);await isolate();await measure('Ω',/Circuit ouvert|OL/);await changeFuse();
  // First functional test with a parked, insulated load end.
  await detach('4');await native();
  assert.equal(await page.locator('[data-ac60-conductor="120"]').count(),0);
  assert.ok(await page.locator('[data-ac60-pin="Q2:4"]').count());await pulse();await backToPart();await trial();
  assert.match(await page.locator('.uf-toast').innerText(),/sans mouvement|reste éteinte/);
  await isolate();
  // Fit a physically possible wrong terminal. The phase-to-phase path contains the 3–4 fuse.
  await detach('1');await attach('4','107');await native();
  assert.ok(await page.locator('[data-ac60-conductor="107"][data-to="Q2:4"]').count());await pulse();await backToPart();await trial();
  await act('home');await page.reload();await click('.v2-primary');await isolate();
  await measure('Ω',/Circuit ouvert|OL/);await detach('4');await attach('1','107');await tool('pliers');await attach('4','120');
  await measure('Ω',/Circuit ouvert|OL/);await changeFuse();await measure('Ω',/0 Ω/);await native();
  assert.ok(await page.locator('[data-ac60-conductor="120"][data-from="Q2:4"]').count());await pulse();await backToPart();await trial();
  await page.waitForFunction(()=>document.querySelector('[data-goal-line]').textContent.includes('Mission accomplie'),{},{timeout:90000});
  await act('orders');await click('[data-tablet-app=gmao]');await page.locator('.v2-report summary').first().click();
  const report=await page.locator('.v2-report').innerText();assert.match(report,/fusion sur court-circuit/);assert.match(report,/400 V/);assert.match(report,/Cycle complet observé/);await pulse();
  await act('close');await act('directions');await act('guide-exit');await click('[data-object=exit]');await act('finish');await pulse();
  assert.deepEqual(errors,[]);console.log('Parcours complet, essai en circuit ouvert, erreur de borne, fusion, reprise, correction et archive vérifiés.');
  await context.close();
  if(video){await mkdir('public/media',{recursive:true});await copyFile(await video.path(),'public/media/parcours-q2.webm');}
}catch(e){await page.screenshot({path:'artifacts/distribution-blocage.png'});throw e;}
finally{await browser.close();await server?.close();}
