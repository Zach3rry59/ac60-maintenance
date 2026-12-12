import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {playInduction} from '../scripts/induction-run.mjs';
import {createFactory} from '../public/modules/ac60-factory.js';
import {shiftNotice} from '../public/modules/ac60-shift.js';
import {career} from '../public/modules/ac60-career.js';
import {controlStep} from '../public/modules/ac60-lesson-console.js';

test('Une réplique de Jo ne masque ni le cadenas pris ni un refus',()=>{
  const lock={seq:10,kind:'matériel'},coffee={seq:11,kind:'café'};
  assert.equal(shiftNotice([lock,coffee],9,true),lock);
  assert.equal(shiftNotice([lock,coffee],10,true),undefined);
  assert.equal(shiftNotice([lock,coffee],10,false),coffee);
  const refusal={seq:12,kind:'protection'};
  assert.equal(shiftNotice([coffee,refusal],10,true),refusal);
});

test('Le dernier quart actif reste prioritaire après un lien direct, même sans tutoriel terminé',t=>{
  const saves=new Map();
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>saves.get(key)}});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  const put=(id,data)=>saves.set('ac60:usine:v1:essai:'+id,JSON.stringify(data));
  const selected=()=>career('essai').index;
  assert.equal(selected(),0);
  put('distribution',{shift:{finished:false}});
  assert.equal(selected(),3);
  put('initiation',{snapshot:{},savedAt:1});
  assert.equal(selected(),0);
  put('km3',{shift:{finished:false},savedAt:2});
  assert.equal(selected(),2);
  put('km3',{shift:{finished:true,goal:1,closed:1},savedAt:3});
  assert.equal(selected(),0);
});

test('Premier poste sans panne aléatoire ni redémarrage automatique',()=>{
  const f=createFactory();f.configure(1,{scenario:'induction'});
  const {sim}=f.machines[0],s=sim.state;
  const check=stage=>assert.equal(controlStep(s),stage);
  f.advance(400);assert.equal(f.numberOfFaults(),0);check('rotate');
  assert.equal(sim.dispatch('cycle'),false);
  sim.dispatch('s8-electric');check('reset');assert.equal(sim.dispatch('cycle'),false);
  sim.dispatch('reset');f.advance(600);check('start');
  sim.dispatch('cycle');f.advance(1.3);check('watch');
  const mid=sim.snapshot();f.advance(400);check('report');assert.equal(s.stack,1);
  assert.ok(sim.restore(mid));check('watch');f.advance(60);check('report');assert.equal(s.stack,1);
  assert.equal(f.shift.closed,0);assert.equal(f.numberOfFaults(),0);
  const old=s.q2;
  assert.equal(f.firstJob(),true);assert.equal(f.firstJob(),false);
  assert.equal(s.q2,old);assert.equal(s.q2.blown[1],true);assert.equal(s.stack,1);
  const resumed=createFactory({saved:f.snapshot()});
  assert.equal(resumed.machines[0].sim.state.stack,1);assert.equal(resumed.numberOfFaults(),1);
  resumed.destroy();f.destroy();
});

for(const touch of [false,true])test('Première palette '+(touch?'• doigt, 390 × 844':'• souris, annulation et reprise'),async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const viewport=touch?{width:390,height:844}:{width:1280,height:800};
    const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,locale:'fr-FR'});
    page.setDefaultTimeout(process.env.CI?60000:25000);
    const errors=[];page.on('pageerror',error=>errors.push(String(error)));
    try{
      await playInduction(page,server.url,{touch,interrupt:!touch});
    }catch(error){
      console.error(errors,await page.locator('body').innerText().then(s=>s.slice(0,800)));
      await page.screenshot({path:'artifacts/tutorial-'+(touch?'phone':'pc')+'.png'});
      throw error;
    }
    await page.reload();
    await page.getByText('C’est celle d’à côté',{exact:true}).waitFor();
    await page.locator('[data-play]').click();
    await page.locator('.v2-menu.story-card').waitFor();
    assert.match(page.url(),/parcours=voisine/);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await server.close();}
});
