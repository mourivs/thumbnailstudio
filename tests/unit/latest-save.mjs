import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {transformWithOxc} from 'vite';
const {code}=await transformWithOxc(await readFile(new URL('../../src/lib/latestSave.ts',import.meta.url),'utf8'),'latestSave.ts');
const {createLatestSaver}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('a change during an active save is persisted before either flush resolves',async()=>{
 let current={text:'A'},saved=null,release;const writes=[];
 const gate=new Promise(resolve=>{release=resolve});
 const flush=createLatestSaver({current:()=>current,saved:()=>saved,write:async value=>{writes.push(value.text);if(value.text==='A')await gate},onSaved:value=>{saved=value}});
 const first=flush();await tick();current={text:'B'};const second=flush();
 assert.deepEqual(writes,['A']);release();await Promise.all([first,second]);
 assert.deepEqual(writes,['A','B']);assert.equal(saved,current);
});

test('failed save rejects and preserves the previous saved state; retry succeeds',async()=>{
 const current={text:'Keep me'};let saved=null,failed=false;
 const flush=createLatestSaver({current:()=>current,saved:()=>saved,write:async()=>{if(!failed){failed=true;throw Error('quota')}},onSaved:value=>{saved=value}});
 await assert.rejects(flush(),/quota/);assert.equal(saved,null);
 await flush();assert.equal(saved,current);
});
