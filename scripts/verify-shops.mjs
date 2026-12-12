// Partir de la première palette de verify-prologue. Le panier, son paiement
// et les deux reprises suivants sont entièrement joués avec les commandes.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';
import {recordGame} from './record-game.mjs';

const key='ac60:usine:v1:formation:les-ateliers';
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const items=(s,place)=>s.equipment.kit.items.filter(o=>o.place===place);
const ids=goods=>goods.map(o=>o.id).sort();

export async function verifyShops(page,{touch=false,record=false,startClip}={}){
  const q=selector=>page.locator(selector);
  const click=async button=>{
    if(touch)await button.tap();
    else await button.click();
    if(record)await page.waitForTimeout(500);
  };
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const choose=async(...names)=>{for(const name of names)await click(button(name));};
  const snap=name=>page.screenshot({path:'artifacts/achats-'+(touch?'390-':'pc-')+name+'.png'});
  const hud=q('.hh-goal');
  async function visit(place,label){
    const aim=q('.hh-use span');
    // Jo se déplace. Un passant peut croiser le réticule à l'arrivée.
    for(let attempt=0;attempt<5;attempt++){
      await hud.waitFor();
      if(!label.test(await aim.innerText())){
        await click(q('[data-help]'));
        await click(q('[data-choice="'+place+'"]'));
        await page.waitForTimeout(450);
        await page.waitForFunction(()=>!document.querySelector('.hh-use span')?.innerText.includes('Interrompre'),null,{timeout:85000});
      }
      const target=await aim.innerText();
      if(!label.test(target)){
        console.log('Nouvelle approche',place,target);
        await page.waitForTimeout(550);
        continue;
      }
      console.log('Visée',target);
      if(touch)await click(q('.hh-use'));
      else await page.keyboard.press('KeyE');
      await page.waitForTimeout(320);
      if(!['momo','dede','jo'].includes(place)||await q('.hs-errand').isVisible())return;
    }
    throw Error('Cible inaccessible '+place);
  }
  async function resume(clip=false){
    await page.reload({timeout:85000});
    if(clip)await startClip?.();
    await click(q('[data-resume-career]'));
    await hud.waitFor();
  }
  const start=await saved(page);
  assert.equal(start.zone,'plant');
  assert.ok(start.line.passed>0);
  assert.equal(start.wallet.cash,0);
  assert.equal(start.safety.loan,false);
  assert.equal(items(start,'main').length,0);
  await visit('cupboard',/Tirer la poignée|placard/);
  await visit('jo',/Jo/);
  // Bernard passe devant le joueur sur le trajet du pupitre. Il attendra.
  if(await q('.he-bernard').isVisible()){
    await choose('Plus tard');
    await visit('jo',/Jo/);
  }
  await choose(/Prendre le billet/,'Fermer');
  assert.equal((await saved(page)).wallet.cash,2000);
  await visit('exit',/Sortir/);

  await visit('dede',/Dédé/);
  await choose('Voir le rayon');
  await snap('brico');
  await choose('Ajouter au panier · Bâche et attaches','Ajouter au panier · Bâche et attaches');
  await choose('Caisse · 28,00 €');
  assert.match(await q('.sc-warn').innerText(),/8,00 €/);
  assert.ok(await button('Payer 28,00 €').isDisabled());
  await snap('manque');
  await choose('Retirer 1 · Bâche et attaches','Tout reposer','Retour','Fermer');
  const untouched=await saved(page);
  assert.equal(items(untouched,'counter/dede').length,0);
  assert.equal(untouched.wallet.cash,2000);
  assert.equal(untouched.jobs.jo,'accepted');

  await visit('momo',/Momo/);
  await choose('Voir le rayon',/^Limonade/,'Retourner l’article','Ajouter 1 · Limonade');
  await snap('fiche');
  await choose('Déposer au comptoir','Ajouter au panier · Sandwich');
  await snap('panier');
  await choose('Caisse · 2,50 €','Retirer 1 · Limonade','Ajouter 1 · Limonade');
  const pending=await saved(page),goods=items(pending,'counter/momo');
  assert.equal(goods.length,3);
  assert.equal(pending.wallet.cash,2000);
  await snap('caisse');
  await resume(true);
  assert.deepEqual(ids(items(await saved(page),'counter/momo')),ids(goods));
  await visit('momo',/Momo/);
  await choose('Passer en caisse · 2,50 €','Continuer mes achats');
  if(record)await page.waitForTimeout(1100);
  await choose('Caisse · 2,50 €','Payer 2,50 €');
  await snap('numero');
  await choose('Garder les achats et sortir');

  const paid=await saved(page),box=items(paid,'main')[0];
  assert.equal(box.kind,'order');
  assert.equal(paid.wallet.cash,1750);
  assert.equal(paid.wallet.entries.filter(e=>e.kind==='purchase').length,1);
  assert.deepEqual(ids(items(paid,'carton/'+box.id)),ids(goods));
  const ticket=paid.equipment.kit.items.find(o=>o.id===box.ticket);
  assert.equal(ticket.box,box.id);
  assert.deepEqual([...ticket.lines].sort(),ids(goods));
  if(process.argv.includes('--save-carton'))await writeFile('artifacts/r10-carton.json',JSON.stringify(paid));
  await resume();
  assert.equal(items(await saved(page),'main')[0].id,box.id);
  const unpack=q('.les-utility [data-unpack]');
  if(touch)await click(unpack);
  else await page.keyboard.press('KeyO');
  await q('[data-close-parcel]').waitFor();
  await click(q('[data-article=soda]').first());
  if(record)await page.waitForTimeout(1050);
  await snap('carton');
  await click(q('[data-unpack=ceinture]'));
  await click(q('[data-close-parcel]'));
  await q('[data-close-parcel]').waitFor({state:'detached'});
  assert.equal(items(await saved(page),'carton/'+box.id).length,2);
  await visit('momo',/Momo/);
  await choose(/Montrer un ticket/,/^Rendre Limonade/);
  const refunded=await saved(page);
  assert.equal(refunded.wallet.cash,1800);
  assert.equal(refunded.wallet.entries.filter(e=>e.kind==='refund').length,1);
  assert.equal(items(refunded,'carton/'+box.id).length,2);
  assert.equal(items(refunded,'shelf/momo').filter(o=>ids(goods).includes(o.id)).length,1);

  await choose(/^Petites palettes/,/^Acheter ×4/);
  assert.equal(await button(/^Acheter ×/).count(),0);
  const reserved=await saved(page);
  assert.equal(new Set(reserved.line.momo).size,4);
  assert.equal(reserved.wallet.cash,1600);
  await snap('cour');
  console.log('Commande',box.number,'· 3 articles identifiés, 1 retour, 4 palettes réservées.');
}

async function run(){
  const touch=process.argv.includes('--touch'),record=process.argv.includes('--record');
  const file=process.argv.slice(2).find(a=>!a.startsWith('--'))||'artifacts/r9-premiere.json';
  const save=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));
  await mkdir('artifacts',{recursive:true});
  const server=await serve(process.env.CAREER_BUILD||'dist');
  let browser,page,stop;
  const errors=[];
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
      args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
    const viewport=touch?{width:390,height:844}:{width:1280,height:720};
    page=await browser.newPage({locale:'fr-FR',viewport,isMobile:touch,hasTouch:touch});
    page.setDefaultTimeout(40000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack || e.message);});
    await page.goto(server.url);
    await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await page.reload();
    const startClip=async()=>{if(record)stop=await recordGame(page,'artifacts/achats-'+(touch?'390':'pc')+'.webm');};
    const resume=page.locator('[data-resume-career]');
    if(touch)await resume.tap();
    else await resume.click();
    await page.locator('.hh-goal').waitFor();
    await verifyShops(page,{touch,record,startClip});
    assert.deepEqual(errors,[]);
  } catch(error) {
    if(page&&!page.isClosed()){
      await page.screenshot({path:'artifacts/achats-erreur.png'});
      console.error((await page.locator('body').innerText()).slice(-800));
    }
    throw error;
  } finally {
    try {await stop?.();}
    finally {await browser?.close();await server.close();}
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await run();
