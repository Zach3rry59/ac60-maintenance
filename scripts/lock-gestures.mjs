// Drive the actual career panel, after approaching and using the target.
export async function playLock(page,operation){
  const touch=await page.evaluate(()=>navigator.maxTouchPoints>0);
  const hit=el=>touch?el.tap():el.click();
  const lock=key=>page.locator('[data-lock="'+key+'"]');
  const tool=key=>page.locator('[data-tool="'+key+'"]');
  const slot=key=>page.locator('[data-slot="'+key+'"]');
  const place=async(key,destination=key)=>{
    await hit(tool(key));
    await hit(slot(destination));
  };
  if(operation==='cutA'){
    if(touch)await hit(lock('cut').locator('[data-zero]'));
    else await lock('cut').press('ArrowLeft');
  }else if(operation==='restraintA'){
    await hit(lock('retain'));
  }else if(operation==='airCutA'){
    await page.locator('.hs-lock[data-step="valve"]').waitFor();
    await hit(lock('valve').locator('[data-zero]'));
    await page.locator('.hs-lock[data-step="purge"]').waitFor();
    const r=await lock('purge').boundingBox();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    const session=touch&&await page.context().newCDPSession(page);
    try{
      if(session)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      else{await page.mouse.move(x,y);await page.mouse.down();}
      await page.locator('.hs-lock[data-step="gauge"]').waitFor({timeout:15000});
    }finally{
      if(session){
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
      }else await page.mouse.up();
    }
    await hit(lock('gauge'));
  }else if(operation==='lockA'){
    if(touch)await place('power');
    else await tool('power').dragTo(slot('power'));
    await slot('power').waitFor({state:'detached'});
    await place('air');
    await slot('air').waitFor({state:'detached'});
    await place('keys');
  }else if(operation==='tag'){
    await place('tag');
  }else if(operation==='release'){
    await hit(lock('untag'));
    for(const id of ['air','power']){
      await place('keys',id);
      await hit(lock('turn'));
    }
  }else throw Error('Geste de platine inconnu '+operation);
  await page.locator('.hs-lock').waitFor({state:'detached',timeout:5000});
}
