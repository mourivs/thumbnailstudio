import {mkdir,readFile,writeFile,rename,unlink,access} from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import sharp from 'sharp';
import {ApiError} from './providers.mjs';
import {referenceStudies} from './reference-studies.mjs';
import {describeItem} from './channel-catalog.mjs';
export const MAX_ITEMS=2000,MAX_BYTES=400*1024*1024;
const exec=promisify(execFile),video=/^[\w-]{11}$/,channel=/^UC[\w-]{22}$/;
export function parseSource(value){
 if(typeof value!=='string'||value.length>500)throw new ApiError(400,'Link inválido.');
 let u;try{u=new URL(value.startsWith('@')?'https://www.youtube.com/'+value:value)}catch{throw new ApiError(400,'Cole um link do YouTube ou @canal.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))throw new ApiError(400,'Somente links HTTPS do YouTube são aceitos.');
 try{decodeURIComponent(u.pathname)}catch{throw new ApiError(400,'Link inválido.');}
 const parts=u.pathname.split('/').filter(Boolean);
 const id=u.hostname==='youtu.be'?parts[0]:u.pathname==='/watch'?u.searchParams.get('v'):['shorts','live'].includes(parts[0])?parts[1]:null;
 if(id&&video.test(id))return {type:'video',id,url:'https://www.youtube.com/watch?v='+id};
 const list=u.searchParams.get('list');if(u.pathname==='/playlist'&&list&&/^[\w-]{10,100}$/.test(list))return {type:'playlist',id:list,url:'https://www.youtube.com/playlist?list='+list};
 if(parts[0]==='channel'&&channel.test(parts[1]??''))return {type:'channel',id:parts[1],url:'https://www.youtube.com/channel/'+parts[1]+'/videos'};
 if(parts[0]?.startsWith('@')&&/^@[\p{L}\p{M}\p{N}_.-]{1,100}$/u.test(decodeURIComponent(parts[0])))return {type:'handle',id:decodeURIComponent(parts[0]),url:'https://www.youtube.com/'+parts[0]+'/videos'};
 throw new ApiError(400,'Use link de vídeo, playlist, /channel/ID ou @canal.');
}
async function bounded(response,max){
 if(!response.ok){await response.body?.cancel();throw new ApiError(502,'A origem recusou a consulta (HTTP '+response.status+'). Confira chave, cota ou disponibilidade.');}
 const chunks=[];let size=0;for await(const c of response.body){size+=c.length;if(size>max)throw new ApiError(502,'Resposta acima do limite.');chunks.push(c);}return Buffer.concat(chunks);
}
export async function youtubeItems(source,limit,key,fetcher=fetch){
 if(!key)throw new ApiError(400,'Configure YOUTUBE_API_KEY com YouTube Data API v3 habilitada no servidor.');
 async function api(resource,params){const url=new URL('https://www.googleapis.com/youtube/v3/'+resource);for(const [k,v]of Object.entries(params))url.searchParams.set(k,v);return JSON.parse((await bounded(await fetcher(url,{headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(20000),redirect:'error'}),2000000)).toString());}
 if(source.type==='video'){const data=await api('videos',{part:'snippet',id:source.id});return(data.items??[]).map(v=>({id:v.id,title:v.snippet.title,channel:v.snippet.channelTitle}));}
 let playlist=source.id;if(source.type!=='playlist'){const data=await api('channels',{part:'contentDetails',[source.type==='handle'?'forHandle':'id']:source.id});playlist=data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;if(!playlist)throw new ApiError(404,'Canal não encontrado.');}
 const result=[],seen=new Set();let pageToken='',pages=0;do{if(seen.has(pageToken)||++pages>100)throw new ApiError(502,'Paginação inválida na origem.');seen.add(pageToken);const data=await api('playlistItems',{part:'snippet,contentDetails',playlistId:playlist,maxResults:String(Math.min(50,limit-result.length)),...(pageToken?{pageToken}:{})});for(const v of data.items??[])result.push({id:v.contentDetails?.videoId,title:v.snippet?.title,channel:v.snippet?.videoOwnerChannelTitle??v.snippet?.channelTitle});pageToken=data.nextPageToken;}while(pageToken&&result.length<limit);return result.slice(0,limit);
}
export async function createLibrary({directory,env=process.env,fetcher=fetch,runner=exec}={}){
 const folder=path.join(directory,'references');await mkdir(folder,{recursive:true});const index=path.join(folder,'index.json');let items=[];
 try{items=JSON.parse(await readFile(index,'utf8'));if(!Array.isArray(items))throw new Error();}catch(e){if(e.code!=='ENOENT')throw new Error('Biblioteca ilegível.');}
 let job={status:'idle',added:0,duplicates:0,failed:0},lastStart=0;
 const pythonPath=path.resolve(directory,'../.tools/python');
 const installed=await access(path.join(pythonPath,'yt_dlp/__main__.py')).then(()=>true,()=>false);
 let mutations=Promise.resolve(),pendingMutations=0;
 const locked=fn=>{pendingMutations++;const task=mutations.then(fn).finally(()=>{pendingMutations--;});mutations=task.catch(()=>{});return task;};
 const save=async()=>{await writeFile(index+'.tmp',JSON.stringify(items,null,2));await rename(index+'.tmp',index);};
 async function thumbnail(id){for(const size of ['maxresdefault','hqdefault']){const response=await fetcher('https://i.ytimg.com/vi/'+id+'/'+size+'.jpg',{signal:AbortSignal.timeout(10000),redirect:'error'});if(response.status===404){await response.body?.cancel();continue;}const bytes=await bounded(response,4000000);const image=sharp(bytes,{limitInputPixels:20000000});const meta=await image.metadata();if(meta.width<200)continue;return image.resize(960,540,{fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer();}throw new Error('Imagem indisponível');}
 async function collect(sources,limit,provider,opts={}){
  try{let remaining=limit;for(const source of sources){if(opts.perChannel)remaining=opts.perChannel;if(remaining<=0)break;let rows;
   if(provider==='youtube')rows=await youtubeItems(source,remaining,env.YOUTUBE_API_KEY,fetcher);
   else {let output;try{output=await runner(env.YTDLP_PYTHON??'python',['-m','yt_dlp','--ignore-config','--flat-playlist','--skip-download','--dump-single-json','--playlist-end',String(opts.popular?50:remaining),'--socket-timeout','15','--retries','0','--extractor-retries','0','--no-warnings','--',source.url],{env:{...Object.fromEntries(['PATH','Path','SystemRoot','TEMP','TMP','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','HTTPS_PROXY','HTTP_PROXY','NO_PROXY'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]])),PYTHONPATH:pythonPath,PYTHONIOENCODING:'utf-8'},windowsHide:true,timeout:90000,maxBuffer:5000000});}catch(e){const blocked=/HTTP Error 429|Too Many Requests|Sign in to confirm/i.test(String(e.stderr??e.message??''));if(blocked){job.blocked=true;throw new ApiError(429,'O YouTube limitou o acesso. Aguarde antes de importar de novo.');}if(opts.perChannel){job.failed++;job.failedSources=[...(job.failedSources??[]),source.id];continue;}throw new ApiError(502,'yt-dlp não conseguiu consultar a origem. O YouTube pode limitar o acesso; tente a API oficial.');}const data=JSON.parse(output.stdout);rows=(data.entries??[data]).map(v=>({id:v.id,title:v.title,channel:v.channel??v.uploader??data.channel??data.uploader??'',views:Number.isFinite(v.view_count)?v.view_count:undefined}));if(opts.popular)rows.sort((a,b)=>(b.views??-1)-(a.views??-1));}
   for(const row of rows.slice(0,remaining)){remaining--;if(!video.test(row.id??'')){job.failed++;continue;}{const known=items.find(i=>i.id===row.id);if(known){job.duplicates++;let changed=false;if(!Number.isFinite(known.views)&&Number.isFinite(row.views)){known.views=row.views;changed=true;}if(!known.handle&&source.type==='handle'){known.handle=source.id;changed=true;}if(changed)await save().catch(()=>{});continue;}}if(items.length>=MAX_ITEMS||items.reduce((n,i)=>n+(i.bytes??0),0)>=MAX_BYTES)throw new ApiError(400,'Biblioteca atingiu o limite local de '+MAX_ITEMS+' imagens ou '+MAX_BYTES/1024/1024+' MB.');
    try{const image=await thumbnail(row.id);if(items.reduce((n,i)=>n+(i.bytes??0),0)+image.length>MAX_BYTES)throw new Error('Limite de armazenamento');const item={id:row.id,title:String(row.title??row.id).slice(0,250),channel:String(row.channel??'').slice(0,150),url:'https://www.youtube.com/watch?v='+row.id,provider,importedAt:new Date().toISOString(),bytes:image.length,...(source.type==='handle'?{handle:source.id}:{}),...(Number.isFinite(row.views)?{views:row.views}:{})};await writeFile(path.join(folder,row.id+'.webp'),image);items.push(item);try{await save();}catch(e){items.pop();throw e;}job.added++;}catch{job.failed++;job.failedVideos=[...(job.failedVideos??[]),row.id];}
   }
  }job.status='done';}catch(e){job.status='failed';job.error=e instanceof ApiError?e.message:'Falha ao importar. Os itens já salvos foram preservados.';}
 }
 return {
  state:()=>({items:items.map(item=>({...item,...describeItem(item),...(referenceStudies[item.id]?{study:referenceStudies[item.id]}:{})})),job,youtubeConfigured:Boolean(env.YOUTUBE_API_KEY),ytdlpInstalled:installed,maxItems:MAX_ITEMS,maxBytes:MAX_BYTES}),
  start(body){if(job.status==='running'||pendingMutations)throw new ApiError(409,'Uma alteração da biblioteca já está em andamento.');if(Date.now()-lastStart<10000)throw new ApiError(429,'Aguarde alguns segundos antes de importar novamente.');if(!['youtube','ytdlp'].includes(body.provider)||!(body.perChannel===undefined?Number.isInteger(body.limit)&&body.limit>=1&&body.limit<=50:Number.isInteger(body.perChannel)&&body.perChannel>=1&&body.perChannel<=5)||!Array.isArray(body.urls)||!body.urls.length||body.urls.length>10)throw new ApiError(400,'Use até 10 links e limite entre 1 e 50 imagens no total.');const sources=body.urls.map(parseSource);if(body.provider==='youtube'&&!env.YOUTUBE_API_KEY)throw new ApiError(400,'Configure YOUTUBE_API_KEY no servidor.');if(body.provider==='ytdlp'&&!installed)throw new ApiError(400,'Instale yt-dlp na pasta .tools/python.');lastStart=Date.now();job={status:'running',added:0,duplicates:0,failed:0};void collect(sources,body.limit,body.provider,{perChannel:body.perChannel,popular:body.popular===true&&body.provider==='ytdlp'});return job;},
  async image(id){if(!video.test(id)||!items.some(i=>i.id===id))throw new ApiError(404,'Referência não encontrada.');return readFile(path.join(folder,id+'.webp'));},
  remove(id){return locked(async()=>{if(job.status==='running')throw new ApiError(409,'Aguarde a importação concluir.');if(!video.test(id))throw new ApiError(400,'ID inválido.');const previous=items;items=items.filter(i=>i.id!==id);try{await save();}catch(e){items=previous;throw e;}await unlink(path.join(folder,id+'.webp')).catch(e=>{if(e.code!=='ENOENT')throw e;});});}
 };
}
