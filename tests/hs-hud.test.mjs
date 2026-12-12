import {test} from 'node:test';
import assert from 'node:assert/strict';
import {serve} from '../scripts/serve.mjs';
import {chromium} from 'playwright';

test('Prologue · téléphone en poche, applications, bilan et reprise', async t=>{
  const http=await serve('dist');
  t.after(()=>http.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[360,800,true],[844,390,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route(http.url,r=>r.fulfill({contentType:'text/html',body:
      '<meta name="viewport" content="width=device-width,initial-scale=1"><main></main><div id="overlay"></div>'}));
    await page.goto(http.url);
    await page.evaluate(async large=>{
      const state=await import('./modules/hs-state.js');
      const ui=await import('./modules/hs-hud.js');
      const personal=await import('./modules/hs-personal.js');
      const {stockErrands}=await import('./modules/hs-errands-state.js');
      const {post}=await import('./modules/hs-wallet.js');
      const s=state.newGame(),inv=state.equipment(s),actions=[];
      stockErrands(s,inv);
      s.scene='walk';
      const options={...state.options(),large,reduced:true};
      const save=()=>state.saveGame(s);
      const done=id=>actions.push(id);
      const overlay=document.querySelector('#overlay');
      const hud=ui.createHUD(document.querySelector('main'),{s,inv,options,
        action:(id,index)=>actions.push([id,index])});
      const phone=()=>ui.openPhone(overlay,{s,inv,save,done,options});
      Object.assign(window,{game:{s,inv,hud,state,personal,actions,phone,post,ui,options,save,done,overlay}});
    },touch);
    await page.waitForFunction(()=>document.querySelector('#hs-hud-style')?.sheet);
    const click=async name=>{
      const button=page.getByRole('button',{name,exact:true});
      await (touch?button.tap():button.click());
    };
    const snapshot=async name=>{
      if(process.env.HS_HUD_CAPTURES)await page.screenshot({path:'artifacts/hud-'+width+'-'+name+'.png'});
    };
    const text=sel=>page.locator(sel).innerText();
    assert.match(await text('.hh-time'),/6 h 40/);
    assert.equal(await text('.hh-hud .hh-cash strong'),'0,00 €');
    assert.equal(await page.locator('.hh-slot').count(),8);
    assert.equal(await page.locator('.hh-gauge:visible').count(),5);
    await click('Mes besoins');
    assert.match(await text('.hh-readings'),/Confort WC/);
    await click('Mes besoins');
    if(width<=390){
      assert.equal(await page.locator('.hh-slot:visible').count(),0);
      await click('Ceinture');
      assert.equal(await page.locator('.hh-slot:visible').count(),8);
      await click('Ceinture');
    }
    await page.evaluate(()=>{
      const {phone,s,personal,inv,hud,state,post}=game;
      phone();
      personal.acquirePhone(s,inv);
      state.signContract(s,inv,'<Néo>');
      personal.attachBadge(s,inv);
      state.clockIn(s,inv);
      state.work(s,'first');
      s.contacts.push('jo','sylvie','dede');
      s.line.hands=['in/1/1','in/1/2'];
      s.line.output=[['in/1/3','in/1/4']];
      inv.object('document/1').lastRead={day:1,minute:422,zone:'street'};
      s.minute=1000;
      s.jobs.jo='accepted';
      s.pinned='jo';
      post(s,{id:'advance',label:'Avance de Jo',kind:'advance',amount:2000});
      hud.update({goal:['Prise de poste','Présente ton badge à la pointeuse.'],aim:'Pointer',hint:'Badge sur la tenue.'});
    });
    assert.equal(await page.locator('.hh-device').count(),0);
    assert.match(await text('.hh-hud .hh-cash'),/20,00 €/);
    assert.match(await text('.hh-time'),/16 h 40/);
    assert.match(await text('.hh-goal'),/Dédé/);
    assert.doesNotMatch(await text('.hh-goal'),/Prise de poste/);
    assert.match(await text('.hh-held'),/En mains · 2\/2/);
    await snapshot('walk');
    const overlaps=await page.evaluate(()=>{
      const rect=sel=>document.querySelector(sel).getBoundingClientRect();
      return rect('.hh-goal').right>rect('.hh-top').left||rect('.hh-needs').right>rect('.hh-keys').left||
        rect('.hh-slot:last-child').right>rect('.hh-keys').left&&rect('.hh-slot').top<rect('.hh-keys').bottom;
    });
    assert.equal(overlaps,false,String(width));
    if(width<=390){
      // Exercise wider clock glyphs even on a host with a narrow system font.
      const bounds=await page.evaluate(()=>{
        const time=document.querySelector('.hh-time strong');
        time.style.letterSpacing='2px';
        const rect=sel=>document.querySelector(sel).getBoundingClientRect();
        const gap=rect('.hh-top').left-rect('.hh-goal').right;
        const lines=Math.round(time.getBoundingClientRect().height/parseFloat(getComputedStyle(time).lineHeight));
        const right=rect('.hh-top').right;
        time.style.removeProperty('letter-spacing');
        return {gap,lines,right};
      });
      assert.ok(bounds.gap>=8 && bounds.right<=width && bounds.lines===1,JSON.stringify({width,...bounds}));
    }
    assert.equal(await page.locator('.hh-use').evaluate(el=>getComputedStyle(el).color),'rgb(20, 38, 40)');
    await click('Pointer');
    await click('Téléphone');
    assert.deepEqual(await page.evaluate(()=>game.actions.slice(-2)),[['use',undefined],['phone',undefined]]);
    await page.evaluate(()=>{game.modal=game.phone();});
    await snapshot('phone');
    await click('Messages');
    assert.match(await text('.hh-content'),/Recto et verso/);
    assert.match(await text('.hh-content'),/Lu dans la rue.+Position actuelle inconnue/);
    await click('Retour');
    await click('Contacts');
    await click('Appeler Jo');
    assert.match(await text('.hh-content'),/Dédé/);
    await click('Raccrocher');
    await click('Appeler Dédé');
    assert.match(await text('.hh-content'),/Pose tes palettes/);
    await click('Raccrocher');
    await click('Appeler Sylvie');
    assert.match(await text('.hh-content'),/transporteur/);
    assert.deepEqual(await page.evaluate(()=>[game.s.line.pickup,game.s.facts.recallSylvie]),['out/1',true]);
    await click('Raccrocher');
    await click('Retour');
    await click('Missions');
    await page.getByLabel('Notes de mission').fill('Colis fermé.');
    await click('Retour');
    await click('Portefeuille');
    assert.match(await text('.hh-pay'),/Paie acquise\s+5,00 €/);
    const screen=page.locator('.hh-device');
    // Scrolling into view must not pan the glass toward the tape on the right.
    await screen.evaluate(el=>{el.scrollLeft=el.scrollWidth;});
    assert.equal(await screen.evaluate(el=>el.scrollLeft),0);
    const frame=await screen.boundingBox(),back=await page.locator('.hh-back').boundingBox();
    assert.ok(back.x>=frame.x && back.x+back.width<=frame.x+frame.width);
    await click('Déposer');
    await click('Tout');
    await snapshot('bank');
    await click('Valider');
    await click('Retirer');
    await page.getByLabel('Montant en euros').fill('12,00');
    await click('Valider');
    await click('Ranger');
    const result=await page.evaluate(()=>{
      const {inv,hud,state,s,post}=game;
      post(s,{id:'package',label:'Dédé',amount:1200,kind:'parcel'});
      inv.move(inv.object('phone'),'sol/1');
      hud.update({});
      return [inv.at('main'),s.line.hands,s.wallet.cash,s.wallet.bank,state.loadGame().notes.jo,inv.quick(3).available,inv.object('phone').place];
    });
    assert.deepEqual(result,[undefined,['in/1/1','in/1/2'],0,800,'Colis fermé.',false,'tenue']);
    await page.evaluate(()=>{
      const {ui,state,s,inv,options,done,save,overlay}=game;
      state.recordShipment(s,s.line.output.pop());
      s.today.shipped=1;s.line.pickup=null;
      s.today.diagnosis={score:83,note:'Reprise vérifiée.'};
      state.sleep(s);
      game.hud.update({});
      save();
      game.modal=ui.openRecap(overlay,{s,inv,options,done,save});
    });
    await snapshot('recap');
    const recap=await text('.hh-receipt');
    assert.match(recap,/À rendre à Jo\s+8,00 €/);
    assert.match(recap,/Enveloppes à l’accueil\s+7,00 €/);
    assert.match(recap,/Dépannage\s+83 \/ 100/);
    assert.match(recap,/Reprise vérifiée/);
    assert.match(await text('.hh-due'),/À retirer · 7,00 €/);
    assert.match(recap,/Total\s+8,00 €/);
    assert.deepEqual(await page.evaluate(()=>{
      const {state,s,ui,options,done,save,overlay}=game;
      game.modal.destroy();
      const restored=state.loadGame();
      game.modal=ui.openRecap(overlay,{s:restored,inv:state.equipment(restored),options,done,save});
      return [restored.scene,restored.day,restored.wallet.entries.length,s.wallet.entries.length];
    }),['recap',1,4,4]);
    await click('Jour suivant');
    assert.equal(await page.evaluate(()=>game.actions.at(-1)),'morning');
    await page.evaluate(()=>{
      const {state,inv,s,hud,ui,overlay,options,done,save,post}=game;
      state.collect(s,1);
      const add=(kind,amount)=>post(s,{id:kind,kind,amount});
      add('withdraw',800);
      add('return',800);
      add('bonus',200);
      add('recycle',50);
      add('purchase',200);
      add('deposit',500);
      hud.update({});
      game.modal=ui.openRecap(overlay,{s,inv,options:{...options,reduced:false},done,save});
    });
    await page.evaluate(()=>game.modal.back());
    const full=await text('.hh-receipt');
    assert.match(full,/En poche\s+2,50 €/);
    assert.match(full,/En banque\s+5,00 €/);
    assert.match(full,/Total\s+7,50 €/);
    await click('Retour au menu');
    assert.equal(await page.evaluate(()=>game.actions.at(-1)),'menu');
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

test('Prologue · le son reprend en jeu et reste suspendu entre les options et le menu', async t=>{
  const http=await serve('dist');
  t.after(()=>http.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:960,height:640}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  // Observe real calls, including a resume that would race the closing of the context.
  await page.addInitScript(()=>{
    window.resumeCount=0;
    const resume=AudioContext.prototype.resume;
    AudioContext.prototype.resume=function(){
      window.resumeCount++;
      return resume.call(this);
    };
  });
  const count=()=>page.evaluate(()=>window.resumeCount);
  const choose=name=>page.getByRole('button',{name,exact:true}).click();
  await page.goto(http.url);
  await choose('Nouvelle partie');
  await page.locator('.les-skip').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-choice=resume]').waitFor();
  const paused=await count();
  await choose('Commandes et options');
  await choose('Retour');
  assert.equal(await count(),paused);
  await choose('Reprendre');
  assert.ok(await count()>paused);
  await page.keyboard.press('Escape');
  await page.locator('[data-choice=leave]').waitFor();
  const beforeExit=await count();
  await choose('Sauvegarder et retourner au menu');
  await page.locator('[data-resume-career]').waitFor();
  assert.equal(await count(),beforeExit);
  assert.deepEqual(errors,[]);
});
