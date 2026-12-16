import {openExplorer,openOptions} from '../design/auditoria-integral/qa-final-helpers';
import {test,expect,type Page} from '../design/auditoria-integral/qa-final-network';
import {createFolder,deleteFolder,emptyCollection,sanitize,setInFolder,styleKey,toggleFavorite,unsave,updateFolder,libraryKey,MAX_FOLDERS} from '../src/lib/collection';

// Lógica pura da coleção: nenhuma chamada de rede ou paga.
test('coleção: pastas, favoritos e remoção preservam a integridade',()=>{
 let c=emptyCollection();
 const a=createFolder(c,'  Gameplay   épico ','blue','f1');
 expect(a.folder?.name).toBe('Gameplay épico');c=a.collection;
 expect(createFolder(c,'gameplay ÉPICO').error).toMatch(/já existe/i);
 expect(createFolder(c,'   ').error).toBeTruthy();
 c=createFolder(c,'Vlogs',undefined,'f2').collection;
 c=setInFolder(c,styleKey('discovery'),'f1',true);
 c=setInFolder(c,styleKey('discovery'),'f2',true);
 c=setInFolder(c,styleKey('discovery'),'f1',true); // idempotente
 expect(c.items).toHaveLength(1);expect(c.items[0].folderIds).toEqual(['f1','f2']);
 expect(setInFolder(c,styleKey('x'),'inexistente',true).items).toHaveLength(1);
 c=toggleFavorite(c,libraryKey('abc'));
 expect(c.items.find(i=>i.key===libraryKey('abc'))?.favorite).toBe(true);
 expect(updateFolder(c,'f2',{name:'Gameplay épico'}).error).toMatch(/já existe/i);
 c=updateFolder(c,'f2',{name:'Vlogs & IRL'}).collection;
 // Excluir pasta mantém as referências salvas.
 c=deleteFolder(c,'f1');
 expect(c.folders.map(f=>f.id)).toEqual(['f2']);
 expect(c.items.find(i=>i.key===styleKey('discovery'))?.folderIds).toEqual(['f2']);
 c=unsave(c,styleKey('discovery'));
 expect(c.items.map(i=>i.key)).toEqual([libraryKey('abc')]);
});

test('coleção: dados corrompidos ou excessivos são saneados',()=>{
 const dirty=sanitize({version:1,folders:[{id:'a',name:'Ok',tone:'nope'},{id:'a',name:'Duplicada'},{id:'b',name:'  '},...Array.from({length:60},(_,i)=>({id:'x'+i,name:'P'+i}))],
  items:[{key:'style:discovery',folderIds:['a','fantasma','a'],favorite:true},{key:'invalido'},{key:'style:discovery'},null,{key:'library:'}]});
 expect(dirty.folders[0]).toMatchObject({id:'a',name:'Ok',tone:'coral'});
 expect(dirty.folders.length).toBeLessThanOrEqual(MAX_FOLDERS);
 expect(dirty.items).toHaveLength(1);expect(dirty.items[0].folderIds).toEqual(['a']);
 expect(sanitize('lixo')).toEqual(emptyCollection());
});

async function mockLibrary(page:Page){
 await page.route('**/api/generation/config',r=>r.fulfill({json:{token:'t',models:[],busy:false,budgetUsd:0,reservedUsd:0,requestsUsed:0,maxRequests:0}}));
 await page.route('**/api/generation/library',r=>r.fulfill({json:{items:[{id:'abcdefghij0',title:'Canal: reação',channel:'Canal Foco'},{id:'abcdefghij1',title:'Canal: gameplay',channel:'Canal Foco'}],job:{status:'idle'}}}));
 await page.route('**/api/generation/library/*',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#456"/></svg>'}));
}

test('coleção: criar pasta, salvar, filtrar por pasta e persistir após recarregar',async({page})=>{
 await mockLibrary(page);
 await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:'Grade',exact:true}).click();
 // Salvar um estilo em uma pasta nova pelo marcador do cartão.
 await page.locator('.ref-card').filter({hasText:'Objeto em destaque'}).getByRole('button',{name:/^Salvar em pastas/}).click();
 let dialog=page.getByRole('dialog');
 await dialog.getByLabel('Nova pasta').fill('Gameplay épico');
 await dialog.getByRole('button',{name:'Criar e salvar aqui'}).click();
 await expect(dialog.getByRole('status')).toContainText('Salva em 1 pasta');
 await dialog.getByRole('button',{name:'Concluir'}).click();
 // Uma referência do acervo na mesma pasta.
 await page.locator('.ref-card').filter({hasText:'Canal: reação'}).getByRole('button',{name:/^Salvar em pastas/}).click();
 dialog=page.getByRole('dialog');
 await dialog.getByRole('checkbox',{name:/Gameplay épico/}).check();
 await dialog.getByRole('button',{name:'Concluir'}).click();
 // A pasta aparece na barra lateral com contagem e filtra a lista.
 const folder=page.getByRole('button',{name:/Gameplay épico/});
 await expect(folder).toContainText('2');
 await folder.click();
 await expect(page.locator('.ref-card')).toHaveCount(2);
 await expect(page.locator('.folder-banner')).toContainText('Gameplay épico');
 // Favoritar não tira da pasta e entra em Favoritas.
 await page.locator('.ref-card').first().getByRole('button',{name:/^Favoritar/}).click();
 await expect(page.getByRole('button',{name:/^Favoritas/})).toContainText('1');
 // Persistência.
 await page.reload({waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:/Gameplay épico/}).click();
 await page.getByRole('button',{name:'Grade',exact:true}).click();
 await expect(page.locator('.ref-card')).toHaveCount(2);
});

test('coleção: renomear e excluir pasta mantém as referências salvas',async({page})=>{
 await mockLibrary(page);
 await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:'Grade',exact:true}).click();
 await page.getByRole('button',{name:'Nova pasta',exact:true}).click();
 await page.getByLabel('Nome da pasta').fill('Temporária');
 await page.getByRole('radio',{name:'Verde'}).click();
 await page.getByRole('button',{name:'Criar pasta',exact:true}).click();
 await expect(page.locator('.folder-banner')).toContainText('Temporária');
 // Nome repetido é recusado.
 await page.getByRole('button',{name:'Nova pasta',exact:true}).click();
 await page.getByLabel('Nome da pasta').fill('temporária');
 await page.getByRole('button',{name:'Criar pasta',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Já existe');
 await page.getByRole('button',{name:'Cancelar',exact:true}).click();
 await page.getByRole('button',{name:/^Tudo/}).click();
 await page.locator('.ref-card').filter({hasText:'Objeto em destaque'}).getByRole('button',{name:/^Salvar em pastas/}).click();
 await page.getByRole('dialog').getByRole('checkbox',{name:/Temporária/}).check();
 await page.getByRole('dialog').getByRole('button',{name:'Concluir'}).click();
 await page.getByRole('button',{name:/Temporária/}).click();
 await page.getByRole('button',{name:'Editar pasta'}).click();
 await page.getByLabel('Nome da pasta').fill('Arquivo final');
 await page.getByRole('button',{name:'Salvar pasta'}).click();
 await expect(page.locator('.folder-banner')).toContainText('Arquivo final');
 await page.getByRole('button',{name:'Excluir pasta',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('continuam salvas');
 await page.getByRole('dialog').getByRole('button',{name:'Excluir pasta'}).click();
 await expect(page.getByRole('button',{name:/Arquivo final/})).toHaveCount(0);
 await page.getByRole('button',{name:/^Salvas/}).click();
 await expect(page.locator('.ref-card').filter({hasText:'Objeto em destaque'})).toHaveCount(1);
});

test('coleção: arrastar um cartão para a pasta salva a referência',async({page},info)=>{
 test.skip(info.project.name==='mobile','Arrastar e soltar é um recurso de mouse; no celular use o marcador.');
 await mockLibrary(page);
 await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:'Grade',exact:true}).click();
 await page.getByRole('button',{name:'Nova pasta',exact:true}).click();
 await page.getByLabel('Nome da pasta').fill('Arrastadas');
 await page.getByRole('button',{name:'Criar pasta',exact:true}).click();
 await page.getByRole('button',{name:/^Tudo/}).click();
 const card=page.locator('.ref-card').filter({hasText:'Interação entre personagens'}),folder=page.getByRole('button',{name:/Arrastadas/});
 await expect(folder).toBeVisible();await card.scrollIntoViewIfNeeded();
 // Arrasto em passos: o navegador só aceita a soltura depois de alguns dragover sobre a pasta.
 await card.locator('h3').hover();await page.mouse.down();
 const f=(await folder.boundingBox())!;
 await page.mouse.move(f.x+f.width/2,f.y+f.height/2,{steps:12});await page.mouse.move(f.x+f.width/2+2,f.y+f.height/2,{steps:3});
 await page.mouse.up();
 await expect(page.getByRole('button',{name:/Arrastadas/})).toContainText('1');
});

test('coleção: favoritos antigos do localStorage são migrados sem perda',async({page})=>{
 await mockLibrary(page);
 await page.addInitScript(()=>{if(!localStorage.getItem('ts-collection-v1'))localStorage.setItem('ts-reference-favorites',JSON.stringify(['story']))});
 await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:/^Favoritas/}).click();
 await expect(page.locator('.explorer .fan-caption')).toContainText('Uma história, dois olhares');
 expect(await page.evaluate(()=>localStorage.getItem('ts-reference-favorites'))).toBe('["story"]');
});

test('coleção: salvar e navegar não faz nenhuma chamada de geração',async({page})=>{
 await mockLibrary(page);
 let paid=0;
 await page.route('**/api/generation/jobs**',r=>{paid++;return r.abort()});
 await page.goto('/',{waitUntil:'domcontentloaded'});await openExplorer(page);
 await page.getByRole('button',{name:/^Salvar em pastas/}).first().click();
 await page.getByRole('dialog').getByRole('button',{name:'Salvar sem pasta'}).click();
 await expect(page.getByRole('dialog').getByRole('status')).toContainText('sem pasta');
 expect(paid).toBe(0);
});
