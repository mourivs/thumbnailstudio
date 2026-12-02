# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: editor-regressions.spec.ts >> loadBrief rejeita corrupção grave e preserva cada registro original
- Location: tests\editor-regressions.spec.ts:265:1

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "dados inválidos"
Received string:    ""
```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - status [ref=f1e3]: Salvando…
  - button "Salvar" [ref=f1e4] [cursor=pointer]
```

# Test source

```ts
  180 |  expect.soft(result.logo.width!/.01).toBeLessThanOrEqual(720);
  181 |  expect.soft(result.shape.height!).toBeLessThanOrEqual(1200);
  182 | });
  183 | 
  184 | test('flush grava a atualização recebida enquanto a escrita anterior está pendente',async({page})=>{
  185 |  await open(page,'?mode=persistence');
  186 |  await expect(page.locator('output')).toHaveText('Salvo neste navegador');
  187 |  await page.evaluate(()=>{
  188 |   const transaction=IDBDatabase.prototype.transaction;let triggered=false;
  189 |   IDBDatabase.prototype.transaction=function(...args:Parameters<typeof transaction>){
  190 |    const tx=transaction.apply(this,args);
  191 |    if(!triggered&&args[0]==='projects'&&args[1]==='readwrite'){
  192 |     triggered=true;
  193 |     Object.defineProperty(tx,'oncomplete',{set(callback){tx.addEventListener('complete',event=>setTimeout(()=>callback.call(tx,event),100))}});
  194 |     const a=(window as any).audit;a.setProject({...a.project,title:'Atualização durante escrita'});
  195 |    }
  196 |    return tx;
  197 |   };
  198 |   const a=(window as any).audit;a.setProject({...a.project,title:'Primeira escrita'});
  199 |  });
  200 |  await expect.poll(()=>page.evaluate(()=>(window as any).audit.project.title)).toBe('Atualização durante escrita');
  201 |  await page.evaluate(()=>(window as any).audit.guard.current());
  202 |  const result=await page.evaluate(async()=>{const s=await import('/src/lib/storage.ts');return (await s.listProjects())[0].title});
  203 |  expect(result).toBe('Atualização durante escrita');
  204 | });
  205 | 
  206 | test('resultado tardio da detecção não desfaz uma proteção manual removida',async({page})=>{
  207 |  await page.route(/\/src\/lib\/faces\.ts(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript',body:`export function detectFaces(){return new Promise(resolve=>{window.finishFaces=()=>resolve([{cx:300,cy:300,rx:100,ry:100}])})} export function faceProtection(b){return b}` }));
  208 |  await open(page,'?mode=area');
  209 |  await page.waitForFunction(()=>Boolean((window as any).finishFaces));
  210 |  await page.getByRole('button',{name:'Proteger rosto',exact:true}).click();
  211 |  await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
  212 |  await page.getByRole('button',{name:'Limpar proteção',exact:true}).click();
  213 |  await page.evaluate(()=>(window as any).finishFaces());
  214 |  await expect(page.getByRole('button',{name:'Limpar proteção',exact:true})).toBeDisabled();
  215 |  expect(await page.evaluate(()=>(window as any).maskResult.info.protectedShare)).toBe(0);
  216 | });
  217 | 
  218 | for(const format of ['png','jpeg'] as const)test(`exportação ${format} contém as camadas atuais e dimensões reais`,async({page})=>{
  219 |  await open(page,'?mode=export');
  220 |  await page.getByLabel('Formato de exportação').selectOption(format);
  221 |  const expected=await page.evaluate(async format=>{
  222 |   const {exportScene}=await import('/src/lib/renderer.ts');
  223 |   const blob=await exportScene((window as any).audit.project.scene,format);
  224 |   return new Promise<string>(resolve=>{const r=new FileReader();r.onload=()=>resolve((r.result as string).split(',')[1]);r.readAsDataURL(blob)});
  225 |  },format);
  226 |  const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
  227 |  const file=await (await waiting).createReadStream();const chunks:Buffer[]=[];for await(const chunk of file!)chunks.push(Buffer.from(chunk));
  228 |  const bytes=Buffer.concat(chunks),meta=await sharp(bytes).metadata();
  229 |  expect(meta.width).toBe(1280);expect(meta.height).toBe(720);
  230 |  expect(bytes.equals(Buffer.from(expected,'base64'))).toBe(true);
  231 | });
  232 | 
  233 | test('fechar durante codificação impede download tardio',async({page})=>{
  234 |  await open(page,'?mode=export');
  235 |  await page.evaluate(()=>{
  236 |   const encode=HTMLCanvasElement.prototype.toBlob;
  237 |   HTMLCanvasElement.prototype.toBlob=function(...args:Parameters<typeof encode>){Object.assign(window,{finishEncode:()=>encode.apply(this,args)})};
  238 |  });
  239 |  const downloads:string[]=[];page.on('download',d=>downloads.push(d.suggestedFilename()));
  240 |  await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
  241 |  await page.waitForFunction(()=>Boolean((window as any).finishEncode));
  242 |  await page.getByRole('button',{name:'Cancelar e fechar',exact:true}).click();
  243 |  await page.evaluate(async()=>{(window as any).finishEncode();await new Promise(resolve=>setTimeout(resolve,100))});
  244 |  expect(downloads).toEqual([]);await expect(page.getByText('Fechado',{exact:true})).toBeVisible();
  245 | });
  246 | 
  247 | test('loadBrief completa cena e opções antigas sem regravar o original',async({page})=>{
  248 |  await open(page,'?mode=persistence');
  249 |  const result=await page.evaluate(async()=>{
  250 |   const storage=await import('/src/lib/storage.ts');await storage.listProjects();
  251 |   const req=indexedDB.open('thumbnail-studio-local',2),db=await new Promise<IDBDatabase>((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  252 |   const original={description:'Rascunho antigo sintético',attachments:[],scene:{people:2,who:'Dupla',futureScene:'preservar'},composer:{model:'modelo-antigo'},futureField:{preserve:true}};
  253 |   await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(original,'brief-v1');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)});
  254 |   const loaded=await storage.loadBrief();
  255 |   const raw=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get('brief-v1');r.onsuccess=()=>resolve(r.result)});
  256 |   const {sceneParts}=await import('/src/lib/scene.ts');const parts=sceneParts(loaded.scene!);db.close();
  257 |   return {loaded,parts,unchanged:JSON.stringify(raw)===JSON.stringify(original)};
  258 |  });
  259 |  expect(result.unchanged).toBe(true);expect(result.loaded.description).toBe('Rascunho antigo sintético');
  260 |  expect(result.loaded.scene?.extras).toEqual([]);expect(result.parts).toEqual(['2 pessoas (Dupla)']);
  261 |  expect(result.loaded.composer).toMatchObject({model:'modelo-antigo',quality:'high',exportWidth:1280,textMode:'without-text',text:''});
  262 |  expect((result.loaded as any).futureField).toEqual({preserve:true});expect((result.loaded.scene as any).futureScene).toBe('preservar');
  263 | });
  264 | 
  265 | test('loadBrief rejeita corrupção grave e preserva cada registro original',async({page})=>{
  266 |  await open(page,'?mode=persistence');
  267 |  const results=await page.evaluate(async()=>{
  268 |   const storage=await import('/src/lib/storage.ts');await storage.listProjects();
  269 |   const req=indexedDB.open('thumbnail-studio-local',2),db=await new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result)});
  270 |   const cases=[null,{scene:null},{scene:{extras:'incorreto'}},{scene:{extras:['válido',12]}},{attachments:{}},{attachments:[{id:'a',name:'roteiro',kind:'script',content:7}]},{description:42},{composer:{exportWidth:999}}];
  271 |   const results=[];
  272 |   for(const original of cases){
  273 |    await new Promise<void>(resolve=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(original,'brief-v1');tx.oncomplete=()=>resolve()});
  274 |    let error='';try{await storage.loadBrief()}catch(e){error=(e as Error).message}
  275 |    const raw=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get('brief-v1');r.onsuccess=()=>resolve(r.result)});
  276 |    results.push({error,unchanged:JSON.stringify(raw)===JSON.stringify(original)});
  277 |   }
  278 |   db.close();return results;
  279 |  });
> 280 |  expect(results).toHaveLength(8);for(const result of results){expect(result.error).toContain('dados inválidos');expect(result.error).toContain('original foi preservado');expect(result.unchanged).toBe(true);}
      |                                                                                    ^ Error: expect(received).toContain(expected) // indexOf
  281 | });
  282 | 
```