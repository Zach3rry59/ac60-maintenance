// CAREER_BUILD=dist CAREER_SAVES=artifacts/bench-snapshots node scripts/measure-prologue.mjs [--touch | --all] [--captures]
// CAREER_BEFORE=... ajoute un second build, exécuté en alternance, jamais en parallèle.
// --preview vérifie les cadrages sur 1,5 s. --captures prend les images hors mesure.
// Copier la valeur JSON de la clé de carrière ci-dessous depuis trois reprises jouées
// dans la version la plus ancienne. Les profils Playwright ne touchent pas aux originaux.
// rue.json à découvert sous la pluie, quai.json face au camion en début de manœuvre,
// visages.json près de la sortie après la première paie, avant l'invitation.
import {chromium} from 'playwright';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {serve} from './serve.mjs';

const env=process.env,has=flag=>process.argv.includes(flag);
const preview=has('--preview'),duration=preview?1500:8000,warmup=1000;
const key='ac60:usine:v1:formation:les-ateliers';
const snapshots=env.CAREER_SAVES||'artifacts/bench-snapshots';
const profiles=has('--all')?['pc','tactile']:has('--touch')?['tactile']:['pc'];
const output=env.CAREER_RESULTS||'artifacts/mesures-prologue';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=async path=>JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''));
const round=v=>Math.round(v*100)/100;
const args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'];
const locations=['rue','quai','visages'];

async function identify(root){
  const files=(await readdir(join(root,'modules'))).filter(f=>/\.(js|css)$/.test(f)).sort();
  const hash=createHash('sha256');
  for(const name of ['index.html','start.js',...files.map(n=>'modules/'+n)]){
    hash.update(name).update(digest(await readFile(join(root,name))));
  }
  const revision=await json(join(root,'revision.json')).catch(e=>{if(e.code!=='ENOENT')throw e;});
  return {commit:revision?.commit||null,sha256:hash.digest('hex')};
}

// Ce rappel du moteur vient après driver.draw. Les passes d'ombre et des mains ne
// sont pas des images supplémentaires. La boucle RAF a son propre compteur.
function observe({key,save}){
  localStorage.setItem(key,JSON.stringify(save));
  localStorage.setItem(key+':options',JSON.stringify({quality:'medium',reduced:false}));
  const raf=[],frames=[];
  window.ac60FrameSample=(canvas,now)=>{
    if(canvas.parentElement?.classList.contains('les-view'))frames.push(now);
  };
  function refresh(){
    raf.push(performance.now());
    requestAnimationFrame(refresh);
  }
  requestAnimationFrame(refresh);
  window.prologueSamples={raf,frames};
}

async function sample({duration,warmup,key}){
  const {frames,raf}=window.prologueSamples;
  const canvas=document.querySelector('.les-view canvas[data-renderer="webgl"]');
  const gl=canvas.getContext('webgl'),info=gl.getExtension('WEBGL_debug_renderer_info');
  const device=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL||gl.RENDERER);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  await wait(warmup);
  const width=canvas.width,height=canvas.height;
  const start=performance.now(),end=start+duration;
  let hidden=document.hidden;
  document.addEventListener('visibilitychange',()=>{hidden=true;},{once:true});
  await wait(duration);
  const saved=JSON.parse(localStorage.getItem(key));
  const select=list=>list.filter(t=>t>=start&&t<end);
  return {game:select(frames),raf:select(raf),device,width,height,hidden,pose:saved.pose,dock:saved.line.dock,
    stable:canvas.isConnected&&!gl.isContextLost()&&width===canvas.width&&height===canvas.height,
    invitation:!!document.querySelector('[data-scene="invitation"]')};
}

function stats(times){
  assert.ok(times.length>=3,'Trop peu d’images');
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  return {count:times.length,hz:round(times.length*1000/duration),p95:round(gaps[Math.ceil(.95*gaps.length)-1]),
    above50:gaps.filter(t=>t>50).length};
}

async function run(browser,build,scene,profile,save){
  const touch=profile==='tactile',viewport=touch?{width:390,height:844}:{width:1280,height:720};
  const context=await browser.newContext({locale:'fr-FR',viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(45000);
  page.on('pageerror',err=>errors.push(err.message));
  const name=[build.name,profile,scene].join('-');
  const capture=()=>page.screenshot({path:join(output,name+'.jpg'),quality:83});
  try{
    await page.addInitScript(observe,{key,save});
    await page.goto(build.http.url);
    const resume=page.locator('[data-resume-career]');
    await (touch?resume.tap():resume.click());
    await page.waitForFunction(()=>window.prologueSamples.frames.length>0);
    const version=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).version,key);
    if(scene==='visages'){
      if(version===1)await page.keyboard.press('e');
      await page.locator('[data-scene="invitation"]').waitFor();
    }else if(save.equipment.kit.items.some(o=>o.place==='main'&&o.id==='badge')){
      // Main libre sur les deux versions, y compris si l'ancienne partie tenait le badge.
      await page.keyboard.press('1');
    }
    const {game,raf,device,width,height,hidden,stable,pose,dock,invitation}=await page.evaluate(sample,{duration,warmup,key});
    assert.deepEqual(errors,[]);
    assert.ok(!hidden&&stable,'La scène ou le tampon a changé pendant la mesure');
    assert.equal(invitation,scene==='visages');
    assert.equal(width,viewport.width);assert.equal(height,viewport.height);
    for(const axis of ['x','z','yaw','pitch'])assert.ok(Math.abs(save.pose[axis]-pose[axis])<.001,'Vue non restaurée · '+axis);
    if(scene==='quai'&&!preview)assert.ok(save.line.dock<.1&&dock>=.99,'Manœuvre incomplète');
    if(preview||has('--captures'))await capture();
    return {scene,profile,build:build.name,version,width,height,dpr:touch?2:1,device,game:stats(game),raf:stats(raf)};
  }catch(error){
    console.error(name,errors,(await page.locator('body').innerText()).slice(-400));
    await capture().catch(()=>{});
    throw error;
  }finally{await context.close();}
}

await mkdir(output,{recursive:true});
const builds=[],saves={},sources={};
for(const scene of locations){
  const save=saves[scene]=await json(join(snapshots,scene+'.json'));
  assert.ok(save.scene==='walk'&&save.zone===(scene==='rue'?'street':'plant')&&save.pose,scene);
  sources[scene]={checksum:digest(JSON.stringify(save)),pose:save.pose,day:save.day,minute:save.minute};
}
const browser=await chromium.launch({executablePath:env.CHROMIUM_PATH||undefined,args});
try{
  for(const [name,root] of [['avant',env.CAREER_BEFORE],['mesure',env.CAREER_BUILD||'dist']]){
    if(root)builds.push({name,root,revision:await identify(root),http:await serve(root)});
  }
  const rows=[],report={browser:browser.version(),args,quality:'medium',duration,warmup,preview,sources,
    builds:builds.map(({name,revision})=>({name,...revision})),rows};
  const path=join(output,(preview?'apercu-':'mesures-')+profiles.join('-')+'.json');
  let reverse=false;
  for(const profile of profiles)for(const scene of locations){
    for(const build of reverse?[...builds].reverse():builds){
      const row=await run(browser,build,scene,profile,saves[scene]);
      console.log(row.profile,row.scene,row.build,'jeu',row.game,'RAF',row.raf);
      rows.push(row);
      await writeFile(path,JSON.stringify(report,null,2)+'\n');
    }
    reverse=!reverse;
  }
  for(const {root,revision} of builds)assert.deepEqual(await identify(root),revision,'Build modifié pendant la mesure');
  assert.equal(new Set(rows.map(r=>r.device)).size,1,'Pilotes différents');
  if(builds.length===2){
    report.comparison=rows.filter(r=>r.build==='mesure').map(({profile,scene,game,raf})=>{
      const old=rows.find(r=>r.build==='avant'&&r.profile===profile&&r.scene===scene);
      return {profile,scene,gamePercent:round(100*(game.count/old.game.count-1)),
        rafPercent:round(100*(raf.count/old.raf.count-1)),p95DeltaMs:round(game.p95-old.game.p95)};
    });
    console.table(report.comparison);
  }
  report.verified=true;
  await writeFile(path,JSON.stringify(report,null,2)+'\n');
  console.log(path);
}finally{
  await browser.close();
  for(const b of builds)await b.http.close();
}
