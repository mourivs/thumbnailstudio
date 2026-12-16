import {test,expect,type Page} from '../design/auditoria-integral/qa-final-network';

async function enterEditor(page:Page){
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('textbox',{name:/Conte o que acontece no vídeo/}).fill('Teste de transformação direta.');
 await page.getByRole('button',{name:'Testar com imagem demo',exact:true}).click();
 await page.getByRole('button',{name:'Abrir editor demonstrativo'}).click();
 await expect(page.getByRole('heading',{name:'Estilos de texto'})).toBeVisible();
 await expect(page.locator('.canvas-panel .selection')).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
}
const box=(page:Page)=>page.locator('.canvas-panel .selection').boundingBox();
const center=(b:{x:number;y:number;width:number;height:number})=>({x:b.x+b.width/2,y:b.y+b.height/2});

test('alça de canto escala o texto e desfazer restaura em um passo',async({page})=>{
 await enterEditor(page);
 const before=(await box(page))!;
 const h=(await page.locator('.canvas-panel .handle-se').boundingBox())!,c=center(h);
 await page.mouse.move(c.x,c.y);await page.mouse.down();
 await page.mouse.move(c.x+90,c.y+40,{steps:6});await page.mouse.up();
 const after=(await box(page))!;
 expect(after.width).toBeGreaterThan(before.width*1.1);
 await page.getByRole('button',{name:'Desfazer edição'}).click();
 await expect.poll(async()=>Math.round((await box(page))!.width)).toBe(Math.round(before.width));
});

test('alça de rotação gira a camada e o painel reflete o ângulo',async({page})=>{
 await enterEditor(page);
 const r=(await page.locator('.canvas-panel .handle-rotate').boundingBox())!,c=center(r);
 await page.mouse.move(c.x,c.y);await page.mouse.down();
 await page.mouse.move(c.x+120,c.y+60,{steps:6});await page.mouse.up();
 await page.getByRole('tab',{name:'Ajustes'}).click();
 const angle=await page.getByLabel('Rotação do texto').inputValue();
 expect(Number(angle)).not.toBe(0);
});

test('formas: adicionar seta, mover por teclado, duplicar e excluir',async({page})=>{
 await enterEditor(page);
 await page.getByRole('button',{name:'Formas'}).click();
 await page.getByRole('menuitem',{name:'Seta'}).click();
 await expect(page.getByRole('heading',{name:'Seta'})).toBeVisible();
 const b1=(await box(page))!;
 await page.locator('body').click({position:{x:2,y:2}});
 await page.getByLabel('Selecionar camada').selectOption({label:'Forma 1: Seta'});
 await page.keyboard.press('Shift+ArrowRight');
 const b2=(await box(page))!;
 expect(b2.x).toBeGreaterThan(b1.x);
 await page.keyboard.press('Control+d');
 await expect(page.getByLabel('Selecionar camada').locator('option',{hasText:'Forma 2'})).toHaveCount(1);
 await page.keyboard.press('Delete');
 await expect(page.getByLabel('Selecionar camada').locator('option',{hasText:'Forma 2'})).toHaveCount(0);
});

test('ajustes de imagem aparecem sem camada selecionada e podem ser redefinidos',async({page})=>{
 await enterEditor(page);
 await page.getByLabel('Selecionar camada').selectOption('');
 await expect(page.getByRole('heading',{name:'Imagem',exact:true})).toBeVisible();
 const saturation=page.getByLabel('Saturação da imagem');
 await saturation.fill('150');
 await expect(saturation).toHaveValue('150');
 await page.getByRole('button',{name:'Redefinir imagem'}).click();
 await expect(saturation).toHaveValue('100');
});
