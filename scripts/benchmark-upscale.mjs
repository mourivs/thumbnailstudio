// Local, offline benchmark; never calls a generation provider.
import {createUpscaler} from '../server/upscale.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.join(root,'.local','upscale-validation');await mkdir(directory,{recursive:true});
const s=await createUpscaler({directory,toolDirectory:path.join(root,'.tools','upscale')});
const bytes=await readFile(path.join(root,'public','assets','burger-demo.png'));
const results=[];
try{
 for(const method of ['conventional','neural']){
  const input={requestId:randomUUID(),confirmed:true,width:3840,method,image:'data:image/png;base64,'+bytes.toString('base64')};
  let job=await s.start(input);
  while(job.status==='running'){await new Promise(r=>setTimeout(r,500));job=s.get(job.id);}
  if(job.status!=='succeeded')throw new Error(job.error);
  const image=s.image(job.id);await writeFile(path.join(directory,method+'.png'),image);const metadata=await sharp(image).metadata();
  results.push({...job,bytes:image.length,outputWidth:metadata.width,outputHeight:metadata.height});console.log(JSON.stringify(results.at(-1)));
  if(method==='neural'){const reused=await s.start({...input,requestId:randomUUID()});if(!reused.cacheHit)throw new Error('Cache miss');results.push({cacheHit:reused.cacheHit,elapsedMs:reused.elapsedMs});}
 }
 await writeFile(path.join(directory,'results.json'),JSON.stringify({source:'public/assets/burger-demo.png',date:new Date().toISOString(),results},null,2));
}finally{s.close();}
