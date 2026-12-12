import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const key='ac60:usine:v1:formation:les-ateliers';

// Start in the workshop after the first small pallet. All subsequent actions
// go through the guide, the reticle, the reader and the player's controls.
export async function verifyDock(page){
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const item=async id=>(await saved()).equipment.kit.items.find(o=>o.id===id);
  const q=sel=>page.locator(sel),press=k=>page.keyboard.press(k);
  const capture=name=>page.screenshot({path:'artifacts/r9-quai-'+name+'.jpg',quality:90});
  const see=async text=>{
    await page.waitForFunction(pattern=>{
      const el=document.querySelector('.hh-use span');
      return el?.innerText&&!el.innerText.includes('Interrompre')&&new RegExp(pattern,'i').test(el.innerText);
    },text,{timeout:50000});
  };
  const aim=async(id,text)=>{
    await press('v');
    await q('[data-choice="'+id+'"]').click();
    await page.waitForTimeout(150);
    await see(text);
  };
  const act=async()=>{await press('e');await page.waitForTimeout(210);};
  const open=async station=>{
    await press('c');
    await q('.les-read header strong').waitFor();
    assert.match(await q('.les-read header strong').innerText(),new RegExp('Dossier '+station));
  };
  const close=()=>q('.les-read [data-close]').click();
  const resume=async()=>{
    await page.mouse.move(640,170);
    await page.reload();await q('[data-resume-career]').press('Enter');
    await q('.hh-hud').waitFor();
  };
  assert.equal((await saved()).zone,'plant');
  await q('.hh-hud').waitFor();
  await aim('rackA','Prendre A');await act();await open('A');
  assert.equal(await q('[data-page] option').count(),17);
  await capture('constructeur-A');await close();
  await aim('rackB','Prendre B');await act();
  await aim('rackA','Poser un dossier');await open('B'); // hand has priority
  await capture('constructeur-B');await close();await act();
  assert.equal((await item('document/2')).place,'rackA');
  await resume();
  await aim('rackA','Prendre B');await act();await open('B');
  await q('[data-page]').selectOption('18');
  assert.match(await q('[data-component=beam]').innerText(),/Pancarte/);
  assert.match(await q('[data-component=input]').innerText(),/1 · Présence/);
  await q('[data-component=beam]').click();
  await q('[data-wire="0"]').click();
  await capture('folio-occulte');
  await q('[data-locate=sensor]').click();await see('QUA-1');
  await capture('cellule');
  await open('B');
  assert.equal(await q('[data-page]').inputValue(),'18');
  assert.equal(await q('[data-wire="0"]').getAttribute('aria-pressed'),'true');
  await q('[data-wire="1"]').click();
  await q('[data-locate=inputsB]').click();await see('Entrées du module');
  const inputs=!!(await saved()).line.inputs;
  await act();assert.equal((await saved()).line.inputs,!inputs);
  await capture('pupitre-occulte');
  await aim('sign','Prendre la pancarte');await act();
  await see('Raccrocher ici');await capture('ancienne-attache');
  assert.equal((await item('sign')).place,'main');
  await aim('hanger','Ranger la pancarte');await capture('support');await act();
  assert.equal((await item('sign')).place,'hanger');
  await see('Prendre la pancarte');await act();
  await aim('sign','Raccrocher ici');await act();
  assert.equal((await item('sign')).place,'beam');
  await see('Prendre la pancarte');await act();

  // Drop, restore, then tilt the view towards the actual saved object on
  // the ground. The camera, line and inventory are never rewritten.
  await press('x');
  const dropped=await item('sign');
  assert.match(dropped.place,/^sol\//);
  await resume();
  assert.deepEqual((await item('sign')).ground,dropped.ground);
  assert.equal((await item('sign')).angle,dropped.angle);
  const {pose}=await saved(),{x,z}=dropped.ground;
  const yaw=Math.atan2(x-pose.x,pose.z-z)-pose.yaw;
  const pitch=Math.atan2(.1-pose.y,Math.hypot(x-pose.x,z-pose.z));
  const sensitivity=await page.evaluate(k=>JSON.parse(localStorage.getItem(k+':options'))?.sensitivity||1,key);
  const turn=Math.atan2(Math.sin(yaw),Math.cos(yaw))/(.0024*sensitivity);
  const tilt=(pose.pitch-pitch)/(.0024*sensitivity);
  if(!await page.evaluate(()=>!!document.pointerLockElement)){
    await page.mouse.move(640,170);await press('Tab');await page.waitForTimeout(220);
  }
  await page.mouse.move(640+turn,170+tilt,{steps:14});
  await see('Reprendre.*pancarte');await capture('sol');await act();
  assert.equal((await item('sign')).place,'main');
  await aim('hanger','Ranger la pancarte');await act();
  await aim('sensor','QUA-1');await open('B'); // both books stowed
  assert.match(await q('[data-component=beam]').innerText(),/Libre/);
  assert.match(await q('[data-component=cell]').innerText(),/0 · Éteint/);
  assert.match(await q('[data-component=input]').innerText(),/0 · Libre/);
  await capture('folio-libre');
  for(const n of [19,20]){
    await q('[data-page]').selectOption(String(n));await capture('folio-'+n);
  }
  await q('[data-page]').selectOption('18');await close();
  await aim('inputsB','Entrées du module');
  if(!(await saved()).line.inputs)await act();
  await capture('pupitre-libre');
  const end=await saved();
  assert.equal(end.equipment.kit.items.filter(o=>o.kind==='sign').length,1);
  assert.equal((await item('sign')).place,'hanger');
  assert.ok(!['loading','truck','gone'].includes(end.line.stage));
  assert.equal(end.line.shipped,0);
}

if(import.meta.main){
  const raw=await readFile('artifacts/r9-premiere.json','utf8');
  const server=await serve(process.env.CAREER_BUILD||'dist');
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:1280,height:720},locale:'fr-FR'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.url);
    await page.evaluate(([k,s])=>localStorage.setItem(k,s),[key,raw]);
    await page.reload();await page.locator('[data-resume-career]').click();
    try{await verifyDock(page);}catch(error){
      await page.screenshot({path:'artifacts/r9-quai-erreur.jpg'});throw error;
    }
    assert.deepEqual(errors,[]);
    console.log('Dossiers, QUA-1, pupitre et deux attaches vérifiés.');
  }finally{await browser?.close();await server.close();}
}
