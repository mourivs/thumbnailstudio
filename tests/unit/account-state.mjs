import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {transformWithOxc} from 'vite';

const source=await readFile(new URL('../../src/lib/account.ts',import.meta.url),'utf8');
const {code}=await transformWithOxc(source,'account.ts');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function setup({stored=true}={}){
 let session=null,authCallback,logoutError=null,plan={id:'advanced',name:'Plano fixture'};
 const pending=[],timers=[];
 const client={
  auth:{getSession:async()=>({data:{session}}),onAuthStateChange:fn=>{authCallback=fn},signOut:async()=>({error:logoutError})},
  from:table=>({select:()=>table==='plans'?{order:async()=>({data:[]})}:{eq:()=>({maybeSingle:async()=>({data:{plans:plan}})})}}),
  rpc:()=>new Promise(resolve=>pending.push(resolve)),
 };
 const store=stored?{'sb-fixture-auth-token':'{}'}:{};let sdkLoads=0;
 const localStorage={get length(){return Object.keys(store).length},key:i=>Object.keys(store)[i]??null,getItem:k=>store[k]??null};
 const context=vm.createContext({setTimeout:fn=>timers.push(fn),location:{origin:'https://fixture.invalid',search:''},localStorage,addEventListener(){},fetch:()=>{throw Error('No network in account tests')}});
 const react=new vm.SyntheticModule(['useSyncExternalStore'],function(){this.setExport('useSyncExternalStore',(_subscribe,snapshot)=>snapshot())},{context});
 const sdk=new vm.SyntheticModule(['createClient'],function(){this.setExport('createClient',()=>client)},{context});
 const site=new vm.SyntheticModule(['termsAccepted'],function(){this.setExport('termsAccepted',()=>true)},{context});
 await sdk.link(()=>{});await sdk.evaluate();
 const module=new vm.SourceTextModule(code,{context,importModuleDynamically:name=>{if(name==='@supabase/supabase-js'){sdkLoads++;return sdk}throw Error('Unexpected dynamic import '+name)},initializeImportMeta:meta=>{meta.env={VITE_SUPABASE_URL:'https://fixture.invalid',VITE_SUPABASE_PUBLISHABLE_KEY:'fixture'}}});
 await module.link(name=>{if(name==='react')return react;if(name==='./site')return site;throw Error('Unexpected import '+name)});
 await module.evaluate();await flush();
 return {
  api:module.namespace,pending,sdkLoads:()=>sdkLoads,
  event(event,user){session=user?{user:{id:user,email:user+'@fixture.invalid'}}:null;authCallback(event,session)},
  runTimers(){while(timers.length)timers.shift()()},
  logoutFails(){logoutError={message:'offline'}},
  noPlan(){plan=null},
 };
}

test('logout discards credits received late from the previous account',async()=>{
 const h=await setup();h.event('SIGNED_IN','A');h.runTimers();await flush();
 assert.equal(h.pending.length,1);
 h.event('SIGNED_OUT',null);
 h.pending.shift()({data:[{tier:'advanced',available:99}],error:null});await flush();
 const state=h.api.useAccount();
 assert.equal(state.status,'signed-out');assert.equal(state.user,null);assert.equal(state.total,0);assert.equal(state.plan,null);
});

test('switching accounts never displays the first account late balance',async()=>{
 const h=await setup();h.event('SIGNED_IN','A');h.runTimers();await flush();
 const old=h.pending.shift();
 h.event('SIGNED_IN','B');
 assert.equal(h.api.useAccount().total,0);assert.equal(h.api.useAccount().plan,null);
 h.runTimers();await flush();
 h.pending.shift()({data:[{tier:'free',available:2}],error:null});await flush();
 old({data:[{tier:'advanced',available:99}],error:null});await flush();
 const state=h.api.useAccount();assert.equal(state.user.id,'B');assert.equal(state.total,2);
});

test('failed sign out does not pretend the session ended',async()=>{
 const h=await setup();h.event('SIGNED_IN','A');h.runTimers();await flush();
 h.pending.shift()({data:[{tier:'free',available:2}],error:null});await flush();
 h.logoutFails();await h.api.signOut();
 const state=h.api.useAccount();assert.equal(state.status,'signed-in');assert.equal(state.user.id,'A');assert.match(state.error,/sair da conta/);
});

test('a profile without a plan clears a previously loaded plan',async()=>{
 const h=await setup();h.event('SIGNED_IN','A');h.runTimers();await flush();
 h.pending.shift()({data:[],error:null});await flush();assert.equal(h.api.useAccount().plan.id,'advanced');
 h.noPlan();const refreshed=h.api.refreshAccount();await flush();
 h.pending.shift()({data:[],error:null});await refreshed;
 assert.equal(h.api.useAccount().plan,null);
});

test('visitante sem sessão salva não baixa o SDK e aparece como fora da conta',async()=>{
 const h=await setup({stored:false});
 assert.equal(h.sdkLoads(),0);
 assert.equal(h.api.useAccount().status,'signed-out');
});
