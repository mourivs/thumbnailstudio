import {test,expect} from '../design/auditoria-integral/qa-final-network';
import fs from 'node:fs/promises';
import sharp from 'sharp';

test('upscale 4K preserva camadas, permite comparar e exporta dimensões reais sem geração',async({page})=>{
test.setTimeout(150000);
 let paid=0,upscales=0;const source=await fs.readFile('public/assets/burger-demo.png');const output=await sharp(source).resize(3840,2160,{fit:'inside'}).png().toBuffer();
 await page.route('**/api/generation/config',route=>route.fulfill({json:{token:'test',models:[],budgetUsd:0,reservedUsd:0,requestsUsed:0,maxRequests:0,busy:false}}));
 await page.route('**/api/generation/jobs',route=>{paid++;return route.fulfill({status:500,json:{error:'Não chamar geração'}});});
 await page.route('**/api/generation/upscale**',route=>{const req=route.request(),url=new URL(req.url());
  if(url.pathname.endsWith('/image'))return route.fulfill({contentType:'image/png',body:output});
  if(req.method()==='POST'){upscales++;const body=req.postDataJSON();expect(body.width).toBe(3840);expect(body.confirmed).toBe(true);expect(body.image).toMatch(/^data:image/);return route.fulfill({status:202,json:{id:body.requestId,status:'succeeded',actualMethod:'neural',sourceWidth:1280,sourceHeight:720,width:3840,height:2160}});}
  return route.fulfill({json:{neuralAvailable:true,busy:false,model:'realesrgan-x4plus'}});
 });
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Teste de upscale');await page.getByRole('button',{name:'Testar com imagem demo',exact:true}).click();await page.getByRole('button',{name:'Abrir editor demonstrativo'}).click();
 await page.getByLabel('Texto da thumbnail').fill('NÍTIDO EM 4K');const before=await page.locator('.canvas-panel canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());
 await page.getByRole('button',{name:'Baixar',exact:true}).click();await page.getByLabel('Resolução de exportação').selectOption('3840');await page.getByLabel('Método de upscale').selectOption('neural');
 await page.getByRole('button',{name:'Preparar upscale · sem créditos'}).click();await expect(page.getByRole('button',{name:'Aprovar e baixar'})).toBeVisible({timeout:40000});
 await page.getByRole('button',{name:'Ver antes',exact:true}).click();await expect(page.getByAltText(/Antes: fonte/)).toBeVisible();await page.getByRole('button',{name:'Ver resultado',exact:true}).click();
 await page.getByLabel('Zoom 100%').check();await expect(page.locator('.upscale-preview')).toHaveClass(/actual-size/);await page.getByLabel('Zoom 100%').uncheck();
 const overflow=await page.getByRole('dialog').evaluate(el=>el.scrollWidth>el.clientWidth+1);expect(overflow).toBe(false);
 await page.getByRole('dialog').screenshot({path:test.info().outputPath('upscale-dialog.png')});
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'Aprovar e baixar'}).click();const file=await (await download).path();const meta=await sharp(await fs.readFile(file!)).metadata();expect(meta.width).toBe(3840);expect(meta.height).toBe(2160);
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('NÍTIDO EM 4K');expect(await page.locator('.canvas-panel canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL())).toBe(before);expect(paid).toBe(0);expect(upscales).toBe(1);
});

test('fechar durante upscale cancela tarefa e permite voltar a exportar',async({page})=>{
 let cancelled=false;
 await page.route('**/api/generation/config',r=>r.fulfill({json:{token:'test',models:[]}}));
 await page.route('**/api/generation/upscale**',r=>{
  if(r.request().method()==='DELETE'){cancelled=true;return r.fulfill({json:{status:'cancelled'}});}
  if(r.request().method()==='POST')return r.fulfill({status:202,json:{id:r.request().postDataJSON().requestId,status:'running'}});
  return r.fulfill({json:{neuralAvailable:true,status:'running'}});
 });
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Cancelar upscale');await page.getByRole('button',{name:'Testar com imagem demo',exact:true}).click();await page.getByRole('button',{name:'Abrir editor demonstrativo'}).click();await page.getByRole('button',{name:'Baixar',exact:true}).click();await page.getByLabel('Resolução de exportação').selectOption('1920');await page.getByRole('button',{name:'Preparar upscale · sem créditos'}).click();await page.getByRole('button',{name:'Cancelar e fechar'}).click();await expect.poll(()=>cancelled).toBe(true);await page.getByRole('button',{name:'Baixar',exact:true}).click();await expect(page.getByRole('button',{name:'Baixar arquivo',exact:true})).toBeVisible();
});
