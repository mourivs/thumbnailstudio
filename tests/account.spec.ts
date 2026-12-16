import {test,expect} from '../design/auditoria-integral/qa-final-network';

test('conta: entrar com Google é oferecido e avisa se o provedor não está ativo',async({page})=>{
 await page.route('**/auth/v1/settings',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({external:{google:false}})}));
 let oauth=0;
 await page.route('**/auth/v1/authorize**',r=>{oauth++;return r.abort()});
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Entrar com Google',exact:true}).filter({visible:true}).first().click();
 // Sem os termos vigentes aceitos, a entrada passa pela página de login antes do Google.
 await expect(page).toHaveURL(/view=entrar/);
 const card=page.locator('.auth-card'),signIn=card.getByRole('button',{name:'Entrar com Google',exact:true});
 await expect(signIn).toBeDisabled();
 await card.getByRole('checkbox').check();
 await signIn.click();
 await expect(card.getByRole('alert')).toContainText('ainda não foi ativado');
 expect(oauth).toBe(0);
});
