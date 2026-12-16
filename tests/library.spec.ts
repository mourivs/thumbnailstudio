import {openExplorer,openOptions} from '../design/auditoria-integral/qa-final-helpers';
import {test,expect,goNav} from '../design/auditoria-integral/qa-final-network';
import {normalizeChannel} from '../src/lib/channel';
test('canal: só o @ basta; links continuam aceitos',()=>{
 expect(normalizeChannel('AM3NlC').source).toBe('@AM3NlC');
 expect(normalizeChannel('@AM3NlC').source).toBe('@AM3NlC');
 expect(normalizeChannel('youtube.com/@AM3NlC').source).toBe('https://youtube.com/@AM3NlC');
 expect(normalizeChannel('https://www.youtube.com/@AM3NlC/videos').source).toBe('https://www.youtube.com/@AM3NlC/videos');
 expect(normalizeChannel('Canal Foco').error).toBeTruthy();
});
test('biblioteca importa, busca e remove sem chamadas de geração',async({page})=>{
 let items:unknown[]=[];let calls=0;
 await page.route('**/api/generation/**',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.pathname.endsWith('/config'))return route.fulfill({json:{token:'test'}});
 if(req.method()==='POST'){calls++;expect(req.postDataJSON()).toEqual({provider:'ytdlp',limit:10,urls:['@AM3NlC']});items=[{id:'abcdefghijk',title:'Viagem e aventura',channel:'Canal exemplo',url:'https://www.youtube.com/watch?v=abcdefghijk',provider:'ytdlp'}];return route.fulfill({status:202,json:{status:'done'}});}
 if(req.method()==='DELETE'){items=[];return route.fulfill({json:{deleted:true}});}
 if(url.pathname.endsWith('/library'))return route.fulfill({json:{items,job:{status:calls?'done':'idle',added:calls,failed:0,duplicates:0},youtubeConfigured:false,ytdlpInstalled:true,maxItems:500}});
 return route.fulfill({status:404});
 });
 await page.goto('/',{waitUntil:'domcontentloaded'});await goNav(page,'Referências');
 const field=page.getByLabel('Canais do YouTube, um por linha');await expect(field).toHaveAttribute('placeholder',/@AM3NlC/);await field.fill('Canal com espaços');await expect(page.getByRole('alert')).toContainText('@');await expect(page.getByRole('button',{name:'Importar referências',exact:true})).toBeDisabled();await field.fill('AM3NlC');await page.getByRole('button',{name:'Importar referências',exact:true}).click();await page.getByLabel('Buscar por título ou canal').fill('Viagem e aventura');await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toBeVisible();
 await page.getByLabel('Buscar por título ou canal').fill('inexistente');await expect(page.getByText('Nenhuma referência encontrada.',{exact:false})).toBeVisible();await page.getByLabel('Buscar por título ou canal').fill('Viagem e aventura');
 await page.getByRole('button',{name:'Remover referência Viagem e aventura'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Confirmar remoção',exact:true}).click();await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toHaveCount(0);
 const details=page.locator('.import-details');if(!await details.evaluate(d=>(d as HTMLDetailsElement).open))await details.locator('summary').click();await page.getByLabel('Origem',{exact:true}).selectOption('youtube');await expect(page.getByRole('button',{name:'Importar referências',exact:true})).toBeDisabled();expect(calls).toBe(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
