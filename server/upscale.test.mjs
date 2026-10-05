import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {createUpscaler} from './upscale.mjs';
import {createApp} from './app.mjs';
const fixture=await sharp({create:{width:960,height:540,channels:3,background:'#da775e'}}).png().toBuffer();
const body=(patch={})=>({requestId:randomUUID(),confirmed:true,width:1920,method:'conventional',image:'data:image/png;base64,'+fixture.toString('base64'),...patch});
async function service(t,runNeural){const directory=await mkdtemp(path.join(os.tmpdir(),'studio-upscale-'));const instance=await createUpscaler({directory,toolDirectory:directory,runNeural});t.after(()=>instance.close());return instance;}
async function finish(s,id){for(let i=0;i<500;i++){const j=s.get(id);if(j.status!=='running')return j;await new Promise(r=>setTimeout(r,10));}throw new Error('timeout');}
test('upscale convencional: dimensões, cache, idempotência e entrada intacta',async t=>{
 const s=await service(t),input=body(),saved=JSON.stringify(input);const j=await s.start(input);assert.equal((await s.start(input)).id,j.id);assert.equal((await finish(s,j.id)).status,'succeeded');
 const meta=await sharp(s.image(j.id)).metadata();assert.equal(meta.width,1920);assert.equal(meta.height,1080);assert.equal(JSON.stringify(input),saved);
 const reused=await s.start({...input,requestId:randomUUID()});assert.equal(reused.cacheHit,true);assert.deepEqual(s.image(j.id),s.image(reused.id));
 await assert.rejects(()=>s.start({...input,width:3840}),/outro conteúdo/);
});
test('validação: confirmação, URL, resolução, formato falso e modelo ausente',async t=>{
 const s=await service(t);for(const patch of [{confirmed:false},{width:9999},{method:'shell'},{image:'https://localhost/secret'}])await assert.rejects(()=>s.start(body(patch)));
 await assert.rejects(()=>s.start(body({method:'neural'})),/não instalado/);
 const j=await s.start(body({image:'data:image/png;base64,'+Buffer.from('<svg/>').toString('base64')}));assert.equal((await finish(s,j.id)).status,'failed');assert.throws(()=>s.image(j.id));
});
test('fontes suficientes dispensam rede neural; proporção não é deformada',async t=>{
 let calls=0;const s=await service(t,async()=>{calls++;return fixture;});
 const image=await sharp(fixture).resize(2000,2000,{fit:'fill'}).png().toBuffer();const j=await s.start(body({width:1920,method:'neural',image:'data:image/png;base64,'+image.toString('base64')}));
 const result=await finish(s,j.id);assert.equal(result.actualMethod,'source');assert.equal(calls,0);const meta=await sharp(s.image(j.id)).metadata();assert.equal(meta.width,1080);assert.equal(meta.height,1080);
});
test('cancelamento interrompe modelo e impede resultado; só uma execução por vez',async t=>{
 let stopped=false;const s=await service(t,(_input,signal)=>new Promise((_resolve,reject)=>{signal.addEventListener('abort',()=>{stopped=true;reject(new Error('abort'));},{once:true});}));
 const j=await s.start(body({method:'neural'}));await assert.rejects(()=>s.start(body()),/andamento/);await new Promise(r=>setTimeout(r,100));s.cancel(j.id);await new Promise(r=>setTimeout(r,20));assert.equal(stopped,true);assert.equal(s.get(j.id).status,'cancelled');assert.throws(()=>s.image(j.id));assert.equal(s.config().busy,false);
});
test('API de upscale exige sessão e mantém geração e orçamento intactos',async t=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-upscale-api-'));let paidCalls=0;
 const app=await createApp({directory,env:{},provider:async()=>{paidCalls++;throw new Error('paid');}});await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>app.close(resolve)));
 const base='http://127.0.0.1:'+app.address().port;const config=await (await fetch(base+'/api/generation/config')).json();const ledger=await readFile(path.join(directory,'ledger.json'),'utf8');
 assert.equal((await fetch(base+'/api/generation/upscale')).status,403);
 const headers={'Content-Type':'application/json','X-Studio-Token':config.token};const request=body();
 const created=await fetch(base+'/api/generation/upscale',{method:'POST',headers,body:JSON.stringify(request)});assert.equal(created.status,202);
 let job;for(let i=0;i<100;i++){job=await (await fetch(base+'/api/generation/upscale/'+request.requestId,{headers})).json();if(job.status!=='running')break;await new Promise(r=>setTimeout(r,20));}
 assert.equal(job.status,'succeeded');assert.equal((await fetch(base+'/api/generation/upscale/'+request.requestId+'/image',{headers})).status,200);assert.equal(paidCalls,0);assert.equal(await readFile(path.join(directory,'ledger.json'),'utf8'),ledger);
 assert.equal((await fetch(base+'/api/generation/upscale',{headers:{...headers,Origin:'https://external.example'}})).status,403);
});
