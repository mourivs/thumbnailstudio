import {test as base,expect,type BrowserContext,type TestInfo,type Page} from '@playwright/test';
export {expect};
export type {Page};
// Origem da suíte: 5186 na config QA; a config principal (porta 5174) define QA_ORIGIN.
export const origin=process.env.QA_ORIGIN??'http://127.0.0.1:5186';
export const offlineConfig={token:'qa-final-token',models:[],busy:false,budgetUsd:0,reservedUsd:0,requestsUsed:0,maxRequests:0};
export async function guardContext(context:BrowserContext){
 const violations:string[]=[];
 context.on('request',request=>{const u=new URL(request.url());if(/^https?:$/.test(u.protocol)&&u.origin!==origin)violations.push('external:'+u.origin+u.pathname)});
 await context.route('**/*',async route=>{
  const request=route.request(),u=new URL(request.url());
  if(u.origin!==origin){violations.push('blocked:'+u.origin+u.pathname);await route.abort('blockedbyclient');return}
  if(u.pathname==='/api/generation/config'&&request.method()==='GET')return route.fulfill({json:offlineConfig});
  if(u.pathname==='/api/generation/library'&&request.method()==='GET')return route.fulfill({json:{items:[],job:{status:'idle'},ytdlpInstalled:false,youtubeConfigured:false}});
  if(u.pathname==='/api/generation/upscale'&&request.method()==='GET')return route.fulfill({json:{neuralAvailable:false,busy:false}});
  if(u.pathname==='/__qa-supabase/auth/v1/settings'&&request.method()==='GET')return route.fulfill({json:{external:{google:false}}});
  if(/^\/(api|__qa-supabase|references|\.local|\.tools)(\/|$)/.test(u.pathname)){
   violations.push(request.method()+':'+u.pathname);return route.fulfill({status:503,json:{error:'Rota sem mock explícito na suíte QA'}});
  }
  if(request.method()!=='GET'){violations.push(request.method()+':'+u.pathname);return route.abort('blockedbyclient')}
  return route.continue();
 });
 await context.routeWebSocket('**/*',ws=>{const u=new URL(ws.url());
  // Canal interno de recarga do Vite 8 (mesma origem da suíte, "/?token="): não é rede externa nem API; só é fechado.
  if(u.origin===origin.replace(/^http/,'ws')&&u.pathname==='/'&&u.searchParams.has('token')){ws.close();return}
  violations.push('websocket:'+u.origin);ws.close()});
 return violations;
}
async function finish(violations:string[],info:TestInfo){await info.attach('qa-network',{body:JSON.stringify({violations},null,2),contentType:'application/json'});expect(violations,'Rede externa e API sem mock devem permanecer zeradas').toEqual([])}
export const test=base.extend<{qaNetwork:void}>({qaNetwork:[async({context},use,info)=>{const violations=await guardContext(context);await use();await finish(violations,info)},{auto:true}]});
// Para os arquivos reservados, imports preservados: hooks no wrapper de cada arquivo.
export function installHooks(){let violations:string[]=[];base.beforeEach(async({context})=>{violations=await guardContext(context)});base.afterEach(async({},info)=>finish(violations,info))}
/** Navega pelo menu principal; no celular os links ficam atrás do botão ☰. */
export async function goNav(page:Page,name:string){const toggle=page.locator('[data-mobile-nav-toggle]');if(await toggle.isVisible()){if(await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name,exact:true}).last().click();return}await page.getByRole('link',{name,exact:true}).first().click()}
