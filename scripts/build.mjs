import {basename} from 'node:path';
import {cp,mkdtemp,rename,rm,writeFile} from 'node:fs/promises';
const staging=await mkdtemp('./dist-tmp-');
try {
  // Keep historical recordings at their pinned archive until their document rights are established.
  const archive=new Set(['parcours-q2.webm','parcours-km3.webm']);
  await cp('public',staging,{recursive:true,filter:path=>!archive.has(basename(path))});
  await cp('node_modules/pdfjs-dist/build/pdf.min.mjs',staging+'/vendor/pdf.mjs');
  await cp('node_modules/pdfjs-dist/build/pdf.worker.min.mjs',staging+'/vendor/pdf.worker.min.mjs');
  await cp('node_modules/pdfjs-dist/standard_fonts',staging+'/vendor/standard_fonts',{recursive:true});
  await cp('node_modules/pdfjs-dist/LICENSE',staging+'/vendor/LICENSE');
  if (/^[0-9a-f]{40}$/.test(process.env.GITHUB_SHA||'')) {
    await writeFile(staging+'/revision.json',JSON.stringify({commit:process.env.GITHUB_SHA})+'\n');
  }
  await rm('dist',{recursive:true,force:true});
  await rename(staging,'dist');
} finally { await rm(staging,{recursive:true,force:true}); }
