import http from 'node:http';
import {accounting,estimateUsd} from './accounting.mjs';
import {createLibrary} from './library.mjs';
import {searchChannels} from './channel-catalog.mjs';
import {createChannelAvatars} from './channel-avatar.mjs';
import {createUpscaler} from './upscale.mjs';
import {createCredits} from './credits.mjs';
import {createRequestLimiter} from './rate-limit.mjs';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {models as baseModels,ApiError,validateBrief,normalizeImage,callProvider,describeMask} from './providers.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const origins=new Set(['http://127.0.0.1:5174','http://localhost:5174','http://127.0.0.1:4174','http://localhost:4174']);
const numberSetting=(value,fallback)=>{const n=Number(value??fallback);if(!Number.isFinite(n)||n<0)throw new Error('Configuração de limite inválida.');return n;};

export async function createApp({env=process.env,directory=path.join(ROOT,'.local'),provider=callProvider,timeoutMs=280000,creditsFetch=globalThis.fetch,avatarFetch=globalThis.fetch,rateLimitNow}={}){
 const limiter=createRequestLimiter({env,now:rateLimitNow});
 const models=baseModels.map(m=>env.GENERATION_IMAGE_QUALITY==='low'&&m.provider==='openai'?{...m,reserveUsd:0.50}:m);
 if(env.GENERATION_ENABLED==='true'&&env.ACCOUNT_CREDITS_ENFORCED===undefined){
  const message='GENERATION_ENABLED=true sem ACCOUNT_CREDITS_ENFORCED definido: a geração paga não está ligada a nenhuma conta nem crédito.';
  if(env.NODE_ENV==='production')throw new Error(message+' Defina a variável (true ou false) antes de subir em produção.');
  console.warn('Aviso: '+message);
 }
 await mkdir(directory,{recursive:true});
 const library=await createLibrary({directory,env});
 const avatars=createChannelAvatars({fetcher:avatarFetch});
 const credits=createCredits({env,fetchImpl:creditsFetch});
 const upscaler=await createUpscaler({directory,toolDirectory:path.join(ROOT,'.tools','upscale')});
 const ledgerPath=path.join(directory,'ledger.json');
 let jobs={};
 try{jobs=JSON.parse(await readFile(ledgerPath,'utf8'));if(!jobs||Array.isArray(jobs)||typeof jobs!=='object')throw new Error('ledger');}
 catch(e){if(e.code!=='ENOENT')throw new Error('Registro de consumo ilegível. Geração bloqueada até revisão local.');}
 for(const [id,job] of Object.entries(jobs)){
  if(!idPattern.test(id)||id!==id.toLowerCase()||!job||typeof job!=='object'||job.id!==id||!['running','unknown','failed','succeeded'].includes(job.status)||!Number.isFinite(job.reservedUsd)||job.reservedUsd<0)throw new Error('Registro de consumo inválido. Geração bloqueada até revisão local.');
 }
 for(const job of Object.values(jobs))if(job.status==='running'){
  job.status='unknown';job.error='O servidor foi interrompido. O resultado e a cobrança precisam ser conferidos no fornecedor. Não houve reenvio automático.';
 }
 let serial=Promise.resolve(),busy=false,posts=[];
 const locked=fn=>{const task=serial.then(fn);serial=task.catch(()=>{});return task;};
 let writes=Promise.resolve();
 const persist=()=>{
  const snapshot=JSON.stringify(jobs,null,2);
  const task=writes.catch(()=>{}).then(async()=>{
   await writeFile(ledgerPath+'.tmp',snapshot,{mode:0o600});
   // Windows pode impedir a troca enquanto outra consulta mantém o arquivo aberto.
   // Repetir só a troca local é seguro; nenhum pedido ao fornecedor é repetido.
   for(let attempt=0;;attempt++){
    try{await rename(ledgerPath+'.tmp',ledgerPath);break}
    catch(e){if(!['EPERM','EACCES','EBUSY'].includes(e.code)||attempt>=4)throw e;
     await new Promise(resolve=>setTimeout(resolve,25*2**attempt));}
   }
  });
  writes=task;return task;
 };
 const refunds=new Map();
 const settleRefund=job=>{
  if(!job.refundPending||!job.creditOwner||job.status!=='failed')return;
  if(refunds.has(job.id))return refunds.get(job.id);
  const task=(async()=>{
   if(!await credits.refund(job.creditOwner,job.id))return;
   await locked(async()=>{
    delete job.refundPending;
    try{await persist()}catch(e){job.refundPending=true;throw e}
   });
  })().catch(e=>{console.error('Não foi possível registrar a reconciliação local do crédito.',e.code??'erro');}).finally(()=>refunds.delete(job.id));
  refunds.set(job.id,task);return task;
 };
 await persist();
 for(const job of Object.values(jobs))void settleRefund(job);
 const token=randomBytes(32).toString('hex');
 const budget=numberSetting(env.GENERATION_BUDGET_USD,0),maxRequests=Math.floor(numberSetting(env.GENERATION_MAX_REQUESTS,0));
 const costs=()=>accounting(jobs,budget);
 const used=()=>costs().committedUsd;
 const count=()=>Object.keys(jobs).length;
 const permitted=model=>Boolean(env[model.key])&&env.GENERATION_ENABLED==='true'&&budget-used()>=model.reserveUsd&&(env.GENERATION_BUDGET_ONLY==='true'||count()<maxRequests);
 const publicJob=j=>({id:j.id,status:j.status,model:j.model,provider:j.provider,startedAt:j.startedAt,elapsedMs:j.elapsedMs??Date.now()-Date.parse(j.startedAt),reservedUsd:j.reservedUsd,estimatedUsd:j.status==='succeeded'?estimateUsd(j.model,j.usage):null,confirmedUsd:j.confirmedUsd??null,error:j.error,usage:j.usage??null,hasResult:j.status==='succeeded'&&!j.deleted,recipeVersion:'thumbnail-v1'});
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
 function authorize(req){
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))throw new ApiError(403,'Acesso somente local.');
  const host=req.headers.host??'';
  if(!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw new ApiError(403,'Host não permitido.');
  if(req.headers.origin&&!origins.has(req.headers.origin))throw new ApiError(403,'Origem não permitida.');
  if(req.headers['sec-fetch-site']==='cross-site')throw new ApiError(403,'Acesso externo recusado.');
 }
 function requireToken(req){
  const provided=Buffer.from(String(req.headers['x-studio-token']??''));const expected=Buffer.from(token);
  if(provided.length!==expected.length||!timingSafeEqual(provided,expected))throw new ApiError(403,'Atualize a página para renovar a sessão local.');
 }
 async function bodyOf(req){
  if(!req.headers['content-type']?.startsWith('application/json'))throw new ApiError(415,'Envie JSON.');
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>24_000_000)throw new ApiError(413,'Os materiais excedem 24 MB neste pedido.');chunks.push(chunk);}
  try{const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!body||typeof body!=='object'||Array.isArray(body))throw Error();return body;}catch{throw new ApiError(400,'Envie um objeto JSON válido.');}
 }
 async function run(job,model,brief,images){
  let patch;
  try{
   const result=await provider(model,brief,images,{key:env[model.key],signal:AbortSignal.timeout(timeoutMs),quality:brief.quality??env.GENERATION_IMAGE_QUALITY??'high'});
   await writeFile(path.join(directory,job.id+'.png'),result.image,{mode:0o600});
   if(result.original)await writeFile(path.join(directory,job.id+'.original.png'),result.original,{mode:0o600});
   patch={status:'succeeded',usage:result.usage,elapsedMs:Date.now()-Date.parse(job.startedAt)};
  }catch(e){
   patch={status:e.name==='TimeoutError'||e.name==='AbortError'||!(e instanceof ApiError&&e.definitive)?'unknown':'failed',elapsedMs:Date.now()-Date.parse(job.startedAt),error:e instanceof ApiError?e.message:'Não foi possível concluir. O resultado e a cobrança podem estar pendentes no fornecedor. Não houve reenvio automático.'};
  }
  // Falha definitiva (nada entregue) devolve o crédito; timeout fica como 'unknown' e não estorna.
  if(job.creditOwner&&patch.status==='failed'&&!await credits.refund(job.creditOwner,job.id))patch.refundPending=true;
  await locked(async()=>{Object.assign(job,patch);await persist();busy=false;}).catch(()=>{busy=true;console.error('Falha no registro local. Novas gerações bloqueadas.');});
 }
 const server=http.createServer(async(req,res)=>{
  const admission=limiter.enter();
  if(!admission.allowed){
   res.setHeader('Retry-After',String(admission.retryAfter));
   res.setHeader('Connection','close');
   return json(res,429,{error:'Muitas requisições. Aguarde o intervalo indicado antes de tentar novamente.'});
  }
  res.once('finish',admission.release);res.once('close',admission.release);
  try{
   authorize(req);
   const url=new URL(req.url,'http://127.0.0.1');
   if(req.method==='GET'&&url.pathname==='/api/generation/config')return json(res,200,{
    token,accountCredits:credits.enforced,budgetUsd:budget,reservedUsd:used(),requestsUsed:count(),maxRequests:env.GENERATION_BUDGET_ONLY==='true'?null:maxRequests,busy,accounting:costs(),
    models:models.map(m=>({id:m.id,label:m.label,model:m.model,reserveUsd:m.reserveUsd,configured:Boolean(env[m.key]),available:permitted(m)})),
   });
   requireToken(req);
   if(url.pathname==='/api/generation/upscale'){
    if(req.method==='GET')return json(res,200,upscaler.config());
    if(req.method==='POST')return json(res,202,await upscaler.start(await bodyOf(req)));
   }
   const upscaleMatch=/^\/api\/generation\/upscale\/([0-9a-f-]{36})(\/image)?$/.exec(url.pathname);
   if(upscaleMatch){
    if(req.method==='DELETE'&&!upscaleMatch[2])return json(res,200,upscaler.cancel(upscaleMatch[1]));
    if(req.method==='GET'&&!upscaleMatch[2])return json(res,200,upscaler.get(upscaleMatch[1]));
    if(req.method==='GET'&&upscaleMatch[2]){const image=upscaler.image(upscaleMatch[1]);res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(image);}
   }
   if(req.method==='GET'&&url.pathname==='/api/generation/channels')return json(res,200,{channels:searchChannels(url.searchParams.get('q')??'',Number(url.searchParams.get('limit')??8))});
   const avatarMatch=/^\/api\/generation\/channels\/avatar\/@?([^/]{1,100})$/.exec(url.pathname);
   if(req.method==='GET'&&avatarMatch){
    let handle;try{handle=decodeURIComponent(avatarMatch[1])}catch{return json(res,400,{error:'@ inválido.'})}
    const avatar=await avatars.get(handle);
    if(avatar?.missing)return json(res,404,{missing:true,error:'Esse @ não existe no YouTube.'});
    if(!avatar)return json(res,404,{error:'Foto do canal indisponível.'});
    res.writeHead(200,{'Content-Type':avatar.type,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'});return res.end(avatar.bytes);
   }
   if(url.pathname==='/api/generation/library'){
    if(req.method==='GET')return json(res,200,library.state());
    if(req.method==='POST')return json(res,202,library.start(await bodyOf(req)));
   }
   const referenceMatch=/^\/api\/generation\/library\/([\w-]{11})$/.exec(url.pathname);
   if(referenceMatch){
    if(req.method==='GET'){const image=await library.image(referenceMatch[1]);res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(image);}
    if(req.method==='DELETE'){await library.remove(referenceMatch[1]);return json(res,200,{deleted:true});}
   }
   if(req.method==='POST'&&url.pathname==='/api/generation/jobs'){
    posts=posts.filter(t=>Date.now()-t<60000);if(posts.length>=12)throw new ApiError(429,'Aguarde um minuto antes de enviar outro pedido.');posts.push(Date.now());
    const body=await bodyOf(req);
    if(typeof body.requestId!=='string'||!idPattern.test(body.requestId)||body.confirmed!==true)throw new ApiError(400,'Confirme a geração de uma imagem.');
    body.requestId=body.requestId.toLowerCase();
    const brief=validateBrief(body);
    const account=credits.enforced?await credits.authenticate(req.headers.authorization):null;
    const hash=createHash('sha256').update(JSON.stringify(brief)).digest('hex');
    const job=await locked(async()=>{
     const existing=jobs[body.requestId];
     if(existing){if(credits.enforced&&!existing.creditOwner)throw new ApiError(404,'Pedido não encontrado.');if(existing.creditOwner){const owner=account??await credits.authenticate(req.headers.authorization);if(existing.creditOwner!==owner.userId)throw new ApiError(404,'Pedido não encontrado.');}if(existing.hash!==hash)throw new ApiError(409,'Este pedido já existe com outro conteúdo.');return existing;}
     const found=models.find(m=>m.id===brief.model);
     // Intensidade escolhida pelo pedido; 'low' no OpenAI usa a reserva menor, igual ao modo global.
     const model=found&&brief.quality&&found.provider==='openai'?{...found,reserveUsd:brief.quality==='low'?0.50:baseModels.find(m=>m.id===found.id).reserveUsd}:found;
     if(!permitted(model))throw new ApiError(403,'Geração indisponível. Configure credencial, autorização e limites no arquivo local do servidor.');
     if(busy)throw new ApiError(429,'Já existe uma geração em andamento. Aguarde concluir.');
     if(brief.edit?.mask)brief.edit.region=(await describeMask(brief.edit.mask)).region;
     const images=[];if(brief.edit)images.push(await normalizeImage(brief.edit.image,{maxBytes:16_000_000}));for(const a of brief.attachments)if(a.kind!=='script')images.push(await normalizeImage(a.src));
     if(brief.libraryReferenceId)images.push(await normalizeImage('data:image/webp;base64,'+(await library.image(brief.libraryReferenceId)).toString('base64')));
     // Crédito da conta só é gasto depois de todas as validações; falha ao registrar o pedido devolve o crédito.
     const tier=account?await credits.spend(account.userId,body.requestId):null;
     const j={id:body.requestId,hash,model:model.model,provider:model.provider,status:'running',reservedUsd:model.reserveUsd,startedAt:new Date().toISOString(),...(account?{creditOwner:account.userId,creditTier:tier}:{})};
     jobs[j.id]=j;busy=true;
     try{await persist();}catch(e){delete jobs[j.id];busy=false;if(account)await credits.refund(account.userId,body.requestId);throw e;}
     void run(j,model,brief,images);
     return j;
    });
    return json(res,202,publicJob(job));
   }
   const match=/^\/api\/generation\/jobs\/([^/]+)(\/image)?$/.exec(url.pathname);
   if(match&&idPattern.test(match[1])){
    const job=jobs[match[1].toLowerCase()];if(!job)throw new ApiError(404,'Pedido não encontrado.');
    if(credits.enforced&&!job.creditOwner)throw new ApiError(404,'Pedido não encontrado.');
    if(job.creditOwner){const account=await credits.authenticate(req.headers.authorization);if(account.userId!==job.creditOwner)throw new ApiError(404,'Pedido não encontrado.');}
    if(req.method==='GET'&&!match[2])void settleRefund(job);
    if(req.method==='GET'&&!match[2])return json(res,200,publicJob(job));
    if(req.method==='GET'&&match[2]){
     if(job.status!=='succeeded'||job.deleted)throw new ApiError(404,'Imagem indisponível.');
     const data=await readFile(path.join(directory,job.id+(url.searchParams.get('original')==='1'?'.original':'')+'.png')).catch(e=>{if(e.code==='ENOENT'&&url.searchParams.get('original')==='1')return readFile(path.join(directory,job.id+'.png'));throw e;});
     res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(data);
    }
    if(req.method==='DELETE'&&!match[2]){
     await locked(async()=>{if(job.status==='running')throw new ApiError(409,'Aguarde o fim da geração para excluir.');
      await unlink(path.join(directory,job.id+'.png')).catch(e=>{if(e.code!=='ENOENT')throw e;});job.deleted=true;await persist();});
     await unlink(path.join(directory,job.id+'.original.png')).catch(e=>{if(e.code!=='ENOENT')throw e;});
     return json(res,200,{deleted:true});
    }
   }
   throw new ApiError(404,'Rota não encontrada.');
  }catch(e){if(!res.headersSent)json(res,e instanceof ApiError?e.status:500,{error:e instanceof ApiError?e.message:'Falha local. Nenhuma nova tentativa foi enviada automaticamente.'});else res.end();}
 });
 server.requestTimeout=30000;server.headersTimeout=15000;
 server.maxConnections=64;server.maxRequestsPerSocket=100;
 server.on('close',()=>upscaler.close());
 return server;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{process.loadEnvFile(path.join(ROOT,'.env.local'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const directory=path.join(ROOT,'.local');await mkdir(directory,{recursive:true});
 const lock=path.join(directory,'server.lock');
 try{const pid=Number(await readFile(lock,'utf8'));try{process.kill(pid,0);throw new Error('Já existe um servidor de geração ativo.');}catch(e){if(e.code!=='ESRCH')throw e;}await unlink(lock);}catch(e){if(e.code!=='ENOENT')throw e;}
 await writeFile(lock,String(process.pid),{flag:'wx',mode:0o600});
 const server=await createApp();
 server.on('error',async()=>{await unlink(lock).catch(()=>{});process.exitCode=1;});
 server.listen(5175,'127.0.0.1',()=>console.log('Servidor local de geração pronto em 127.0.0.1:5175.'));
 for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(async()=>{await unlink(lock).catch(()=>{});process.exit(0);}));
}
