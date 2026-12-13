export async function stroke(page,sel,x,y){
  const center=async id=>{
    const loc=page.locator(id);
    await loc.waitFor({state:'visible',timeout:6500});
    // Un opérateur peut passer dans la ligne de visée entre deux images.
    const limit=Date.now()+6500;
    let b;
    do{
      b=await loc.boundingBox();
      if(b)break;
      await page.waitForTimeout(100);
    }while(Date.now()<limit);
    if(!b)throw Error('Poignée masquée · '+id);
    return [b.x+b.width/2,b.y+b.height/2];
  };
  const [a,c]=await center(sel),p=typeof x==='string'?await center(x):[a+x,c+y];
  await page.mouse.move(a,c);await page.mouse.down();await page.mouse.move(...p,{steps:5});await page.mouse.up();
  await page.waitForTimeout(280);
}
export async function playLock(page,{saved,hit,aim,release=false}){
  const sel=id=>'[data-energy="'+id+'"]';
  const move=(id,x,y=0)=>stroke(page,sel(id),x,y);
  const click=async id=>{await hit(sel(id));await page.waitForTimeout(240);};
  const kit=async id=>{await hit('[data-kit]');await hit('[data-kit-tool="'+id+'"]');await page.waitForTimeout(360);};
  const h=(await saved()).safety;
  if(release){
    await aim('lockA');await click('tag');
    await click('powerBow');await move('powerBow',0,-55);
    await aim('bowAirA');await click('airBow');await move('airBow',0,-55);
    await move('valve',58);
    if(h.bent)await move('retain',-65);
    await aim('cutA');await move('power',58);
    if(!h.bent){await aim('restraintA');await move('retain',-65);}
    return;
  }
  if(!h.restraint){await aim('restraintA');await move('retain',65);}
  if(!h.separated){await aim('cutA');await move('power',-58);}
  await aim('manometer');
  if(!h.valveClosed)await move('valve',-58);
  const vent=page.locator(sel('vent'));
  await vent.hover();await page.mouse.down();
  try{
    await page.waitForFunction(()=>JSON.parse(localStorage['ac60:usine:v1:formation:les-ateliers']).safety.air,null,{timeout:8500});
  }finally{await page.mouse.up();}
  for(const key of ['power','air']){
    await aim(key==='power'?'bowPowerA':'bowAirA');
    await move(key+'Bow',0,55);
    await kit(key);await click(key+'Bow');
  }
  await aim('lockA');await click('keys');await kit('tag');await click('tag');
}
