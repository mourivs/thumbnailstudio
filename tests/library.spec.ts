import {test,expect} from '@playwright/test';
test('biblioteca importa, busca e remove sem chamadas de geração',async({page})=>{
 let items:unknown[]=[];let calls=0;
 await page.route('**/api/generation/**',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.pathname.endsWith('/config'))return route.fulfill({json:{token:'test'}});
 if(req.method()==='POST'){calls++;expect(req.postDataJSON()).toEqual({provider:'ytdlp',limit:10,urls:['https://www.youtube.com/@AM3NlC/videos']});items=[{id:'abcdefghijk',title:'Viagem e aventura',channel:'Canal exemplo',url:'https://www.youtube.com/watch?v=abcdefghijk',provider:'ytdlp'}];return route.fulfill({status:202,json:{status:'done'}});}
 if(req.method()==='DELETE'){items=[];return route.fulfill({json:{deleted:true}});}
 if(url.pathname.endsWith('/library'))return route.fulfill({json:{items,job:{status:calls?'done':'idle',added:calls,failed:0,duplicates:0},youtubeConfigured:false,ytdlpInstalled:true,maxItems:500}});
 return route.fulfill({status:404});
 });
 await page.goto('/');await page.getByRole('link',{name:'Referências',exact:true}).click();
 await page.getByLabel('Links do YouTube, um por linha').fill('https://www.youtube.com/@AM3NlC/videos');await page.getByRole('button',{name:'Importar referências',exact:true}).click();await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toBeVisible();
 await page.getByLabel('Buscar por título ou canal').fill('inexistente');await expect(page.getByText('Nenhuma referência encontrada.',{exact:false})).toBeVisible();await page.getByLabel('Buscar por título ou canal').fill('');
 await page.getByRole('button',{name:'Remover referência Viagem e aventura'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Confirmar remoção',exact:true}).click();await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toHaveCount(0);
 await page.getByLabel('Origem',{exact:true}).selectOption('youtube');await expect(page.getByRole('button',{name:'Importar referências',exact:true})).toBeDisabled();expect(calls).toBe(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
