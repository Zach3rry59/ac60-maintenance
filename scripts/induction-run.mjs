import {swapFromPocket,engageObject} from './shift-controls.mjs';
import assert from 'node:assert/strict';

// Play from the title through the same inputs as the player, with a genuine
// touchscreen drag on mobile. No localStorage injection or simulation calls.
export async function playInduction(page,url,{touch=false,record=false,interrupt=false}={}){
  const step=name=>page.locator('.hs[data-step="'+name+'"]').waitFor();
  const tap=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const next=()=>touch?tap('[data-action]'):page.keyboard.press('e');
  const rest=async(ms=700)=>page.waitForTimeout(record?ms:120);
  const approach=async()=>{
    await page.locator('.hs[data-ready]').waitFor();
    if(await page.locator('.hs').getAttribute('data-ready')==='false')await next();
    await page.locator('.hs[data-ready=true]').waitFor();await rest();
    await next();
  };
  await page.goto(url);
  if(!new URL(page.url()).searchParams.has('parcours'))await tap('[data-free]');
  await page.locator('.hs-stage canvas[data-renderer]').waitFor();
  await rest(1450);await tap('[data-play]');await step('meet');await rest(1200);
  await approach();await step('talk');await rest(3100);await next();await step('walk');await rest(1100);
  await approach();await step('rotate');
  const knob=page.locator('[data-key=rotate]');
  await knob.waitFor();await rest(1500);
  const {x,y,width:w,height:h}=await knob.boundingBox();
  const pt=(a,r)=>[x+w*(.5+Math.sin(a)*r),y+h*(.5-Math.cos(a)*r)];
  if(touch){
    const cdp=await page.context().newCDPSession(page);
    const send=(type,coords)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:coords?[{x:coords[0],y:coords[1]}]:[]});
    await send('touchStart',pt(-.82,.31));
    for(let i=1;i<=8;i++)await send('touchMove',pt(-.82*(1-i/8),.54));
    await send('touchEnd');await cdp.detach();
  }else{
    if(interrupt){
      await page.locator('[data-key=start]').click();
      await step('rotate');
      assert.match(await page.locator('.hs-note').innerText(),/pneumatique/);
      await knob.click();await step('rotate');
      await page.mouse.move(...pt(-.8,.28));await page.mouse.down();
      await page.mouse.move(...pt(0,.4),{steps:5});await page.mouse.click(...pt(0,.4),{button:'right'});
      await page.mouse.up();await step('rotate');
      await page.mouse.move(...pt(-.82,.32));await page.mouse.down();
      for(let i=1;i<=12;i++)await page.mouse.move(...pt(-.82+1.64*i/12,.44));
      await page.mouse.up();
      await step('rotate');
      assert.match(await page.locator('.hs-glass b').innerText(),/\/ I$/);
      await page.locator('[data-key=reset]').click();
      assert.match(await page.locator('.hs-note').innerText(),/hydraulique/);
      await page.mouse.click(480,350,{button:'right'});await step('walk');
      await rest(650);await approach();await step('rotate');await knob.waitFor();
      assert.match(await page.locator('.hs-glass b').innerText(),/\/ I$/);
    }
    const from=interrupt ? .82 : -.82;
    await page.mouse.move(...pt(from,.32));await page.mouse.down();
    for(let i=1;i<=12;i++)await page.mouse.move(...pt(from*(1-i/12),.44));
    await page.mouse.up();
  }
  await step('reset');await rest(1100);
  if(interrupt){
    await page.reload();await page.getByText('Continuer',{exact:true}).click();
    await step('walk');await rest(600);await approach();await step('reset');
  }
  await tap('[data-key=reset]');await step('start');await rest(1100);
  await tap('[data-key=start]');await step('watch');
  await page.locator('.hs[data-step=report]').waitFor({timeout:90000});await rest(1250);
  await approach();await step('incident');await rest(2000);await next();
  const world=page.locator('.hs-apprentice');
  await world.waitFor();await rest();
  if(interrupt){
    await page.reload();await page.getByText('Continuer',{exact:true}).click();
    await world.waitFor();
    await page.keyboard.press('m');
    await world.locator('.ac-hand-meter').waitFor();
    await page.keyboard.press('m');
    await world.locator('.ac-hand-meter').waitFor({state:'hidden'});
  }
  console.log('Intervention sur le même poste après le premier cycle.');
  async function act(key){
    if(process.env.TRACE_TUTORIAL)console.log(key,await page.locator('.hs-guide').innerText());
    const button=world.locator('.hs-guide[data-target="'+key+'"]:enabled');
    await button.waitFor();
    const press=()=>touch?button.tap():page.keyboard.press('e');
    if(await button.getAttribute('data-ready')==='false'){
      await press();await world.locator('.hs-guide[data-ready=true][data-target="'+key+'"]:enabled').waitFor();
    }
    await rest(350);await press();
    if(key==='vat')await engageObject(page,key,touch);
    if(['q1','valve','prover'].includes(key)){
      const ui=world.locator('[data-engage]');
      await ui.waitFor();await rest(450);
      if(key==='prover'||await ui.getAttribute('data-engage')==='lock'){
        await page.screenshot({path:'artifacts/grip-'+key+'-'+(touch?'phone':'pc')+'.jpg',quality:90});
      }
      if(!touch||await ui.getAttribute('data-engage')!=='rotate')await engageObject(page,key,touch);
      else{
        const type=await ui.getAttribute('data-engage');
        if(type==='rotate'){
          const text=await ui.locator('.ac-manoeuvre').innerText();
          await ui.locator('.ac-rotor b').filter({hasText:text.includes('vers 0')?'0':'I'}).tap();
        }
      }
      await ui.waitFor({state:'detached'});
    }
    await page.waitForTimeout(230);
  }
  for(const key of ['plate','stop','rack','load','q1','cart'])await act(key);
  await world.locator('[data-item=C01]').waitFor();
  await rest(600);
  await page.screenshot({path:'artifacts/cart-'+(touch?'phone':'pc')+'.jpg',quality:90});
  for(const id of ['C01','C02']){
    if(touch)await tap('[data-item='+id+']');
    else{
      await world.locator('.hs-guide[data-ready=true][data-target=cart]:enabled').waitFor();
      await page.keyboard.press('e');
    }
    await world.locator('[data-item='+id+']').waitFor({state:'hidden'});
    await rest(460);
  }
  await world.locator('[data-item=C02]').waitFor({state:'hidden'});
  assert.match(await world.locator('[data-carried]').innerText(),/C02.*C01/);
  for(const key of ['q1','valve','valve','vent','gauge','plate'])await act(key);
  await world.locator('.hs-guide[data-target="equip-vat"]').waitFor();
  if(touch)await tap('.ac-quick [data-slot="5"]');else await page.keyboard.press('5');
  await world.locator('.ac-quick [data-kind=vat][aria-pressed=true]').waitFor();
  await rest(650);
  await page.screenshot({path:'artifacts/vat-'+(touch?'phone':'pc')+'.jpg',quality:90});
  for(const key of ['prover','door','vat','prover','cabinet'])await act(key);
  console.log('Consignation et vérification terminées.');
  await tap('[data-device=Q2]');
  // The VAT has been stowed. Follow the actual equipment prompt before
  // attempting to turn the meter's selector.
  if(!await world.locator('.hw-instrument').count())await tap('[data-tool=""].hs-next');
  const dial=world.locator('.dial-knob.hs-next');
  await dial.waitFor();
  const box=await dial.boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
  const arc=Array.from({length:13},(_,i)=>[cx+16*Math.sin((i-6)*.14),cy-16*Math.cos((i-6)*.14)]);
  if(touch){
    const cdp=await page.context().newCDPSession(page);
    for(const [i,[x,y]] of arc.entries())await cdp.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',touchPoints:[{x,y}]
    });
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
  }else{
    await page.mouse.move(...arc[0]);await page.mouse.down();
    for(const point of arc.slice(1))await page.mouse.move(...point);
    await page.mouse.up();
  }
  assert.equal(await page.getByLabel('Calibre du multimètre').inputValue(),'Ω');
  await tap('[data-probe-key=red]');await tap('[data-port="3"]');
  await tap('[data-probe-key=black]');await tap('[data-port="4"]');
  await page.locator('[data-hardware][data-measured=true]').waitFor();
  assert.match(await page.locator('.hw-instrument .hw-reading').innerText(),/^OL$/);
  await rest(1200);await tap('[data-tool=hand]');
  for(const [item,dy] of [['handle',62],['fuse-1',56],['fuse-1',-56],['handle',-62]]){
    if(item==='fuse-1'&&dy<0)await swapFromPocket(page,touch);
    const target='[data-operation="'+item+'"]';
    await page.locator(target+'.hs-next').waitFor();await rest(500);
    if(touch)await tap(target);
    else{
      const r=await page.locator(target).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+dy,{steps:10});await page.mouse.up();
    }
  }
  await tap('[data-release-q2].hs-next');await tap('.work-exit [data-do=close]');
  for(const key of ['door','valve','load','rack','q1','q1','reset','test'])await act(key);
  await tap('[data-do=trial]');console.log('Cycle de validation demandé.');
  await page.locator('.hs-guide[data-target=exit]').waitFor({timeout:90000});await act('exit');
  await page.locator('.hs-diploma').waitFor();
  await page.waitForTimeout(360);
  await page.screenshot({path:'artifacts/shift-'+(touch?'phone':'pc')+'.jpg',quality:90});
  assert.match(await page.locator('.hs-record summary').first().innerText(),/avec accompagnement/);
  await rest(1600);
  console.log('Premier cycle, incident, consignation, mesure, réparation, essai et bilan • '+(touch?'écran tactile':'souris et clavier'));
}
