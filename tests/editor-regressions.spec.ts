import {test,expect,type Page} from '@playwright/test';
import sharp from 'sharp';

// Dados inteiramente sintéticos; todo acesso à API é interceptado antes da navegação.
const image=await sharp({create:{width:1280,height:720,channels:3,background:{r:100,g:140,b:200}}}).png().toBuffer();
async function open(page:Page,query=''){
 await page.goto('/tests/fixtures/editor-audit.html'+query,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>Boolean((window as any).audit));
 // O placeholder de 640 px do fixture de máscara precisa ter a mesma adaptação
 // da SceneCanvas real; não alteramos o fixture original nem o CSS do produto.
 if(query.includes('mode=area'))await page.addStyleTag({content:'.area-stack > div:first-child{max-width:100%;height:auto!important;aspect-ratio:16/9}'});
}
test.beforeEach(async({page,baseURL})=>{
 // Só o servidor da própria suíte (5174 no padrão, 5186 no QA) responde; o resto é rede externa.
 const own=new URL(baseURL??'http://127.0.0.1:5174').origin;
 await page.route(url=>/^https?:$/.test(url.protocol)&&url.origin!==own,r=>r.fulfill({status:503,body:'Rede externa bloqueada pela auditoria'}));
 await page.route('**/api/**',r=>r.fulfill({status:503,json:{error:'API isolada pela auditoria'}}));
 await page.route('**/assets/*.png',r=>r.fulfill({contentType:'image/png',body:image}));
 await page.route(/\/src\/lib\/faces\.ts(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript',body:`export async function detectFaces(){return []} export function faceProtection(b){return b}` }));
});

test('projeto sem versões e referência removida continua editável e exportável',async({page})=>{
 await open(page,'?empty');
 await expect(page.getByLabel('Texto da thumbnail')).toBeVisible();
 if(await page.getByRole('button',{name:'Comparar',exact:true}).isVisible()){
  await page.getByRole('button',{name:'Comparar',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Nenhuma versão salva');
  await page.getByRole('button',{name:'Fechar',exact:true}).click();
 }
 await page.getByRole('button',{name:'Baixar',exact:true}).click();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
 expect((await download).suggestedFilename()).toMatch(/\.png$/);
});

test('editar imediatamente após desfazer cria novo passo recuperável',async({page})=>{
 await page.addInitScript(()=>{Date.now=()=>1000});
 await open(page);
 const text=page.getByLabel('Texto da thumbnail'),original=await text.inputValue();
 await text.fill('PRIMEIRA');await page.getByRole('button',{name:'Desfazer edição'}).click();
 await expect(text).toHaveValue(original);
 await text.fill('SEGUNDA');
 await expect(page.getByRole('button',{name:'Desfazer edição'})).toBeEnabled();
 await page.getByRole('button',{name:'Desfazer edição'}).click();
 await expect(text).toHaveValue(original);
});

test('logo decodificado depois de outra edição conserva o texto mais recente',async({page})=>{
 await page.addInitScript(()=>{
  const decode=window.createImageBitmap.bind(window);
  window.createImageBitmap=((...args:any[])=>new Promise(resolve=>Object.assign(window,{finishLogo:async()=>resolve(await (decode as any)(...args))}))) as any;
 });
 await open(page);
 await page.getByLabel('Adicionar logo').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:image});
 await page.getByLabel('Texto da thumbnail').fill('TEXTO QUE DEVE SOBREVIVER');
 await page.evaluate(()=>(window as any).finishLogo());
 await expect(page.getByRole('heading',{name:'Seu logo'})).toBeVisible();
 await page.getByLabel('Selecionar camada').selectOption({index:1});
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('TEXTO QUE DEVE SOBREVIVER');
 await page.getByRole('button',{name:'Desfazer edição'}).click();
 await expect(page.getByLabel('Selecionar camada').locator('option',{hasText:'Logo'})).toHaveCount(0);
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('TEXTO QUE DEVE SOBREVIVER');
});

test('área totalmente protegida continua máscara preta em vez de virar área oposta',async({page})=>{
 await open(page,'?mode=area');
 await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
 await page.getByRole('button',{name:'Proteger rosto',exact:true}).click();
 await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
 const result=await page.evaluate(async()=>{
  const r=(window as any).maskResult;
  if(!r.mask)return {share:r.share,pixels:[]};
  const i=new Image();i.src=r.mask;await i.decode();
  const c=document.createElement('canvas');c.width=1280;c.height=720;const ctx=c.getContext('2d')!;ctx.drawImage(i,0,0);
  return {share:r.share,pixels:[100,1100].map(x=>ctx.getImageData(x,360,1,1).data[0])};
 });
 expect(result.share).toBe(0);expect(result.pixels).toEqual([0,0]);
});

test('proteção restaurada é visível e responde a substituição e remoção externas',async({page})=>{
 await open(page,'?mode=area');
 await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d')!;x.fillStyle='black';x.fillRect(0,0,1280,720);x.fillStyle='white';x.fillRect(0,0,640,720);
  (window as any).audit.setProtect(c.toDataURL());
 });
 const alpha=()=>page.locator('.area-overlay').nth(1).evaluate((c:HTMLCanvasElement)=>c.getContext('2d')!.getImageData(100,360,1,1).data[3]);
 await expect.poll(alpha).toBe(255);
 await page.evaluate(()=>(window as any).audit.setProtect(null));
 await expect.poll(alpha).toBe(0);
});

test('cancelar pinça não confirma uma transformação',async({page})=>{
 await open(page,'?mode=canvas');
 const canvas=page.locator('.scene'),box=(await canvas.boundingBox())!;
 await canvas.evaluate((el,b)=>{
  (el as HTMLElement).setPointerCapture=()=>{};
  const send=(type:string,id:number,dx:number)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:b.x+b.width/2+dx,clientY:b.y+b.height/2}));
  send('pointerdown',1,-30);send('pointerdown',2,30);send('pointermove',2,60);send('pointercancel',2,60);
 },box);
 expect(await page.evaluate(()=>(window as any).transforms??[])).toEqual([]);
});

test('transição de arrasto para pinça preserva o deslocamento e confirma uma vez',async({page})=>{
 await open(page,'?mode=canvas');
 const canvas=page.locator('.scene'),box=(await canvas.boundingBox())!;
 const before=await page.evaluate(()=>(window as any).audit.scene.shapes[0].x);
 await canvas.evaluate((el,b)=>{
  (el as HTMLElement).setPointerCapture=()=>{};
  const send=(type:string,id:number,dx:number)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:b.x+b.width/2+dx,clientY:b.y+b.height/2}));
  send('pointerdown',1,0);send('pointermove',1,40);send('pointerdown',2,100);send('pointermove',2,100);send('pointerup',2,100);send('pointerup',1,40);
 },box);
 const result=await page.evaluate(()=>({patches:(window as any).transforms,shape:(window as any).audit.scene.shapes[0]}));
 expect(result.patches).toHaveLength(1);expect(result.shape.x).toBe(before+80);
});

test('exclusão abortada rejeita sem ficar pendente e conserva o projeto',async({page})=>{
 await open(page,'?mode=persistence');
 await expect(page.locator('output')).toHaveText('Salvo neste navegador');
 const result=await page.evaluate(async()=>{
  const s=await import('/src/lib/storage.ts');
  const remove=IDBObjectStore.prototype.delete;
  IDBObjectStore.prototype.delete=function(key){const r=remove.call(this,key);r.addEventListener('success',()=>this.transaction.abort());return r};
  const outcome=await Promise.race([s.deleteProject('editor-audit').then(()=> 'resolved',()=> 'rejected'),new Promise(resolve=>setTimeout(()=>resolve('pending'),500))]);
  IDBObjectStore.prototype.delete=remove;
  return {outcome,count:(await s.listProjects()).length};
 });
 expect(result).toEqual({outcome:'rejected',count:1});
});

test('persistência recupera após falha sem perder o estado atual',async({page})=>{
 await open(page,'?mode=persistence');
 await expect(page.locator('output')).toHaveText('Salvo neste navegador');
 await page.evaluate(()=>{
  const tx=IDBDatabase.prototype.transaction;let failed=false;
  IDBDatabase.prototype.transaction=function(...args:Parameters<typeof tx>){if(!failed&&args[0]==='projects'&&args[1]==='readwrite'){failed=true;throw new DOMException('Fixture','QuotaExceededError')}return tx.apply(this,args)};
  const a=(window as any).audit;a.setProject({...a.project,title:'A recuperar'});
 });
 await expect(page.locator('output')).toContainText('Não salvo');
 await page.getByRole('button',{name:'Salvar',exact:true}).click();
 await expect(page.locator('output')).toHaveText('Salvo neste navegador');
 const title=await page.evaluate(async()=>{const s=await import('/src/lib/storage.ts');return (await s.listProjects())[0].title});
 expect(title).toBe('A recuperar');
});

test('fallback de ajustes de pixels corresponde ao filtro nativo',async({page})=>{
 await open(page,'?mode=persistence');
 const result=await page.evaluate(async()=>{
  const {renderScene}=await import('/src/lib/renderer.ts');
  const scene={...(window as any).audit.project.scene,texts:[],contrast:1.3,saturation:.5,brightness:.7,warmth:0};
  const a=document.createElement('canvas'),b=document.createElement('canvas');await renderScene(a,scene);
  const desc=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'filter')!;
  delete (CanvasRenderingContext2D.prototype as any).filter;
  try{await renderScene(b,scene)}finally{Object.defineProperty(CanvasRenderingContext2D.prototype,'filter',desc)}
  const sample=(c:HTMLCanvasElement)=>[...c.getContext('2d')!.getImageData(640,360,1,1).data];
  return {native:sample(a),fallback:sample(b)};
 });
 result.native.forEach((v,i)=>expect(Math.abs(v-result.fallback[i])).toBeLessThanOrEqual(2));
});

test('trocar a cena invalida resultado preparado',async({page})=>{
 await page.route('**/api/**',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path.endsWith('/config'))return r.fulfill({json:{token:'fixture',models:[]}});
  if(path.endsWith('/image'))return r.fulfill({contentType:'image/png',body:image});
  if(r.request().method()==='POST')return r.fulfill({json:{id:r.request().postDataJSON().requestId,status:'succeeded',actualMethod:'conventional'}});
  return r.fulfill({json:{neuralAvailable:false}});
 });
 await open(page,'?mode=export');
 await page.getByLabel('Resolução de exportação').selectOption('1920');
 await page.getByRole('button',{name:'Preparar upscale · sem créditos'}).click();
 await expect(page.getByRole('button',{name:'Aprovar e baixar'})).toBeVisible();
 await page.evaluate(()=>{const a=(window as any).audit;const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d')!;x.fillStyle='red';x.fillRect(0,0,1280,720);a.setProject({...a.project,scene:{...a.project.scene,background:c.toDataURL(),texts:[]}})});
 await expect(page.getByRole('button',{name:'Preparar upscale · sem créditos'})).toBeVisible();
});

test('limites de escala respeitam altura de logos estreitos e dimensão máxima de formas',async({page})=>{
 await open(page,'?mode=persistence');
 const result=await page.evaluate(async()=>{
  const {scaleUniform}=await import('/src/lib/transform.ts');
  const {createShape}=await import('/src/lib/model.ts');
  return {logo:scaleUniform('logo',{id:'logo',src:'',ratio:.01,width:5,x:100,y:100},2),shape:scaleUniform('shape',{...createShape('rect'),width:30,height:1200},2)};
 });
 expect.soft(result.logo.width!/.01).toBeLessThanOrEqual(720);
 expect.soft(result.shape.height!).toBeLessThanOrEqual(1200);
});

test('flush grava a atualização recebida enquanto a escrita anterior está pendente',async({page})=>{
 await open(page,'?mode=persistence');
 await expect(page.locator('output')).toHaveText('Salvo neste navegador');
 await page.evaluate(()=>{
  const transaction=IDBDatabase.prototype.transaction;let triggered=false;
  IDBDatabase.prototype.transaction=function(...args:Parameters<typeof transaction>){
   const tx=transaction.apply(this,args);
   if(!triggered&&args[0]==='projects'&&args[1]==='readwrite'){
    triggered=true;
    Object.defineProperty(tx,'oncomplete',{set(callback){tx.addEventListener('complete',event=>setTimeout(()=>callback.call(tx,event),100))}});
    const a=(window as any).audit;a.setProject({...a.project,title:'Atualização durante escrita'});
   }
   return tx;
  };
  const a=(window as any).audit;a.setProject({...a.project,title:'Primeira escrita'});
 });
 await expect.poll(()=>page.evaluate(()=>(window as any).audit.project.title)).toBe('Atualização durante escrita');
 await page.evaluate(()=>(window as any).audit.guard.current());
 const result=await page.evaluate(async()=>{const s=await import('/src/lib/storage.ts');return (await s.listProjects())[0].title});
 expect(result).toBe('Atualização durante escrita');
});

test('resultado tardio da detecção não desfaz uma proteção manual removida',async({page})=>{
 await page.route(/\/src\/lib\/faces\.ts(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript',body:`export function detectFaces(){return new Promise(resolve=>{window.finishFaces=()=>resolve([{cx:300,cy:300,rx:100,ry:100}])})} export function faceProtection(b){return b}` }));
 await open(page,'?mode=area');
 await page.waitForFunction(()=>Boolean((window as any).finishFaces));
 await page.getByRole('button',{name:'Proteger rosto',exact:true}).click();
 await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
 await page.getByRole('button',{name:'Limpar proteção',exact:true}).click();
 await page.evaluate(()=>(window as any).finishFaces());
 await expect(page.getByRole('button',{name:'Limpar proteção',exact:true})).toBeDisabled();
 expect(await page.evaluate(()=>(window as any).maskResult.info.protectedShare)).toBe(0);
});

for(const format of ['png','jpeg'] as const)test(`exportação ${format} contém as camadas atuais e dimensões reais`,async({page})=>{
 await open(page,'?mode=export');
 await page.getByLabel('Formato de exportação').selectOption(format);
 const expected=await page.evaluate(async format=>{
  const {exportScene}=await import('/src/lib/renderer.ts');
  const blob=await exportScene((window as any).audit.project.scene,format);
  return new Promise<string>(resolve=>{const r=new FileReader();r.onload=()=>resolve((r.result as string).split(',')[1]);r.readAsDataURL(blob)});
 },format);
 const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
 const file=await (await waiting).createReadStream();const chunks:Buffer[]=[];for await(const chunk of file!)chunks.push(Buffer.from(chunk));
 const bytes=Buffer.concat(chunks),meta=await sharp(bytes).metadata();
 expect(meta.width).toBe(1280);expect(meta.height).toBe(720);
 expect(bytes.equals(Buffer.from(expected,'base64'))).toBe(true);
});

test('fechar durante codificação impede download tardio',async({page})=>{
 await open(page,'?mode=export');
 await page.evaluate(()=>{
  const encode=HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob=function(...args:Parameters<typeof encode>){Object.assign(window,{finishEncode:()=>encode.apply(this,args)})};
 });
 const downloads:string[]=[];page.on('download',d=>downloads.push(d.suggestedFilename()));
 await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
 await page.waitForFunction(()=>Boolean((window as any).finishEncode));
 await page.getByRole('button',{name:'Cancelar e fechar',exact:true}).click();
 await page.evaluate(async()=>{(window as any).finishEncode();await new Promise(resolve=>setTimeout(resolve,100))});
 expect(downloads).toEqual([]);await expect(page.getByText('Fechado',{exact:true})).toBeVisible();
});

test('loadBrief completa cena e opções antigas sem regravar o original',async({page})=>{
 await open(page,'?mode=persistence');
 const result=await page.evaluate(async()=>{
  const storage=await import('/src/lib/storage.ts');await storage.listProjects();
  const req=indexedDB.open('thumbnail-studio-local',2),db=await new Promise<IDBDatabase>((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const original={description:'Rascunho antigo sintético',attachments:[],scene:{people:2,who:'Dupla',futureScene:'preservar'},composer:{model:'modelo-antigo'},futureField:{preserve:true}};
  await new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(original,'brief-v1');tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)});
  const loaded=await storage.loadBrief();
  const raw=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get('brief-v1');r.onsuccess=()=>resolve(r.result)});
  const {sceneParts}=await import('/src/lib/scene.ts');const parts=sceneParts(loaded.scene!);db.close();
  return {loaded,parts,unchanged:JSON.stringify(raw)===JSON.stringify(original)};
 });
 expect(result.unchanged).toBe(true);expect(result.loaded.description).toBe('Rascunho antigo sintético');
 expect(result.loaded.scene?.extras).toEqual([]);expect(result.parts).toEqual(['2 pessoas (Dupla)']);
 expect(result.loaded.composer).toMatchObject({model:'modelo-antigo',quality:'high',exportWidth:1280,textMode:'without-text',text:''});
 expect((result.loaded as any).futureField).toEqual({preserve:true});expect((result.loaded.scene as any).futureScene).toBe('preservar');
});

test('loadBrief rejeita corrupção grave e preserva cada registro original',async({page})=>{
 await open(page,'?mode=persistence');
 const results=await page.evaluate(async()=>{
  const storage=await import('/src/lib/storage.ts');await storage.listProjects();
  const req=indexedDB.open('thumbnail-studio-local',2),db=await new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result)});
  const cases=[null,{scene:null},{scene:{extras:'incorreto'}},{scene:{extras:['válido',12]}},{attachments:{}},{attachments:[{id:'a',name:'roteiro',kind:'script',content:7}]},{description:42},{composer:{exportWidth:999}}];
  const results=[];
  for(const original of cases){
   await new Promise<void>(resolve=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(original,'brief-v1');tx.oncomplete=()=>resolve()});
   let error='';try{await storage.loadBrief()}catch(e){error=(e as Error).message}
   const raw=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get('brief-v1');r.onsuccess=()=>resolve(r.result)});
   results.push({error,unchanged:JSON.stringify(raw)===JSON.stringify(original)});
  }
  db.close();return results;
 });
 expect(results).toHaveLength(8);for(const result of results){expect(result.error).toContain('dados inválidos');expect(result.error).toContain('original foi preservado');expect(result.unchanged).toBe(true);}
 // O App existente captura a rejeição antes de montar a Home e de habilitar autosave.
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await expect(page.getByRole('alert').filter({hasText:'Não foi possível recuperar o rascunho'})).toBeVisible();
 await expect(page.getByRole('textbox',{name:/Conte o que acontece no vídeo/})).toHaveCount(0);
 const raw=await page.evaluate(async()=>{
  const req=indexedDB.open('thumbnail-studio-local',2),db=await new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result)});
  const raw=await new Promise(resolve=>{const r=db.transaction('drafts').objectStore('drafts').get('brief-v1');r.onsuccess=()=>resolve(r.result)});db.close();return raw;
 });
 expect(raw).toEqual({composer:{exportWidth:999}});
});
