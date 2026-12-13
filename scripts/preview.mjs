// Portable local preview. Only the files produced by build.mjs are bundled.
// No saved games, diagnostic shortcuts, original PDFs or private assets.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {posix} from 'node:path';
const read=file=>readFileSync('dist/'+file,'utf8');
const dest='artifacts/preview/';
mkdirSync(dest,{recursive:true});
const revision=JSON.parse(read('revision.json')).commit;
const files=readdirSync('dist/modules'),js={},css={};
function style(n){
  return read('modules/'+n).replace(/@import\s+(?:url\()?["']\.\/([^"']+\.css)["']\)?;/g,(_,name)=>style(name));
}
for(const name of files.filter(x=>x.endsWith('.css')))css[name]=style(name);
for(const rel of ['start.js',...files.filter(x=>x.endsWith('.js')).map(x=>'modules/'+x)]){
  let s=read(rel).replace(/((?:from\s*|import\s*\(\s*|import\s*)['"])(\.[^'"]+\.js)(['"])/g,(_,a,spec,z)=>{
    const target=posix.normalize(posix.join(posix.dirname(rel),spec));
    if(!existsSync('dist/'+target))throw Error(rel+' '+spec);
    return a+'hs-app/'+target+z;
  });
  s=s.replace(/new URL\(([^,\n]+),\s*import\.meta\.url\)/g,(_,n)=>'window.hsLocalAsset('+n+')');
  if(s.includes('import.meta.url'))throw Error(rel);
  // A file: document cannot write its query string through the history API.
  if(rel==='start.js')s=s.replace("if(id)history.replaceState","if(id&&location.protocol!=='file:')history.replaceState");
  if(rel.endsWith('hs-register.js'))s=s.replace("new URL(location.href).searchParams.get('poste')", "new URLSearchParams(location.search||location.hash.slice(1)).get('poste')")
    .replace(/history\.replaceState\(/g,"location.protocol!=='blob:'&&location.protocol!=='file:'&&history.replaceState(");
  js['hs-app/'+rel]=s;
}
const encode=s=>Buffer.from(s).toString('base64');
const guide=read('ajouter-une-variante.md');
const registry=read('registre-postes.html').replace(/<link[^>]+hs-register\.css[^>]*>/,'<style>'+css['hs-register.css']+'</style>')
 .replace(/href="\.\/"/g,'href="./Hors-Service-R18.html"')
 .replace('<a href="./registre-ac60.html">Entraînements</a>','')
 .replace('href="./ajouter-une-variante.md"','download="Ajouter-une-variante.md" href="data:text/plain;charset=utf-8;base64,'+encode(guide)+'"')
 .replace(/<script type="module" src=".\/modules\/hs-register.js"><\/script>/,'<!--registry-->');
function launch(files,entry){
  const url=(txt,type)=>URL.createObjectURL(new Blob([txt],{type})),styles={},imports={};
  for(const [name,data] of Object.entries(files.css))styles[name]=url(data,'text/css');
  for(const [name,data] of Object.entries(files.js))imports[name]=url(data,'text/javascript;charset=utf-8');
  for(const [name,data] of Object.entries(files.vendor||{}))styles[name]=url(data,'text/javascript;charset=utf-8');
  if(files.register){
    styles['registre-ac60.html']=url(files.legacy,'text/html;charset=utf-8');
    styles['registre-postes.html']=url(files.register.replaceAll('./Hors-Service-R18.html',location.href.split('#')[0]),'text/html;charset=utf-8');
  }
  window.hsLocalAsset=s=>{
    const [file,q]=s.split('/').pop().split('?');
    if(styles[file])return new URL(styles[file]+(q?'#'+q:''));
    return new URL(s,new URL('./modules/',location.href));
  };
  const map=document.createElement('script');map.type='importmap';map.textContent=JSON.stringify({imports});document.head.append(map);
  const mod=document.createElement('script');mod.type='module';mod.textContent='import '+JSON.stringify(entry);document.body.append(mod);
}
function loader(entry,payload){
  const code='('+launch.toString()+')(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob("'+encode(JSON.stringify(payload))+'"),v=>v.charCodeAt(0)))),"'+entry+'")';
  return '<script>'+code.replaceAll('</script>','<\\/script>')+'<\/script>';
}
// File URLs may use distinct opaque origins. Each navigation creates its own
// module URLs, including a register opened with noopener from the game.
const graph={};
function include(id){
  if(graph[id])return;
  if(!js[id])throw Error(id);
  graph[id]=js[id];
  for(const [,dep] of js[id].matchAll(/['"](hs-app[/][^'"]+?[.]js)['"]/g))include(dep);
}
include('hs-app/modules/hs-register.js');
const standalone=registry.replace('<!--registry-->',()=>loader('hs-app/modules/hs-register.js',{js:graph,css:{}}));
// PDF.js is distributed with its Apache license. The original folios stay
// on their existing host. Offline players still have the field diagrams.
const vendor=Object.fromEntries(['pdf.mjs','pdf.worker.min.mjs'].map(n=>[n,read('vendor/'+n)]));
const template=read('index.html').replace('<link rel="stylesheet" href="./modules/hs-district.css">',()=>'<style>'+css['hs-district.css']+'</style>')
.replace('href="./icon.svg"','href="data:image/svg+xml;base64,'+encode(read('icon.svg'))+'"')
.replace('<script type="module" src="./start.js"></script>',()=>loader('hs-app/start.js',{js,css,vendor,vendorLicense:read('vendor/LICENSE'),register:standalone,legacy:read('registre-ac60.html')}))
.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="revision" content="'+revision+'">');
writeFileSync(dest+'Hors-Service-R18.html',template);
writeFileSync(dest+'Registre-R18.html',standalone);
console.log('Prévisualisation '+revision);
