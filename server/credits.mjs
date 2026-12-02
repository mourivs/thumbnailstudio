import {ApiError} from './providers.mjs';

// Cobrança de créditos por conta. Desligada por padrão: só vale com ACCOUNT_CREDITS_ENFORCED=true.
// Ligada, falha fechada: sem SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no servidor, nada é gerado.
// A chave de serviço nunca vai para o navegador; o navegador só envia o token da sessão da pessoa.
export function createCredits({env,fetchImpl=globalThis.fetch}){
 if(env.ACCOUNT_CREDITS_ENFORCED!==undefined&&!['true','false'].includes(env.ACCOUNT_CREDITS_ENFORCED))throw new Error('ACCOUNT_CREDITS_ENFORCED deve ser true ou false.');
 const enforced=env.ACCOUNT_CREDITS_ENFORCED==='true';
 const base=(env.SUPABASE_URL??'').replace(/\/+$/,''),key=env.SUPABASE_SERVICE_ROLE_KEY??'';
 const service={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'};
 const need=()=>{if(!base||!key)throw new ApiError(503,'Os créditos da conta estão ativados, mas o servidor ainda não tem a chave da conta configurada.')};
 const rpc=(name,args)=>fetchImpl(base+'/rest/v1/rpc/'+name,{method:'POST',headers:service,body:JSON.stringify(args),redirect:'error',signal:AbortSignal.timeout(15000)});

 return {
  enforced,
  // Confirma a sessão com o Supabase; o servidor não confia em dados enviados pelo navegador.
  async authenticate(header){
   need();
   const match=/^Bearer\s+([\w.-]+)$/i.exec(header??'');
   if(!match)throw new ApiError(401,'Entre na sua conta para gerar com IA.');
   let response;
   try{response=await fetchImpl(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+match[1]},redirect:'error',signal:AbortSignal.timeout(15000)})}
   catch{throw new ApiError(502,'Não foi possível confirmar sua conta agora.')}
   if(!response.ok)throw new ApiError(401,'Sua sessão expirou. Entre novamente.');
   const user=await response.json().catch(()=>null);
   if(!user?.id||typeof user.id!=='string')throw new ApiError(401,'Sua sessão expirou. Entre novamente.');
   return {userId:user.id};
  },
  // Gasta 1 crédito (do nível mais alto disponível). Idempotente por jobId.
  async spend(userId,jobId){
   need();
   let response;
   try{response=await rpc('spend_credit',{p_owner:userId,p_job:jobId})}
   catch{throw new ApiError(502,'Não foi possível confirmar seus créditos agora.')}
   if(response.ok){const tier=await response.json().catch(()=>null);if(['advanced','medium','free'].includes(tier))return tier;throw new ApiError(502,'Não foi possível confirmar seus créditos agora.');}
   const error=await response.json().catch(()=>({}));
   if(String(error.message??'').includes('no_credits'))throw new ApiError(402,'Seus créditos de hoje acabaram. Eles renovam à meia-noite (horário de Brasília).');
   throw new ApiError(502,'Não foi possível confirmar seus créditos agora.');
  },
  // Estorno só para falha definitiva (nada entregue). Melhor esforço; nunca derruba o registro do job.
  async refund(userId,jobId){
   try{need();const response=await rpc('refund_credit',{p_owner:userId,p_job:jobId});return response.ok&&(await response.json())===true}
   catch{return false}
  },
 };
}
