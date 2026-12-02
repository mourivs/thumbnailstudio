import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url));
export default defineConfig({
 root,envDir:false,envPrefix:'QA_FINAL_UNUSED_',
 cacheDir:fileURLToPath(new URL('./qa-final-cache',import.meta.url)),
 plugins:[react(),tailwindcss(),{name:'qa-final-no-api',configureServer(server){
  server.middlewares.use((req,res,next)=>{
   if(/^\/(api|__qa-supabase)(\/|$)/.test(req.url??'')){res.statusCode=503;res.setHeader('Content-Type','application/json');res.end('{"error":"API real indisponível na suíte offline"}');return}next();
  });
 }}],
 resolve:{alias:{'@':fileURLToPath(new URL('../../src',import.meta.url))}},
 define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('http://127.0.0.1:5186/__qa-supabase'),'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify('qa-final-synthetic-public-key')},
 server:{host:'127.0.0.1',port:5186,strictPort:true,hmr:false,fs:{allow:[root],deny:['**/.env*','**/.git/**','**/.local/**','**/.tools/**','**/references/**','**/*.{crt,pem}']},watch:{ignored:['**/design/auditoria-integral/**','**/test-results*/**','**/playwright-report/**']}},
});
