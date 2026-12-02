import {useSyncExternalStore} from 'react';
import {createClient,type SupabaseClient,type User} from '@supabase/supabase-js';

// Conta opcional: sem as variáveis VITE_SUPABASE_*, o estúdio segue 100% local.
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string|undefined;
export const supabase:SupabaseClient|null=url&&key?createClient(url,key,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true}}):null;

export type Tier='advanced'|'medium'|'free';
export interface TierBalance{tier:Tier;available:number}
export interface PlanInfo{id:Tier;name:string;rank:number;daily_bonus:number;features?:Record<string,unknown>}
export const tierLabel:Record<Tier,string>={advanced:'Avançado',medium:'Intermediário',free:'Grátis'};

type Status='disabled'|'loading'|'signed-out'|'signed-in';
interface State{status:Status;user:User|null;plan:PlanInfo|null;plans:PlanInfo[];credits:TierBalance[];error:string}

// Um único estado para o cabeçalho, o painel e as configurações: uma só concessão diária por carregamento.
let state:State={status:supabase?'loading':'disabled',user:null,plan:null,plans:[],credits:[],error:''};
let refreshVersion=0;
const listeners=new Set<()=>void>();
const set=(patch:Partial<State>)=>{state={...state,...patch};listeners.forEach(l=>l())};

// O servidor confirma se o provedor Google está ativo; evita mandar a pessoa para uma página de erro.
async function googleEnabled(){
 if(!url||!key)return false;
 try{const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:key}});if(!r.ok)return false;const s=await r.json();return Boolean(s?.external?.google)}catch{return false}
}

export async function refreshAccount(){
 if(!supabase)return;
 const version=++refreshVersion;
 const current=()=>version===refreshVersion;
 try{
  const {data:{session},error}=await supabase.auth.getSession();
  if(!current())return;
  if(error)throw error;
  if(!session){set({user:null,plan:null,credits:[],status:'signed-out',error:''});return}
  const changed=state.user?.id!==session.user.id;
  set({user:session.user,status:'signed-in',...(changed?{plan:null,credits:[],error:''}:{})});
  const plans=await supabase.from('plans').select('id,name,rank,daily_bonus,features').order('rank');
  if(!current())return;
  if(plans.data)set({plans:plans.data as PlanInfo[]});
  // A concessão é idempotente no servidor; resultados de sessões antigas são descartados.
  const claimed=await supabase.rpc('claim_daily_credits');
  if(!current())return;
  if(claimed.error)set({credits:[],error:claimed.error.message==='email_not_verified'?'Confirme seu e-mail para receber os créditos do dia.':'Não foi possível atualizar seus créditos agora.'});
  else set({error:'',credits:Array.isArray(claimed.data)?claimed.data as TierBalance[]:[]});
  const profile=await supabase.from('profiles').select('plans(id,name,rank,daily_bonus,features)').eq('id',session.user.id).maybeSingle();
  if(!current())return;
  set({plan:(profile.data?.plans as unknown as PlanInfo|undefined)??null});
 }catch{
  if(current())set({plan:null,credits:[],error:'Não foi possível atualizar sua conta. Tente novamente.',...(state.status==='loading'?{status:'signed-out' as const,user:null}:{})});
 }
}

export async function signInWithGoogle(){
 if(!supabase)return;
 set({error:''});
 if(!(await googleEnabled())){set({error:'O login com Google ainda não foi ativado neste projeto.'});return}
 const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
 if(error)set({error:'Não foi possível iniciar o login com Google.'});
}
export async function signOut(){
 if(!supabase)return;
 ++refreshVersion;
 try{
  const {error}=await supabase.auth.signOut();
  if(error)throw error;
  ++refreshVersion;
  set({user:null,plan:null,credits:[],status:'signed-out',error:''});
 }catch{
  set({error:'Não foi possível sair da conta. Tente novamente.'});
 }
}

if(supabase){
 void refreshAccount();
 supabase.auth.onAuthStateChange((event,session)=>{
  if(event!=='SIGNED_IN'&&event!=='SIGNED_OUT'&&event!=='TOKEN_REFRESHED'&&event!=='INITIAL_SESSION')return;
  ++refreshVersion;
  if(!session){set({user:null,plan:null,credits:[],status:'signed-out',error:''});return}
  if(state.user?.id!==session.user.id)set({user:session.user,plan:null,credits:[],status:'signed-in',error:''});
  // Não reentrar nas APIs de auth enquanto o callback mantém o lock da sessão.
  const version=refreshVersion;
  setTimeout(()=>{if(version===refreshVersion)void refreshAccount()},0);
 });
}

const subscribe=(l:()=>void)=>{listeners.add(l);return()=>{listeners.delete(l)}};
export function useAccount(){
 const s=useSyncExternalStore(subscribe,()=>state);
 return {...s,total:s.credits.reduce((n,c)=>n+c.available,0),signInWithGoogle,signOut,refresh:refreshAccount};
}
