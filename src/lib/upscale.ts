import {config} from './generation';
import type {ExportWidth} from './renderer';
export type UpscaleMethod='conventional'|'neural';
export interface UpscaleConfig {neuralAvailable:boolean;busy:boolean;model:string}
export interface UpscaleJob {id:string;status:'running'|'succeeded'|'failed'|'cancelled';width:number;height:number;actualMethod:'source'|UpscaleMethod;sourceWidth:number;sourceHeight:number;cacheHit:boolean;elapsedMs:number;error?:string}
const root='/api/generation/upscale';
async function request(url:string,token:string,options:RequestInit={}){
 const response=await fetch(url,{...options,cache:'no-store',headers:{'Content-Type':'application/json','X-Studio-Token':token}});
 if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.error??'O upscale local está indisponível.');}
 return response;
}
export async function upscaleConfig():Promise<UpscaleConfig>{const c=await config();return (await request(root,c.token)).json();}
function dataUrl(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result as string);reader.onerror=()=>reject(new Error('Não foi possível ler a imagem.'));reader.readAsDataURL(blob);});}
function pause(signal:AbortSignal){return new Promise<void>((resolve,reject)=>{
 signal.throwIfAborted();const abort=()=>{clearTimeout(timer);reject(signal.reason);};
 const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},500);signal.addEventListener('abort',abort,{once:true});
});}
export async function prepareUpscale(background:string,width:ExportWidth,method:UpscaleMethod,signal:AbortSignal):Promise<{background:string;job:UpscaleJob}>{
 const id=crypto.randomUUID();let completed=false;
 const c=await config();
 try{
 signal.throwIfAborted();
 let image=background;
 if(!background.startsWith('data:')){
  const url=new URL(background,location.href);
  if(url.origin!==location.origin)throw new Error('Use uma imagem deste projeto.');
  const response=await fetch(url,{signal});if(!response.ok)throw new Error('Não foi possível abrir a imagem original.');
  image=await dataUrl(await response.blob());
 }
 signal.throwIfAborted();
  // Let creation finish even when closing, then cancel the known job id.
  let job:UpscaleJob=await (await request(root,c.token,{method:'POST',body:JSON.stringify({requestId:id,confirmed:true,image,width,method})})).json();
  signal.throwIfAborted();
  while(job.status==='running'){await pause(signal);job=await (await request(root+'/'+id,c.token,{signal})).json();}
  if(job.status!=='succeeded')throw new Error(job.error??'Upscale cancelado.');
  const result=await request(root+'/'+id+'/image',c.token,{signal});const output=await dataUrl(await result.blob());signal.throwIfAborted();completed=true;
  return {background:output,job};
 }finally{if(!completed)await request(root+'/'+id,c.token,{method:'DELETE'}).catch(()=>{});}
}
