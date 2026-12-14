import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {playInduction} from './induction-run.mjs';
import {setTimeout as delay} from 'node:timers/promises';

const base=process.env.CHECK_URL,sha=process.env.GITHUB_SHA;
if(!base||!sha)throw Error('CHECK_URL et GITHUB_SHA sont nécessaires pour vérifier le déploiement.');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'fr-FR'});
  page.setDefaultTimeout(60000);
  page.on('pageerror',err=>console.error('Erreur navigateur',err.message));
  page.on('requestfailed',req=>console.error('Ressource indisponible',req.url(),req.failure()?.errorText));
  page.on('response',resp=>{if(resp.status()>=400)console.error('HTTP',resp.status(),resp.url());});
  let actual;
  for(let i=0;i<18;i++){
    const response=await page.request.get(new URL('revision.json?build='+sha+'&essai='+i,base).href);
    if(response.ok())actual=(await response.json()).commit;
    if(actual===sha)break;
    await delay(5000);
  }
  assert.equal(actual,sha,'SHA publié sur Pages');
  // Le Canal a sa propre sauvegarde. Isoler la visite de la partie du tutoriel.
  const canal=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try{
    canal.setDefaultTimeout(60000);
    assert.ok((await canal.goto(new URL('?parcours=canal',base).href)).ok());
    await canal.locator('[data-choice="line-sirop"]').waitFor();
    assert.equal(await canal.locator('[data-choice^="line-"]').count(),6);
    await canal.locator('[data-choice="line-sirop"]').tap();
    await canal.locator('[data-track]').tap();
    await canal.locator('.pl-track strong').waitFor();
    await canal.waitForFunction(()=>document.querySelector('.pl-track strong')?.textContent.includes('MLP335'));
    console.log('Canal · six usines et passage du premier flacon à la boucheuse.');
  }finally{await canal.close();}
  await playInduction(page,base,{interrupt:true});
  await page.reload();
  const chapter=page.locator('.hs-chapter strong');
  await chapter.waitFor();
  assert.equal(await chapter.innerText(),'C’est celle d’à côté');
  await page.locator('[data-play]').click();
  await page.locator('.v2-menu.story-card').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('parcours'),'voisine');
  for(const [route,title] of [['voisine','C’est celle d’à côté'],['km3','Prise de poste'],['distribution','Prise de poste']]){
    assert.ok((await page.goto(new URL('?parcours='+route,base).href)).ok());
    assert.equal(await page.locator('.v2-menu h2').innerText(),title);
    assert.ok(await page.locator('.v2-primary').isVisible());
  }
  assert.ok((await page.goto(new URL('essais.html#phase-a',base).href)).ok());
  await page.locator('#phase-a').waitFor();
  assert.ok(await page.locator('img[alt*="10 m"]').evaluate(async img=>{await img.decode();return img.naturalWidth>0;}));
  assert.ok((await page.goto(new URL('registre-ac60.html',base).href)).ok());
  await page.locator('details').first().waitFor();
  assert.ok((await page.goto(new URL('demonstration.html',base).href)).ok());
  for(const name of ['quart-voisine','focus-armoire']){
    const video=page.locator('video[src*="'+name+'"]');
    await video.evaluate(async element=>{element.muted=true;await element.play();});
    await page.waitForFunction(asset=>document.querySelector('video[src*="'+asset+'"]').currentTime>.25,name);
    await video.evaluate(element=>element.pause());
  }
  console.log('Pages vérifié',actual,'· tutoriel complet avec reprise, trois autres parcours, registre, comparaison et lecture de la vidéo.');
} finally {await browser.close();}
