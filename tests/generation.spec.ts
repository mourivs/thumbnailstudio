import {openExplorer,openOptions} from '../design/auditoria-integral/qa-final-helpers';
﻿import {test,expect,goNav} from '../design/auditoria-integral/qa-final-network';
import fs from 'node:fs/promises';

test('geração real bloqueada sem credenciais e limites; demo continua acessível',async({page})=>{
 await page.route('**/api/generation/config',route=>route.fulfill({json:{token:'test',budgetUsd:0,reservedUsd:0,maxRequests:0,requestsUsed:0,models:[{id:'openai-flare',label:'Sem chave',reserveUsd:.5,available:false,configured:false}]}}));
 await page.route('**/api/generation/library',route=>route.fulfill({json:{items:[]}}));
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Conheci uma cachoeira durante uma viagem.');
 await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Geração indisponível neste momento');
 await expect(page.getByRole('button',{name:'Gerar uma imagem',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'Voltar',exact:true}).click();
 await expect(page.getByRole('button',{name:'Testar com imagem demo',exact:true})).toBeEnabled();
});

// A tela inicial não oferece mais a opção "Com texto" (a janela é compacta e só mostra o resumo).
for(const textMode of ['without-text','with-text'] as const) test('contrato de interface: '+textMode+' é retomado após reload sem segundo POST',async({page},info)=>{
 let posts=0,reads=0,deleted=false;let requestId='';
 const image=await fs.readFile('public/assets/burger-demo.png');
 const job=()=>({id:requestId,status:reads>=2?'succeeded':'running',model:'test-provider-contract',provider:'test',startedAt:new Date().toISOString(),elapsedMs:2500,reservedUsd:2,hasResult:reads>=2,recipeVersion:'thumbnail-v1'});
 await page.route('**/api/generation/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname.endsWith('/config'))return route.fulfill({json:{token:'test-token',budgetUsd:2,reservedUsd:posts*2,maxRequests:1,requestsUsed:posts,busy:posts>0,models:[{id:'openai-sunburst',label:'Fornecedor simulado para teste',model:'test-provider-contract',reserveUsd:2,configured:true,available:posts===0}]}});
  if(url.pathname.endsWith('/library'))return route.fulfill({json:{items:[]}});
  if(request.method()==='POST'){posts++;const body=request.postDataJSON();requestId=body.requestId;expect(body.confirmed).toBe(true);expect(body.description).toContain('Japão');expect(body.generationText).toEqual({mode:textMode,text:textMode==='with-text'?'É UM HAMBÚRGUER?':''});return route.fulfill({status:202,json:job()});}
  if(request.method()==='DELETE'){deleted=true;return route.fulfill({json:{deleted:true}});}
  if(url.pathname.endsWith('/image'))return route.fulfill({contentType:'image/png',body:image});
  reads++;return route.fulfill({json:job()});
 });
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Japão: descobri um hambúrguer preto.');
 await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();
 await page.getByRole('checkbox').check();
 if(textMode==='with-text'){await page.getByRole('radio',{name:'Com texto',exact:true}).check();await expect(page.getByRole('button',{name:'Gerar uma imagem',exact:true})).toBeDisabled();await page.getByLabel('O que deve estar escrito?').fill('É UM HAMBÚRGUER?');}
 await page.getByRole('button',{name:'Gerar uma imagem',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Aguardando o fornecedor');
 await page.reload();await page.getByRole('button',{name:'Retomar geração em andamento'}).click();
 await expect(page.getByRole('dialog')).toContainText('Pedido existente');
 await expect(page.getByRole('radio',{name:textMode==='with-text'?'Com texto':'Sem texto',exact:true})).toBeChecked();
 if(textMode==='with-text')await expect(page.getByLabel('O que deve estar escrito?')).toHaveValue('É UM HAMBÚRGUER?');
 await page.getByRole('button',{name:'Retomar pedido',exact:true}).click();
 await expect(page.locator('.editor-demo-note')).toContainText(textMode==='with-text'?'Texto da IA incorporado':'Imagem gerada por IA');
 await expect(page.getByRole('button',{name:'Adicionar texto',exact:true})).toBeVisible();
 expect(posts).toBe(1);
 await page.getByRole('button',{name:'Adicionar texto',exact:true}).click();
 await page.getByLabel('Texto da thumbnail').fill('DESCOBERTA NO JAPÃO');
 await page.getByRole('button',{name:'Aplicar estilo Papel recortado',exact:true}).click();
 await expect(page.getByRole('status').filter({hasText:'Salvo neste navegador'})).toBeVisible();
 await page.screenshot({path:info.outputPath('api-contract-editor.png'),scale:'css'});
 await goNav(page,'Projetos');
 await page.getByRole('button',{name:/^Excluir Japão/}).click();
 await page.getByRole('button',{name:'Excluir projeto',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Sua próxima ideia começa aqui.'})).toBeVisible();
 expect(deleted).toBe(true);expect(posts).toBe(1);
});

test('estilos, carrossel circular, gesto no canvas e caracteres acentuados',async({page},info)=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const explorer=await openExplorer(page);
 await explorer.getByRole('button',{name:'Grade',exact:true}).click();
 await page.getByRole('button',{name:'Usar estilo: Uma história, dois olhares',exact:true}).click();
 await expect(page.locator('.chosen-reference')).toContainText('Uma história, dois olhares');
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Aventura de bicicleta pela montanha.');
 await page.getByRole('button',{name:'Testar com imagem demo',exact:true}).click();
 await page.getByRole('button',{name:'Abrir editor demonstrativo',exact:true}).click();
 await page.getByLabel('Texto da thumbnail').fill('AÇÃO & EMOÇÃO');
 for(const name of ['Papel recortado','Arcade','Metal','Adesivo','Manchete','Marcador','Impacto','3D sólido']){
  const button=page.getByRole('button',{name:'Aplicar estilo '+name,exact:true});await button.click();await expect(button).toHaveAttribute('aria-pressed','true');
 }
 if(info.project.name==='desktop'){
  await page.locator('.canvas-panel').scrollIntoViewIfNeeded();
  const before=await page.locator('.canvas-panel .selection').boundingBox();
  await page.mouse.move(before!.x+40,before!.y+30);await page.mouse.down();await page.mouse.move(before!.x+70,before!.y-20,{steps:5});await page.mouse.up();
  await expect.poll(async()=>(await page.locator('.canvas-panel .selection').boundingBox())!.y).toBeLessThan(before!.y);
 }
 await expect(page.locator('.canvas-panel canvas')).toHaveAttribute('aria-label','Thumbnail: AÇÃO & EMOÇÃO');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('review-editor.png'),scale:'css'});
});
