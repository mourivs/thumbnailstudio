import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,copyFile,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {createLibrary,parseSource,youtubeItems} from './library.mjs';
import {createUpscaler} from './upscale.mjs';
import {normalizeImage,callProvider,models} from './providers.mjs';
import {acquireLibraryWriteLock} from '../scripts/library-write-lock.mjs';

// No real fetch, API server, credentials, model executable or user data in this suite.
globalThis.fetch=()=>{throw new Error('External HTTP is forbidden in backend audit tests');};
const exec=promisify(execFile);
const id='abcdef12-abcd-4abc-8abc-abcdef123456';
const fixture=await sharp({create:{width:320,height:180,channels:3,background:'#123456'}}).png().toBuffer();
const image='data:image/png;base64,'+fixture.toString('base64');
const input=patch=>({requestId:id,confirmed:true,width:1280,method:'conventional',image,...patch});
async function temp(t){
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-backend-final-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));return directory;
}
async function upscaler(t){
 const directory=await temp(t),s=await createUpscaler({directory,toolDirectory:directory});
 t.after(()=>s.close());return s;
}
async function finish(s,requestId){
 for(let n=0;n<400;n++){
  const job=s.get(requestId);if(job.status!=='running')return job;
  await new Promise(resolve=>setTimeout(resolve,10));
 }
 throw new Error('Offline job did not finish');
}

test('upscale canonicalizes UUID case for creation, lookup, reuse and cancellation',async t=>{
 const s=await upscaler(t);
 const first=await s.start(input({requestId:id.toUpperCase()}));
 assert.equal(first.id,id);
 assert.equal((await finish(s,id)).status,'succeeded');
 assert.equal((await s.start(input({}))).id,id);
 assert.equal(s.get(id.toUpperCase()).id,id);
 assert.deepEqual(s.image(id.toUpperCase()),s.image(id));
 assert.equal(s.cancel(id.toUpperCase()).id,id);
});
test('upscale rejects coerced non-string UUIDs before creating a job',async t=>{
 const s=await upscaler(t);
 for(const requestId of [[id],{toString:()=>id}])
  await assert.rejects(()=>s.start(input({requestId})),{status:400});
 assert.equal(s.config().busy,false);
});
test('library import cannot overlap an already queued deletion',async t=>{
 const directory=await temp(t);await mkdir(path.join(directory,'references'));
 await writeFile(path.join(directory,'references','index.json'),JSON.stringify([{id:'abcdefghijk',bytes:1}]));
 let calls=0;
 const library=await createLibrary({directory,env:{YOUTUBE_API_KEY:'fixture'},fetcher:async()=>{
  calls++;return new Response('{"items":[]}');
 }});
 const removal=library.remove('abcdefghijk');
 // Observe a rejection even if the baseline lets import win the race.
 const settled=removal.then(()=>null,error=>error);
 assert.throws(()=>library.start({provider:'youtube',limit:1,urls:['https://youtu.be/abcdefghijk']}),{status:409});
 assert.equal(await settled,null);
 assert.equal(calls,0);
 assert.deepEqual(JSON.parse(await readFile(path.join(directory,'references','index.json'),'utf8')),[]);
 assert.equal(library.start({provider:'youtube',limit:1,urls:['https://youtu.be/abcdefghijk']}).status,'running');
 while(library.state().job.status==='running')await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(calls,1);
});

async function backfillFixture(t){
 const root=await temp(t);await mkdir(path.join(root,'scripts'));
 await mkdir(path.join(root,'.local','references'),{recursive:true});
 await mkdir(path.join(root,'references','canais-por-pais-2026-10'),{recursive:true});
 await copyFile(new URL('../scripts/backfill-library.mjs',import.meta.url),path.join(root,'scripts','backfill-library.mjs'));
 // Copy shared local script helpers, if present; no network or package installation.
 try{await copyFile(new URL('../scripts/library-write-lock.mjs',import.meta.url),path.join(root,'scripts','library-write-lock.mjs'));}
 catch(error){if(error.code!=='ENOENT')throw error;}
 const index=path.join(root,'.local','references','index.json');
 const original=JSON.stringify([{id:'abcdefghijk',channel:'Fixture'}]);await writeFile(index,original);
 await writeFile(path.join(root,'references','canais-por-pais-2026-10','metricas.json'),JSON.stringify({items:{abcdefghijk:{handle:'@fixture',views:100}}}));
 return {root,index,original,lock:path.join(root,'.local','server.lock'),script:path.join(root,'scripts','backfill-library.mjs')};
}
test('backfill apply refuses an active writer and preserves index and lock',async t=>{
 const f=await backfillFixture(t);await writeFile(f.lock,String(process.pid));
 await assert.rejects(()=>exec(process.execPath,[f.script,'--apply'],{windowsHide:true,timeout:5000}));
 assert.equal(await readFile(f.index,'utf8'),f.original);
 assert.equal(await readFile(f.lock,'utf8'),String(process.pid));
});
test('backfill dry run is read-only; apply releases its lock after success or error',async t=>{
 const f=await backfillFixture(t);
 await exec(process.execPath,[f.script],{windowsHide:true,timeout:5000});
 assert.equal(await readFile(f.index,'utf8'),f.original);
 await assert.rejects(()=>readFile(f.lock),{code:'ENOENT'});
 await exec(process.execPath,[f.script,'--apply'],{windowsHide:true,timeout:5000});
 assert.equal(JSON.parse(await readFile(f.index,'utf8'))[0].handle,'@fixture');
 await assert.rejects(()=>readFile(f.lock),{code:'ENOENT'});
 await writeFile(f.index,'invalid-json');
 await assert.rejects(()=>exec(process.execPath,[f.script,'--apply'],{windowsHide:true,timeout:5000}));
 assert.equal(await readFile(f.index,'utf8'),'invalid-json');
 await assert.rejects(()=>readFile(f.lock),{code:'ENOENT'});
});
test('exclusive writer lock admits one simultaneous writer and can be released and reacquired',async t=>{
 const directory=await temp(t);
 const attempts=await Promise.allSettled([acquireLibraryWriteLock(directory),acquireLibraryWriteLock(directory)]);
 assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(attempts.filter(r=>r.status==='rejected').length,1);
 assert.equal(await readFile(path.join(directory,'server.lock'),'utf8'),String(process.pid));
 await attempts.find(r=>r.status==='fulfilled').value();
 const release=await acquireLibraryWriteLock(directory);await release();await release();
 await assert.rejects(()=>readFile(path.join(directory,'server.lock')),{code:'ENOENT'});
});
test('batch importer refuses locked storage and invalid bounds without invoking a collector',async t=>{
 const f=await backfillFixture(t);await mkdir(path.join(f.root,'server'));
 await writeFile(path.join(f.root,'server','library.mjs'),
  'export function createLibrary(){throw new Error("No collector invocation allowed")} export const parseSource=x=>x;');
 const script=path.join(f.root,'scripts','import-top-channels.mjs');
 await copyFile(new URL('../scripts/import-top-channels.mjs',import.meta.url),script);
 for(const args of [['0'],['6'],['3','Infinity'],['3','21']]){
  await assert.rejects(()=>exec(process.execPath,[script,...args],{windowsHide:true,timeout:5000}),error=>/posição máxima/.test(error.stderr));
  await assert.rejects(()=>readFile(f.lock),{code:'ENOENT'});
 }
 await writeFile(f.lock,String(process.pid));
 await assert.rejects(()=>exec(process.execPath,[script],{windowsHide:true,timeout:5000}),error=>/acervo está bloqueado/.test(error.stderr));
 assert.equal(await readFile(f.index,'utf8'),f.original);
 assert.equal(await readFile(f.lock,'utf8'),String(process.pid));
 // With no writer, an invalid starting batch is refused and its lock released.
 await rm(f.lock);
 await assert.rejects(()=>exec(process.execPath,[script,'3','20','0'],{windowsHide:true,timeout:5000}),error=>/lote inicial/.test(error.stderr));
 await assert.rejects(()=>readFile(f.lock),{code:'ENOENT'});
});
test('yt-dlp uses a bounded shell-free subprocess, fixed arguments and an environment without provider secrets',async t=>{
 const root=await temp(t),directory=path.join(root,'.local');
 await mkdir(path.join(root,'.tools','python','yt_dlp'),{recursive:true});
 await writeFile(path.join(root,'.tools','python','yt_dlp','__main__.py'),'# fixture only');
 let calls=0;
 const library=await createLibrary({directory,env:{YTDLP_PYTHON:'fixture-python'},runner:async(command,args,options)=>{
  calls++;assert.equal(command,'fixture-python');assert.notEqual(options.shell,true);
  assert.equal(options.windowsHide,true);assert.equal(options.timeout,90000);assert.equal(options.maxBuffer,5000000);
  assert.ok(args.includes('--ignore-config'));assert.ok(args.includes('--skip-download'));
  assert.deepEqual(args.slice(-2),['--','https://www.youtube.com/watch?v=abcdefghijk']);
  for(const name of ['OPENAI_API_KEY','GEMINI_API_KEY','SUPABASE_SERVICE_ROLE_KEY','YOUTUBE_API_KEY'])
   assert.equal(Object.hasOwn(options.env,name),false);
  return {stdout:'{"entries":[]}'};
 },fetcher:()=>{throw new Error('No image download expected');}});
 library.start({provider:'ytdlp',limit:1,urls:['https://youtu.be/abcdefghijk?exec=calc']});
 while(library.state().job.status==='running')await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(library.state().job.status,'done');assert.equal(calls,1);
});

test('YouTube input cannot inject a host, URL scheme, credentials or subprocess arguments',()=>{
 for(const value of ['https://youtube.com.evil.test/watch?v=abcdefghijk','https://youtube.com@127.0.0.1/watch?v=abcdefghijk',
  'file:///etc/passwd','https://youtube.com:8443/watch?v=abcdefghijk','--exec calc',
  'https://youtube.com/@x%2F..%2F..','https://youtube.com/@x%0D%0A--exec'])
  assert.throws(()=>parseSource(value),{status:400});
 assert.equal(parseSource('https://youtu.be/abcdefghijk?url=http://127.0.0.1').url,'https://www.youtube.com/watch?v=abcdefghijk');
});
test('YouTube requests keep keys in headers, forbid redirects and cancel oversized streams',async()=>{
 let cancelled=false;
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(2_000_001));},cancel(){cancelled=true;}});
 await assert.rejects(()=>youtubeItems(parseSource('https://youtu.be/abcdefghijk'),1,'fixture-secret',async(url,options)=>{
  assert.equal(new URL(url).origin,'https://www.googleapis.com');
  assert.ok(!String(url).includes('fixture-secret'));
  assert.equal(options.headers['X-Goog-Api-Key'],'fixture-secret');
  assert.equal(options.redirect,'error');assert.ok(options.signal instanceof AbortSignal);
  return new Response(stream);
 }),{status:502});
 assert.equal(cancelled,true);
});
test('uploads reject external URLs, active formats, animation and pixel bombs; metadata is removed',async()=>{
 const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="red"/></svg>');
 for(const src of ['http://127.0.0.1/private','data:image/png;base64,'+svg.toString('base64')])
  await assert.rejects(()=>normalizeImage(src),{status:400});
 const frames=Buffer.concat([Buffer.alloc(12,0x20),Buffer.alloc(12,0xe0)]);
 const animated=await sharp(frames,{raw:{width:2,height:4,channels:3,pageHeight:2}}).webp({loop:0}).toBuffer();
 assert.equal((await sharp(animated).metadata()).pages,2);
 await assert.rejects(()=>normalizeImage('data:image/webp;base64,'+animated.toString('base64')),{status:400});
 const huge=await sharp({create:{width:6401,height:6400,channels:3,background:'#123456'}}).png().toBuffer();
 await assert.rejects(()=>normalizeImage('data:image/png;base64,'+huge.toString('base64')),{status:400});
 const tagged=await sharp(fixture).withMetadata({orientation:3}).png().toBuffer();
 assert.ok((await sharp(tagged).metadata()).exif);
 const meta=await sharp(await normalizeImage('data:image/png;base64,'+tagged.toString('base64'))).metadata();
 assert.equal(meta.exif,undefined);assert.equal(meta.orientation,undefined);
});
test('providers have fixed destinations, one image, redirect protection and bounded cancellable responses',async()=>{
 const brief={description:'Fixture',title:'',referenceId:'adventure',attachments:[]};
 for(const model of [models[0],models[2]]){
  let cancelled=false;
  const signal=AbortSignal.timeout(1000);
  const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(35_000_001));},cancel(){cancelled=true;}});
  await assert.rejects(()=>callProvider(model,brief,[],{key:'fixture-secret',signal,fetchImpl:async(url,options)=>{
   assert.equal(new URL(url).origin,model.provider==='openai'?'https://api.openai.com':'https://generativelanguage.googleapis.com');
   assert.equal(options.redirect,'error');assert.equal(options.signal,signal);
   assert.ok(!String(url).includes('fixture-secret'));assert.ok(!options.body.includes('fixture-secret'));
   const payload=JSON.parse(options.body);
   assert.equal(model.provider==='openai'?payload.n:payload.generationConfig.candidateCount,1);
   return new Response(stream);
  }}),{status:502});
  assert.equal(cancelled,true);
 }
});
