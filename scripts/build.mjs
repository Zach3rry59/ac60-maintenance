import {cp,mkdtemp,rename,rm} from 'node:fs/promises';
const staging=await mkdtemp('./dist-tmp-');
try {
  await cp('public',staging,{recursive:true});
  await rm('dist',{recursive:true,force:true});
  await rename(staging,'dist');
} finally { await rm(staging,{recursive:true,force:true}); }
