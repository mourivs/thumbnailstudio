import {test,expect} from '../design/auditoria-integral/qa-final-network';
import {fontCatalog} from '../src/lib/fonts';
test('banco: fontes locais, busca, favoritos, aplicação e exportação',async({page},info)=>{
 test.setTimeout(120000); // carrega e confere as 93 famílias do banco
 let paid=0;page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/generation'))paid++});
 await page.goto('/',{waitUntil:'domcontentloaded'});await page.getByRole('textbox',{name:/Conte o que acontece no vídeo/}).fill('Viagem ao Japão');await page.getByRole('button',{name:'Testar com imagem demo',exact:true}).click();await page.getByRole('button',{name:'Abrir editor demonstrativo'}).click();
 await page.getByLabel('Texto da thumbnail').fill('AÇÃO É INCRÍVEL!');await page.getByRole('button',{name:/Banco de fontes/}).click();await expect(page.locator('.font-bank-card')).toHaveCount(fontCatalog.length);
 const loaded=await page.evaluate(async catalog=>Promise.all(catalog.map(async f=>({name:f.name,count:(await document.fonts.load(`${f.weight} 32px "${f.name}"`,'AÇÃO É INCRÍVEL! ¿QUÉ?')).length}))),fontCatalog);
 expect(loaded.filter(f=>!f.count)).toEqual([]);
 await page.screenshot({path:info.outputPath('font-bank.png')});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 await page.getByLabel('Buscar fontes').fill('quadrinhos');await expect(page.locator('.font-bank-card')).toHaveCount(1);await page.getByRole('button',{name:'Favoritar fonte Bangers',exact:true}).click();await page.getByRole('button',{name:'Aplicar fonte Bangers',exact:true}).click();await expect(page.getByLabel('Fonte do texto')).toHaveValue('Bangers');
 await expect(page.getByRole('button',{name:'Aplicar estilo 3D sólido',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:/Banco de fontes/}).click();await page.getByRole('button',{name:'Mostrar fontes favoritas',exact:true}).click();await expect(page.locator('.font-bank-card')).toHaveCount(1);await page.getByRole('button',{name:'Fechar',exact:true}).click();
 await page.getByRole('button',{name:'Baixar',exact:true}).click();const download=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar arquivo',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/\.png$/);expect(paid).toBe(0);
});
