import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createApp} from './app.mjs';
import {callProvider,models,normalizeImage,validateBrief,composePrompt} from './providers.mjs';
const brief={model:'openai-sunburst',description:'Uma viagem ao Japão e um hambúrguer preto.',title:'Japão',referenceId:'discovery',attachments:[]};
const fixture=await sharp({create:{width:320,height:180,channels:3,background:'#5798ab'}}).png().toBuffer();
const output=await sharp(fixture).resize(1280,720).png().toBuffer();

test('validação rejeita URL, SVG disfarçado, texto excessivo e modelo arbitrário',async()=>{
 await assert.rejects(()=>normalizeImage('https://internal.example/private'),/sem URLs/);
 await assert.rejects(()=>normalizeImage('data:image/png;base64,'+Buffer.from('<svg/>').toString('base64')),/decodificar/);
 assert.throws(()=>validateBrief({...brief,model:'arbitrary'}),/Modelo/);
 assert.throws(()=>validateBrief({...brief,attachments:[{kind:'script',content:'a'.repeat(12001)}]}),/12 mil/);
 const normalized=await normalizeImage('data:image/png;base64,'+fixture.toString('base64'));
 assert.equal((await sharp(normalized).metadata()).format,'png');
});
test('contratos OpenAI texto e referência: uma imagem, tamanho definido e sem chave no prompt',async()=>{
 for(const images of [[],[fixture]]){
  const fetchImpl=async(url,options)=>{
   assert.equal(url,'https://api.openai.com/v1/images/'+(images.length?'edits':'generations'));
   assert.equal(options.headers.Authorization,'Bearer test-key');
   if(images.length){assert.equal(options.body.get('n'),'1');assert.equal(options.body.getAll('image[]').length,1);assert.equal(options.body.get('size'),'1536x864');}
   else{const payload=JSON.parse(options.body);assert.equal(payload.n,1);assert.equal(payload.size,'1536x864');assert.equal(payload.quality,'high');assert.ok(!payload.prompt.includes('test-key'));}
   return new Response(JSON.stringify({data:[{b64_json:fixture.toString('base64')}],usage:{input_tokens:10,output_tokens:20}}));
  };
  const result=await callProvider(models[0],brief,images,{fetchImpl,key:'test-key'});
  const meta=await sharp(result.image).metadata();assert.equal(meta.width,1280);assert.equal(meta.height,720);
  const original=await sharp(result.original).metadata();assert.equal(original.width,320);assert.equal(original.height,180);
 }
});
test('contrato Gemini envia materiais, uma candidata e preserva tratamento de recusas',async()=>{
 const fetchImpl=async(url,options)=>{
  assert.ok(url.endsWith('/gemini-3-pro-image:generateContent'));
  const payload=JSON.parse(options.body);assert.equal(payload.generationConfig.candidateCount,1);assert.equal(payload.generationConfig.imageConfig.aspectRatio,'16:9');
  assert.equal(payload.contents[0].parts[1].inlineData.mimeType,'image/png');
  return new Response(JSON.stringify({candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:fixture.toString('base64')}}]}}]}));
 };
 assert.ok((await callProvider(models[2],brief,[fixture],{fetchImpl,key:'key'})).image.length);
 await assert.rejects(()=>callProvider(models[2],brief,[],{fetchImpl:async()=>new Response('{}',{status:429}),key:'key'}),/cota/);
 await assert.rejects(()=>callProvider(models[2],brief,[],{fetchImpl:async()=>new Response('{}'),key:'key'}),/não retornou/);
});
async function start(t,options){
 const server=await createApp(options);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve)}));
 const base='http://127.0.0.1:'+server.address().port;
 const c=await (await fetch(base+'/api/generation/config')).json();
 const request=(url,method='GET',body,token=c.token)=>fetch(base+url,{method,headers:{'Content-Type':'application/json','X-Studio-Token':token},body:body?JSON.stringify(body):undefined});
 return {base,request,config:c};
}
test('API: CSRF, dados inválidos, idempotência concorrente, orçamento persistente e exclusão privada',async(t)=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'thumbnail-api-test-'));
 let calls=0;const env={GENERATION_ENABLED:'true',GENERATION_BUDGET_USD:'2',GENERATION_MAX_REQUESTS:'1',OPENAI_API_KEY:'fake-test-key'};
 const app=await start(t,{directory,env,provider:async()=>{calls++;await new Promise(r=>setTimeout(r,50));return {image:output,original:fixture,usage:{input_tokens:1}}}});
 assert.equal((await fetch(app.base+'/api/generation/config',{headers:{Origin:'https://foreign.example'}})).status,403);
 const data={...brief,requestId:randomUUID(),confirmed:true};
 assert.equal((await app.request('/api/generation/jobs','POST',data,'invalid')).status,403);
 assert.equal((await app.request('/api/generation/jobs','POST',{...data,attachments:[{kind:'photo',src:'https://example.com/x.png'}]})).status,400);
 assert.equal(calls,0);
 const accepted=await Promise.all([app.request('/api/generation/jobs','POST',data),app.request('/api/generation/jobs','POST',data)]);
 assert.deepEqual(accepted.map(r=>r.status),[202,202]);
 assert.equal(calls,1);
 assert.equal((await app.request('/api/generation/jobs','POST',{...data,description:'Outro vídeo'})).status,409);
 assert.equal((await app.request('/api/generation/jobs','POST',{...data,requestId:randomUUID()})).status,403);
 let job;
 for(let i=0;i<100;i++){job=await (await app.request('/api/generation/jobs/'+data.requestId)).json();if(job.status!=='running')break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(job.status,'succeeded');assert.equal(job.reservedUsd,2);
 const image=await app.request('/api/generation/jobs/'+data.requestId+'/image');assert.equal(image.status,200);
 assert.equal((await sharp(Buffer.from(await image.arrayBuffer())).metadata()).width,1280);
 const original=await app.request('/api/generation/jobs/'+data.requestId+'/image?original=1');
 assert.equal((await sharp(Buffer.from(await original.arrayBuffer())).metadata()).width,320);
 assert.equal((await app.request('/api/generation/jobs/'+data.requestId,'DELETE')).status,200);
 assert.equal((await app.request('/api/generation/jobs/'+data.requestId+'/image')).status,404);
 await assert.rejects(()=>readFile(path.join(directory,data.requestId+'.original.png')),{code:'ENOENT'});
 const ledger=JSON.parse(await readFile(path.join(directory,'ledger.json'),'utf8'));
 assert.equal(ledger[data.requestId].reservedUsd,2);assert.equal(ledger[data.requestId].deleted,true);
 assert.ok(!JSON.stringify(ledger).includes('fake-test-key'));assert.ok(!JSON.stringify(ledger).includes(brief.description));
});
test('desabilitado por padrão; reinício mantém reservas de pedidos interrompidos',async(t)=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'thumbnail-recovery-test-'));
 const id=randomUUID();await writeFile(path.join(directory,'ledger.json'),JSON.stringify({[id]:{id,status:'running',reservedUsd:2,model:'old',provider:'openai',startedAt:new Date().toISOString()}}));
 let calls=0;const app=await start(t,{directory,env:{},provider:async()=>{calls++;return {image:output}}});
 assert.equal(app.config.reservedUsd,2);assert.equal(app.config.models.some(m=>m.available),false);
 assert.equal((await (await app.request('/api/generation/jobs/'+id)).json()).status,'unknown');
 assert.equal((await app.request('/api/generation/jobs','POST',{...brief,requestId:randomUUID(),confirmed:true})).status,403);assert.equal(calls,0);
});

test('modo de texto valida frase e separa orientação com e sem manchete',()=>{
 const plain=validateBrief(brief);
 assert.equal(plain.generationText.mode,'without-text');
 assert.match(composePrompt(plain),/No text, headline/);
 const withText=validateBrief({...brief,generationText:{mode:'with-text',text:'É UM HAMBÚRGUER?'}});
 assert.match(composePrompt(withText),/Integrate only the literal headline/);
 assert.ok(composePrompt(withText).includes('É UM HAMBÚRGUER?'));
 assert.ok(!composePrompt(withText).includes('No text, headline'));
 for(const option of [{mode:'with-text',text:' '},{mode:'with-text',text:'x'.repeat(121)},{mode:'invalid',text:'abc'}])assert.throws(()=>validateBrief({...brief,generationText:option}),/120 caracteres/);
 const hidden=validateBrief({...brief,generationText:{mode:'without-text',text:'NÃO ENVIAR'}});
 assert.equal(hidden.generationText.text,'');assert.ok(!composePrompt(hidden).includes('NÃO ENVIAR'));
});

test('referência visual e correção chegam na ordem correta ao fornecedor',async(t)=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'thumbnail-edit-'));
 const {mkdir}=await import('node:fs/promises');await mkdir(path.join(directory,'references'));
 await writeFile(path.join(directory,'references','index.json'),JSON.stringify([{id:'abcdefghijk',title:'Style'}]));await writeFile(path.join(directory,'references','abcdefghijk.webp'),await sharp(fixture).webp().toBuffer());
 let calls=0;const app=await start(t,{directory,env:{GENERATION_ENABLED:'true',GENERATION_BUDGET_ONLY:'true',GENERATION_MAX_REQUESTS:'0',GENERATION_BUDGET_USD:'5',OPENAI_API_KEY:'test'},provider:async(model,brief,images)=>{calls++;assert.equal(images.length,3);assert.match(composePrompt(brief),/Image 1 is the current thumbnail/);assert.match(composePrompt(brief),/Image 2: identity/);assert.match(composePrompt(brief),/LAST image is a STYLE/);return {image:output,usage:{input_tokens_details:{text_tokens:100,image_tokens:200},output_tokens:120}};}});
 const data={...brief,requestId:randomUUID(),confirmed:true,libraryReferenceId:'abcdefghijk',attachments:[{kind:'photo',src:'data:image/png;base64,'+fixture.toString('base64')}],edit:{image:'data:image/png;base64,'+fixture.toString('base64'),instruction:'Mude somente a cor do fundo'}};
 assert.equal((await app.request('/api/generation/jobs','POST',data)).status,202);
 let job;do{await new Promise(r=>setTimeout(r,10));job=await(await app.request('/api/generation/jobs/'+data.requestId)).json()}while(job.status==='running');assert.equal(job.status,'succeeded');assert.equal(job.estimatedUsd,0.0057);assert.equal(job.confirmedUsd,null);
 assert.equal((await app.request('/api/generation/jobs','POST',data)).status,202);assert.equal(calls,1);
 const c=await(await fetch(app.base+'/api/generation/config')).json();assert.equal(c.maxRequests,null);assert.equal(c.accounting.reservedUsd,0);assert.equal(c.accounting.estimatedUsd,0.0057);assert.equal(c.accounting.confirmedUsd,null);assert.equal(c.models[0].available,true);
 const bad={...data,requestId:randomUUID(),libraryReferenceId:'nonexistent'};assert.equal((await app.request('/api/generation/jobs','POST',bad)).status,404);assert.equal(calls,1);
});
