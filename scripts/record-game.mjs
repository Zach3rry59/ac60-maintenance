// Enregistrement du seul onglet de test, son du jeu et interface compris.
// Chromium : --autoplay-policy=no-user-gesture-required, sans recordVideo.
// Appeler recordGame après goto, avant le clic Jouer ou Reprendre. Appeler la
// fonction d'arrêt retournée avant de fermer l'onglet. Les reprises restent filmées.
import {spawnSync} from 'node:child_process';
import {dirname,join} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

function listen(){
  const raw=AudioNode.prototype.connect;
  const taps=new Map();
  window.recordedOutputs=new Set();
  AudioNode.prototype.connect=function(destination,...args){
    const connected=raw.call(this,destination,...args);
    if(destination===this.context.destination){
      if(!taps.has(this.context)){
        const tap=this.context.createMediaStreamDestination();
        window.recordedOutputs.add(tap.stream);
        taps.set(this.context,tap);
      }
      raw.call(this,taps.get(this.context));
    }
    return connected;
  };
}

// Cette fenêtre vide partage l'origine du jeu et survit aux rechargements.
// Chaque contexte audio du jeu est raccordé au même mixage, une seule fois.
async function mixer(){
  const audio=new AudioContext({sampleRate:48000});
  await audio.resume();
  const output=audio.createMediaStreamDestination();
  const silence=audio.createConstantSource();
  silence.offset.value=0;
  silence.connect(output);
  silence.start();
  const tracks=new Map();
  const check=setInterval(()=>{
    const current=window.opener?.recordedOutputs;
    for(const [stream,input] of tracks){
      if(!current?.has(stream)){ input.disconnect(); tracks.delete(stream); }
    }
    for(const stream of current||[]){
      if(!tracks.has(stream)){
        const source=audio.createMediaStreamSource(stream);
        source.connect(output);
        tracks.set(stream,source);
      }
    }
  },50);
  const rec=new MediaRecorder(output.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000});
  const chunks=[];
  rec.ondataavailable=event=>chunks.push(event.data);
  rec.start(500);
  window.finishAudio=async()=>{
    clearInterval(check);
    await new Promise(resolve=>{rec.onstop=resolve;rec.stop();});
    await audio.close();
    const url=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reject;
      reader.readAsDataURL(new Blob(chunks,{type:'audio/webm'}));
    });
    return url.split(',')[1];
  };
  return Date.now();
}

function ffmpegPath(){
  if(process.env.FFMPEG_PATH)return process.env.FFMPEG_PATH;
  const require=createRequire(import.meta.url);
  const pkg=dirname(require.resolve('playwright-core/package.json'));
  const {revision}=require(join(pkg,'browsers.json')).browsers.find(b=>b.name==='ffmpeg');
  const folder=process.env.PLAYWRIGHT_BROWSERS_PATH;
  if(!folder)return 'ffmpeg';
  const suffix={win32:'win64.exe',linux:'linux',darwin:'mac'}[process.platform];
  return join(folder==='0'?join(pkg,'.local-browsers'):folder,'ffmpeg-'+revision,'ffmpeg-'+suffix);
}

export async function recordGame(page,filename){
  if(!filename.endsWith('.webm')||page.url()==='about:blank')throw Error('Charger le jeu et choisir un fichier .webm');
  await mkdir(dirname(filename),{recursive:true});
  const stem=filename.slice(0,-5),video=stem+'-silence.webm',audio=stem+'-audio.webm';
  await page.addInitScript(listen);
  await page.evaluate(listen);
  const next=page.waitForEvent('popup');
  await page.evaluate(()=>{window.open('about:blank');});
  const mix=await next;
  await page.bringToFront();
  // Playwright prolonge la dernière image fixe. C'est l'horodatage initial
  // du navigateur qui aligne le son, indépendamment de cette prolongation.
  let first;
  await page.screencast.start({path:video,size:page.viewportSize()||undefined,
    onFrame:frame=>{first??=frame.timestamp;}});
  const start=await mix.evaluate(mixer);
  return async()=>{
    const [data]=await Promise.all([mix.evaluate(()=>window.finishAudio()),page.screencast.stop()]);
    await mix.close();
    await writeFile(audio,Buffer.from(data,'base64'));
    const ff=ffmpegPath();
    const info=spawnSync(ff,['-hide_banner','-i',video],{encoding:'utf8'});
    if(info.error)throw info.error;
    const duration=info.stderr.match(/Duration: ([0-9:.]+)/)?.[1]?.split(':').reduce((n,t)=>n*60+Number(t),0);
    if(!duration)throw Error('Durée vidéo introuvable. '+info.stderr);
    if(!first)throw Error('Aucune image reçue.');
    const offset=(start-first)/1000;
    const args=['-nostdin','-hide_banner','-y','-i',video,'-itsoffset',String(offset),'-i',audio,
      '-map','0:v','-map','1:a','-c','copy',filename];
    const result=spawnSync(ff,args,{encoding:'utf8'});
    if(result.status!==0)throw Error('Assemblage des pistes impossible. '+result.stderr);
    console.log(filename,'durée',duration.toFixed(2),'s, décalage audio',offset.toFixed(3),'s');
    return {duration,offset,video,audio};
  };
}
