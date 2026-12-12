import test from 'node:test';
import assert from 'node:assert/strict';
import {createInventory} from '../public/modules/ac60-inventory.js';
import {mountCart} from '../public/modules/ac60-cart.js';
import {createFactory} from '../public/modules/ac60-factory.js';
import {serve} from '../scripts/serve.mjs';
import {releaseMouse} from '../scripts/shift-controls.mjs';
import {chromium} from 'playwright';

function setup(bag={}){
  const inv=createInventory(bag);
  const world={bounds:[-8,8,-4,7],solids:[]},hits={};
  const cart=mountCart(inv,(key,p,label)=>hits[key.slice(5)]={key,p,label},world);
  const parts=[{name:'cart:body'},{name:'cart:tray1'},{name:'cart:tool-meter'}];
  cart.populate(parts);
  const pose={x:inv.kit.cart.x,y:1.55,z:inv.kit.cart.z+1.5,yaw:0,pitch:-.5};
  const tick=()=>{cart.follow(pose);cart.update(1);cart.animate();};
  tick();
  return {bag,hits,pose,world,tick,parts,inv,cart,body:inv.kit.cart};
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y);

test('La servante pivote avec la poignée, conserve ses cibles et son contenu après reprise',()=>{
  const {bag,hits,pose,world,tick,parts,inv,cart,body}=setup();
  inv.transfer('meter','plateau/1');
  cart.use(hits.handle,pose);
  const start={...body};
  pose.pitch=1.2;tick();
  assert.deepEqual(body,start);
  pose.z-=.5;tick();
  near(body.z,start.z-.5);
  pose.yaw=Math.PI/2;tick();
  near(body.x,pose.x+1.5);near(body.z,pose.z);near(body.yaw,-Math.PI/2);
  near(hits.handle.p[0],body.x);near(hits.handle.p[2],body.z+.634);
  assert.deepEqual(parts.find(p=>p.name==='cargo:meter').matrix.slice(12,15),hits.item1.p);
  near(parts[0].matrix[2],1);
  near(world.solids[0].box[5],body.z+.668);
  pose.yaw=Math.PI;tick();
  near(body.x,pose.x);near(body.z,pose.z+1.5);near(body.yaw,-Math.PI);
  cart.release();tick();
  assert.equal(world.solids[0].walkThrough,false);
  cart.use(hits.drawer1,pose);tick();
  near(hits.drawer1.p[2],body.z-.365-.422);
  near(parts[1].shift[2],-.422);
  const resumed=setup(JSON.parse(JSON.stringify(bag)));
  assert.deepEqual(resumed.body,body);
  assert.deepEqual(resumed.hits.item1.p,hits.item1.p);
  assert.equal(resumed.hits.item1.item,'meter');
  assert.equal(resumed.cart.attached,false);
});

test('La trajectoire du demi-tour est balayée, même si sa position finale est libre',()=>{
  const {world,hits,cart,body,tick,pose}=setup();
  cart.use(hits.handle,pose);
  world.solids.push({box:[-.2,.1,0,2,4.85,5.25]});
  pose.yaw=Math.PI;tick();
  assert.ok(pose.yaw>0&&pose.yaw<Math.PI/2);
  const [left,right,,,rear,front]=world.solids[0].box;
  assert.ok(right<-.2||left>.1||front<4.85||rear>5.25);
  pose.yaw=0;tick();
  pose.z-=20;tick();
  assert.ok(body.z>=-4+.68);
  near(body.z,pose.z-1.5);
});

test('Jeu libre · poignée, roulement, virage, stationnement et reprise dans le hall',async t=>{
  const server=await serve('dist');
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.setDefaultTimeout(process.env.CI?45000:14000);
  const key='ac60:usine:v1:formation',f=createFactory();
  f.configure(1,{scenario:'q2',mode:'endless',limit:1,goal:1});
  const first={...f.inventory.kit.cart};
  f.inventory.transfer('meter','plateau/1');
  const snapshot={...f.snapshot(),player:{pose:{x:first.x+.64,z:first.z+1.4,yaw:0,pitch:-.46},selected:1}};
  f.destroy();
  await page.goto(server.url);
  await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[key,snapshot]);
  const enter=async()=>{
    await page.locator('[data-fps-factory]').click();
    await page.locator('.v2-primary').click();
    await releaseMouse(page);
  };
  const handle=page.locator('[data-object="cart/handle"]');
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).shift.equipment.kit.cart,key);
  const capture=async name=>{if(process.env.HS_DOSSIER_CAPTURES)await page.screenshot({path:'artifacts/cart-'+name+'.png'});};
  await enter();await handle.click();await capture('handle');
  // Use rendered frames for movement and a real swipe on the view for each
  // quarter turn. Relative mouse deltas during pointer recapture vary by host.
  const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const input=await page.context().newCDPSession(page);
  await page.keyboard.down('w');await frames();await page.keyboard.up('w');await frames();
  async function turnAndPark(name){
    const start=await page.evaluate(()=>{
      for(const y of [250,310,370,430])for(const x of [740,790,840]){
        if(document.elementFromPoint(x,y)?.matches('.v2-world canvas'))return {x,y};
      }
    });
    assert.ok(start,'Une zone libre de la vue est nécessaire pour pivoter.');
    const touch=(type,dx)=>input.send('Input.dispatchTouchEvent',{type,
      touchPoints:dx==null?[]:[{x:start.x+dx,y:start.y,id:1}]});
    await touch('touchStart',0);
    for(let i=1;i<=8;i++)await touch('touchMove',Math.round(i*349/8));
    await touch('touchEnd');
    await frames();await capture(name);
    await page.mouse.down({button:'right'});await page.mouse.up({button:'right'});
    await frames();return saved();
  }
  const parked=await turnAndPark('turn');
  assert.ok(Math.abs(parked.yaw+Math.PI/2)<.1,JSON.stringify(parked));
  assert.ok(Math.hypot(parked.x-first.x,parked.z-first.z)>.35);
  await page.reload();await enter();await handle.waitFor();
  await capture('reloaded');
  assert.deepEqual(await saved(),parked);
  await handle.click();
  const reversed=await turnAndPark('reversed');
  assert.ok(Math.abs(reversed.yaw+Math.PI)<.2,JSON.stringify(reversed));
  assert.deepEqual(errors,[]);
});
