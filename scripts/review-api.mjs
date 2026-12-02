// API local para revisão visual: usa o acervo privado existente, sem ler .env.local
// nem habilitar credenciais ou orçamento de geração.
import {createApp} from '../server/app.mjs';
const server=await createApp({env:{GENERATION_ENABLED:'false',ACCOUNT_CREDITS_ENFORCED:'false'}});
server.listen(5175,'127.0.0.1',()=>console.log('API de revisão local pronta; geração paga desabilitada.'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
