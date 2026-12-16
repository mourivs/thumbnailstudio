// Foto do canal a partir do @: lê a página pública do canal no YouTube e baixa o og:image.
// Só o @ sai daqui (o mesmo dado que a importação já envia). Cache em memória para não repetir.
const HANDLE=/^[\p{L}\p{N}_.-]{1,100}$/u;
const ALLOWED_HOSTS=/(^|\.)(ggpht\.com|googleusercontent\.com|ytimg\.com)$/i;
export const MISSING=Object.freeze({missing:true});
const MAX_BYTES=1024*1024,TTL=24*60*60*1000,MISS_TTL=10*60*1000,MAX_ENTRIES=400;

export function createChannelAvatars({fetcher=globalThis.fetch,now=()=>Date.now(),timeoutMs=6000}={}){
 const cache=new Map(),pending=new Map();
 const remember=(key,value,ttl)=>{if(cache.size>=MAX_ENTRIES)cache.delete(cache.keys().next().value);cache.set(key,{value,until:now()+ttl})};
 async function load(handle){
  const page=await fetcher('https://www.youtube.com/@'+encodeURIComponent(handle),{headers:{'Accept-Language':'pt-BR,pt;q=0.9,en;q=0.5'},redirect:'follow',signal:AbortSignal.timeout(timeoutMs)});
  if(page.status===404)return MISSING; // o @ não existe no YouTube
  if(!page.ok)return null;
  const html=(await page.text()).slice(0,4_000_000);
  const match=/<meta\s+property="og:image"\s+content="([^"]+)"/i.exec(html);
  if(!match)return null;
  let url;try{url=new URL(match[1].replace(/&amp;/g,'&').replace(/=s\d+-/,'=s176-'))}catch{return null}
  if(url.protocol!=='https:'||!ALLOWED_HOSTS.test(url.hostname))return null;
  const image=await fetcher(url,{signal:AbortSignal.timeout(timeoutMs)});
  const type=image.headers.get('content-type')??'';
  if(!image.ok||!/^image\/(jpeg|png|webp)$/i.test(type.split(';')[0].trim()))return null;
  const bytes=Buffer.from(await image.arrayBuffer());
  if(bytes.length>MAX_BYTES)return null;
  return {bytes,type:type.split(';')[0].trim()};
 }
 return {
  async get(raw){
   const handle=String(raw??'').replace(/^@/,'').trim();
   if(!HANDLE.test(handle))return null;
   const key=handle.toLowerCase(),hit=cache.get(key);
   if(hit&&hit.until>now())return hit.value;
   if(pending.has(key))return pending.get(key);
   const job=load(handle).catch(()=>null).then(value=>{remember(key,value,value&&!value.missing?TTL:MISS_TTL);pending.delete(key);return value});
   pending.set(key,job);
   return job;
  },
 };
}
