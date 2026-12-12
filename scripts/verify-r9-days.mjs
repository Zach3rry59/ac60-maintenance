import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {recordGame} from './record-game.mjs';

const key='ac60:usine:v1:formation:les-ateliers';
const active=s=>s.line.issues?.find(e=>e.phase!=='done');

// Restore one ordinary end-of-shift save on a new local origin. After that
// the only writes come from the game. V is the in-game list of landmarks,
// G follows the pinned task and E acts on the target under the reticle.
export async function playDays(page,{produce=false,log=console.log}={}){
  const q=selector=>page.locator(selector),press=k=>page.keyboard.press(k);
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const snapshot=async name=>{
    const s=await saved();
    await page.screenshot({path:'artifacts/r9-J'+s.day+'-'+name+'.jpg',quality:90});
    log('J'+s.day,Math.floor(s.minute),name);
  };
  async function until(test,label,timeout=50000){
    const limit=Date.now()+timeout;
    do{
      const s=await saved();
      if(test(s))return s;
      await page.waitForTimeout(175);
    }while(Date.now()<limit);
    throw Error('Attente de '+label+' · '+(await q('body').innerText()).slice(0,480));
  }
  async function aim(place,expected){
    for(let n=0;n<5;n++){
      if(place==='goal')await press('g');
      else{
        const target=q('[data-choice="'+place+'"]');
        // A person crossing the path can delay a route. V first interrupts
        // any route still active before it can bring up the place list.
        if(!await target.isVisible())await press('v');
        if(!await target.isVisible())await press('v');
        await target.click({timeout:8000});
      }
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await page.waitForTimeout(350);
      await page.waitForFunction(()=>!document.querySelector('.hh-use span')?.innerText.includes('Interrompre'),null,{timeout:45000});
      const verb=await q('.hh-use span').innerText();
      if(expected.test(verb)&&await q('.hh-use').isVisible()){log(place,verb);return;}
      if(n===4)throw Error('Cible '+place+' · « '+verb+' » attendu '+expected);
      await page.waitForTimeout(630);
    }
  }
  async function act(place,expected,photo){
    await aim(place,expected);
    if(photo)await snapshot(photo);
    await press('e');await page.waitForTimeout(270);
  }
  async function inspectBook(){
    const book=(await saved()).equipment.kit.items.find(o=>o.id==='document/2');
    if(book?.place==='rackB'||book?.place==='rackA')await act(book.place,/Prendre B/);
    const goal=await q('.hh-goal').innerText();
    if(!goal.includes('B1'))return;
    await press('c');
    await q('.les-read header strong').waitFor();
    assert.match(await q('.les-read header strong').innerText(),/Dossier B/);
    await q('[data-page]').selectOption('18');
    await q('[data-component=cell]').waitFor();
    await snapshot('folio-B1');
    await q('.les-read [data-close]').click();
    await press('1');
  }
  async function task(){
    const s=await until(active,'premier symptôme',120000),e=active(s);
    assert.equal(e.day,s.day);
    await press('t');await click('Messages');
    assert.ok((await q('.hh-content').innerText()).includes(e.text));
    await snapshot('message');await press('t');
    if(e.kind==='skew'){
      await until(s=>!s.line.joLoad.length,'dépôt de la pile');
      await act('goal',/Recentrer/,e.kind);
    }else if(e.kind==='order'){
      await act('goal',/Vérifier la référence/,e.kind);
      await act('goal',/Comparer le double/,'double');
    }else if(e.kind==='scrap'){
      await act('goal',/Retirer l.étiquette/,e.kind);
    }else{
      if(e.kind==='q2'){
        assert.equal(s.machines.B.state.controlPowered,false);
        await act('goal',/Écran noir/,e.kind);
        await act('goal',/Raccord électrique B/);
      }else{
        await act('goal',/QUA-1/,'voyant');
        await act('goal',/Entrées du module/,'entree');
        const readings=active(await saved()).readings;
        assert.equal(readings.sensor.value,e.kind==='cell');
        assert.equal(readings.inputsB.value,true);
        await inspectBook();
      }
      await act('goal',/Transmettre/,'constats');
      await until(s=>active(s)?.phase==='service','prise en charge');
      await snapshot('intervention');
      await until(s=>active(s)?.phase==='return','retour de l’intervenant');
      await act('goal',/Confirmer la remise/);
      assert.equal((await saved()).machines.B.state.armed,false);
      await aim('startB',/Reprise B/);
      // The blue button is reached by the normal guide once the dock is free.
      await until(s=>!s.line.deliveries.some(d=>d.ids.length),'stockage avant réarmement',95000);
      await act('goal',/Réarmer B/);
      await act('goal',/Reprise B/);
    }
    const end=await until(s=>!active(s),'correction de '+e.kind);
    assert.ok(!end.line.running);
    assert.ok(end.today.diagnosis?.score>0);
    log('J'+s.day,e.kind,end.today.diagnosis);
    await snapshot('reprise');
    return e.kind;
  }
  async function dispatch(){
    await until(s=>s.line.stock.length>=2,'deux palettes au stock',95000);
    await act('startA',/Départ cycle A/);
    await until(s=>s.line.running,'départ de A');
    await aim('startB',/Reprise B/);
    await until(s=>s.line.output.length>0&&!s.line.running,'formation de la paire',190000);
    await snapshot('paire');
    await press('t');await click('Contacts');await click('Appeler Sylvie');
    await snapshot('camion');await press('t');
    await act('goal',/Valider le bon/);
    const sign=(await saved()).equipment.kit.items.find(o=>o.id==='sign');
    if(sign?.place==='beam'){
      await act('sign',/Prendre la pancarte/);await act('hanger',/Ranger la pancarte/);
    }
    await until(s=>s.line.dock===1,'camion à quai');
    await act('startB',/Expédier/);
    await aim('sensor',/QUA-1/);
    await until(s=>s.line.stage==='gone','départ du camion');
    await snapshot('expedition');
  }
  async function leave(){
    await aim('clock',/Finir le service/);
    await page.keyboard.down('e');
    try{await q('[data-choice="pay"]').first().waitFor({timeout:8500});}
    finally{await page.keyboard.up('e');}
    await snapshot('paie');
    const before=await saved();
    const envelope=before.envelopes.find(e=>e.day===before.day);
    assert.equal(envelope.amount,500+before.today.shipped*200);
    await q('[data-choice="pay"]').first().click();
    await act('exit',/Sortir dans la rue/);
    await act('bed',/Se coucher/);
    await q('.hh-next').waitFor();
    await page.waitForTimeout(1450);await snapshot('bilan');
    const s=await saved();
    assert.equal(s.scene,'recap');
    await writeFile('artifacts/r9-bilan-J'+s.day+'.json',JSON.stringify(s));
  }
  const incidents=[];
  for(const day of [2,3]){
    await click('Jour suivant');
    await q('.hh-hud').waitFor();await page.waitForTimeout(650);
    const start=await saved();
    assert.equal(start.day,day);
    if(start.pinned!=='work'){
      await press('t');await click('Missions');
      const pin=q('.hh-content .hh-bubble button').first();
      if(await pin.innerText()==='Épingler')await pin.click();
      await press('t');
    }
    await act('door',/Entrer à l.accueil/);
    await act('clock',/Pointer/);
    await until(s=>s.shift==='active','entrée');
    await press('1');
    await aim('inbound',/Quai d.entrée|paquet|palette/);
    await until(s=>s.line.deliveries.some(d=>d.day===day&&d.t>=12),'arrivée du camion');
    await snapshot('livraison');
    incidents.push(await task());
    if(produce)await dispatch();
    await leave();
  }
  assert.notEqual(incidents[0],incidents[1]);
  return incidents;
}
if(import.meta.main){
  await mkdir('artifacts',{recursive:true});
  const raw=await readFile(process.env.CAREER_SAVE||'artifacts/r9-bilan.json','utf8');
  assert.equal(JSON.parse(raw).scene,'recap');
  const server=await serve(process.env.CAREER_BUILD||'dist');
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
    const page=await browser.newPage({viewport:{width:1280,height:720},locale:'fr-FR'});
    const errors=[];page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
    await page.goto(server.url);
    await page.evaluate(([k,s])=>localStorage.setItem(k,s),[key,raw]);
    await page.reload();
    const stop=process.argv.includes('--record')?await recordGame(page,'artifacts/r9-jours.webm'):null;
    await page.locator('[data-resume-career]').click();
    const start=Date.now();
    const log=(...args)=>console.log(((Date.now()-start)/1000).toFixed(1),...args);
    try{
      const incidents=await playDays(page,{produce:process.argv.includes('--produce'),log});
      log('Incidents résolus en carrière',incidents);
      assert.deepEqual(errors,[]);
    }catch(error){
      await page.screenshot({path:'artifacts/r9-jours-erreur.jpg'});
      console.error((await page.locator('body').innerText()).slice(0,900));
      throw error;
    }finally{if(stop)await stop();}
  }finally{await browser?.close();await server.close();}
}
