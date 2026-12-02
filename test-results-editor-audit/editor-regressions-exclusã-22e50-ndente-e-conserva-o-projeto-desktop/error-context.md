# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: editor-regressions.spec.ts >> exclusão abortada rejeita sem ficar pendente e conserva o projeto
- Location: tests\editor-regressions.spec.ts:113:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

  Object {
    "count": 1,
-   "outcome": "rejected",
+   "outcome": "pending",
  }
```

# Page snapshot

```yaml
- generic [ref=e2]:
  - status [ref=e3]: Salvo neste navegador
  - button "Salvar" [ref=e4] [cursor=pointer]
```

# Test source

```ts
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
  122 |   return {outcome,count:(await s.listProjects()).length};
  123 |  });
> 124 |  expect(result).toEqual({outcome:'rejected',count:1});
      |                 ^ Error: expect(received).toEqual(expected) // deep equality
  125 | });
  126 | 
  127 | test('persistência recupera após falha sem perder o estado atual',async({page})=>{
  128 |  await open(page,'?mode=persistence');
  129 |  await expect(page.locator('output')).toHaveText('Salvo neste navegador');
  130 |  await page.evaluate(()=>{
  131 |   const tx=IDBDatabase.prototype.transaction;let failed=false;
  132 |   IDBDatabase.prototype.transaction=function(...args:Parameters<typeof tx>){if(!failed&&args[0]==='projects'&&args[1]==='readwrite'){failed=true;throw new DOMException('Fixture','QuotaExceededError')}return tx.apply(this,args)};
  133 |   const a=(window as any).audit;a.setProject({...a.project,title:'A recuperar'});
  134 |  });
  135 |  await expect(page.locator('output')).toContainText('Não salvo');
  136 |  await page.getByRole('button',{name:'Salvar',exact:true}).click();
  137 |  await expect(page.locator('output')).toHaveText('Salvo neste navegador');
  138 |  const title=await page.evaluate(async()=>{const s=await import('/src/lib/storage.ts');return (await s.listProjects())[0].title});
  139 |  expect(title).toBe('A recuperar');
  140 | });
  141 | 
  142 | test('fallback de ajustes de pixels corresponde ao filtro nativo',async({page})=>{
  143 |  await open(page,'?mode=persistence');
  144 |  const result=await page.evaluate(async()=>{
  145 |   const {renderScene}=await import('/src/lib/renderer.ts');
  146 |   const scene={...(window as any).audit.project.scene,texts:[],contrast:1.3,saturation:.5,brightness:.7,warmth:0};
  147 |   const a=document.createElement('canvas'),b=document.createElement('canvas');await renderScene(a,scene);
  148 |   const desc=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'filter')!;
  149 |   delete (CanvasRenderingContext2D.prototype as any).filter;
  150 |   try{await renderScene(b,scene)}finally{Object.defineProperty(CanvasRenderingContext2D.prototype,'filter',desc)}
  151 |   const sample=(c:HTMLCanvasElement)=>[...c.getContext('2d')!.getImageData(640,360,1,1).data];
  152 |   return {native:sample(a),fallback:sample(b)};
  153 |  });
  154 |  result.native.forEach((v,i)=>expect(Math.abs(v-result.fallback[i])).toBeLessThanOrEqual(2));
  155 | });
  156 | 
  157 | test('trocar a cena invalida resultado preparado',async({page})=>{
  158 |  await page.route('**/api/**',r=>{
  159 |   const path=new URL(r.request().url()).pathname;
  160 |   if(path.endsWith('/config'))return r.fulfill({json:{token:'fixture',models:[]}});
  161 |   if(path.endsWith('/image'))return r.fulfill({contentType:'image/png',body:image});
  162 |   if(r.request().method()==='POST')return r.fulfill({json:{id:r.request().postDataJSON().requestId,status:'succeeded',actualMethod:'conventional'}});
  163 |   return r.fulfill({json:{neuralAvailable:false}});
  164 |  });
  165 |  await open(page,'?mode=export');
  166 |  await page.getByLabel('Resolução de exportação').selectOption('1920');
  167 |  await page.getByRole('button',{name:'Preparar upscale · sem créditos'}).click();
  168 |  await expect(page.getByRole('button',{name:'Aprovar e baixar'})).toBeVisible();
  169 |  await page.evaluate(()=>{const a=(window as any).audit;const c=document.createElement('canvas');c.width=1280;c.height=720;const x=c.getContext('2d')!;x.fillStyle='red';x.fillRect(0,0,1280,720);a.setProject({...a.project,scene:{...a.project.scene,background:c.toDataURL(),texts:[]}})});
  170 |  await expect(page.getByRole('button',{name:'Preparar upscale · sem créditos'})).toBeVisible();
  171 | });
  172 | 
  173 | test('limites de escala respeitam altura de logos estreitos e dimensão máxima de formas',async({page})=>{
  174 |  await open(page,'?mode=persistence');
  175 |  const result=await page.evaluate(async()=>{
  176 |   const {scaleUniform}=await import('/src/lib/transform.ts');
  177 |   const {createShape}=await import('/src/lib/model.ts');
  178 |   return {logo:scaleUniform('logo',{id:'logo',src:'',ratio:.01,width:5,x:100,y:100},2),shape:scaleUniform('shape',{...createShape('rect'),width:30,height:1200},2)};
  179 |  });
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
```