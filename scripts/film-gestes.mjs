// Courte prise continue, avec une sauvegarde neuve et le build de dist.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {serve} from './serve.mjs';
import {releaseMouse} from './shift-controls.mjs';

const viewport={width:1280,height:800},dir='artifacts/gestes';
await mkdir(dir,{recursive:true});
const server=await serve('dist');
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport,recordVideo:{dir,size:viewport}});
  const page=await context.newPage(),video=page.video(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const revision=await page.request.get(server.url+'revision.json');
  const report={viewport,chromium:browser.version(),commit:revision.ok()?(await revision.json()).commit:null,sha256:{},checks:[]};
  const digest=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
  for(const name of ['hardware-view','instruments','hands','factory-view']){
    const file='modules/ac60-'+name+'.js';
    report.sha256[file]=await digest('dist/'+file);
  }
  const visible=s=>page.locator(s).filter({visible:true}).first();
  const click=async selector=>{
    const button=visible(selector);
    await button.hover();
    await page.waitForTimeout(240);
    await button.click();
  };
  const host=page.locator('[data-hardware]');
  const check=async (entry,step,red,black,active,value)=>{
    const state=await host.evaluate(el=>({
      active:el.dataset.heldTool,
      red:el.querySelector('[data-port="3"]').dataset.contact,
      black:el.querySelector('[data-port="4"]').dataset.contact,
      range:el.querySelector('.hw-instrument select').value,
      value:el.querySelector('.hw-instrument .hw-reading').textContent.trim()
    }));
    assert.deepEqual(state,{red,black,active,range:'VAC',value});
    report.checks.push({entry,step,...state});
    await page.screenshot({path:dir+'/'+entry+'-'+step+'.png'});
  };
  await page.goto(server.url+'?parcours=distribution');
  await click('.v2-primary');
  await releaseMouse(page);
  await click('[data-do=orders]');
  await click('[data-guide="1"]');
  await page.waitForTimeout(200);
  await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
  await click('[data-object=door][data-post="1"]');
  await click('[data-device=Q2]');
  await page.getByLabel('Calibre du multimètre').selectOption('VAC');
  for(const entry of ['Mesure','M']){
    if(entry==='Mesure')await click('[data-tool=""]');
    else await page.keyboard.press('m');
    await check(entry,'pret','','','red','— — —');
    await click('[data-port="3"]');
    await page.waitForTimeout(500);
    await check(entry,'3','red','','black','— — —');
    await click('[data-port="4"]');
    await page.locator('[data-hardware][data-measured=true]').waitFor();
    await check(entry,'4','red','black','red','400 V');
    await page.waitForTimeout(1300);
    if(entry==='Mesure'){
      await click('[data-port="4"]');
      await check(entry,'retrait','red','','black','— — —');
      await page.waitForTimeout(400);
    }
  }
  assert.deepEqual(errors,[]);
  await context.close();
  const file=dir+'/Q2-Mesure-M.webm';
  await rename(await video.path(),file);
  report.sha256[file]=await digest(file);
  await writeFile(dir+'/Q2-Mesure-M.json',JSON.stringify(report,null,2)+'\n');
  console.log(file,report.chromium,report.commit,report.checks.length+' contrôles réussis');
}finally{
  await browser?.close();
  await server.close();
}
