import {test,expect} from '@playwright/test';

test('preferência antiga não dispensa confirmação de um novo pedido pago',async({page})=>{
 let posts=0;
 await page.route('**/api/generation/**',route=>{
  if(route.request().method()==='POST')posts++;
  return route.fulfill({json:route.request().url().endsWith('/config')?{
   token:'fixture',budgetUsd:5,reservedUsd:0,maxRequests:4,requestsUsed:0,busy:false,
   models:[{id:'openai-flare',label:'Fornecedor simulado',model:'fixture',reserveUsd:.5,configured:true,available:true}],
  }:{items:[]}});
 });
 await page.addInitScript(()=>localStorage.setItem('ts-gen-confirmed:local','1'));
 await page.goto('/');
 await page.getByRole('textbox',{name:'Conte o que acontece no vídeo'}).fill('Teste sintético de confirmação');
 await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('Reserva de segurança (não é o preço)');
 const generate=page.getByRole('button',{name:'Gerar uma imagem',exact:true});
 await expect(generate).toBeDisabled();
 await page.getByRole('checkbox').check();
 await expect(generate).toBeEnabled();
 await page.getByRole('button',{name:'Voltar',exact:true}).click();
 expect(posts).toBe(0);
});
