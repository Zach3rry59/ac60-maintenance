import {serve} from '../scripts/serve.mjs';
import test from 'node:test';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
test('390 × 844 · retrouver le plateau et tourner Q1, S8 et le sélecteur du multimètre au doigt',async()=>{
const server=await serve('dist');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
// Exercise the touch pipeline with physical pointer paths, not synthetic button clicks.
const cdp=await page.context().newCDPSession(page);
page.setDefaultTimeout(process.env.CI?60000:16000);
let errors=[];page.on('pageerror',e=>errors.push(e.message));
const wait=ms=>page.waitForTimeout(ms);
const sel=s=>page.locator(s).filter({visible:true}).first();
const tap=async s=>sel(s).tap();
const act=id=>tap('[data-do='+id+']');
const settle=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ac60:usine:v1:formation:voisine')));
const travel=async()=>{await wait(300);await page.waitForFunction(()=>!document.querySelector('.v2-focus').textContent.includes('Trajet'));};
const hit=async key=>{await tap('[data-object="'+key+'"]');await wait(250);};
async function drag(s,from,to){
 await sel(s).waitFor();await settle();
 const r=await sel(s).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 const emit=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 for(let i=0;i<=12;i++)await emit(i?'touchMove':'touchStart',[{x:x+from[0]+i/12*(to[0]-from[0]),y:y+from[1]+i/12*(to[1]-from[1])}]);
 await emit('touchEnd',[]);await wait(200);
}
try{
 await page.goto(server.url+'?parcours=voisine');
 await tap('.v2-primary');await act('directions');await act('guide-cart');await travel();await settle();
 const handle=await sel('[data-object="cart/handle"]').boundingBox();
 assert.ok(handle.x>0&&handle.x+handle.width<390);
 await hit('cart/drawer1');await wait(400);await settle();
 await page.locator('[data-item=C01]').waitFor();await hit('cart/item4');await hit('cart/item5');await hit('cart/item1');await settle();
 const lock=()=>saved().then(s=>s.shift.equipment.kit.items.find(o=>o.id==='C02'));
 assert.equal((await lock()).place,'plateau/1');
 await page.reload();await tap('.v2-primary');await wait(450);await settle();
 assert.equal((await lock()).place,'plateau/1');await hit('cart/item1');await wait(350);
 assert.equal((await lock()).place,'main');
 await tap('.ac-quick [data-slot="5"]');await settle();
 assert.equal((await saved()).shift.equipment.kit.items.find(o=>o.place==='main').id,'vat');
 await hit('cart/item0');
 assert.equal((await saved()).shift.equipment.kit.items.find(o=>o.id==='vat').place,'plateau/0');
 await tap('.ac-quick [data-slot="5"]');await settle();
 assert.match(await page.locator('.uf-toast').innerText(),/servante/);
 await hit('cart/item0');await tap('.ac-quick [data-slot="6"]');await settle();
 assert.equal((await saved()).shift.equipment.kit.items.find(o=>o.place==='main').kind,'lock');
 await act('directions');await tap('[data-guide="1"]');await travel();await settle();
 await tap('[data-object=q1]');await settle();
 await drag('[data-rotate=q1]',[38,0],[0,-40]);assert.equal((await saved()).machines[0].simulation.state.power,false);
 await wait(600);await tap('[data-object=q1]');await drag('[data-rotate=q1]',[0,-41],[42,0]);assert.equal((await saved()).machines[0].simulation.state.power,true);
 await act('directions');await tap('[data-guide="1"]');await travel();await act('orders');await tap('[data-tablet-app=post]');await tap('[data-zone=pulpit]');await tap('[data-device=S8]');await settle();await drag('[data-turn=S8]',[0,-30],[-36,-25]);await settle();
 assert.equal((await saved()).machines[0].simulation.state.driveSelector,'air');
 await drag('[data-turn=S8]',[-31,-29],[0,-45]);assert.equal((await saved()).machines[0].simulation.state.driveSelector,'electric');
 await act('close');await tap('[data-object=door]');await wait(500);await tap('[data-device=Q2]');await wait(350);await settle();
 await drag('.dial-knob',[-12,-11],[13,-11]);await settle();assert.equal((await saved()).player.range,'Ω');
 assert.deepEqual(errors,[]);
}catch(e){console.error(errors);await page.screenshot({path:'artifacts/gestes-tactiles.png'});throw e;}
finally{await browser.close();await server.close();}
});
