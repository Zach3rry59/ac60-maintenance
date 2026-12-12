// Le point de départ est une sauvegarde issue d’une partie jouée au pupitre A.
// Ensuite, seuls les boutons et les touches de la vue normale déplacent le joueur.
import {chromium} from 'playwright';
import {readFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';
import {recordGame} from './record-game.mjs';

const key='ac60:usine:v1:formation:les-ateliers';
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const parcels=s=>s.equipment.kit.items.filter(o=>o.id==='parcel');

export async function verifyErrand(page,{touch=false,record=false,startClip}={}){
  const click=async button=>{
    if(touch)await button.tap();
    else await button.click();
    if(record)await page.waitForTimeout(540);
  };
  const hit=selector=>click(page.locator(selector));
  const choose=name=>click(page.getByRole('button',{name,exact:typeof name==='string'}));
  const capture=name=>page.screenshot({path:'artifacts/course-'+(touch?'390-':'pc-')+name+'.png'});
  const hud=page.locator('.hh-goal');
  const use=()=>touch?hit('.hh-use'):page.keyboard.press('KeyE');
  const phone=()=>touch?choose('Téléphone'):page.keyboard.press('KeyT');
  async function aim(expected,destination){
    await hud.waitFor({state:'visible'});
    if (destination) {
      if(touch)await hit('[data-help]');
      else await page.keyboard.press('KeyV');
      await hit('[data-choice="'+destination+'"]');
    } else if(touch)await hit('[data-goal]');
    else await page.keyboard.press('KeyG');
    await page.waitForTimeout(170);
    await page.locator('.hh-use span').filter({hasText:expected,hasNotText:/Interrompre/}).waitFor({state:'visible',timeout:95000});
    console.log('Visée ·',await page.locator('.hh-use').innerText());
    if(record)await page.waitForTimeout(500);
  }
  async function step(expected,destination){
    await aim(expected,destination);
    await use();
    await page.waitForTimeout(240);
  }
  async function callDede(expected){
    await phone();
    await choose('Contacts');
    await choose('Appeler Dédé');
    assert.match(await page.locator('.hh-content').innerText(),expected);
    await choose('Ranger');
  }
  async function resume(clip=false){
    await page.reload({timeout:85000});
    if(clip)await startClip?.();
    await hit('[data-resume-career]');
    await hud.waitFor({state:'visible'});
  }
  const start=await saved(page);
  assert.equal(start.zone,'plant');
  assert.ok(start.line.passed>0);
  assert.equal(start.safety.loan,false);
  assert.equal(start.wallet.entries.some(e=>e.kind==='advance'),false);
  assert.equal(parcels(start).length,1);
  assert.equal(parcels(start)[0].place,'dede');
  await capture('depart-A');

  // Le relais est visible avant qu'on puisse retirer le paquet.
  await step(/Sortir/i,'exit');
  await step(/Dédé/i,'dede');
  assert.match(await page.locator('.hs-errand').innerText(),/accord à Jo/);
  assert.equal(await page.getByRole('button',{name:/Payer 12|de la part de Jo/}).count(),0);
  await capture('sans-accord');
  await choose('Fermer');
  await callDede(/accord à Jo/);

  await phone();
  await choose('Missions');
  const row=page.locator('.hh-bubble').filter({hasText:'Le colis de Jo'});
  await click(row.getByRole('button',{name:/Épingler|Suivie/}));
  await choose('Ranger');
  assert.equal((await saved(page)).pinned,'jo');
  await step(/Entrer/i);
  await step(/Tirer la poignée|magasin|placard/i);
  assert.ok((await saved(page)).facts.closet);
  assert.equal(await page.locator('.hs-errand').count(),0);
  await step(/Jo/i);
  await choose('Plus tard');
  await resume();
  assert.equal((await saved(page)).jobs.jo,'later');
  await step(/Jo/i);
  await choose(/Prendre le billet/);
  await choose('Fermer');
  assert.equal((await saved(page)).wallet.cash,start.wallet.cash+2000);
  await callDede(/relais.*12 €/);
  await step(/Sortir/i);
  await hud.filter({hasText:/Dédé/}).waitFor();

  // À partir d’ici, aucune destination nommée. G doit trouver l’étiquette,
  // la dernière position au sol, la porte de l’atelier et enfin Jo.
  await aim(/colis de Jo.*12 €/i);
  await capture('etiquette');
  await use();
  await choose(/Payer 12/);
  await capture('ticket');
  await choose('Garder le ticket et sortir');
  const paid=await saved(page);
  assert.equal(paid.jobs.jo,'paid');
  assert.equal(parcels(paid)[0].place,'main');
  assert.equal(paid.wallet.cash,start.wallet.cash+800);
  if(touch)await hit('[data-drop]');
  else await page.keyboard.press('KeyX');
  const dropped=parcels(await saved(page))[0];
  assert.match(dropped.place,/^sol\//);
  assert.equal(dropped.ground.zone,'street');
  // Le film court suit le retour depuis cette sauvegarde créée en jeu.
  await resume(true);
  assert.deepEqual(parcels(await saved(page))[0].ground,dropped.ground);
  await callDede(/déjà retiré.*sol/);
  await aim(/Reprendre.*colis de Jo/i);
  await capture('au-sol');
  await use();
  assert.equal(parcels(await saved(page))[0].place,'main');
  await step(/Entrer/i);
  await step(/Jo/i);
  await choose('Remettre le colis');
  await choose(/Mentir/);
  await choose('Montrer le vrai ticket');
  await capture('contradiction');
  await choose('Reconnaître le mensonge');
  await choose('Rendre 8,00 €');
  await choose('Regarder Jo ouvrir le colis');
  assert.match(await page.locator('.he-box').innerText(),/Bières.*Cigarettes/);
  await choose('Continuer');
  await choose(/Prendre · Carton vide de Jo/);
  await choose('Fermer');
  const finish=await saved(page);
  assert.equal(finish.jobs.jo,'done');
  assert.equal(finish.facts.joStory,'admit');
  assert.equal(finish.wallet.cash,start.wallet.cash);
  for (const kind of ['advance','parcel','return']) assert.equal(finish.wallet.entries.filter(e=>e.kind===kind).length,1);
  assert.equal(parcels(finish).length,1);
  assert.equal(parcels(finish)[0].kind,'board');
  assert.equal(finish.equipment.kit.items.filter(o=>o.id==='receipt').length,1);
  await capture('retour-jo');
  console.log('Course de Jo · un retrait, un ticket, carton récupéré.');
}

async function run(){
  const touch=process.argv.includes('--touch'),record=process.argv.includes('--record');
  const filename=process.argv.slice(2).find(a=>!a.startsWith('--'))||'artifacts/r9-premiere.json';
  const checkpoint=JSON.parse((await readFile(filename,'utf8')).replace(/^\uFEFF/,''));
  const server=await serve(process.env.CAREER_BUILD||'dist');
  let browser,context,page,stop;
  const errors=[];
  try {
    await mkdir('artifacts',{recursive:true});
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
    const viewport=touch?{width:390,height:844}:{width:1280,height:720};
    context=await browser.newContext({locale:'fr-FR',viewport,isMobile:touch,hasTouch:touch});
    page=await context.newPage();
    page.setDefaultTimeout(42000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await page.goto(server.url,{timeout:85000});
    await page.evaluate(({key,checkpoint})=>localStorage.setItem(key,JSON.stringify(checkpoint)),{key,checkpoint});
    await page.reload();
    const startClip=async()=>{if(record)stop=await recordGame(page,'artifacts/course-'+(touch?'390':'pc')+'.webm');};
    const resume=page.locator('[data-resume-career]');
    if(touch)await resume.tap();
    else await resume.click();
    await page.locator('.hh-goal').waitFor();
    await verifyErrand(page,{touch,record,startClip});
    assert.deepEqual(errors,[]);
  } catch(error) {
    if(page&&!page.isClosed()){
      await page.screenshot({path:'artifacts/course-erreur.png'});
      console.error((await page.locator('body').innerText()).slice(-800));
    }
    throw error;
  } finally {
    try { await stop?.(); }
    finally {
      await context?.close();
      await browser?.close();
      await server.close();
    }
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await run();
