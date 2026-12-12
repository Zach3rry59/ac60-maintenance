import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {playInduction} from '../scripts/induction-run.mjs';
import {createFactory} from '../public/modules/ac60-factory.js';
import {controlStep} from '../public/modules/ac60-lesson-console.js';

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
  assert.equal(f.shift.closed,0);assert.equal(f.numberOfFaults(),0);f.destroy();
});

for(const touch of [false,true])test('Première palette '+(touch?'• doigt, 390 × 844':'• souris, annulation et reprise'),async()=>{
  const server=await serve('dist');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const viewport=touch?{width:390,height:844}:{width:1280,height:800};
    const page=await browser.newPage({viewport,hasTouch:touch,isMobile:touch,locale:'fr-FR'});
    page.setDefaultTimeout(process.env.CI?60000:25000);
    const errors=[];page.on('pageerror',error=>errors.push(String(error)));
    await playInduction(page,server.url,{touch,interrupt:!touch});
    await page.reload();
    await page.getByText('Le coup de la panne',{exact:true}).waitFor();
    await page.locator('[data-play]').click();
    assert.ok(await page.locator('[name=mentor]').isChecked());
    await page.locator('.v2-primary').click();
    await page.locator('.hs-guide:visible').waitFor();
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await server.close();}
});
