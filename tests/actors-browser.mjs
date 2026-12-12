// Run after npm run build. A local fixture checks the same renderer as the street.
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const service=await serve('dist',Number(process.env.PORT||0));
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
const errors=[];
try{
  await mkdir('artifacts',{recursive:true});
  const page=await browser.newPage({viewport:{width:1366,height:660}});
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(service.url+'modules/hs-actors.js');
  await page.setContent('<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas><button>Voix</button>');
  const {mode,contact,hidden}=await page.evaluate(async()=>{
    const {createFpsRenderer}=await import('/modules/ac60-fps-renderer.js');
    const {animateActors,buildActors,createVoices}=await import('/modules/hs-actors.js');
    const ids=['jo','sylvie','bernard','momo','dede'];
    let rig;
    const renderer=createFpsRenderer(document.querySelector('canvas'),{
      assembly(g){
        g.group('fpsFloor');g.box(0,-.02,0,20,.04,20,'c3ac89');
        g.group('fpsWalls');g.box(0,1.51,-1,12,4,.02,'869d99');
        g.box(0,.39,-.967,12,.77,.03,'466469');
        g.box(0,.798,-.967,12,.046,.03,'dda842');
        buildActors(g,ids);
      },
      populate(){},
      animate(parts,frame){rig=parts;animateActors(parts,frame,frame.actors);}
    });
    window.drawCast=(focus=0,t=1.28)=>{
      const gestures=['staple','phone','tie','wave','inspect'];
      const actors=ids.map((id,i)=>({id,x:(i-2)*1.02,talk:.58,yaw:(2-i)*.077,gesture:gestures[i]}));
      const camera={x:0,y:1.04,z:2.52,pitch:0,yaw:0};
      if(focus){
        camera.x=actors[focus-1].x;camera.z=1.08;camera.y=1.36;
        actors[focus-1].yaw=0;
        if(focus===1)actors[0].gesture='check';
      }
      renderer.draw(camera,{}, {t,actors});
    };
    document.querySelector('button').onclick=()=>{
      window.context=new AudioContext();
      window.monitor=context.createAnalyser();
      monitor.connect(context.destination);
      window.voices=createVoices({context,destination:monitor});
      voices.start();
    };
    const handTarget=[2.5,1.3,-1.7];
    renderer.draw({x:0,y:1,z:2,pitch:0,yaw:0},{},{
      actors:[{id:'jo',x:2,z:-2,yaw:Math.PI/2,gesture:'press',handTarget}]
    });
    const palm=rig['hs:jo:Palm'].matrix;
    const contact=handTarget.map((x,i)=>palm[i+12]+.015*palm[i+4]+.068*palm[i+8]-x);
    animateActors(rig,{},[]);
    const hidden=Object.entries(rig).every(([key,p])=>!key.startsWith('hs:')||!p.visible);
    return {mode:renderer.mode,contact,hidden};
  });
  assert.equal(mode,'webgl');
  assert.ok(Math.hypot(...contact)<1e-6);
  assert.ok(hidden);
  for(const [i,name] of ['actors','jo','sylvie','bernard','momo','dede'].entries()){
    if(i===1)await page.setViewportSize({width:720,height:540});
    await page.evaluate(i=>window.drawCast(i),i);
    await page.screenshot({path:'artifacts/'+name+'.png'});
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.drawCast(2));
  await page.screenshot({path:'artifacts/actors-phone.png'});
  await page.click('button');
  const results=await page.evaluate(async()=>{
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const buffer=new Float32Array(monitor.fftSize);
    const energy=()=>{monitor.getFloatTimeDomainData(buffer);return Math.max(...buffer);};
    async function listen(id,text,opts){
      const seconds=voices.speak(id,text,opts);
      let peak=0,mouth=0;
      while(voices.amplitude(id)===0&&context.currentTime<.02)await sleep(12);
      for(let ms=0;ms<seconds*1000+60;ms+=18){
        peak=Math.max(peak,energy());mouth=Math.max(mouth,voices.amplitude(id));
        await sleep(18);
      }
      return {id,seconds,peak,mouth};
    }
    const sounds=[];
    for(const id of ['jo','sylvie','bernard','momo','dede']){
      sounds.push(await listen(id,'Bonjour !',{pan:.32,muffled:id==='sylvie'}));
    }
    sounds.push(await listen('jo','Encore là ?'));
    sounds.push(await listen('jo','Un café, une tartine.'));
    voices.setVolume(0);
    const silenced=await listen('jo','Chut !');
    voices.setVolume(.9);
    voices.speak('bernard','La réunion de ce matin va commencer.');
    await sleep(121);
    const ignored=voices.speak('sylvie','Allô ?',{ambient:true});
    voices.pause();
    await sleep(172);
    const paused=[energy(),voices.amplitude('bernard')];
    voices.resume();await sleep(112);
    const resumed=energy();
    window.dispatchEvent(new Event('blur'));await sleep(150);
    const away=[energy(),voices.amplitude('bernard')];
    window.dispatchEvent(new Event('focus'));await sleep(92);
    voices.speak('momo','À demain.');
    const interrupted=voices.amplitude('bernard');
    await sleep(80);
    voices.stop();await sleep(125);
    const stopped=[energy(),voices.amplitude('momo')];
    voices.destroy();voices.destroy();
    const shared=context.state;
    await context.close();
    return {sounds,silenced,paused,resumed,away,interrupted,ignored,stopped,shared};
  });
  console.log(mode,results);
  assert.deepEqual(errors,[]);
  for(const sound of results.sounds)assert.ok(sound.peak>.001&&sound.mouth>.1);
  assert.ok(results.silenced.peak===0&&results.silenced.mouth>.1);
  assert.equal(results.ignored,0);
  assert.equal(results.interrupted,0);
  for(const p of [results.paused,results.away,results.stopped])assert.deepEqual(p,[0,0]);
  assert.ok(results.resumed>0);
  assert.equal(results.shared,'running');
  await checkTalk(browser,service.url);
}finally{
  await browser.close();await service.close();
}

async function checkTalk(browser,url){
  const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
  page.on('pageerror',err=>errors.push(err.message));
  async function load(){
    await page.goto(url+'modules/hs-talk.js');
    await page.setContent('<style>body{margin:0;background:#637977}</style><main></main>');
    await page.addStyleTag({url:'/modules/hs-talk.css'});
    await page.evaluate(async()=>{
      const {openTalk,joGreeting}=await import('/modules/hs-talk.js');
      window.results=[];
      window.openScene=(id,{wine,contract,answer,large}={})=>{
        const s={day:5,facts:{answer},contract};
        window.current=openTalk(document.querySelector('main'),{
          s,id,wine,options:{large},rate:3000,
          done:result=>results.push(result)
        });
        window.greeting=joGreeting(s);
      };
    });
  }
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click({timeout:3500});
  const tap=name=>button(name).tap({timeout:3500});
  const result=()=>page.evaluate(()=>results.at(-1));
  const open=(id,opts)=>page.evaluate(([id,opts])=>openScene(id,opts),[id,opts]);
  const next=()=>page.evaluate(()=>current.next());
  const close=()=>page.evaluate(()=>current.close());
  const shot=name=>page.screenshot({path:'artifacts/talk-'+name+'.png'});
  const noOverflow=async()=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.hs-sheet,.hs-paper-menu,.hs-desk,.hs-bubble')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[]);
  await load();
  await open('jo');await next();await close();
  assert.equal((await result()).action,'cancel');
  await open('sylvie');await next();await click('Prendre le combiné');await click('Rendre le combiné');
  await shot('sylvie');await click('Prendre la préinscription');
  assert.equal((await result()).action,'finish');
  await open('bernard');
  for(let i=0;i<3;i++)await next();
  await shot('choix');await click('J’ai déjà travaillé sous pression.');
  await next();await next();await click('Prendre le contrat');
  await shot('recto');await noOverflow();await click('Retourner');
  assert.equal(await button('Signer').count(),0);
  const times=await page.locator('table').textContent();
  await click('Écouter Sylvie');await page.waitForTimeout(280);await shot('verso');
  await click('Je vais réfléchir');
  const later=await result();
  assert.equal(later.action,'defer');assert.equal(later.answer,'pressure');
  await load();
  await page.setViewportSize({width:390,height:844});
  await open('bernard',{answer:later.answer,large:true});
  assert.match(await page.evaluate(()=>greeting),/fuit/);
  await noOverflow();await shot('mobile');
  await tap('Demander pour la paie');await tap('Agrandir');await noOverflow();
  await tap('Retourner');await noOverflow();await page.waitForTimeout(280);await shot('zoom');
  await tap('Retourner');await tap('Réduire');
  await page.setViewportSize({width:844,height:390});
  await page.getByLabel('Pseudo fictif').fill('Nico <b>');
  await tap('Demander pour la paie');await noOverflow();await shot('paysage');
  await page.evaluate(()=>{current.next();current.tick(1);});
  assert.equal(await result(),undefined);
  await tap('Signer');await page.evaluate(()=>current.tick(.36));await shot('paraphe');
  assert.ok(await page.locator('.hs-autograph').evaluate(el=>{
    const mark=el.getBoundingClientRect(),desk=el.closest('.hs-desk').getBoundingClientRect();
    return mark.top>=desk.top&&mark.bottom<=desk.bottom;
  }));
  await page.evaluate(()=>{current.tick(.55);current.tick(1);current.close();});
  assert.equal(await page.evaluate(()=>results.length),1);
  assert.deepEqual(await result(),{id:'bernard',action:'sign',answer:'pressure',name:'Nico <b>'});
  await load();await open('copy',{contract:{day:2,rate:4250,name:'Nico <b>'}});
  const signed=await page.locator('.hs-sheet').textContent();
  assert.match(signed,/42,5\s€/);assert.match(signed,/Signé · J2/);assert.match(signed,/Nico <b>/);
  assert.equal(await button('Signer').count(),0);
  await tap('Retourner');assert.equal(await page.locator('table').textContent(),times);
  await tap('Ranger');
  for(const wine of [false,true]){
    await open('invitation',{wine});
    const poses=await page.evaluate(()=>{
      const lines=[];
      while(document.querySelector('.hs-bubble')){
        if(lines.length>6)throw Error('Invitation interminable');
        lines.push([current.pose('bernard').prop,current.pose('sylvie').prop]);
        current.tick(12);
      }
      return lines;
    });
    assert.equal(poses.some(([p])=>p==='bottle'),wine);
    assert.equal(poses.at(-1)[1],wine?'drink':'card');
    assert.equal((await result()).action,'finish');
  }
  await open('invitation');await tap('Passer');await close();
  assert.equal(await page.evaluate(()=>results.length),4);
  assert.deepEqual(errors,[]);
  console.log('Recrutement, entretien différé, contrat signé, copie et invitation vérifiés.');
}
