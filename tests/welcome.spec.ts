import {test,expect} from '@playwright/test';

// Primeira visita: sem respostas salvas, o welcome aparece e grava nicho e país no acervo.
test.use({storageState:{cookies:[],origins:[{origin:'http://127.0.0.1:5174',localStorage:[{name:'ts-studio-entered',value:'1'}]}]}});

test('welcome pergunta uso, nicho, país e forma de trabalho e personaliza o estúdio',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 const dialog=page.getByRole('dialog');
 await expect(dialog.getByRole('heading',{name:'Para que você vai usar o estúdio?'})).toBeVisible();
 await expect(dialog.getByRole('button',{name:'Continuar'})).toBeDisabled();
 await dialog.getByRole('radio',{name:/Meu canal/}).click();
 await expect(dialog.getByRole('heading',{name:'Qual é o seu nicho?'})).toBeVisible();
 for(const n of ['Gameplay','IRL','Vlog'])await dialog.getByRole('button',{name:n,exact:true}).click();
 await expect(dialog.getByRole('button',{name:'Humor',exact:true})).toBeDisabled();
 await dialog.getByRole('button',{name:'Continuar'}).click();
 await dialog.getByRole('button',{name:/Brasil/}).click();
 await dialog.getByRole('button',{name:'Continuar'}).click();
 await dialog.getByRole('radio',{name:/Já uso IA/}).click();
 await expect(dialog.getByRole('heading',{name:'Seu estúdio está pronto.'})).toBeVisible();
 await dialog.getByRole('button',{name:'Começar a criar'}).click();
 await expect(dialog).toHaveCount(0);
 await expect(page.getByRole('heading',{level:1})).toContainText('para o seu canal');
 const saved=await page.evaluate(()=>({welcome:JSON.parse(localStorage.getItem('ts-welcome')??'null'),feed:JSON.parse(localStorage.getItem('ts-feed-prefs')??'null')}));
 expect(saved.welcome).toMatchObject({use:'own',niches:['Gameplay','IRL','Vlog'],countries:['Brasil'],craft:'ai'});
 expect(saved.feed).toMatchObject({niches:['Gameplay','IRL','Vlog'],countries:['Brasil'],done:true});
});

test('pular o welcome não volta a abrir',async({page})=>{
 await page.goto('/',{waitUntil:'domcontentloaded'});
 await page.getByRole('dialog').getByRole('button',{name:'Pular'}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.getByRole('heading',{level:1})).toBeVisible();
 await expect(page.getByRole('dialog')).toHaveCount(0);
});
