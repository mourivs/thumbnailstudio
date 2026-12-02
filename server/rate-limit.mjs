// Limites globais por processo. Não confia em IP/token/headers enviados pelo cliente.
// Filas limitadas pelo orçamento: uma enxurrada recusada não acumula memória.
export function createRequestLimiter({env={},now=()=>performance.now()}={}){
 const positive=(name,fallback)=>{
  const value=env[name]===undefined?fallback:Number(env[name]);
  if(!Number.isSafeInteger(value)||value<1||value>100000)throw new Error(name+' deve ser um inteiro entre 1 e 100000.');
  return value;
 };
 const windows=[
  {limit:positive('API_RATE_LIMIT_PER_MINUTE',600),ms:60000,times:[]},
  {limit:positive('API_RATE_LIMIT_BURST',120),ms:10000,times:[]},
 ];
 const maxActive=positive('API_MAX_IN_FLIGHT',16);
 let active=0;
 return {
  enter(){
   const time=now();let retry=0;
   for(const window of windows){
    while(window.times.length&&window.times[0]<=time-window.ms)window.times.shift();
    if(window.times.length>=window.limit)retry=Math.max(retry,window.times[0]+window.ms-time);
   }
   if(retry>0)return {allowed:false,retryAfter:Math.max(1,Math.ceil(retry/1000))};
   // Pedidos simultâneos recusados também contam para o limite temporal.
   for(const window of windows)window.times.push(time);
   if(active>=maxActive)return {allowed:false,retryAfter:1};
   active++;let released=false;
   return {allowed:true,release(){if(!released){released=true;active--;}}};
  },
 };
}
