import {expect,type Page} from './qa-final-network';
export async function openHome(page:Page){await page.goto('/',{waitUntil:'domcontentloaded'});await expect(page.getByRole('textbox',{name:'Conte o que acontece no vídeo',exact:true})).toBeVisible()}
export async function openOptions(page:Page){const panel=page.getByRole('region',{name:'Cena, tamanho e arquivos',exact:true});if(!await panel.isVisible())await page.getByRole('button',{name:'Cena, tamanho e arquivos',exact:true}).click();return panel}
export async function openExplorer(page:Page){const details=page.locator('details.min-fold');if(!await details.evaluate(el=>(el as HTMLDetailsElement).open))await details.locator(':scope > summary').click();return page.locator('#reference-section')}
