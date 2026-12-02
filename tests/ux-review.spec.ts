import {openExplorer,openOptions} from '../design/auditoria-integral/qa-final-helpers';
﻿import {test,expect,type Page} from '../design/auditoria-integral/qa-final-network';
import fs from 'node:fs/promises';

async function demo(page:Page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Projeto da revisão de experiência');
 await page.getByRole('button',{name:'Criar thumbnail demo',exact:true}).click();
 await page.getByRole('button',{name:'Abrir editor demonstrativo'}).click();
 await expect(page.getByLabel('Texto da thumbnail')).toBeVisible();
}

test('briefing e anexos persistem; novo rascunho exige ação explícita',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Briefing que não pode desaparecer');
 await openOptions(page);
 await page.getByRole('button',{name:'＋ Adicionar título'}).click();
 await page.getByLabel('Título do projeto').fill('Meu título');
 await page.getByLabel('Adicionar roteiro').setInputFiles({name:'roteiro.txt',mimeType:'text/plain',buffer:Buffer.from('Meu roteiro privado')});
 await page.getByLabel('Adicionar fotos',{exact:true}).setInputFiles('public/assets/card.png');
 await page.getByRole('button',{name:'Próxima referência',exact:true}).click();
 await page.getByRole('button',{name:/^Usar estilo: Interação entre personagens/}).click();
 await page.getByRole('link',{name:'Projetos',exact:true}).click();
 await expect(page).toHaveURL(/view=projects/);
 await page.goBack();
 await expect(page.getByLabel('Título do projeto')).toHaveValue('Meu título');
 await page.reload();
 await expect(page.getByRole('textbox',{name:/Conte o que acontece/})).toHaveValue('Briefing que não pode desaparecer');
 await expect(page.locator('.attachments')).toContainText('roteiro.txt');
 await expect(page.locator('.attachments')).toContainText('card.png');
 await expect(page.locator('.chosen-reference')).toContainText('Objeto em destaque');
 await page.getByRole('link',{name:'Projetos',exact:true}).click();await page.getByRole('button',{name:'Novo projeto',exact:true}).click();
 await page.getByRole('button',{name:'Continuar rascunho'}).click();await page.goto('/',{waitUntil:'domcontentloaded'});await openOptions(page);
 await expect(page.getByLabel('Título do projeto')).toHaveValue('Meu título');
 await page.getByRole('link',{name:'Projetos',exact:true}).click();await page.getByRole('button',{name:'Novo projeto',exact:true}).click();
 await page.getByRole('button',{name:'Iniciar novo rascunho'}).click();
 await expect(page.getByRole('textbox',{name:/Conte o que acontece/})).toBeEmpty();
 await page.reload();
 await expect(page.locator('.attachments')).toHaveCount(0);
});

test('acervo seleciona inspiração, distingue busca e protege remoção com falha',async({page})=>{
 let deletions=0,posts=0;
 const image=await fs.readFile('public/assets/card.png');
 await page.route('**/api/generation/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname;
  if(request.method()==='POST'){posts++;return route.fulfill({status:500,json:{error:'Não enviar geração neste teste'}})}
  if(request.method()==='DELETE'){deletions++;return route.fulfill({status:500,json:{error:'Falha de remoção simulada'}})}
  if(path.endsWith('/config'))return route.fulfill({json:{token:'mock',budgetUsd:5,reservedUsd:0,maxRequests:null,requestsUsed:0,models:[{id:'openai-flare',label:'Teste',configured:true,available:true,reserveUsd:.5}]}});
  if(path.endsWith('/library'))return route.fulfill({json:{items:[{id:'abcdefghijk',title:'Inspiração de aventura',channel:'Canal teste',url:'https://youtube.com/watch?v=abcdefghijk',provider:'ytdlp'}],job:{status:'idle'},ytdlpInstalled:true,youtubeConfigured:false}});
  return route.fulfill({contentType:'image/png',body:image});
 });
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Minha aventura');
 await page.getByRole('link',{name:'Referências',exact:true}).click();
 await page.getByLabel('Buscar por título ou canal').fill('ausente');
 await expect(page.getByText('Nenhum resultado para esta busca.')).toBeVisible();
 await page.getByRole('button',{name:'Limpar busca'}).click();await page.getByLabel('Buscar por título ou canal').fill('Inspiração de aventura');
 await page.getByRole('button',{name:'Remover referência Inspiração de aventura'}).click();
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();expect(deletions).toBe(0);
 await page.getByRole('button',{name:'Remover referência Inspiração de aventura'}).click();
 await page.getByRole('button',{name:'Confirmar remoção'}).click();
 await expect(page.getByRole('dialog')).toContainText('Falha de remoção simulada');
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 await page.getByRole('button',{name:'Usar nesta thumbnail'}).click();
 await expect(page.getByRole('textbox',{name:/Conte o que acontece/})).toHaveValue('Minha aventura');
 await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();
 await expect(page.locator('.generation-recap')).toContainText('Inspiração de aventura');
 await expect(page.locator('.generation-recap')).toContainText('Inspiração de aventura');
 expect(posts).toBe(0);expect(deletions).toBe(1);
});

test('projeto reabre pela URL; comparar não restaura até confirmar',async({page},info)=>{
 await demo(page);
 const original=await page.getByLabel('Texto da thumbnail').inputValue();
 await page.getByLabel('Texto da thumbnail').fill('MINHA EDIÇÃO NOVA');
 await expect(page.locator('.save-status')).toContainText('Salvo neste navegador');
 const url=page.url();await page.reload();
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('MINHA EDIÇÃO NOVA');
 await page.getByRole('link',{name:'Projetos',exact:true}).click();await page.goBack();
 await expect(page).toHaveURL(url);
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('MINHA EDIÇÃO NOVA');
 if(info.project.name==='mobile')await page.getByRole('button',{name:'Versões',exact:true}).click();
 await expect(page.locator('.version-current')).toContainText('Edição com alterações');
 await page.getByRole('button',{name:'Comparar versão 1',exact:true}).click();
 await page.getByRole('button',{name:'Manter edição atual'}).click();
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('MINHA EDIÇÃO NOVA');
 await page.getByRole('button',{name:'Comparar versão 1',exact:true}).click();
 await page.getByRole('button',{name:'Restaurar versão 1',exact:true}).click();
 await expect(page.locator('.version-current')).toContainText('Atual');
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue(original);
 await page.getByRole('button',{name:'Desfazer edição'}).click();
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('MINHA EDIÇÃO NOVA');
});

test('falha de armazenamento continua visível e impede saída até recuperar',async({page})=>{
 await demo(page);await expect(page.locator('.save-status')).toContainText('Salvo neste navegador');
 await page.evaluate(()=>{const original=IDBDatabase.prototype.transaction;Object.assign(window,{failProjectWrites:true});IDBDatabase.prototype.transaction=function(...args:Parameters<typeof original>){if((window as unknown as {failProjectWrites:boolean}).failProjectWrites&&args[0]==='projects'&&args[1]==='readwrite')throw new DOMException('Teste','QuotaExceededError');return original.apply(this,args)}});
 await page.getByLabel('Texto da thumbnail').fill('EDIÇÃO A PRESERVAR');
 await expect(page.locator('.save-recovery')).toBeVisible();
 await page.setViewportSize({width:800,height:900});
 await expect(page.locator('.save-status')).toBeVisible();
 await page.getByRole('link',{name:'Projetos',exact:true}).click();
 await expect(page).toHaveURL(/view=editor/);
 await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('EDIÇÃO A PRESERVAR');
 await page.evaluate(()=>Object.assign(window,{failProjectWrites:false}));
 await page.getByRole('button',{name:'Tentar salvar novamente'}).click();
 await expect(page.locator('.save-status')).toContainText('Salvo neste navegador');
 await page.reload();await expect(page.getByLabel('Texto da thumbnail')).toHaveValue('EDIÇÃO A PRESERVAR');
});

test('abas por teclado, prévia móvel e frase completa no banco de fontes',async({page},info)=>{
 await demo(page);
 await page.getByRole('tab',{name:'Estilos',exact:true}).focus();await page.keyboard.press('ArrowRight');
 await expect(page.getByRole('tab',{name:'Ajustes',exact:true})).toHaveAttribute('aria-selected','true');
 await expect(page.getByLabel('Tamanho do texto')).toBeVisible();
 await page.getByLabel('Tamanho do texto').focus();await page.keyboard.press('ArrowRight');
 if(info.project.name==='mobile'){
  await page.locator('#panel-controls').scrollIntoViewIfNeeded();
  await expect(page.locator('.mobile-live-preview')).toBeVisible();
 }
 await page.getByRole('button',{name:/Banco de fontes/}).click();
 await expect(page.locator('.font-bank-sample').first()).toHaveCSS('-webkit-line-clamp','none');
 await expect(page.locator('.font-bank-sample').first()).toHaveCSS('overflow','visible');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('fontes-revisadas.png')});
});


