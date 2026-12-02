import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {createApp} from './app.mjs';
import {createCredits} from './credits.mjs';
import {describeMask,compositeMasked} from './providers.mjs';
import {createLibrary,parseSource,youtubeItems} from './library.mjs';

// All HTTP outside loopback is forbidden in this suite, including accidental fallback.
const localFetch=globalThis.fetch;
globalThis.fetch=(url,options)=>{
 assert.equal(new URL(url).hostname,'127.0.0.1','No external HTTP in audit tests');
 return localFetch(url,options);
};
const USER='11111111-1111-4111-8111-111111111111';
const fixture=await sharp({create:{width:320,height:180,channels:3,background:'#5798ab'}}).png().toBuffer();
const brief={model:'openai-sunburst',description:'Fixture',title:'',referenceId:'discovery',attachments:[]};
const env={ACCOUNT_CREDITS_ENFORCED:'false',GENERATION_ENABLED:'true',GENERATION_BUDGET_ONLY:'true',GENERATION_BUDGET_USD:'50',OPENAI_API_KEY:'fixture'};
async function start(t,options={}){
 const directory=options.directory??await mkdtemp(path.join(os.tmpdir(),'studio-security-'));
 const app=await createApp({directory,env,provider:async()=>({image:fixture}),...options});
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{app.closeAllConnections();app.close(resolve)}));
 const base='http://127.0.0.1:'+app.address().port;
 const config=await(await fetch(base+'/api/generation/config')).json();
 const request=(suffix,method='GET',body,auth)=>fetch(base+'/api/generation/'+suffix,{method,headers:{'Content-Type':'application/json','X-Studio-Token':config.token,...(auth?{Authorization:auth}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const wait=async(id)=>{for(let n=0;n<200;n++){const j=await(await request('jobs/'+id)).json();if(j.status!=='running')return j;await new Promise(r=>setTimeout(r,10));}throw new Error('fixture timeout');};
 return {directory,request,wait};
}
test('UUID letter case cannot duplicate a paid request or overwrite its file',async t=>{
 let calls=0;const app=await start(t,{provider:async()=>{calls++;return {image:fixture}}});
 const requestId='abcdef12-abcd-4abc-8abc-abcdef123456';
 assert.equal((await app.request('jobs','POST',{...brief,requestId,confirmed:true})).status,202);
 await app.wait(requestId);
 assert.equal((await app.request('jobs','POST',{...brief,requestId:requestId.toUpperCase(),confirmed:true})).status,202);
 await app.wait(requestId.toUpperCase());
 assert.equal(calls,1);
});
test('null JSON is a client error on generation and library routes',async t=>{
 const app=await start(t);
 for(const route of ['jobs','library'])assert.equal((await app.request(route,'POST',null)).status,400);
});
test('unowned legacy results cannot be read or deleted in account mode',async t=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-legacy-')),id=randomUUID();
 await writeFile(path.join(directory,'ledger.json'),JSON.stringify({[id]:{id,status:'succeeded',reservedUsd:2,startedAt:new Date().toISOString(),model:'old'}}));
 await writeFile(path.join(directory,id+'.png'),fixture);
 const app=await start(t,{directory,env:{...env,ACCOUNT_CREDITS_ENFORCED:'true',SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake'},creditsFetch:async()=>new Response(JSON.stringify({id:USER}))});
 for(const [route,method]of [['jobs/'+id,'GET'],['jobs/'+id+'/image','GET'],['jobs/'+id,'DELETE']])assert.equal((await app.request(route,method,undefined,'Bearer test')).status,404);
 assert.deepEqual(await readFile(path.join(directory,id+'.png')),fixture);
});
test('disabling debit never removes ownership of an existing job',async t=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-owner-')),id=randomUUID();
 await writeFile(path.join(directory,'ledger.json'),JSON.stringify({[id]:{id,creditOwner:USER,status:'succeeded',reservedUsd:2,startedAt:new Date().toISOString(),model:'old'}}));
 const app=await start(t,{directory,env:{...env,SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake'},creditsFetch:async()=>new Response(JSON.stringify({id:USER}))});
 assert.equal((await app.request('jobs/'+id)).status,401);
});
test('corrupt ledger entries fail closed before overwriting the original',async()=>{
 for(const entry of [null,{id:'../escape',status:'succeeded',reservedUsd:2},{status:'failed',reservedUsd:-2}]){
  const directory=await mkdtemp(path.join(os.tmpdir(),'studio-ledger-')),id=randomUUID();
  const content=JSON.stringify({[id]:entry});await writeFile(path.join(directory,'ledger.json'),content);
  await assert.rejects(()=>createApp({directory,env:{}}));
  assert.equal(await readFile(path.join(directory,'ledger.json'),'utf8'),content);
 }
});
test('an ambiguous provider network failure retains the reservation',async t=>{
 const app=await start(t,{provider:async()=>{throw new TypeError('fetch failed')}}),id=randomUUID();
 assert.equal((await app.request('jobs','POST',{...brief,requestId:id,confirmed:true})).status,202);
 assert.equal((await app.wait(id)).status,'unknown');
});
test('a valid SVG masquerading as a PNG mask is refused',async()=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="160" height="180" fill="white"/></svg>';
 await assert.rejects(()=>describeMask('data:image/png;base64,'+Buffer.from(svg).toString('base64')));
});
test('malformed handle encoding is a 400 rather than an unhandled URIError',()=>{
 assert.throws(()=>parseSource('https://youtube.com/@bad%ZZ'),{status:400});
});
test('credit configuration typos cannot silently disable enforcement',()=>{
 assert.throws(()=>createCredits({env:{ACCOUNT_CREDITS_ENFORCED:'TRUE'}}));
});
test('successful but invalid debit response cannot authorize generation',async()=>{
 const credits=createCredits({env:{SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake'},fetchImpl:async()=>new Response('null')});
 await assert.rejects(()=>credits.spend(USER,randomUUID()),{status:502});
});
test('credit network requests reject redirects and have a timeout signal',async()=>{
 const credits=createCredits({env:{SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'fake'},fetchImpl:async(_url,options)=>{assert.equal(options.redirect,'error');assert.ok(options.signal instanceof AbortSignal);return new Response(JSON.stringify({id:USER}))}});
 assert.equal((await credits.authenticate('Bearer fixture')).userId,USER);
});
test('playlist with repeated empty pages terminates without unbounded calls',async()=>{
 let calls=0;
 await assert.rejects(()=>youtubeItems(parseSource('https://youtube.com/playlist?list=abcdefghijk'),2,'fake',async()=>{calls++;if(calls>5)throw new Error('fixture runaway');return new Response(JSON.stringify({items:[],nextPageToken:'again'}))}),{status:502});
 assert.ok(calls<=2);
});
test('concurrent library deletions preserve a valid index with both removals',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-library-race-'));
 await mkdir(path.join(directory,'references'));
 const ids=['abcdefghijk','lmnopqrstuv'];
 await writeFile(path.join(directory,'references','index.json'),JSON.stringify(ids.map(id=>({id,bytes:10}))));
 const library=await createLibrary({directory,env:{},fetcher:async()=>{throw new Error('no imports')}});
 await Promise.all(ids.map(id=>library.remove(id)));
 assert.deepEqual(JSON.parse(await readFile(path.join(directory,'references','index.json'),'utf8')),[]);
});
