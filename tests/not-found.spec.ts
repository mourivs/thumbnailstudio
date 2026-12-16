import {test,expect} from '../design/auditoria-integral/qa-final-network';

for(const path of ['/caminho/que/nao-existe','/?view=inexistente']){
 test(`404 personalizada em ${path}: título, noindex, atalhos e volta ao estúdio`,async({page})=>{
  await page.goto(path,{waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading',{level:1,name:'Esta página não existe'})).toBeVisible();
  await expect(page).toHaveTitle(/Página não encontrada/);
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(1);
  const nav=page.getByRole('navigation',{name:'Atalhos'});
  for(const label of ['Estúdio','Projetos','Referências','Planos','Ajuda'])await expect(nav.getByRole('link',{name:new RegExp(label)})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.getByRole('link',{name:'Voltar ao estúdio'}).click();
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(0);
 });
}
