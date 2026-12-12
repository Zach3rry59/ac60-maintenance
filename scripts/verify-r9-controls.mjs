// node scripts/verify-r9-controls.mjs [--touch] [--all]
// CAREER_BUILD désigne le build servi. Le contrôle part du menu, sans sauvegarde.
// --clip filme une reprise jouée dans la rue avec 0,50 € en poche (CAREER_SAVE).
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import {recordGame} from './record-game.mjs';

const key='ac60:usine:v1:formation:les-ateliers';
const has=arg=>process.argv.includes(arg),clip=has('--clip');
const save=clip?JSON.parse(await readFile(process.env.CAREER_SAVE||'artifacts/bench-snapshots/rue.json','utf8')):null;
const output=process.env.CAREER_RESULTS||'artifacts/commandes-r9';
await mkdir(output,{recursive:true});
const server=await serve(process.env.CAREER_BUILD||'dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});

async function play(touch){
  const viewport=touch?{width:390,height:844}:{width:1280,height:720};
  const context=await browser.newContext({locale:'fr-FR',viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});
  const page=await context.newPage(),errors=[];
  const file=output+'/'+(clip?'besoins-poches':touch?'tactile':'pc');
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>errors.push(err.message));
  const q=sel=>page.locator(sel),press=k=>page.keyboard.press(k),wait=ms=>page.waitForTimeout(ms);
  const hit=async t=>{
    const loc=typeof t==='string'?q(t):t;
    if(touch)await loc.tap();else await loc.click();
  };
  const button=name=>hit(page.getByRole('button',{name,exact:typeof name==='string'}));
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const hand=s=>s.equipment.kit.items.find(o=>o.place==='main');
  const capture=name=>page.screenshot({path:file+'-'+name+'.jpg',quality:90});
  const see=word=>page.waitForFunction(t=>{
    const b=document.querySelector('.hh-use');
    return b&&!b.hidden&&b.querySelector('span').textContent.includes(t);
  },word);
  const guide=async id=>{await hit('[data-help]');await hit('[data-choice="'+id+'"]');};
  const point=async loc=>{
    const box=await loc.boundingBox();
    assert.ok(box);
    return {x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)};
  };
  async function drag(from,to,steps=9){
    if(!touch){
      await page.mouse.move(from.x,from.y);
      await page.mouse.down();
      await page.mouse.move(to.x,to.y,{steps});
      await page.mouse.up();
      return;
    }
    const session=await context.newCDPSession(page);
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    try{
      await send('touchStart',[from]);
      for(let i=1;i<=steps;i++)await send('touchMove',[{x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps}]);
      await send('touchEnd',[]);
    }finally{await session.detach();}
  }
  async function sky(){
    const x=Math.round(viewport.width*.51);
    await drag({x,y:Math.round(viewport.height*.52)},{x,y:Math.round(viewport.height*.15)});
  }
  async function controls(){
    await hit('[data-new-career]');await hit('.les-skip');await q('.hh-hud').waitFor();
    assert.equal(hand(await saved()).id,'poster');
    await sky();await see('Lire');
    const read=async act=>{
      await act();
      await q('[data-panel=choice]').waitFor();
      assert.match(await q('[data-panel=choice]').innerText(),/maintenance industrielle recrute/i);
      await hit('[data-choice=back]');
    };
    await read(()=>press('e'));
    await read(()=>press('u'));
    await read(()=>hit('.hh-use'));

    await hit('.hh-pause');await hit('[data-choice=settings]');
    const setting=page.getByLabel('Interagir');
    await setting.focus();await press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Retour');
    await setting.selectOption('KeyR');await button('Retour');await hit('[data-choice=resume]');
    await see('Lire');
    assert.equal(await q('.hh-use kbd').textContent(),'R');
    await press('e');assert.equal(await q('.les-layer').count(),0);
    await read(()=>press('r'));await read(()=>press('u'));await read(()=>hit('.hh-use'));
    await capture('affiche');
    const phone=async byHand=>{
      if(byHand)await button('Téléphone');else await press('t');
      await q('.hh-device').waitFor();
      const before=await saved();
      await press('Tab');
      if(byHand)await hit('.hh-close');else await press('t');
      await q('.hh-device').waitFor({state:'detached'});
      const after=await saved();
      assert.deepEqual(after.pose,before.pose);
      assert.equal(hand(after)?.id,hand(before)?.id);
    };
    await phone(true);await phone(false);
    assert.equal(hand(await saved()).id,'poster');
    await see('Lire');
    await press('1');await q('.hh-use').waitFor({state:'hidden'});
    const modes=[];
    const mode=async free=>{
      await page.waitForFunction(expectFree=>{
        const state=document.querySelector('.les-mode')?.dataset.look;
        return expectFree?['locked','fallback'].includes(state):state==='cursor'&&!document.pointerLockElement;
      },free&&!touch);
      const state=await q('.les-mode').getAttribute('data-look');
      assert.equal(await page.evaluate(()=>!!document.pointerLockElement),state==='locked');
      return state;
    };
    const x=Math.round(viewport.width*.51),y=Math.round(viewport.height*.47);
    await page.mouse.move(x,y);
    for(let i=0;i<10;i++){
      await press('Tab');
      const free=i%2===0;
      modes.push(await mode(free));
      if(i===2)await phone(false);
      if(i===4){await press('i');await q('.pockets').waitFor();await press('i');}
      if(touch)await page.touchscreen.tap(x,y);
      else {await page.mouse.down();await page.mouse.up();}
      assert.equal(await q('.les-layer').count(),0);
      await mode(free);
      assert.equal(hand(await saved()),undefined);
    }
    console.log('Tab',modes);
    await press('4');await see('Lire');
    await press('x');assert.equal(hand(await saved()),undefined);
    // Une cible lancée reste masquée pendant sa chute de 0,45 s.
    const {minute}=await saved();
    await page.waitForFunction(({key,minute})=>JSON.parse(localStorage.getItem(key)).minute>minute+.3,{key,minute});
    await guide('lost/poster');await see('Reprendre');
    await capture('objet');
    if(touch)await hit('.hh-use');
    else{
      await page.mouse.move(x,y);
      await press('Tab');await mode(true);
      await page.mouse.down();await page.mouse.up();
      await press('Tab');await mode(false);
    }
    assert.equal(hand(await saved()).id,'poster');
    await sky();
    if(!touch)await sky();
    await see('Lire');await wait(420);
    await guide('door');await see('Interrompre');
    await press('r');await see('Lire');
    assert.equal(await q('.les-layer').count(),0);
    await guide('door');await see('Entrer');
    await phone(false);await see('Entrer');
    await capture('porte');
    await press('e');assert.equal((await saved()).zone,'street');
    if(touch)await hit('.hh-use');else await press('r');
    assert.equal((await saved()).zone,'plant');
    assert.equal(hand(await saved()).id,'poster');
    await mode(false);
    await writeFile(file+'.json',JSON.stringify({viewport,touch,modes,errors},null,2)+'\n');
  }
  async function record(){
    assert.ok(save.zone==='street'&&save.scene==='walk'&&save.wallet.cash>=50);
    const stop=await recordGame(page,file+'.webm');
    const choose=async name=>{await wait(640);await button(name);};
    await hit('[data-resume-career]');await q('.hh-hud').waitFor();
    await wait(800);
    await button('Mes besoins');await wait(1450);await button('Mes besoins');
    await guide('momo');await see('Parler à Momo');await wait(730);
    await hit('.hh-use');
    for(const choice of ['Voir le rayon',/^Limonade/,'Déposer au comptoir',/^Caisse ·/,/^Payer /,'Garder les achats et sortir']){
      await choose(choice);
    }
    assert.equal(hand(await saved()).kind,'order');
    if(touch)await hit('.les-utility [data-unpack]');else await press('o');
    await wait(840);await hit('[data-article=soda]');await wait(640);
    await hit('[data-unpack=main]');await q('.hp-parcel').waitFor({state:'detached'});
    const before=await saved(),drink=hand(before);
    assert.equal(drink.kind,'soda');
    await wait(1200);await button('Inventaire');
    const source=q('[data-pouch][data-cargo="'+drink.id+'"]');
    const dest=q('[data-pouch][data-cargo=""]').last();
    const cell=Number(await dest.getAttribute('data-pouch'));
    await wait(1000);
    await drag(await point(source),await point(dest),22);
    assert.equal(hand(await saved()).pouch,cell);
    await wait(960);
    await drag(await point(source),await point(q('[data-quick="2"]')),20);
    const organized=await saved();
    assert.equal(organized.equipment.kit.slots[1],drink.id);
    assert.equal(organized.equipment.kit.items.filter(o=>o.id===drink.id).length,1);
    await wait(1000);await press('i');
    await wait(620);
    const x=Math.round(viewport.width*.51),y=Math.round(viewport.height*.52);
    await drag({x,y},{x:x+(touch?98:130),y:y-22});
    await see('Limonade');
    await button('Mes besoins');await wait(1300);
    await hit('.hh-use');await choose('Boire la limonade');
    await choose('Fermer');await wait(1600);
    const after=await saved();
    assert.equal(hand(after).id,drink.id);assert.equal(hand(after).kind,'can');
    assert.ok(after.needs.water>before.needs.water&&after.needs.wc<before.needs.wc);
    assert.equal(after.wallet.cash,save.wallet.cash-50);
    await button('Mes besoins');await wait(600);
    const meta=await stop();
    await writeFile(file+'.json',JSON.stringify({viewport,...meta,drink:drink.id,from:drink.pouch,to:cell,
      before:before.needs,after:after.needs},null,2)+'\n');
  }
  try{
    if(save)await page.addInitScript(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await page.goto(server.url);
    if(clip)await record();else await controls();
    assert.deepEqual(errors,[]);
    console.log(file,'OK');
  }catch(error){
    console.error(file,errors,(await q('body').innerText()).slice(-680));
    await capture('erreur').catch(()=>{});
    throw error;
  }finally{await context.close();}
}
try{
  for(const touch of has('--all')&&!clip?[false,true]:[has('--touch')])await play(touch);
}finally{await browser.close();await server.close();}
