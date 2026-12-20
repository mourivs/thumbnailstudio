import {defineConfig,devices} from '@playwright/test';
// O guard de rede dos specs (design/auditoria-integral/qa-final-network.ts) só libera esta origem.
process.env.QA_ORIGIN??='http://127.0.0.1:5174';
export default defineConfig({
 testDir:'./tests',
 // As regressões do editor têm servidor e configuração próprios (tests/editor-regressions.config.ts).
 testIgnore:'editor-regressions.spec.ts',fullyParallel:false,workers:1,timeout:45000,
 expect:{timeout:10000},reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:5174',
  // O welcome de primeira visita fica respondido por padrão; tests/welcome.spec.ts cobre o fluxo dele.
  storageState:{cookies:[],origins:[{origin:'http://127.0.0.1:5174',localStorage:[{name:'ts-studio-entered',value:'1'},{name:'ts-welcome',value:JSON.stringify({use:null,niches:[],countries:[],craft:null,skipped:true})}]}]},
  channel:'chrome',trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[
  {name:'desktop',use:{viewport:{width:1440,height:1050}}},
  {name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium',channel:'chrome'}},
 ],
 webServer:{command:'npm run dev',url:'http://127.0.0.1:5174',reuseExistingServer:true,timeout:30000},
});
