import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createFactory} from '../public/modules/ac60-factory.js';
import {moveCart,planWalk} from '../public/modules/ac60-cart.js';
import {serve} from '../scripts/serve.mjs';
import {releaseMouse,engageObject} from '../scripts/shift-controls.mjs';

test('Servante unique, clé personnelle, plateau et migration sur deux postes',()=>{
  const f=createFactory();f.configure(2,{scenario:'voisine'});
  const inv=f.inventory,post=f.machines[1],kit=inv.kit;
  kit.cart.drawer=1;kit.cart.z=2.78;
  assert.ok(inv.transfer('C01','main'));assert.ok(inv.transfer('C02','main'));
  assert.ok(inv.transfer('C02','plateau/1'));
  assert.equal(inv.transfer('C01','plateau/1'),false);
  assert.equal(post.safety.state.electricLocked,false);
  for(const id of ['begin','stop','secure-load','separate','lock-electric'])assert.ok(f.stage(post,id).ok);
  assert.equal(inv.mounted(post,'Q1').id,'C01');
  assert.equal(inv.transfer('C01','main'),false);
  assert.equal(inv.object('KC01').place,'anneau');
  const snapshot=JSON.parse(JSON.stringify(f.snapshot()));f.destroy();
  const g=createFactory({saved:snapshot}),restored=g.inventory;
  assert.equal(restored.kit.cart.z,2.78);assert.equal(restored.kit.cart.drawer,1);
  assert.equal(restored.mounted(g.machines[1],'Q1').id,'C01');
  assert.equal(restored.at('plateau/1').id,'C02');
  assert.equal(restored.transfer('C02','main'),true);
  assert.equal(restored.locks().length,1);
  assert.equal(new Set(restored.kit.items.map(o=>o.id)).size,restored.kit.items.length);
  assert.equal(restored.at('plateau/1'),undefined);
  assert.equal(g.machines[0].safety.state.electricLocked,false);g.destroy();
  delete snapshot.shift.equipment.kit;
  snapshot.shift.equipment.padlock=true;
  const legacy=createFactory({saved:snapshot});
  assert.equal(legacy.inventory.locks().length,1);
  assert.notEqual(legacy.inventory.mounted(legacy.machines[1],'Q1').id,legacy.inventory.locks()[0].id);
  legacy.destroy();
});

test('Les roulettes restent dans le hall et le guidage contourne la servante',()=>{
  const world={bounds:[-8,8,-3,7],solids:[{box:[-7,-1,0,3,-.9,.75]}]};
  const cart={x:-4,z:3};moveCart(cart,0,-12,world);
  assert.ok(cart.z>=1.74);moveCart(cart,15,0,world);assert.ok(cart.x<=7.32);
  moveCart(cart,0,16,world);assert.ok(cart.z<=6.32);
  world.solids.push({cart:true,box:[-2.04,-1.06,0,.97,2.95,3.55]});
  const route=planWalk({x:0,z:3},[[-6.95,3]],world);
  assert.ok(route.length>1);assert.deepEqual(route.at(-1),[-6.95,3]);
});

test('Q1 · lâcher avant le cran, reprendre le geste puis annuler sans modifier la puissance',async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(process.env.CI?45000:14000);
    await page.goto(server.url);
    const key='ac60:usine:v1:formation',f=createFactory();
    f.configure(1,{scenario:'q2',mode:'mission',limit:1,goal:1});
    const snapshot={...f.snapshot(),player:{pose:{x:-6.08,z:2.25,yaw:0,pitch:-.17},selected:1}};
    f.destroy();await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[key,snapshot]);
    const enter=async()=>{await page.locator('[data-fps-factory]').click();await page.locator('.v2-primary').click();};
    const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await enter();await releaseMouse(page);
    const use=()=>page.locator('[data-object=q1]').click();
    await use();
    const rotor=page.locator('[data-rotate=q1]');
    const r=await rotor.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
    await page.mouse.move(x+42,y);await page.mouse.down();await page.mouse.move(x+30,y-30,{steps:5});await page.mouse.up();
    const before=await saved(),angle=before.shift.equipment.kit.gesture.angle;
    assert.ok(angle>35&&angle<55,String(angle));assert.ok(before.machines[0].simulation.state.power);
    await page.reload();await enter();
    await rotor.waitFor();
    assert.equal(parseFloat(await rotor.evaluate(el=>el.style.getPropertyValue('--notch'))),angle);
    await page.mouse.click(600,415,{button:'right'});await rotor.waitFor({state:'detached'});
    assert.ok((await saved()).machines[0].simulation.state.power);
    await releaseMouse(page);await use();await engageObject(page,'q1');
    assert.equal((await saved()).machines[0].simulation.state.power,false);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await server.close();}
});
