import {cp,mkdtemp,rename,rm} from 'node:fs/promises';
const staging=await mkdtemp('./dist-tmp-');
try {
  await cp('public',staging,{recursive:true});
  await cp('node_modules/pdfjs-dist/build/pdf.min.mjs',staging+'/vendor/pdf.mjs');
  await cp('node_modules/pdfjs-dist/build/pdf.worker.min.mjs',staging+'/vendor/pdf.worker.min.mjs');
  await cp('node_modules/pdfjs-dist/standard_fonts',staging+'/vendor/standard_fonts',{recursive:true});
  await cp('node_modules/pdfjs-dist/LICENSE',staging+'/vendor/LICENSE');
  await rm('dist',{recursive:true,force:true});
  await rename(staging,'dist');
} finally { await rm(staging,{recursive:true,force:true}); }
