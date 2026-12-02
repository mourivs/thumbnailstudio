import {test,expect} from '../design/auditoria-integral/qa-final-network';

test('conta: entrar com Google é oferecido e avisa se o provedor não está ativo',async({page})=>{
 await page.route('**/auth/v1/settings',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({external:{google:false}})}));
 let oauth=0;
 await page.route('**/auth/v1/authorize**',r=>{oauth++;return r.abort()});
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Entrar com Google',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('ainda não foi ativado');
 expect(oauth).toBe(0);
});
