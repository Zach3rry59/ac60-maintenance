import {chromium} from 'playwright';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {mkdir} from 'node:fs/promises';
import {serve} from './serve.mjs';

const root=process.env.BENCH_ROOT||'dist';
const label=process.argv[2]||'apres';
const {createFactory}=await import(pathToFileURL(resolve(root,'modules/ac60-factory.js')));
const f=createFactory({rng:()=>.9});
f.configure(1,{goal:1,limit:1});
const saved=f.snapshot();
f.destroy();
const server=await serve(root);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try {
  const dir='artifacts/phase-a-'+label;
  await mkdir(dir,{recursive:true});
  for(const distance of [10,6,5,2]){
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const pose={x:-6.93+distance,y:1.55,z:1.85,yaw:-Math.PI/2,pitch:-.035};
    await page.goto(server.url);
    await page.evaluate(snapshot=>localStorage.setItem('ac60:usine:v1:formation',JSON.stringify(snapshot)),{...saved,player:{selected:1,pose}});
    await page.locator('[data-fps-factory]').click();
    await page.locator('.v2-primary').click();
    await page.locator('.v2-world canvas[data-renderer]').waitFor();
    await page.waitForFunction(()=>document.querySelector('.uf-toast')?.hidden);
    await page.locator('.v2-world').screenshot({path:dir+'/'+distance+'m.png'});
    await page.close();
  }
} finally {await browser.close();await server.close();}

