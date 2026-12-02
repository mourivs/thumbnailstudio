import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequestLimiter} from './rate-limit.mjs';
import {createApp} from './app.mjs';

test('sliding windows block bursts, retain the minute budget, and recover',()=>{
 let time=0;
 const limiter=createRequestLimiter({env:{API_RATE_LIMIT_PER_MINUTE:'3',API_RATE_LIMIT_BURST:'2'},now:()=>time});
 const hit=()=>{const a=limiter.enter();a.release?.();return a};
 assert.equal(hit().allowed,true);assert.equal(hit().allowed,true);
 assert.deepEqual(hit(),{allowed:false,retryAfter:10});
 time=10000;assert.equal(hit().allowed,true);
 assert.deepEqual(hit(),{allowed:false,retryAfter:50});
 time=60000;assert.equal(hit().allowed,true);
});

test('concurrency slots release exactly once, including finish followed by close',()=>{
 const limiter=createRequestLimiter({env:{API_MAX_IN_FLIGHT:'1'}});
 const a=limiter.enter();assert.equal(a.allowed,true);
 assert.equal(limiter.enter().allowed,false);
 a.release();a.release();
 const b=limiter.enter();assert.equal(b.allowed,true);
 assert.equal(limiter.enter().allowed,false);b.release();
});

test('invalid or disabled limits fail startup instead of silently removing protection',()=>{
 for(const key of ['API_RATE_LIMIT_PER_MINUTE','API_RATE_LIMIT_BURST','API_MAX_IN_FLIGHT'])
  for(const value of ['','0','-1','NaN','Infinity','1.5','100001'])
   assert.throws(()=>createRequestLimiter({env:{[key]:value}}),new RegExp(key));
});

async function fixture(t,env={}){
 let time=0,calls=0;
 const directory=await mkdtemp(path.join(os.tmpdir(),'studio-rate-limit-'));
 const app=await createApp({directory,env,rateLimitNow:()=>time,provider:async()=>{calls++;throw Error('Provider must not run')}});
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>{app.closeAllConnections();app.close(resolve)}));
 const base='http://127.0.0.1:'+app.address().port;
 return {app,base,setTime:n=>{time=n},calls:()=>calls,request:(url='/api/generation/config',options)=>fetch(base+url,options)};
}

test('config without token is rate limited; spoofed forwarding headers cannot bypass it',async t=>{
 const f=await fixture(t,{API_RATE_LIMIT_PER_MINUTE:'2',API_RATE_LIMIT_BURST:'2'});
 assert.equal((await f.request()).status,200);
 assert.equal((await f.request()).status,200);
 const blocked=await f.request(undefined,{headers:{'X-Forwarded-For':'203.0.113.7',Authorization:'Bearer different'}});
 assert.equal(blocked.status,429);assert.equal(blocked.headers.get('Retry-After'),'60');
 assert.equal(blocked.headers.get('Connection'),'close');
 assert.equal((await blocked.json()).token,undefined);
 f.setTime(60000);assert.equal((await f.request()).status,200);
 assert.equal(f.calls(),0);
});

test('queries, image downloads, writes and unknown routes share the budget before auth/body parsing',async t=>{
 const f=await fixture(t,{API_RATE_LIMIT_PER_MINUTE:'2',API_RATE_LIMIT_BURST:'2'});
 const c=await(await f.request()).json();
 assert.equal((await f.request('/api/generation/library',{headers:{'X-Studio-Token':c.token}})).status,200);
 for(const [url,method] of [
  ['/api/generation/jobs/11111111-1111-4111-8111-111111111111/image','GET'],
  ['/api/generation/jobs','POST'],['/api/generation/upscale','POST'],
  ['/api/generation/library','DELETE'],['/unknown','GET'],
 ]){
  const r=await f.request(url,{method,headers:{'X-Studio-Token':c.token}});
  assert.equal(r.status,429);await r.text();
 }
 assert.equal(f.calls(),0);
});

test('unauthorized attempts also consume the shared budget',async t=>{
 const f=await fixture(t,{API_RATE_LIMIT_PER_MINUTE:'1'});
 assert.equal((await f.request('/api/generation/library')).status,403);
 assert.equal((await f.request()).status,429);
});

test('a concurrent burst cannot race past the global request budget',async t=>{
 const f=await fixture(t,{API_RATE_LIMIT_PER_MINUTE:'5',API_RATE_LIMIT_BURST:'5'});
 const responses=await Promise.all(Array.from({length:20},()=>f.request()));
 assert.equal(responses.filter(r=>r.status===200).length,5);
 assert.equal(responses.filter(r=>r.status===429).length,15);
 await Promise.all(responses.map(r=>r.text()));
 assert.equal(f.calls(),0);
});

test('unfinished request occupies a slot; aborting it releases capacity',async t=>{
 const f=await fixture(t,{API_MAX_IN_FLIGHT:'1'});
 const c=await(await f.request()).json();
 const partial=http.request(f.base+'/api/generation/jobs',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':'1000','X-Studio-Token':c.token}});
 partial.on('error',()=>{});t.after(()=>partial.destroy());
 // Wait for actual receipt rather than a timer-dependent sleep.
 const received=new Promise(resolve=>f.app.once('request',req=>resolve(req.socket)));
 partial.write('{');const socket=await received;
 assert.equal((await f.request()).status,429);
 const closed=new Promise(resolve=>socket.once('close',resolve));
 partial.destroy();await closed;
 const response=await f.request();
 assert.equal(response.status,200);assert.equal(f.calls(),0);
});
