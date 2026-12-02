import {test,expect} from '@playwright/test';

test('home inclui acervo no leque, exclui conteúdo rejeitado e selecionar não gera',async({page})=>{
 let posts=0;
 const good=Array.from({length:8},(_,i)=>({id:'fixture000'+i,title:'Desafio criativo '+i,channel:'Canal '+i,country:'Brasil',themes:['Desafios']}));
 const rejected=[
  {id:'japan000001',title:'Viagem',channel:'Canal J',country:'Japão'},
  {id:'china000001',title:'Viagem',channel:'Canal C',country:'China'},
  {id:'food0000001',title:'Mukbang gigante',channel:'Canal F',country:'Brasil'},
 ];
 await page.route('**/api/generation/**',r=>{
  if(r.request().method()==='POST')posts++;
  const url=new URL(r.request().url());
  if(url.pathname.endsWith('/config'))return r.fulfill({json:{token:'fixture',budgetUsd:0,reservedUsd:0,maxRequests:0,requestsUsed:0,busy:false,models:[]}});
  if(url.pathname.endsWith('/library'))return r.fulfill({json:{items:[...good,...rejected]}});
  return r.fulfill({path:'public/assets/gameplay.png',contentType:'image/png'});
 });
 await page.goto('/');
 await expect(page.locator('.fan-count')).toContainText('de 11');
 const titles=new Set<string>();
 for(let i=0;i<11;i++){
  titles.add(await page.locator('.fan-caption h2').innerText());
  await expect(page.locator('.fan img[src*="burger-demo"]')).toHaveCount(0);
  if((await page.locator('.fan-caption h2').innerText()).startsWith('Desafio criativo')){
   const use=page.getByRole('button',{name:'Usar esta referência',exact:true});
   if(await use.count())await use.click();
  }
  await page.getByRole('button',{name:'Próxima referência',exact:true}).click();
 }
 expect(titles.size).toBe(11);expect([...titles].some(t=>/Mukbang|Viagem/.test(t))).toBe(false);
 expect(posts).toBe(0);
});

test('curadoria permite comida somente com aprovação individual; Japão/China continuam excluídos',async({page})=>{
 await page.goto('/');
 const result=await page.evaluate(async()=>{
  // @ts-expect-error módulo de aplicação servido pelo Vite no navegador
  const {eligibleHomeReference,diverseReferences}=await import('/src/lib/homeReferences.ts');
  const base={id:'fixture',title:'Arte de comida',channel:'Canal',themes:['Culinária & DIY']};
  return {
   food:eligibleHomeReference(base),approved:eligibleHomeReference({...base,foodArtApproved:true}),
   japan:eligibleHomeReference({...base,country:'Japão',foodArtApproved:true}),
   title:eligibleHomeReference({...base,title:'Viagem à China',themes:[]}),
   order:diverseReferences([{id:'1',channel:'A'},{id:'2',channel:'A'},{id:'3',channel:'B'}]).map((i:{channel:string})=>i.channel),
  };
 });
 expect(result).toEqual({food:false,approved:true,japan:false,title:false,order:['B','A','A']});
});
