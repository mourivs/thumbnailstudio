import {expect,type Page} from './qa-final-network';
export async function openHome(page:Page){await page.goto('/',{waitUntil:'domcontentloaded'});await expect(page.getByRole('textbox',{name:'Conte o que acontece no vídeo',exact:true})).toBeVisible()}
export async function openOptions(page:Page){const panel=page.getByRole('region',{name:'Cena, tamanho e arquivos',exact:true});if(!await panel.isVisible())await page.getByRole('button',{name:'Cena, tamanho e arquivos',exact:true}).click();return panel}
export async function openExplorer(page:Page){const details=page.locator('details.min-fold');const isOpen=()=>details.evaluate(el=>(el as HTMLDetailsElement).open);
 // Um toque logo após outra atualização da página pode não abrir a gaveta; confere e tenta de novo.
 for(let i=0;i<3&&!await isOpen();i++){await details.locator(':scope > summary').click();await expect.poll(isOpen,{timeout:1500}).toBe(true).catch(()=>{})}
 await expect(page.locator('#reference-section')).toBeVisible();return page.locator('#reference-section')}
