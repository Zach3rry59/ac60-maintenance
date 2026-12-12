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
export async function swapFromPocket(page,touch=false){
  const tap=el=>touch?el.tap():el.click();
  const used=page.locator('[data-pocket][data-state=held][data-removed=true]');
  const id=await used.getAttribute('data-pocket');
  await tap(used);
  await tap(page.locator('[data-pocket][data-state=new][data-rating="1 A aM"]').first());
  await page.locator('[data-pocket][data-state=held][data-removed=false]').waitFor();
  if(await page.locator('[data-pocket][data-state=held]').getAttribute('data-pocket')===id)throw Error('La pièce extraite a été réutilisée.');
}

export async function engageObject(page,key,touch=false){
  if(key==='vat'){
    const deck=page.locator('[data-vat-probes]');await deck.waitFor();
    const hit=async el=>touch?el.tap():el.click();
    const ref=await deck.getAttribute('data-need');
    await hit(page.locator('[data-device="'+ref.split(':')[0]+'"]'));
    await page.locator('[data-vat-pin="'+ref+'"]').waitFor();
    for(let i=0;i<2;i++){
      const target=await deck.getAttribute('data-need');
      if(!target)break;
      const pin=page.locator('[data-vat-pin="'+target+'"]');
      if(touch)await pin.tap();
      else await page.locator('[data-probe-key][aria-pressed=true]').dragTo(pin);
    }
    await deck.waitFor({state:'detached'});return;
  }
  if(!['q1','valve','prover','vat'].includes(key))return;
  const root=page.locator('.ac-gesture');
  await root.waitFor();
  const kind=await root.getAttribute('data-engage');
  if(key==='prover'){
    const left=root.locator('[data-engage-part="0"]');
    if(touch)await left.tap();else await left.dragTo(root.locator('[data-engage-part="1"]'));
    await root.waitFor({state:'detached'});return;
  }
  if(key==='q1'&&kind==='lock'){
    const lug=root.locator('[data-lug-pull]');
    if(await lug.count()){
      if(touch)await lug.tap();else{
        await lug.hover();
        const r=await lug.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+72,{steps:5});await page.mouse.up();
      }
      await lug.waitFor({state:'detached'});
    }
  }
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
      const target=root.locator('[data-socket="'+i+'"]');
      if(touch)await target.tap();
      else if(kind==='key'){await target.hover();await target.click();}
      else await part.dragTo(target);
    }
  }
  await root.waitFor({state:'detached'});
}

// Go through the public title after leaving the workshop, with no route hint.
export async function resumeShift(page,route){
  await page.reload();
  await page.getByRole('button',{name:'Entraînements',exact:true}).click();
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
