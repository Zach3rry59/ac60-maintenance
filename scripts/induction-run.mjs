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
      await knob.click();await step('rotate');
      await page.mouse.move(...pt(-.8,.28));await page.mouse.down();
      await page.mouse.move(...pt(0,.4),{steps:5});await page.mouse.click(...pt(0,.4),{button:'right'});
      await page.mouse.up();await step('rotate');
      await page.mouse.click(480,350,{button:'right'});await step('walk');
      await rest(650);await approach();await step('rotate');await knob.waitFor();
    }
    await page.mouse.move(...pt(-.82,.32));await page.mouse.down();
    for(let i=1;i<=12;i++)await page.mouse.move(...pt(-.82*(1-i/12),.44));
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
  await approach();await step('win');await rest(1800);
  assert.match(await page.locator('.hs-earned').innerText(),/1 cycle/);
  assert.match(await page.locator('.hs-award .hs-play').getAttribute('href'),/distribution.*guide=1/);
  console.log('Première palette terminée du titre au bilan • '+(touch?'écran tactile':'souris et clavier'));
}
