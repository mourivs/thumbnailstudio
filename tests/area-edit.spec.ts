import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';

// Respostas simuladas: nenhuma chamada paga. Verifica o contrato de interface da correção em área.
test('correção por IA em área: seleção, revisão, máscara enviada e versão registrada',async({page},info)=>{
 const image=await fs.readFile('public/assets/burger-demo.png');
 let jobId='',reads=0;const posts:any[]=[];
 await page.route('**/api/generation/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname.endsWith('/config'))return route.fulfill({json:{token:'t',budgetUsd:5,reservedUsd:0,maxRequests:null,requestsUsed:posts.length,busy:false,models:[{id:'openai-sunburst',label:'Fornecedor simulado',model:'test',reserveUsd:.5,configured:true,available:posts.length<2}]}});
  if(url.pathname.endsWith('/library'))return route.fulfill({json:{items:[]}});
  if(request.method()==='POST'){const body=request.postDataJSON();posts.push(body);jobId=body.requestId;reads=0;return route.fulfill({status:202,json:{id:jobId,status:'running',model:'test',provider:'test',startedAt:new Date().toISOString(),elapsedMs:0,reservedUsd:.5,hasResult:false,recipeVersion:'thumbnail-v2'}})}
  if(url.pathname.endsWith('/image'))return route.fulfill({contentType:'image/png',body:image});
  reads++;return route.fulfill({json:{id:jobId,status:reads>=2?'succeeded':'running',model:'test',provider:'test',startedAt:new Date().toISOString(),elapsedMs:1500,reservedUsd:.5,hasResult:reads>=2,recipeVersion:'thumbnail-v2'}});
 });
 await page.goto('/');
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Japão: descobri um hambúrguer preto.');
 await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();
 await page.getByRole('checkbox').check();
 await page.getByRole('button',{name:'Gerar uma imagem',exact:true}).click();
 await expect(page.locator('.editor-demo-note')).toContainText('Imagem gerada por IA');

 const select=page.getByRole('button',{name:'Selecionar área para IA',exact:true});
 await select.click();
 await expect(page.getByRole('status').filter({hasText:'Nenhuma área selecionada'})).toBeVisible();
 await page.getByRole('button',{name:'Metade esquerda',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Área selecionada: 50%'})).toBeVisible();

 // Pincel: um traço sobre o canvas acrescenta área à seleção.
 await page.getByRole('button',{name:'Limpar'}).click();
 const box=(await page.locator('.area-overlay').boundingBox())!;
 await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5);await page.mouse.down();
 await page.mouse.move(box.x+box.width*.9,box.y+box.height*.5,{steps:8});await page.mouse.up();
 await expect(page.getByRole('status').filter({hasText:/Área selecionada: \d+%/})).toBeVisible();
 await page.getByRole('button',{name:'Metade direita',exact:true}).click();
 await page.screenshot({path:info.outputPath('area-selection.png'),scale:'css'});

 const adjustTab=page.getByRole('navigation',{name:'Painéis do editor'}).getByRole('button',{name:'Ajustar'});
 if(await adjustTab.isVisible())await adjustTab.click();
 await expect(page.locator('.area-chip')).toContainText('Correção em área');
 await page.getByLabel('Pedido de correção por IA').fill('Deixe o fundo azul mais escuro');
 await page.getByRole('button',{name:'Revisar correção por IA'}).click();
 const dialog=page.getByRole('dialog');
 await expect(dialog).toContainText('Correção em área');
 await expect(dialog.getByRole('img',{name:/Área selecionada em branco/})).toBeVisible();
 expect(posts.length).toBe(1);
 await dialog.getByRole('checkbox').check();
 await dialog.getByRole('button',{name:'Confirmar correção paga'}).click();
 await expect(page.getByRole('status').filter({hasText:'Correção salva'})).toBeVisible();

 expect(posts.length).toBe(2);
 const edit=posts[1].edit;
 expect(edit.instruction).toBe('Deixe o fundo azul mais escuro');
 expect(edit.mask).toMatch(/^data:image\/png;base64,/);
 expect(edit.image).toMatch(/^data:image\/png;base64,/);
 // A área é consumida pela correção: o editor volta ao estado sem seleção.
 await expect(page.getByRole('button',{name:'Selecionar área para IA',exact:true})).toBeVisible();
 await expect(page.locator('.area-chip')).toHaveCount(0);
 await page.getByRole('button',{name:'Comparar',exact:true}).click();
 await expect(page.getByLabel('Versão para comparar')).toContainText('Correção por IA em área');
});
