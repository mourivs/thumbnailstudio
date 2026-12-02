// Migração delimitada dos testes autorizados. Não toca os três testes reservados nem src/CSS.
import {readFile,writeFile} from 'node:fs/promises';
const files=['account','area-edit','collection','faces','fonts','generation','library','reference-studies','scene','studio','transform','upscale','ux-review','workflow'];
for(const name of files){
 const p=`tests/${name}.spec.ts`;let s=await readFile(p,'utf8');
 s=s.replace(/from '@playwright\/test'/g,"from '../design/auditoria-integral/qa-final-network'");
 s=s.replace(/await page\.goto\('\/'\)/g,"await page.goto('/',{waitUntil:'domcontentloaded'})");
 if(['studio','collection','ux-review','reference-studies','workflow','generation','library'].includes(name))s="import {openExplorer,openOptions} from '../design/auditoria-integral/qa-final-helpers';\n"+s;
 if(name==='studio'){
  s=s.replace("await expect(page.getByRole('button',{name:'Criar thumbnail demo',exact:true})).toBeDisabled();","await expect(page.getByRole('button',{name:'Criar thumbnail demo',exact:true})).toHaveCount(0);\n await expect(page.getByRole('button',{name:'Gerar com IA',exact:true})).toBeDisabled();\n await openExplorer(page);");
  s=s.replaceAll('Descoberta surpreendente','Objeto em destaque');
  s=s.replace("await page.getByRole('button',{name:'Gameplay',exact:true}).click();","await page.getByRole('button',{name:'IRL',exact:true}).click();");
  s=s.replace("getByRole('heading',{name:'Nenhuma referência encontrada.'})","getByRole('heading',{name:'Nenhuma referência encontrada.'})");
  s=s.replace("await page.getByRole('button',{name:'Próxima referência',exact:true}).click();\n await page.getByRole('button',{name:/^Usar estilo: Interação entre personagens/}).click();","await page.getByRole('button',{name:'Grade',exact:true}).click();\n await page.locator('.ref-card').filter({hasText:'Uma história, dois olhares'}).getByRole('button',{name:/^Usar estilo/}).click();");
  s=s.replace("toContainText('Interação entre personagens')","toContainText('Uma história, dois olhares')");
  s=s.replace("await page.getByLabel('Adicionar fotos',{exact:true}).setInputFiles", "await openOptions(page);\n await page.getByLabel('Adicionar fotos',{exact:true}).setInputFiles");
  s=s.replace("await page.getByRole('button',{name:'Grade',exact:true}).click();\n await expect(page.locator('.ref-card').first()).toHaveCSS", "await openExplorer(page);\n await page.getByRole('button',{name:'Grade',exact:true}).click();\n await expect(page.locator('.ref-card').first()).toHaveCSS");
 }
 if(name==='collection'){
  s=s.replaceAll("await page.goto('/',{waitUntil:'domcontentloaded'});","await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);");
  s=s.replace("await page.reload();","await page.reload({waitUntil:'domcontentloaded'});await openExplorer(page);");
  s=s.replaceAll('Descoberta surpreendente','Objeto em destaque').replaceAll('Aventura imersiva','Interação entre personagens');
  s=s.replace("page.locator('.fan-caption')","page.locator('.explorer .fan-caption')");
 }
 if(name==='reference-studies')s=s.replace("await page.goto('/',{waitUntil:'domcontentloaded'});","await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);");
 if(name==='ux-review'){
  s=s.replace("await page.getByRole('button',{name:'＋ Adicionar título'}).click();","await openOptions(page);\n await page.getByRole('button',{name:'＋ Adicionar título'}).click();");
  s=s.replaceAll('Título opcional','Título do projeto');
  s=s.replace("await page.getByRole('button',{name:'Próxima referência',exact:true}).click();\n await page.getByRole('button',{name:/^Usar estilo: Interação entre personagens/}).click();","await openExplorer(page);await page.getByRole('button',{name:'Grade',exact:true}).click();\n await page.locator('.ref-card').filter({hasText:'Objeto em destaque'}).getByRole('button',{name:/^Usar estilo/}).click();");
  s=s.replaceAll("toContainText('Interação entre personagens')","toContainText('Objeto em destaque')");
  s=s.replace("await page.goBack();\n await expect(page.getByLabel('Título do projeto'))","await page.goBack();await openOptions(page);\n await expect(page.getByLabel('Título do projeto'))");
  s=s.replace("await page.getByRole('button',{name:'Continuar rascunho'}).click();await page.goto('/',{waitUntil:'domcontentloaded'});","await page.getByRole('button',{name:'Continuar rascunho'}).click();await page.goto('/',{waitUntil:'domcontentloaded'});await openOptions(page);");
  s=s.replace("await page.getByRole('button',{name:'Limpar busca'}).click();","await page.getByRole('button',{name:'Limpar busca'}).click();await page.getByLabel('Buscar por título ou canal').fill('Inspiração de aventura');");
  s=s.replace("page.locator('.selected-inspiration')","page.locator('.generation-recap')");
  s=s.replace("await expect(page.locator('.selected-inspiration img')).toBeVisible();","await expect(page.locator('.generation-recap')).toContainText('Inspiração de aventura');");
 }
 if(name==='library'){
  s=s.replace("await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toBeVisible();","await page.getByLabel('Buscar por título ou canal').fill('Viagem e aventura');await expect(page.getByRole('heading',{name:'Viagem e aventura'})).toBeVisible();");
  s=s.replace("await page.getByLabel('Buscar por título ou canal').fill('');","await page.getByLabel('Buscar por título ou canal').fill('Viagem e aventura');");
  s=s.replace("await page.getByLabel('Origem',{exact:true}).selectOption", "await page.locator('.import-details > summary').click();await page.getByLabel('Origem',{exact:true}).selectOption");
 }
 if(name==='workflow'){
  s=s.replace("await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();await page.getByRole('button',{name:'Escolher inspiração visual'}).click();await page.getByRole('button',{name:'Usar Referência escolhida',exact:true}).click();", "await openExplorer(page);await page.getByRole('button',{name:'Grade',exact:true}).click();await page.getByRole('button',{name:'Usar como inspiração: Referência escolhida',exact:true}).click();await page.getByRole('button',{name:'Gerar com IA',exact:true}).click();await expect(page.locator('.generation-recap')).toContainText('Referência escolhida');");
 }
 if(name==='generation'){
  s=s.replace("for(let i=0;i<3;i++)await page.getByRole('button',{name:'Próxima referência',exact:true}).click();\n await page.getByRole('button',{name:/^Usar estilo: Aventura imersiva/}).click();\n await expect(page.locator('.chosen-reference')).toContainText('Aventura imersiva');", "await openExplorer(page);await page.getByRole('button',{name:'Grade',exact:true}).click();\n await page.getByRole('button',{name:'Usar estilo: Objeto em destaque',exact:true}).click();\n await expect(page.locator('.chosen-reference')).toContainText('Objeto em destaque');");
 }
 await writeFile(p,s);
}
