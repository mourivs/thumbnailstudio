import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createApp} from './app.mjs';
import {createCredits} from './credits.mjs';
import {ApiError} from './providers.mjs';

const fixture=await sharp({create:{width:320,height:180,channels:3,background:'#5798ab'}}).png().toBuffer();
const brief={model:'openai-sunburst',description:'Um vídeo sobre viagem.',title:'Viagem',referenceId:'discovery',attachments:[]};
const USER='11111111-1111-4111-8111-111111111111',OTHER='22222222-2222-4222-8222-222222222222';

// Supabase falso: sessão "tok-ok" é a pessoa USER; créditos do dia em memória.
function fakeSupabase({credits=1}={}){
 const state={credits,spent:new Map(),refunded:new Set(),calls:[],refundDown:false};
 const fetchImpl=async(url,options={})=>{
  const u=String(url);state.calls.push(u);
  if(u.endsWith('/auth/v1/user')){
   if(options.headers.Authorization==='Bearer tok-other')return new Response(JSON.stringify({id:OTHER}));
   return options.headers.Authorization==='Bearer tok-ok'?new Response(JSON.stringify({id:USER})):new Response('{}',{status:401});
  }
  const body=JSON.parse(options.body??'{}');
  if(u.endsWith('/rpc/spend_credit')){
   if(state.spent.has(body.p_job))return new Response(JSON.stringify(state.spent.get(body.p_job)));
   if(state.credits<=0)return new Response(JSON.stringify({message:'no_credits'}),{status:400});
   state.credits--;state.spent.set(body.p_job,'advanced');return new Response(JSON.stringify('advanced'));
  }
  if(u.endsWith('/rpc/refund_credit')){
   if(state.refundDown)return new Response('{}',{status:503});
   if(state.refunded.has(body.p_job)||!state.spent.has(body.p_job))return new Response('false');
   state.refunded.add(body.p_job);state.credits++;return new Response('true');
  }
  return new Response('{}',{status:404});
 };
 return {state,fetchImpl};
}
async function start(t,{provider,supabase,env={}}){
 const directory=await mkdtemp(path.join(os.tmpdir(),'thumbnail-credits-'));
 const server=await createApp({directory,provider,creditsFetch:supabase.fetchImpl,env:{GENERATION_ENABLED:'true',GENERATION_BUDGET_ONLY:'true',GENERATION_MAX_REQUESTS:'0',GENERATION_BUDGET_USD:'50',OPENAI_API_KEY:'test',...env}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>{server.closeAllConnections();server.close(r)}));
 const base='http://127.0.0.1:'+server.address().port;
 const config=await(await fetch(base+'/api/generation/config')).json();
 const post=(data,auth)=>fetch(base+'/api/generation/jobs',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':config.token,...(auth?{Authorization:auth}:{})},body:JSON.stringify(data)});
 const wait=async(id,auth='Bearer tok-ok')=>{let job;do{await new Promise(r=>setTimeout(r,10));job=await(await fetch(base+'/api/generation/jobs/'+id,{headers:{'X-Studio-Token':config.token,Authorization:auth}})).json()}while(job.status==='running');return job};
 const get=(id,auth)=>fetch(base+'/api/generation/jobs/'+id,{headers:{'X-Studio-Token':config.token,...(auth?{Authorization:auth}:{})}});
 return {base,config,post,wait,get,directory};
}
const ok={env:{ACCOUNT_CREDITS_ENFORCED:'true',SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'service-secret'}};

test('créditos desligados: comportamento atual, sem chamar o Supabase',async(t)=>{
 const supabase=fakeSupabase();
 const app=await start(t,{supabase,provider:async()=>({image:fixture,original:fixture,usage:{}})});
 assert.equal(app.config.accountCredits,false);
 const id=randomUUID();
 assert.equal((await app.post({...brief,requestId:id,confirmed:true})).status,202);
 assert.equal((await app.wait(id)).status,'succeeded');
 assert.equal(supabase.state.calls.length,0);
});

test('créditos ligados sem chave de serviço: falha fechada e nenhum fornecedor chamado',async(t)=>{
 let calls=0;
 const app=await start(t,{supabase:fakeSupabase(),env:{ACCOUNT_CREDITS_ENFORCED:'true'},provider:async()=>{calls++;return {image:fixture,original:fixture,usage:{}}}});
 const r=await app.post({...brief,requestId:randomUUID(),confirmed:true},'Bearer tok-ok');
 assert.equal(r.status,503);assert.equal(calls,0);
});

test('créditos ligados: exige sessão válida, gasta 1 crédito por pedido e bloqueia quando acaba',async(t)=>{
 const supabase=fakeSupabase({credits:1});let calls=0;
 const app=await start(t,{...ok,supabase,provider:async()=>{calls++;return {image:fixture,original:fixture,usage:{}}}});
 assert.equal(app.config.accountCredits,true);
 assert.equal((await app.post({...brief,requestId:randomUUID(),confirmed:true})).status,401);
 assert.equal((await app.post({...brief,requestId:randomUUID(),confirmed:true},'Bearer tok-ruim')).status,401);
 assert.equal(calls,0);assert.equal(supabase.state.credits,1);

 const first=randomUUID();
 assert.equal((await app.post({...brief,requestId:first,confirmed:true},'Bearer tok-ok')).status,202);
 assert.equal((await app.wait(first)).status,'succeeded');
 assert.equal(supabase.state.credits,0);assert.equal(calls,1);

 const second=await app.post({...brief,requestId:randomUUID(),confirmed:true},'Bearer tok-ok');
 assert.equal(second.status,402);assert.match((await second.json()).error,/créditos de hoje acabaram/);
 assert.equal(calls,1);
});

test('falha definitiva do fornecedor devolve o crédito; repetir o mesmo pedido não gasta de novo',async(t)=>{
 const supabase=fakeSupabase({credits:1});
 const app=await start(t,{...ok,supabase,provider:async()=>{throw new ApiError(502,'Recusa definitiva simulada',{definitive:true})}});
 const id=randomUUID();
 assert.equal((await app.post({...brief,requestId:id,confirmed:true},'Bearer tok-ok')).status,202);
 assert.equal((await app.wait(id)).status,'failed');
 assert.equal(supabase.state.credits,1);assert.ok(supabase.state.refunded.has(id));
});

test('createCredits: token malformado é recusado antes de qualquer chamada',async()=>{
 let calls=0;
 const credits=createCredits({env:{ACCOUNT_CREDITS_ENFORCED:'true',SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'k'},fetchImpl:async()=>{calls++;return new Response('{}')}});
 await assert.rejects(()=>credits.authenticate('Basic abc'),/Entre na sua conta/);
 await assert.rejects(()=>credits.authenticate(undefined),/Entre na sua conta/);
 assert.equal(calls,0);
});

test('pedido de outra conta não é visível nem reaproveitável',async(t)=>{
 const supabase=fakeSupabase({credits:2});
 const app=await start(t,{...ok,supabase,provider:async()=>({image:fixture,original:fixture,usage:{}})});
 const id=randomUUID();
 assert.equal((await app.post({...brief,requestId:id,confirmed:true},'Bearer tok-ok')).status,202);
 assert.equal((await app.wait(id)).status,'succeeded');
 assert.equal((await app.get(id,'Bearer tok-other')).status,404);
 assert.equal((await app.get(id)).status,401);
 assert.equal((await app.post({...brief,requestId:id,confirmed:true},'Bearer tok-other')).status,404);
 assert.equal((await app.get(id,'Bearer tok-ok')).status,200);
});

test('estorno que falha fica pendente e é refeito ao consultar o pedido',async(t)=>{
 const supabase=fakeSupabase({credits:1});
 const app=await start(t,{...ok,supabase,provider:async()=>{throw new ApiError(502,'Recusa definitiva simulada',{definitive:true})}});
 supabase.state.refundDown=true;
 const id=randomUUID();
 assert.equal((await app.post({...brief,requestId:id,confirmed:true},'Bearer tok-ok')).status,202);
 assert.equal((await app.wait(id)).status,'failed');
 assert.equal(supabase.state.credits,0);
 supabase.state.refundDown=false;
 await app.get(id,'Bearer tok-ok');
 await new Promise(r=>setTimeout(r,50));
 assert.equal(supabase.state.credits,1);assert.ok(supabase.state.refunded.has(id));
});

test('consultas concorrentes reconciliam um estorno uma única vez e preservam outros pedidos',async t=>{
 const supabase=fakeSupabase({credits:2}),originalFetch=supabase.fetchImpl;
 let release,notify,refundCalls=0,providerCalls=0;
 const held=new Promise(resolve=>{release=resolve}),started=new Promise(resolve=>{notify=resolve});
 supabase.fetchImpl=async(url,options)=>{
  if(String(url).endsWith('/rpc/refund_credit')&&!supabase.state.refundDown){refundCalls++;notify();await held;}
  return originalFetch(url,options);
 };
 const app=await start(t,{...ok,supabase,provider:async()=>{
  if(++providerCalls===1)throw new ApiError(502,'Recusa definitiva simulada',{definitive:true});
  return {image:fixture};
 }});
 supabase.state.refundDown=true;
 const first=randomUUID(),second=randomUUID();
 await app.post({...brief,requestId:first,confirmed:true},'Bearer tok-ok');
 assert.equal((await app.wait(first)).status,'failed');
 supabase.state.refundDown=false;
 const queries=Array.from({length:8},()=>app.get(first,'Bearer tok-ok'));
 await started;
 assert.equal((await app.post({...brief,requestId:second,confirmed:true},'Bearer tok-ok')).status,202);
 assert.equal((await app.wait(second)).status,'succeeded');
 await Promise.all(queries);release();
 let ledger;
 for(let n=0;n<100;n++){
  ledger=JSON.parse(await readFile(path.join(app.directory,'ledger.json'),'utf8'));
  if(!ledger[first].refundPending)break;
  await new Promise(resolve=>setTimeout(resolve,10));
 }
 assert.equal(refundCalls,1);assert.equal(ledger[first].refundPending,undefined);
 assert.equal(ledger[first].status,'failed');assert.equal(ledger[second].status,'succeeded');
 assert.equal(supabase.state.credits,1);
});
