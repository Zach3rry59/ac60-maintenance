import {playLock,stroke} from './lock-gestures.mjs';
import {recordGame} from './record-game.mjs';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('artifacts',{recursive:true});
const srv=await serve(process.env.CAREER_BUILD||'dist'),b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const errors=[],touch=process.argv.includes('--touch'),record=process.argv.includes('--record');
const viewport=touch?{width:390,height:844}:{width:1280,height:720};
const ctx=await b.newContext({viewport,locale:'fr-FR',hasTouch:touch,isMobile:touch});
const page=await ctx.newPage();page.setDefaultTimeout(18000);
const started=Date.now();const log=(...args)=>console.log(((Date.now()-started)/1000).toFixed(1),...args);
page.on('pageerror',err=>{errors.push(err.message);if(errors.length<4)log('ERREUR',err.stack);});
page.on('response',r=>{if(r.status()>=400)log('HTTP',r.status(),r.url());});
const hit=async t=>{const el=typeof t==='string'?page.locator(t):t;if(touch)await el.tap();else await el.click();};
const label=t=>hit(page.getByRole('button',{name:t,exact:true}));
const wait=ms=>page.waitForTimeout(ms);
const snap=id=>page.screenshot({path:'artifacts/r9-'+(touch?'phone-':'')+id+'.jpg',quality:85});
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ac60:usine:v1:formation:les-ateliers')));
const until=(expression,timeout=60000)=>page.waitForFunction(expression,undefined,{timeout});
const shot=async n=>writeFile('artifacts/r9-'+(touch?'m-':'')+n+'.json',JSON.stringify(await saved()));
const verb=()=>page.locator('.hh-use span').textContent();
const use=async()=>{if(touch)await hit('.hh-use');else await page.keyboard.press('e');await wait(285);};
const aim=async(target='goal')=>{
  if(target==='goal'&&!touch)await page.keyboard.press('g');
  else {await hit('[data-help]');await hit('[data-choice="'+target+'"]');}
  await wait(490);
  await until(()=>{const t=document.querySelector('.hh-use span');return t?.innerText&&!t.textContent.includes('Interrompre')},36000);
  const title=await verb();log('Cible',title);return title;
};
const act=async target=>{await aim(target);await use();};
const accident=process.argv.includes('--accident');
const resume=process.argv.find(a=>a.startsWith('--from='))?.split('=')[1];
if(resume&&!/^[a-z0-9-]+$/.test(resume))throw Error('Étape inconnue');
let stop;
async function enter(){
  await page.goto(srv.url);
  if(record)stop=await recordGame(page, 'artifacts/jeu-'+(accident?'accident':resume||'debut')+(touch?'-mobile':'')+'.webm');
}
const start=async()=>{
  if(resume){
    const data=await readFile('artifacts/r9-'+(touch?'m-':'')+resume+'.json','utf8');
    await page.addInitScript(raw=>{
      const key='ac60:usine:v1:formation:les-ateliers';
      if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    },data);
    await enter();await hit('[data-resume-career]');await page.locator('[data-help]').waitFor();await wait(400);
    return;
  }
  await enter();await hit('[data-new-career]');
  if(process.argv.includes('--dawn')){
    await hit('[data-aim=phone]');await hit('[data-aim=poster]');
  }else await hit('.les-skip');
  await page.locator('[data-help]').waitFor();await wait(500);await snap('rue');
  assert.equal((await saved()).facts.phone,true);
  await act();await wait(550);await snap('accueil');assert.equal((await saved()).zone,'plant');

 await act();await label('Continuer');await label('Présenter l’annonce');await label('Prendre la préinscription');
 await act();await wait(470);await snap('entretien');
 for(let i=0;i<3;i++)await label('Continuer');
 await label('J’ai déjà travaillé sous pression.');await label('Continuer');await label('Continuer');
 await label('Prendre le contrat');await snap('contrat');await label('Retourner');await snap('horaires');
 await label('Retourner');await page.getByLabel('Pseudo fictif').fill('Alex');await label('Signer');
 await page.locator('[data-panel=talk]').waitFor({state:'detached'});
 assert.equal((await saved()).contract.name,'Alex');log('Contrat signé.');

  await shot('contrat');
};
async function unload(){
  if((await saved()).shift==='off'){
    await act();assert.ok((await saved()).facts.badge);await act();await shot('entree');
  }
  await act();assert.ok((await saved()).facts.dressed);
  await aim('inbound');
  log('Camion du matin');
  await until(()=>document.querySelector('.hh-use span')?.innerText.includes('Prendre une palette'),65000);
  await snap('quai');
  if(touch){await use();await use();}else{await page.keyboard.down('e');try{await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.hands.length===2,5000);}finally{await page.keyboard.up('e');}}
  await wait(470);
  assert.equal((await saved()).line.hands.length,2);
  if(record)await wait(1200);
  await snap('portage');
  if(touch)await label('Téléphone');else await page.keyboard.press('t');
  await page.locator('.hh-device').waitFor();
  if(touch)await hit('.hh-close');else await page.keyboard.press('t');
  await wait(260);
  assert.equal((await saved()).line.hands.length,2);
  await aim('palletStock');
  await until(()=>document.querySelector('.hh-use span')?.innerText.includes('Déposer 2 au stock'),10000);
  await use();assert.equal((await saved()).line.hands.length,0);
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.stock.length===4,60000);
  await shot('stock');if(record)await wait(2200);await snap('stock');log('Quatre au stock');
}
async function alertScene(kind){
  await page.locator('.les-incident').waitFor();
  assert.equal((await saved()).safety.alert.kind,kind);
  for(let i=0;i<3;i++){
    await wait(record?3600:500);
    log(kind,await page.locator('.les-incident p').innerText());
    await snap(kind+i);
    await hit('.les-incident [data-continue]');
  }
  await wait(350);assert.equal((await saved()).safety.alert,null);
}
async function energy(op){
  await playLock(page,{saved,hit,aim,release:op==='release'});
  log('Gestes en atelier',op);
  await wait(record?700:260);
}
async function autoCheck(stage){
  if(touch)await hit('[data-test-vat]');
  else if(stage===1)await page.mouse.click(986,121);else await page.keyboard.press('f');
  await page.waitForFunction(n=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).safety.proof===n,stage,{timeout:8500});
  log('Autotest',stage);
  await wait(record?1000:240);
}
async function inspect(){
  await energy('isolate');
  for(const k of ['restraint','separated','air','locked','tagged'])assert.ok((await saved()).safety[k],k);
  assert.equal((await saved()).safety.kit.find(o=>o.kind==='key').place,'ceinture');
  await act();assert.ok((await saved()).safety.identified);
  await act();await page.locator('.tk-case').waitFor();
  await snap('trousse-ouverte');if(record)await wait(1100);
  await hit('[data-kit-tool="tester"]');
  assert.equal((await saved()).safety.held,'tester');
  await wait(600);await autoCheck(1);
  await aim('doorA');await hit('[data-cab="doorA"]');await wait(1050);
  assert.ok((await saved()).cabinets.A.open);
  await shot('vat');await hit('[data-cab="cab/A/Q2"]');
  await page.locator('.hs-probes').waitFor();
  await hit('[data-port="1"]');await wait(500);await hit('[data-port="3"]');
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).safety.tested,12000);
  await wait(480);await autoCheck(2);
  assert.ok((await saved()).safety.authorized);
  if((await saved()).cabinets.A.open){
    await act();await wait(1050);
    assert.ok(!(await saved()).cabinets.A.open);
  }
}
async function restock(){
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).facts.joFuses,16000);
  log("Mission",await page.locator('.hh-goal').innerText());await shot('magasin');
  await aim();await snap("stock-central");
  if(touch)await use();else await stroke(page,'[data-grip=cupboard]',98,0);
  assert.equal((await saved()).jobs.jo,'accepted');await snap("vide");
  await act();await wait(400);assert.equal((await saved()).zone,'street');
  await act();await label('Payer 12 € et prendre le colis');await label('Garder le ticket et sortir');
  assert.equal((await saved()).jobs.jo,'paid');
  await act();await wait(400);await act();
  await page.locator('[data-unpack=closet]').waitFor();await snap('colis');
  if(touch)await hit('[data-unpack=closet]');
  else await page.locator('[data-article=fuse]').first().dragTo(page.locator('[data-unpack=closet]'));await wait(650);
  assert.equal((await saved()).equipment.kit.items.filter(o=>o.kind==='fuse'&&o.place==='closet').length,1);
  await hit('[data-unpack=closet]');await wait(650);assert.equal((await saved()).facts.fusesStored,1);await snap('range');
  await act();await label('Remettre le colis');await wait(530);
  const refund=page.getByRole('button',{name:/Rendre 8/});if(await refund.count())await hit(refund);
  await hit('.he-back');await wait(250);
  if(await page.locator('.he-back').isVisible())await hit('.he-back');
  await shot('jo-livre');
  await act();await wait(420);assert.equal((await saved()).safety.loan,true);
  log('Fin course', (await saved()).jobs.jo,(await saved()).facts.fusesStored,(await saved()).safety.loan);
}
async function repair(){
  if(!(await saved()).safety.loan)await act('jo');
  for(let i=0;i<8&&!(await saved()).safety.loan;i++){await wait(1300);await act('jo');}
  assert.ok((await saved()).safety.loan);
  if(resume!=='trousse')await shot('trousse');
  if(accident){
    await act('plugA');await alertScene('shock');
  }
  if(process.argv.includes('--short'))await act('noticeA');
  else{
    for(const grip of ['markerLeft','markerRight','chainA']){
      await aim();await wait(180);
      if(touch)await use();else await stroke(page,'[data-grip='+grip+']',0,42);
    }
    await snap('chaine');
  }
  await inspect();
  if(accident){
    await act();await wait(850);await act('plugA');await wait(1500);
    assert.ok((await saved()).safety.bent);
    await act('plateA');await energy('release');
    await alertScene('fuse');
    await shot('defaut');await snap('defaut');
    assert.ok((await saved()).safety.blown);
    await inspect();await act('plugA');
    await act('doorA');await wait(1050);
    assert.ok((await saved()).cabinets.A.open);
    const q2='[data-cab="cab/A/Q2"]';
    await hit('[data-kit]');await hit('[data-kit-tool="meter"]');await shot('fusible');await hit(q2);
    await hit('[data-range="Ω"]');
    await hit('[data-port="3"]');await hit('[data-port="4"]');
    await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).safety.checkedFuse.A?.[1],8000);
    await page.keyboard.press('1');await wait(500);await hit(q2);
    await stroke(page,'[data-handwork=pull]',0,50);
    await stroke(page,'[data-handwork=remove][data-index="1"]',0,50);
    await stroke(page,'[data-handwork=insert][data-index="1"]','[data-handwork=slot][data-index="1"]');
    await stroke(page,'[data-handwork=shut]',0,-50);
    assert.ok(!(await saved()).safety.blown);
    await act('doorA');await wait(1100);
    assert.ok(!(await saved()).cabinets.A.open);
  }
  await act();await wait(630);await act();
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.connected,14000);
  await act();await energy('release');await act();
  assert.ok((await saved()).safety.complete);
  await act();assert.ok(!(await saved()).safety.loan);
  assert.equal((await saved()).today.diagnosis.score,(process.argv.includes('--short')?85:100)-(accident?55:0));
  await shot(accident?'depanne':'retour');log('Trousse rendue',(await saved()).today.diagnosis);
}
async function produce(){
  await act();await aim();await snap('jo');
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.jo>=6.1,40000);
  log('Arrêt de Jo');await act();await act();await act();await hit('[data-hmi=startA]');
  assert.equal((await saved()).line.running,true);
  await snap('cycle');log('Cycle démarré');
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.passed>=1,180000);
  await shot('premiere');await snap('palette');log('Première palette');
}
async function deliver(){
  const waitPairs=async n=>page.waitForFunction(count=>{
    const {line:l}=JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']);
    return l.output.length>=count&&(count===1||!l.running);
  },n,{timeout:280000});
  if(!(await saved()).line.output.length){
    await aim('startB');await waitPairs(1);
    log('Première paire');await shot('paire');
  }
  if((await saved()).line.output.length===1){
    if(!(await saved()).line.running){await act('startA');await hit('[data-hmi=startA]');}
    assert.ok((await saved()).line.running);
    await aim('startB');await waitPairs(2);
    log('Deux paires');await shot('quai');
  }
  if(touch)await label('Téléphone');else await page.keyboard.press('t');
  await label('Contacts');await label('Appeler Sylvie');
  await snap('camion');if(touch)await hit('.hh-close');else await page.keyboard.press('t');
  await act();await act('sign');await act('hanger');
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.dock===1);
  await act('startB');await hit('[data-hmi=sendB]');await aim('sensor');
  await until(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).line.shipped===2,120000);
  await shot('depart');log('Deux paires expédiées');
}
async function leave(){
  if(resume!=='carton'){
    await act('wrap');await shot('carton');
  }
  await aim('clock');
  if(touch){
    const p=await page.locator('.hh-use').boundingBox();
    await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();
  }else await page.keyboard.down('e');
  try{await page.locator('[data-choice=pay]').first().waitFor();}
  finally{if(touch)await page.mouse.up();else await page.keyboard.up('e');}
  const before=await saved(),pay=before.envelopes.find(e=>e.day===1);
  await snap('paie');assert.equal(pay.amount,900);assert.equal(new Set(pay.ids).size,4);
  await hit(page.locator('[data-choice=pay]').first());
  assert.equal((await saved()).envelopes[0].collected,true);log('Paie retirée',pay.amount);
  await act('exit');await act('bed');await page.locator('.hh-next').waitFor();
  await wait(1400);await snap('bilan');
  const end=await saved();assert.equal(end.scene,'recap');
  await shot('bilan');log('Fin',end.today.diagnosis);
}
try{
  await start();
  if(!resume||['contrat','entree'].includes(resume))await unload();
  if(!process.argv.includes('--unload-only')&&!(await saved()).safety.complete){
    if(!resume||['contrat','entree','stock','magasin'].includes(resume))await restock();
    await repair();
  }
  if(!process.argv.includes('--unload-only')&&!process.argv.includes('--repair-only')&&!(await saved()).line.passed)await produce();
  if(!process.argv.includes('--unload-only')&&!process.argv.includes('--checkpoint')&&!process.argv.includes('--repair-only')){
    if((await saved()).line.shipped<2)await deliver();
    await leave();
  }
  assert.deepEqual(errors,[]);
} catch(e){
  await snap('error').catch(()=>{});
  const state=await saved().catch(()=>null);
  if(state){const {zone,shift,pose,line,safety}=state;
    log(JSON.stringify({zone,shift,pose,stage:line.stage,stock:line.stock,porter:line.porter,jo:state.life?.jo?.task,hands:line.hands,step:safety?.errors}));}
  console.log((await page.locator('body').innerText()).slice(-700),errors.slice(0,4));throw e;
}finally{if(stop)log('Extrait',await stop());await ctx.close();await b.close();await srv.close();}
