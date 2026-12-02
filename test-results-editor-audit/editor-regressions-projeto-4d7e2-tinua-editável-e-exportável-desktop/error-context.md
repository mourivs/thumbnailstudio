# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: editor-regressions.spec.ts >> projeto sem versões e referência removida continua editável e exportável
- Location: tests\editor-regressions.spec.ts:19:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByLabel('Texto da thumbnail')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByLabel('Texto da thumbnail') with timeout 5000ms
  - waiting for getByLabel('Texto da thumbnail')

```

# Test source

```ts
  1   | import {test,expect,type Page} from '@playwright/test';
  2   | import sharp from 'sharp';
  3   | 
  4   | // Dados inteiramente sintéticos; todo acesso à API é interceptado antes da navegação.
  5   | const image=await sharp({create:{width:1280,height:720,channels:3,background:{r:100,g:140,b:200}}}).png().toBuffer();
  6   | async function open(page:Page,query=''){
  7   |  await page.goto('/tests/fixtures/editor-audit.html'+query,{waitUntil:'domcontentloaded'});
  8   |  await page.waitForFunction(()=>Boolean((window as any).audit));
  9   |  // O placeholder de 640 px do fixture de máscara precisa ter a mesma adaptação
  10  |  // da SceneCanvas real; não alteramos o fixture original nem o CSS do produto.
  11  |  if(query.includes('mode=area'))await page.addStyleTag({content:'.area-stack > div:first-child{max-width:100%;height:auto!important;aspect-ratio:16/9}'});
  12  | }
  13  | test.beforeEach(async({page})=>{
  14  |  await page.route('**/api/**',r=>r.fulfill({status:503,json:{error:'API isolada pela auditoria'}}));
  15  |  await page.route('**/assets/*.png',r=>r.fulfill({contentType:'image/png',body:image}));
  16  |  await page.route(/\/src\/lib\/faces\.ts(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript',body:`export async function detectFaces(){return []} export function faceProtection(b){return b}` }));
  17  | });
  18  | 
  19  | test('projeto sem versões e referência removida continua editável e exportável',async({page})=>{
  20  |  await open(page,'?empty');
> 21  |  await expect(page.getByLabel('Texto da thumbnail')).toBeVisible();
      |                                                      ^ Error: expect(locator).toBeVisible() failed
  22  |  if(await page.getByRole('button',{name:'Comparar',exact:true}).isVisible()){
  23  |   await page.getByRole('button',{name:'Comparar',exact:true}).click();
  24  |   await expect(page.getByRole('dialog')).toContainText('Nenhuma versão salva');
  25  |   await page.getByRole('button',{name:'Fechar',exact:true}).click();
  26  |  }
  27  |  await page.getByRole('button',{name:'Baixar',exact:true}).click();
  28  |  const download=page.waitForEvent('download');
  29  |  await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();
  30  |  expect((await download).suggestedFilename()).toMatch(/\.png$/);
  31  | });
  32  | 
  33  | test('editar imediatamente após desfazer cria novo passo recuperável',async({page})=>{
  34  |  await page.addInitScript(()=>{Date.now=()=>1000});
  35  |  await open(page);
  36  |  const text=page.getByLabel('Texto da thumbnail'),original=await text.inputValue();
  37  |  await text.fill('PRIMEIRA');await page.getByRole('button',{name:'Desfazer edição'}).click();
  38  |  await expect(text).toHaveValue(original);
  39  |  await text.fill('SEGUNDA');
  40  |  await expect(page.getByRole('button',{name:'Desfazer edição'})).toBeEnabled();
  41  |  await page.getByRole('button',{name:'Desfazer edição'}).click();
  42  |  await expect(text).toHaveValue(original);
  43  | });
  44  | 
  45  | test('logo decodificado depois de outra edição conserva o texto mais recente',async({page})=>{
  46  |  await page.addInitScript(()=>{
  47  |   const decode=window.createImageBitmap.bind(window);
  48  |   window.createImageBitmap=((...args:any[])=>new Promise(resolve=>Object.assign(window,{finishLogo:async()=>resolve(await (decode as any)(...args))}))) as any;
  49  |  });
  50  |  await open(page);
  51  |  await page.getByLabel('Adicionar logo').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:image});
  52  |  await page.getByLabel('Texto da thumbnail').fill('TEXTO QUE DEVE SOBREVIVER');
  53  |  await page.evaluate(()=>(window as any).finishLogo());
  54  |  await expect(page.getByRole('heading',{name:'Seu logo'})).toBeVisible();
  55  |  await page.getByLabel('Selecionar camada').selectOption({index:1});
  56  |  await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('TEXTO QUE DEVE SOBREVIVER');
  57  |  await page.getByRole('button',{name:'Desfazer edição'}).click();
  58  |  await expect(page.getByLabel('Selecionar camada').locator('option',{hasText:'Logo'})).toHaveCount(0);
  59  |  await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('TEXTO QUE DEVE SOBREVIVER');
  60  | });
  61  | 
  62  | test('área totalmente protegida continua máscara preta em vez de virar área oposta',async({page})=>{
  63  |  await open(page,'?mode=area');
  64  |  await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
  65  |  await page.getByRole('button',{name:'Proteger rosto',exact:true}).click();
  66  |  await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
  67  |  const result=await page.evaluate(async()=>{
  68  |   const r=(window as any).maskResult;
  69  |   if(!r.mask)return {share:r.share,pixels:[]};
  70  |   const i=new Image();i.src=r.mask;await i.decode();
  71  |   const c=document.createElement('canvas');c.width=1280;c.height=720;const ctx=c.getContext('2d')!;ctx.drawImage(i,0,0);
  72  |   return {share:r.share,pixels:[100,1100].map(x=>ctx.getImageData(x,360,1,1).data[0])};
  73  |  });
  74  |  expect(result.share).toBe(0);expect(result.pixels).toEqual([0,0]);
  75  | });
  76  | 
  77  | test('proteção restaurada é visível e responde a substituição e remoção externas',async({page})=>{
  78  |  await open(page,'?mode=area');
  79  |  await page.evaluate(()=>{
  80  |   const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d')!;x.fillStyle='black';x.fillRect(0,0,1280,720);x.fillStyle='white';x.fillRect(0,0,640,720);
  81  |   (window as any).audit.setProtect(c.toDataURL());
  82  |  });
  83  |  const alpha=()=>page.locator('.area-overlay').nth(1).evaluate((c:HTMLCanvasElement)=>c.getContext('2d')!.getImageData(100,360,1,1).data[3]);
  84  |  await expect.poll(alpha).toBe(255);
  85  |  await page.evaluate(()=>(window as any).audit.setProtect(null));
  86  |  await expect.poll(alpha).toBe(0);
  87  | });
  88  | 
  89  | test('cancelar pinça não confirma uma transformação',async({page})=>{
  90  |  await open(page,'?mode=canvas');
  91  |  const canvas=page.locator('.scene'),box=(await canvas.boundingBox())!;
  92  |  await canvas.evaluate((el,b)=>{
  93  |   (el as HTMLElement).setPointerCapture=()=>{};
  94  |   const send=(type:string,id:number,dx:number)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:b.x+b.width/2+dx,clientY:b.y+b.height/2}));
  95  |   send('pointerdown',1,-30);send('pointerdown',2,30);send('pointermove',2,60);send('pointercancel',2,60);
  96  |  },box);
  97  |  expect(await page.evaluate(()=>(window as any).transforms??[])).toEqual([]);
  98  | });
  99  | 
  100 | test('transição de arrasto para pinça preserva o deslocamento e confirma uma vez',async({page})=>{
  101 |  await open(page,'?mode=canvas');
  102 |  const canvas=page.locator('.scene'),box=(await canvas.boundingBox())!;
  103 |  const before=await page.evaluate(()=>(window as any).audit.scene.shapes[0].x);
  104 |  await canvas.evaluate((el,b)=>{
  105 |   (el as HTMLElement).setPointerCapture=()=>{};
  106 |   const send=(type:string,id:number,dx:number)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',clientX:b.x+b.width/2+dx,clientY:b.y+b.height/2}));
  107 |   send('pointerdown',1,0);send('pointermove',1,40);send('pointerdown',2,100);send('pointermove',2,100);send('pointerup',2,100);send('pointerup',1,40);
  108 |  },box);
  109 |  const result=await page.evaluate(()=>({patches:(window as any).transforms,shape:(window as any).audit.scene.shapes[0]}));
  110 |  expect(result.patches).toHaveLength(1);expect(result.shape.x).toBe(before+80);
  111 | });
  112 | 
  113 | test('exclusão abortada rejeita sem ficar pendente e conserva o projeto',async({page})=>{
  114 |  await open(page,'?mode=persistence');
  115 |  await expect(page.locator('output')).toHaveText('Salvo neste navegador');
  116 |  const result=await page.evaluate(async()=>{
  117 |   const s=await import('/src/lib/storage.ts');
  118 |   const remove=IDBObjectStore.prototype.delete;
  119 |   IDBObjectStore.prototype.delete=function(key){const r=remove.call(this,key);r.addEventListener('success',()=>this.transaction.abort());return r};
  120 |   const outcome=await Promise.race([s.deleteProject('editor-audit').then(()=> 'resolved',()=> 'rejected'),new Promise(resolve=>setTimeout(()=>resolve('pending'),500))]);
  121 |   IDBObjectStore.prototype.delete=remove;
```