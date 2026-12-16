import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {transformWithOxc} from 'vite';
const {code}=await transformWithOxc(await readFile(new URL('../../src/lib/generation.ts',import.meta.url),'utf8'),'generation.ts');
async function setup({failSave=false}={}){
 const stored=new Map(),projects=[],requests=[];
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(bytes=>{this.result='data:image/png;base64,'+Buffer.from(bytes).toString('base64');this.onload()})}}
 const context=vm.createContext({crypto:{randomUUID},localStorage:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},FileReader:Reader,fetch:async(url)=>{requests.push(url);return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'image/png'}})}});
 const dependency=exports=>new vm.SyntheticModule(Object.keys(exports),function(){for(const [key,value] of Object.entries(exports))this.setExport(key,value)},{context});
 const model=dependency({clone:structuredClone,createProject:()=>{throw Error('not used')}});
 const storage=dependency({listProjects:async()=>projects,saveProject:async p=>{if(failSave)throw Error('quota');projects.push(p)}});
 const account=dependency({supabase:null,getSupabase:async()=>null,hasAccountSession:()=>false});
 const module=new vm.SourceTextModule(code,{context});
 await module.link(name=>{if(name==='./model')return model;if(name==='./storage')return storage;if(name==='./account')return account;throw Error(name)});await module.evaluate();
 return {api:module.namespace,stored,projects,requests};
}
const project=()=>({id:'A',title:'Fixture',description:'Teste',referenceId:'characters',attachments:[],scene:{background:'old-image',texts:[{id:'text',text:'EDITÁVEL'}],logo:{id:'logo',src:'logo'},shapes:[{id:'shape'}],contrast:1,warmth:0},versions:[{id:'previous',scene:{background:'old-image'},label:'Anterior',date:'fixture'}],messages:[]});
const job={id:'fixture-job',status:'succeeded',provider:'fixture',model:'fixture',elapsedMs:1,reservedUsd:0,recipeVersion:'fixture'};

test('finishing one project preserves another tab pending marker',async()=>{
 const h=await setup();h.stored.set('ts-pending-generation','B');
 await h.api.finishGeneration(project(),job,'fixture');
 assert.equal(h.stored.get('ts-pending-generation'),'B');assert.equal(h.projects.length,1);
 assert.equal(h.requests.length,1);
});

test('successful finish clears only its own pending marker',async()=>{
 const h=await setup();h.stored.set('ts-pending-generation','A');
 await h.api.finishGeneration(project(),job,'fixture');
 assert.equal(h.stored.has('ts-pending-generation'),false);
});

test('failed persistence retains the pending marker for recovery',async()=>{
 const h=await setup({failSave:true});h.stored.set('ts-pending-generation','A');
 await assert.rejects(h.api.finishGeneration(project(),job,'fixture'),/quota/);
 assert.equal(h.stored.get('ts-pending-generation'),'A');
});

test('AI correction preserves manual layers and the prior version',async()=>{
 const h=await setup(),p=project();p.pendingEdit={instruction:'Mudar somente o fundo',image:'old-image'};
 const next=await h.api.finishGeneration(p,job,'fixture');
 assert.equal(next.scene.texts[0].text,'EDITÁVEL');assert.equal(next.scene.logo.id,'logo');assert.equal(next.scene.shapes[0].id,'shape');
 assert.equal(next.versions.length,3);assert.equal(next.versions[0].id,'previous');assert.equal(next.versions[1].scene.background,'old-image');
 assert.equal(next.pendingEdit,undefined);assert.equal(p.scene.background,'old-image');
});
