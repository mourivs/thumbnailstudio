import {test,expect} from '../design/auditoria-integral/qa-final-network';

test('cena: opções guiadas aparecem na prévia, persistem e podem ser limpas',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece/}).fill('Aprendi a andar de skate.');
await page.getByRole('button',{name:'Cena, tamanho e arquivos'}).click();
 await page.getByRole('button',{name:'2 pessoas',exact:true}).click();
 await page.getByLabel('Quem são elas?').fill('eu e meu irmão');
 await expect(page.getByText(/enviou 0 fotos de pessoas/)).toBeVisible();
 await page.getByRole('button',{name:/^O que faz/}).click();
 await page.getByRole('button',{name:'segurando algo',exact:true}).click();
 await page.getByRole('button',{name:'um troféu',exact:true}).click();
 await page.getByRole('button',{name:'surpresa',exact:true}).click();
 const preview=page.locator('.live-preview');
 await expect(preview).toContainText('2 pessoas (eu e meu irmão)');
 await expect(preview).toContainText('segurando algo');
 await expect(preview).toContainText('com um troféu');
 await expect(preview).toContainText('com cara de surpresa');
 await expect(page.getByText('Rascunho salvo neste navegador')).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:'Cena, tamanho e arquivos'}).click();
 await expect(page.locator('.live-preview')).toContainText('com cara de surpresa');
 await page.getByRole('button',{name:'Limpar escolhas',exact:true}).click();
 await expect(page.locator('.live-preview li')).toHaveText(['1 pessoa']);
});
