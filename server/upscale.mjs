import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {access,mkdir,mkdtemp,readFile,writeFile,unlink,rmdir} from 'node:fs/promises';
import path from 'node:path';
import {ApiError} from './providers.mjs';

const widths=[1280,1920,2560,3840];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MODEL='realesrgan-x4plus';
const TTL=15*60*1000,MAX_BYTES=64*1024*1024;

// No HTTP input is ever interpreted as a path, model name or executable argument.
export async function createUpscaler({directory,toolDirectory,runNeural}={}){
 const runtime=path.join(toolDirectory,'runtime');
 const executable=path.join(runtime,'realesrgan-ncnn-vulkan.exe');
 const modelDirectory=path.join(runtime,'models');
 let neuralAvailable=Boolean(runNeural);
 if(!runNeural&&process.platform==='win32')try{await Promise.all([access(executable),access(path.join(modelDirectory,MODEL+'.param')),access(path.join(modelDirectory,MODEL+'.bin'))]);neuralAvailable=true;}catch{}
 const jobs=new Map(),cache=new Map();let busy=false;
 const publicJob=j=>({id:j.id,status:j.status,width:j.width,height:j.width*9/16,method:j.method,actualMethod:j.actualMethod,sourceWidth:j.sourceWidth,sourceHeight:j.sourceHeight,cacheHit:j.cacheHit??false,elapsedMs:(j.finishedAt??Date.now())-j.startedAt,error:j.error});
 const prune=()=>{const now=Date.now();for(const [id,j]of jobs)if(j.status!=='running'&&now-j.startedAt>TTL)jobs.delete(id);for(const [key,c]of cache)if(now-c.at>TTL)cache.delete(key);let bytes=[...cache.values()].reduce((sum,c)=>sum+c.image.length,0);for(const [key,c]of cache){if(bytes<=MAX_BYTES)break;cache.delete(key);bytes-=c.image.length;}};
 const cleanup=setInterval(prune,60000);cleanup.unref();
 const getJob=id=>{prune();const job=typeof id==='string'&&jobs.get(id.toLowerCase());if(!job)throw new ApiError(404,'Upscale expirado ou servidor reiniciado. Prepare novamente; não há cobrança.');return job;};
 async function neural(input,signal){
  if(runNeural)return runNeural(input,signal);
  const root=path.join(directory,'upscale-temp');await mkdir(root,{recursive:true});
  const folder=await mkdtemp(path.join(root,'job-'));const src=path.join(folder,'input.png'),out=path.join(folder,'output.png');
  try{
   await writeFile(src,input,{mode:0o600});
   await new Promise((resolve,reject)=>{
    const child=spawn(executable,['-i',src,'-o',out,'-m',modelDirectory,'-n',MODEL,'-s','4','-t','128','-j','1:1:1','-f','png'],{shell:false,windowsHide:true,stdio:['ignore','ignore','pipe'],signal,timeout:240000});
    let failure;child.stderr.on('data',()=>{});child.on('error',error=>{failure=error;});child.on('close',code=>code===0&&!failure?resolve():reject(failure??new Error('neural')));
   });
   return await readFile(out);
  }finally{await Promise.all([src,out].map(file=>unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;})));await rmdir(folder);}
 }
 async function run(job,bytes){
  try{
   const source=sharp(bytes,{limitInputPixels:25_000_000,failOn:'warning'});
   const meta=await source.metadata();
   if(!['png','jpeg','webp'].includes(meta.format)||(meta.pages??1)>1)throw new Error('format');
   const normalized=await source.rotate().png().toBuffer();
   const size=await sharp(normalized).metadata();job.sourceWidth=size.width;job.sourceHeight=size.height;
   const factor=Math.min(job.width/size.width,(job.width*9/16)/size.height);
   let base=normalized;job.actualMethod=factor<=1?'source':job.method;
   if(factor>1&&job.method==='neural'){
    if(size.width*size.height>2_500_000)throw new ApiError(413,'A super-resolução local aceita fontes de até 2,5 megapixels. Use a ampliação convencional para esta imagem.');
    if(factor>4)throw new ApiError(400,'Esta fonte é pequena demais para o destino. Escolha uma resolução menor (até 4×) ou a ampliação convencional.');
    base=await neural(normalized,job.controller.signal);
   }
   if(job.controller.signal.aborted)return;
   const image=await sharp(base,{limitInputPixels:40_000_000}).resize(job.width,job.width*9/16,{fit:'inside',kernel:'lanczos3'}).png().toBuffer();
   if(job.controller.signal.aborted)return;
   cache.set(job.key,{image,at:Date.now(),actualMethod:job.actualMethod,sourceWidth:size.width,sourceHeight:size.height});prune();
   job.status='succeeded';
  }catch(e){if(job.status!=='cancelled'){job.status='failed';job.error=e instanceof ApiError?e.message:'Não foi possível ampliar a imagem. Confira o modelo e a GPU ou use a ampliação convencional. Nenhum crédito foi consumido.';}}
  finally{job.finishedAt=Date.now();busy=false;}
 }
 return {
  config:()=>({neuralAvailable,busy,model:MODEL,maxWidth:3840,credits:0}),
  async start(body){
   prune();
   if(!body||typeof body.requestId!=='string'||!uuid.test(body.requestId)||body.confirmed!==true||!widths.includes(body.width)||!['conventional','neural'].includes(body.method))throw new ApiError(400,'Confirme um método e uma resolução válida.');
   const requestId=body.requestId.toLowerCase();
   if(typeof body.image!=='string'||body.image.length>22_000_000)throw new ApiError(413,'Use uma imagem de até 16 MB.');
   const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(body.image);
   if(!match)throw new ApiError(400,'Envie uma imagem local PNG, JPG ou WebP. URLs externas não são aceitas.');
   const bytes=Buffer.from(match[2],'base64');if(bytes.length>16_000_000)throw new ApiError(413,'Use uma imagem de até 16 MB.');
   const key=createHash('sha256').update(bytes).update(JSON.stringify([body.width,body.method,MODEL,'v1'])).digest('hex');
   const existing=jobs.get(requestId);if(existing){if(existing.key!==key)throw new ApiError(409,'Pedido de upscale já existe com outro conteúdo.');return publicJob(existing);}
   if(body.method==='neural'&&!neuralAvailable)throw new ApiError(503,'Modelo local não instalado. Use a ampliação convencional.');
   if(busy)throw new ApiError(429,'Já existe um upscale em andamento. Aguarde ou cancele.');
   if(jobs.size>=64){const oldest=[...jobs.keys()][0];jobs.delete(oldest);}
   const job={id:requestId,key,width:body.width,method:body.method,status:'running',startedAt:Date.now(),controller:new AbortController()};
   jobs.set(job.id,job);const hit=cache.get(key);
   if(hit){Object.assign(job,{status:'succeeded',finishedAt:Date.now(),cacheHit:true,actualMethod:hit.actualMethod,sourceWidth:hit.sourceWidth,sourceHeight:hit.sourceHeight});hit.at=Date.now();}
   else{busy=true;void run(job,bytes);}
   return publicJob(job);
  },
  get:id=>publicJob(getJob(id)),
  image(id){const j=getJob(id),result=cache.get(j.key);if(j.status!=='succeeded'||!result)throw new ApiError(404,'Resultado indisponível ou expirado. Prepare novamente.');return result.image;},
  cancel(id){const j=getJob(id);if(j.status==='running'){j.status='cancelled';j.controller.abort();}return publicJob(j);},
  close(){clearInterval(cleanup);for(const j of jobs.values())j.controller.abort();cache.clear();jobs.clear();},
 };
}
