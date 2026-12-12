import {swapFromPocket,releaseMouse,engageObject} from './shift-controls.mjs';
import assert from 'node:assert/strict';
import {mkdir,copyFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const record=process.argv.includes('--record');
const server=process.env.CHECK_URL?null:await serve('dist');
const base=server?.url||process.env.CHECK_URL;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const viewport={width:1280,height:800};
const context=await browser.newContext({viewport,...(record?{recordVideo:{dir:'artifacts/recordings',size:viewport}}:{})});
const page=await context.newPage(),video=page.video(),errors=[];
page.on('pageerror',error=>errors.push(String(error)));
page.setDefaultTimeout(process.env.CI?60000:20000);
const hit=s=>page.locator(s).filter({visible:true}).first().click();
const act=id=>hit('[data-do="'+id+'"]');
const at=(post,key)=>hit('[data-post="'+post+'"][data-object="'+key+'"]');
const travel=async()=>{
  await page.waitForTimeout(200);
  await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
};
async function visit(post,person=false){
  await act('directions');await hit('[data-'+(person?'meet':'guide')+'="'+post+'"]');await travel();
}
async function guided(key){
  if(key==='prover'){
    if(await page.locator('.ac-quick [data-kind=vat][aria-pressed=true]').count()===0)await page.keyboard.press('5');
    await page.keyboard.press('f');await engageObject(page,key);return;
  }
  await act('workpoint');await travel();await at(2,key);await engageObject(page,key);
}
const pause=()=>page.waitForTimeout(record?1050:120);
try{
  await page.goto(base+'?parcours=voisine');
  await page.locator('[name=name]').fill('Équipe de quart');await hit('.v2-primary');await releaseMouse(page);
  await page.waitForFunction(()=>document.querySelector('[data-status]').textContent.includes('1 / 1 pannes'));
  console.log('Incident reçu sur la tablette.');
  await act('directions');await act('guide-cart');await travel();
  const cart=k=>hit('[data-object="cart/'+k+'"]');
  await cart('handle');await page.keyboard.down('w');await page.waitForTimeout(140);await page.keyboard.up('w');
  await page.waitForTimeout(240);await page.mouse.click(615,380,{button:'right'});
  await cart('drawer1');await hit('[data-item="C01"]');await hit('[data-item="C02"]');
  await cart('item1');await pause();await hit('[data-item="C02"]');await cart('item2');await pause();await hit('[data-item="C02"]');
  await cart('drawer1');await pause();
  console.log('Servante stationnée, deux cadenas sortis, dépose et reprise sur le plateau.');
  await visit(1,true);await at(1,'operator');
  assert.match(await page.locator('.fps-jo-bubble:visible').innerText(),/Inès.*devis/is);
  await pause();await hit('.fps-jo-bubble');
  await visit(1);
  assert.match(await page.locator('[data-carried]').innerText(),/C01/);
  assert.match(await page.locator('[data-carried]').innerText(),/C02/);
  // The new external rack holds one mechanical restraint per station, never locks.
  const racks=await page.locator('[data-object=rack]').evaluateAll(nodes=>nodes.map(el=>el.title));
  assert.equal(racks.length,2);
  for(const name of racks){assert.match(name,/retenue/);assert.doesNotMatch(name,/cadenas/i);}
  await act('orders');await hit('[data-guide="2"]');await travel();
  await visit(2,true);await at(2,'operator');
  assert.match(await page.locator('.fps-jo-bubble:visible').innerText(),/Jo.*appuyé/is);
  await pause();await page.getByRole('button',{name:'Montre-moi'}).click();
  await page.waitForFunction(()=>document.querySelector('.fps-jo-bubble')?.textContent.includes('Voilà'));
  await pause();await hit('.fps-jo-bubble');
  console.log('Cadenas récupéré et premier essai de Jo observé.');
  await visit(2);await at(2,'door');await hit('[data-device=Q2]');
  await page.getByLabel('Calibre du multimètre').selectOption('VAC');
  for(const [color,pin] of [['rouge','3'],['noire','4']]){
    await page.getByRole('button',{name:'Pointe '+color,exact:true}).click();
    await hit('[data-port="'+pin+'"]');
  }
  await page.locator('[data-hardware][data-measured=true]').waitFor();
  assert.match(await page.locator('.hw-reading').innerText(),/400 V/);await pause();
  await act('orders');await hit('[data-tablet-app=carnet]');
  await page.locator('textarea').fill('400 V entre les bornes 3 et 4. Vérifier la continuité hors énergie.');
  await act('close');await at(2,'door');
  for(const key of ['plate','stop','rack','load','q1','q1','valve','valve','vent','gauge','plate','prover','door','vat','prover','cabinet'])await guided(key);
  await hit('[data-device=Q2]');await hit('[data-tool=""]');
  await page.getByLabel('Calibre du multimètre').selectOption('Ω');
  await hit('[data-port="3"]');await hit('[data-port="4"]');
  await page.locator('[data-hardware][data-measured=true]').waitFor();
  assert.match(await page.locator('.hw-reading').innerText(),/OL|ouvert/);
  await hit('[data-tool=hand]');
  for(const [key,direction] of [['handle',1],['fuse-1',1],['fuse-1',-1],['handle',-1]]){
    if(key==='fuse-1'&&direction<0)await swapFromPocket(page);
    const part=page.locator('[data-operation="'+key+'"]');
    await part.waitFor();const r=await part.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x,y+direction*66,{steps:10});await page.mouse.up();
    if(record)await page.waitForTimeout(300);
  }
  assert.equal(await page.locator('[data-operation="handle"]').getAttribute('aria-label'),'Tiroir fermé');
  console.log('Mesures enregistrées et cartouche remplacée.');
  await hit('[data-release-q2]');await pause();await act('close');
  for(const key of ['door','valve','load','rack','q1','q1'])await guided(key);
  await at(2,'reset');
  await visit(2,true);await at(2,'operator');await page.getByRole('button',{name:'Montre-moi'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-goal-line]').textContent.includes('Mission accomplie'),{},{timeout:65000});
  assert.match(await page.locator('.fps-jo-bubble').innerText(),/deuxième petit-déjeuner/);await pause();
  console.log('Cycle de remise en production observé.');
  await act('orders');await hit('[data-tablet-app=gmao]');await hit('.v2-report summary');
  assert.match(await page.locator('.v2-report').innerText(),/Cycle complet observé/);await pause();
  await act('close');await act('directions');await act('guide-exit');await travel();await hit('[data-object=exit]');await act('finish');
  assert.match(await page.locator('.v2-ranking').innerText(),/Équipe de quart/);
  assert.equal(await page.locator('.v2-ranking li').count(),1);await pause();
  assert.deepEqual(errors,[]);
  await context.close();
  if(video){await mkdir('dist/media',{recursive:true});await copyFile(await video.path(),'dist/media/quart-voisine.webm');}
  console.log('Quart complet : mauvais poste, cadenas transporté, deux essais par Jo, mesures, cartouche, GMAO et classement.');
}catch(error){
  console.error(errors);
  await mkdir('artifacts',{recursive:true});await page.screenshot({path:'artifacts/voisine-blocage.png'});
  console.error(await page.locator('.v2-focus,.uf-toast,.fps-jo-bubble,[data-goal-line]').allTextContents());
  throw error;
}finally{await browser.close();await server?.close();}

