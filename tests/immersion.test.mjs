import {stepWithTools} from './site-tools.mjs';
import {prepareLocks} from '../scripts/test-equipment.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createFactory} from '../public/modules/ac60-factory.js';
import {searchDrawings} from '../public/modules/ac60-binder.js';
import {serve} from '../scripts/serve.mjs';

test('Index du dossier constructeur, appareil, borne et fil',()=>{
  assert.equal(searchDrawings(' q2 ')[0].page,2);
  assert.ok(searchDrawings('KM3:A1').some(row=>row.id==='KM3'&&row.pin==='A1'));
  assert.ok(searchDrawings('120').some(row=>row.page===2&&row.wire==='120'));
  assert.deepEqual(searchDrawings('XYZ-404'),[]);
});

test('Souris libre, clic au réticule et retours successifs dans le même poste',async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(process.env.CI?45000:14000);
    await page.goto(server.url);
    const key='ac60:usine:v1:formation',f=createFactory({rng:()=>.1});f.configure(1,{goal:1,limit:1});
    const pose={x:-6.30,z:2.25,yaw:0,pitch:.014};
    await page.evaluate(({key,saved})=>localStorage.setItem(key,JSON.stringify(saved)),{key,saved:{...f.snapshot(),player:{pose,selected:1}}});
    f.destroy();
    const hit=sel=>page.locator(sel).filter({visible:true}).first().click();
    const back=async()=>{
      await page.mouse.down({button:'right'});await page.mouse.up({button:'right'});
    };
    const view=sel=>page.locator(sel).first().waitFor({state:'visible'});
    await hit('[data-fps-factory]');await hit('.v2-primary');
    await view('.v2-world[data-look=locked]');
    const screen=()=>page.waitForFunction(()=>document.querySelector('.v2-focus').textContent.includes('Écran'));
    await screen();
    const mouse=page.locator('.v2-world > canvas');
    assert.ok(await mouse.evaluate(el=>document.pointerLockElement===el));
    // Exercise both directions with equal relative movement and no buttons.
    const turn=async dx=>{
      for(let i=0;i<5;i++)await mouse.dispatchEvent('mousemove',{movementX:dx,movementY:0,buttons:0});
    };
    await turn(32);
    await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Écran'));
    await turn(-32);await screen();
    await page.mouse.down();await page.mouse.up();
    await view('.ac-display');
    assert.equal(await page.locator('.v2-panel:visible').count(),0);
    await back();await view('.v2-world[data-look=locked]');
    await page.keyboard.press('Tab');await view('.v2-world[data-look=cursor]');
    // Inspect the saved walking camera, independent of hover state and of
    // the rendering cadence of the projected labels.
    const after=await page.evaluate(key=>{
      window.dispatchEvent(new Event('pagehide'));
      return JSON.parse(localStorage.getItem(key)).player.pose;
    },key);
    for(const axis of ['x','z','yaw','pitch'])assert.ok(Math.abs(after[axis]-pose[axis])<1e-6,
      'Retour au pupitre · '+axis+' attendu '+pose[axis]+' obtenu '+after[axis]);
    await page.keyboard.press('v');await hit('[data-guide="1"]');
    await page.waitForFunction(()=>{
      const door=document.querySelector('[data-post="1"][data-object=door]');
      return !door.hidden&&!document.querySelector('.v2-focus').textContent.includes('Trajet');
    });
    await hit('[data-post="1"][data-object=pocket]');
    await hit('[data-post="1"][data-object=door]');
    await hit('[data-device=Q2]');
    await page.getByRole('button',{name:'Agrandir',exact:true}).click();
    await back();await view('[data-part=Q2]');
    assert.equal(await page.getByRole('button',{name:'Vue normale',exact:true}).count(),0);
    await page.keyboard.press('c');await view('[data-ac60-native-folio="2"]');
    await page.locator('.sheet-index input').fill('KM3:A1');
    await hit('.sheet-index button');
    await back();await view('[data-part=Q2]');
    await page.keyboard.press('t');await hit('[data-tablet-app=carnet]');
    await back();await view('.fps-tablet-home');await back();await view('[data-part=Q2]');
    await back();await view('[data-device=Q2]');await back();await view('.v2-world[data-look=cursor]');
    assert.equal(await page.locator('.v2-workspace:visible').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await server.close();}
});

test('Q2 · glisser les pointes et le fil, tourner la vis et reprendre la partie',async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    page.setDefaultTimeout(process.env.CI?45000:10000);
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    const key='ac60:usine:v1:formation',f=createFactory();
    f.configure(1,{scenario:'q2',mode:'mission',limit:1,goal:1});
    const m=f.machines[0];
    prepareLocks(f);
  for(const action of ['begin','stop','secure-load','separate','lock-electric','separate-air','lock-air','vent','check-air','identify','prove-before','vat','prove-after'])
      assert.ok(stepWithTools(f,m,action).ok,action);
    m.door=true;
    await page.goto(server.url);
    const saved={...f.snapshot(),player:{pose:{x:-6.27,z:2.25,yaw:0,pitch:.1},selected:1}};
    f.destroy();
    await page.evaluate(({key,saved})=>localStorage.setItem(key,JSON.stringify(saved)),{key,saved});
    const hit=sel=>page.locator(sel).filter({visible:true}).first().click();
    await hit('[data-fps-factory]');await hit('.v2-primary');await page.keyboard.press('Tab');
    await hit('[data-object=cabinet]');
    await hit('[data-rail-tool=red]');
    await hit('[data-rail-port="Q2:3"]');await hit('[data-rail-port="Q2:4"]');
    assert.equal(await page.locator('[data-rail-port="Q2:4"]').getAttribute('data-contact'),'black');
    assert.equal(await page.locator('[data-hardware]').getAttribute('data-part'),'');
    const stage=page.locator('.hw-stage');
    const motion=async()=> (await stage.getAttribute('data-camera')).split(',').map(Number);
    await page.mouse.move(450,224);await page.mouse.wheel(0,-120);
    await page.waitForFunction(()=>document.querySelector('.hw-stage').dataset.zoomed==='true');
    assert.ok((await motion())[0]<0);
    await page.keyboard.press('f');await hit('[data-device=Q2]');
    await page.getByRole('button',{name:'Agrandir',exact:true}).click();
    await page.keyboard.down('d');await page.keyboard.down('z');
    await page.waitForFunction(()=>document.querySelector('.hw-stage').dataset.camera.split(',').slice(0,2).every(v=>+v>0));
    await page.keyboard.up('d');await page.keyboard.up('z');
    assert.ok((await motion())[4]>1);
    await page.keyboard.press('f');
    await page.waitForFunction(()=>document.querySelector('.hw-stage').dataset.zoomed==='false');
    const port=n=>page.locator('[data-port="'+n+'"]');
    await page.getByLabel('Calibre du multimètre').selectOption('Ω');
    await page.locator('[data-probe-key=red]').dragTo(port(3));
    await page.locator('[data-probe-key=black]').dragTo(port(4));
    await page.locator('[data-hardware][data-measured=true]').waitFor();
  assert.match(await page.locator('.hw-reading').innerText(),/OL|ouvert/);
    await page.keyboard.press('3');
    const bolt=port(4);
    await bolt.waitFor({state:'visible'});
    const r=await bolt.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    for(let i=0;i<18;i++)await page.mouse.move(x+26*Math.cos(i*.22),y-26*Math.sin(i*.22));
    await page.mouse.up();
    assert.equal(await bolt.getAttribute('data-tight'),'false');
    await page.keyboard.press('4');await bolt.click();
    const wire=page.locator('[data-operation="lead-120"]');
    await wire.dragTo(port(3));
    assert.ok(await wire.isVisible(),'La borne occupée reste intacte');
    await wire.dragTo(bolt);
    assert.equal(await bolt.getAttribute('data-occupied'),'true');
    const snapshot=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const restored=createFactory({saved:snapshot});
    const q=restored.machines[0].sim.state.q2;
    assert.equal(q.positions['120'],'4');assert.equal(q.tight['4'],false);
    restored.destroy();assert.deepEqual(errors,[]);
  }finally{await browser.close();await server.close();}
});
