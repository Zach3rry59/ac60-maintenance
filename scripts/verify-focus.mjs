import {playInduction} from './induction-run.mjs';
import {releaseMouse} from './shift-controls.mjs';
import assert from 'node:assert/strict';
import {copyFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const server=await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const record=process.argv.includes('--record');
const viewport={width:1280,height:800};
const context=await browser.newContext({viewport,...(record?{recordVideo:{dir:'artifacts/recordings',size:viewport}}:{})});
const page=await context.newPage();
const movie=page.video();
page.setDefaultTimeout(process.env.CI?60000:20000);
const hit=selector=>page.locator(selector).filter({visible:true}).first().click();
async function rest(){await page.waitForTimeout(record?950:480);}
try{
  await mkdir('artifacts',{recursive:true});
  if(record)await playInduction(page,server.url,{record});
  await page.goto(server.url+'?parcours=voisine');
  await hit('.v2-primary');await releaseMouse(page);
  const world=await page.locator('.v2-world > canvas').elementHandle();
  await hit('[data-do="directions"]');await hit('[data-guide="1"]');
  await page.waitForTimeout(200);
  await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
  await rest();
  await hit('[data-post="1"][data-object="door"]');
  await page.locator('[data-device="KM3"]').waitFor();await rest();
  await page.screenshot({path:'artifacts/focus-rail.jpg',type:'jpeg',quality:90});
  await hit('[data-device="KM3"]');await rest();
  assert.ok(await world.evaluate(canvas=>canvas===document.querySelector('.v2-world > canvas')&&getComputedStyle(canvas).visibility==='visible'));
  assert.equal(await page.locator('.v2-panel:visible,.hw-stage canvas').count(),0);
  assert.equal(await page.locator('[data-hardware]').getAttribute('data-part'),'KM3');
  await page.screenshot({path:'artifacts/focus-km3.jpg',type:'jpeg',quality:90});
  await page.getByRole('button',{name:'Agrandir',exact:true}).click();await rest();
  const cameraZoom=page.getByRole('button',{name:'Vue normale',exact:true});
  assert.ok(await cameraZoom.isVisible());
  await cameraZoom.click();await rest();
  await page.getByRole('button',{name:'Retour',exact:true}).click();await rest();
  await hit('[data-device="Q2"]');await rest();
  await page.getByRole('button',{name:'Quitter le gros plan'}).click();await rest();
  assert.ok(await page.locator('.v2-workspace').isHidden());
  assert.ok(await world.evaluate(canvas=>canvas.isConnected));
  await context.close();
  if(movie)await copyFile(await movie.path(),'dist/media/focus-armoire.webm');
  console.log('Caméra du hall conservée pendant le trajet vers le rail, KM3, Q2 et le retour.');
} finally {await browser.close();await server.close();}
