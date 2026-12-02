import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'.',testMatch:'editor-regressions.spec.ts',workers:1,timeout:60000,
 reporter:[['list'],['json',{outputFile:process.env.EDITOR_AUDIT_BASELINE==='1'?'../design/auditoria-integral/editor-baseline-resultados.json':`../design/auditoria-integral/editor-resultados${process.env.EDITOR_AUDIT_RUN?'-'+process.env.EDITOR_AUDIT_RUN:''}.json`}]],outputDir:'../test-results-editor-audit',
 use:{baseURL:'http://127.0.0.1:5184',channel:'chrome',trace:'retain-on-failure'},
 projects:[{name:'desktop',use:{viewport:{width:1440,height:1050}}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium',channel:'chrome'}}],
 webServer:{cwd:'..',command:'node node_modules/vite/bin/vite.js --config tests/editor-regressions.vite.ts --host 127.0.0.1 --port 5184 --strictPort',url:'http://127.0.0.1:5184',reuseExistingServer:false,timeout:30000},
});
