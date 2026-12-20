import {defineConfig,devices} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url));
export default defineConfig({
 testDir:root,testMatch:['tests/*.spec.ts','design/auditoria-integral/qa-final-*.spec.ts'],
 testIgnore:['**/tests/editor-regressions.spec.ts','**/tests/home-curation.spec.ts','**/tests/generation-consent.spec.ts'],
 fullyParallel:false,workers:1,retries:0,timeout:45000,expect:{timeout:10000},
 outputDir:fileURLToPath(new URL('./qa-final-results',import.meta.url)),
 reporter:[['list'],['json',{outputFile:fileURLToPath(new URL('./qa-final-results.json',import.meta.url))}]],
 use:{baseURL:'http://127.0.0.1:5186',
  // Welcome de primeira visita já respondido; tests/welcome.spec.ts limpa o estado e cobre o fluxo.
  storageState:{cookies:[],origins:[{origin:'http://127.0.0.1:5186',localStorage:[{name:'ts-studio-entered',value:'1'},{name:'ts-welcome',value:JSON.stringify({use:null,niches:[],countries:[],craft:null,skipped:true})}]}]},
  channel:'chrome',serviceWorkers:'block',trace:'retain-on-failure',screenshot:'only-on-failure',launchOptions:{args:['--disable-background-networking','--disable-component-update','--host-resolver-rules=MAP *.supabase.co ~NOTFOUND, MAP *.supabase.com ~NOTFOUND']}},
 projects:[{name:'desktop',use:{viewport:{width:1440,height:1050}}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium',channel:'chrome'}}],
 webServer:{cwd:root,command:'node node_modules/vite/bin/vite.js --config design/auditoria-integral/qa-final-vite.config.ts --configLoader runner',url:'http://127.0.0.1:5186',reuseExistingServer:false,timeout:30000},
});
