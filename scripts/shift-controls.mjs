// The click-based workflows also exercise the player's alternate cursor mode.
export async function releaseMouse(page){
  const world=page.locator('.v2-world');
  await world.waitFor();
  if(await world.getAttribute('data-look')==='cursor')return;
  await page.keyboard.press('Tab');
  await page.locator('.v2-world[data-look=cursor]').waitFor();
}

// No mutation of game state. Capture the handle, pass through the arc and
// release, or move the real padlock / probe to its projected seat.
export async function engageObject(page,key){
  if(!['q1','valve','prover','vat'].includes(key))return;
  const root=page.locator('.ac-gesture');
  await root.waitFor();
  const kind=await root.getAttribute('data-engage');
  if(kind==='rotate'){
    const knob=root.locator('[data-rotate]');
    const r=await knob.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
    const start=await knob.evaluate(el=>parseFloat(el.style.getPropertyValue('--notch')));
    const point=a=>[x+39*Math.sin(a*Math.PI/180),y-39*Math.cos(a*Math.PI/180)];
    await page.mouse.move(...point(start));await page.mouse.down();
    for(let i=1;i<=7;i++)await page.mouse.move(...point(start+(90-2*start)*i/7));
    await page.mouse.up();
  }else{
    for(let i=0;i<(kind==='tester'?2:1);i++){
      const part=root.locator('[data-engage-part="'+i+'"]');
      if(await part.evaluate(el=>el.classList.contains('seated')))continue;
      await part.dragTo(root.locator('[data-socket="'+i+'"]'));
    }
  }
  await root.waitFor({state:'detached'});
}

// Go through the public title after leaving the workshop, with no route hint.
export async function resumeShift(page,route){
  await page.reload();
  await page.getByRole('button',{name:'Continuer',exact:true}).click();
  await page.waitForURL(url=>url.searchParams.get('parcours')===route);
  await page.getByRole('button',{name:'Reprendre le quart'}).click();
  await releaseMouse(page);
}

export async function takeLocks(page){
  const hit=s=>page.locator(s).filter({visible:true}).first().click();
  await hit('[data-do=directions]');await hit('[data-do=guide-cart]');
  await page.waitForTimeout(210);
  await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));
  await hit('[data-object="cart/drawer1"]');
  for(const id of ['C01','C02'])await hit('[data-item="'+id+'"]');
  await hit('[data-object="cart/drawer1"]');
}
