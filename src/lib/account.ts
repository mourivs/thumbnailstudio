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
const listeners=new Set<()=>void>();
const set=(patch:Partial<State>)=>{state={...state,...patch};listeners.forEach(l=>l())};

// O servidor confirma se o provedor Google está ativo; evita mandar a pessoa para uma página de erro.
async function googleEnabled(){
 if(!url||!key)return false;
 try{const r=await fetch(url+'/auth/v1/settings',{headers:{apikey:key}});if(!r.ok)return false;const s=await r.json();return Boolean(s?.external?.google)}catch{return false}
}

export async function refreshAccount(){
 if(!supabase)return;
 const plans=await supabase.from('plans').select('id,name,rank,daily_bonus,features').order('rank');
 if(plans.data)set({plans:plans.data as PlanInfo[]});
 const {data:{session}}=await supabase.auth.getSession();
 if(!session){set({user:null,plan:null,credits:[],status:'signed-out'});return}
 set({user:session.user,status:'signed-in'});
 // Concessão diária é idempotente: chamar de novo no mesmo dia não duplica.
 const claimed=await supabase.rpc('claim_daily_credits');
 if(claimed.error)set({error:claimed.error.message==='email_not_verified'?'Confirme seu e-mail para receber os créditos do dia.':'Não foi possível atualizar seus créditos agora.'});
 else set({error:'',credits:claimed.data as TierBalance[]});
 const profile=await supabase.from('profiles').select('plans(id,name,rank,daily_bonus,features)').eq('id',session.user.id).maybeSingle();
 const p=profile.data?.plans as unknown as PlanInfo|undefined;
 if(p)set({plan:p});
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
 await supabase.auth.signOut();
 set({user:null,plan:null,credits:[],status:'signed-out',error:''});
}

if(supabase){
 void refreshAccount();
 supabase.auth.onAuthStateChange(event=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='TOKEN_REFRESHED')void refreshAccount()});
}

const subscribe=(l:()=>void)=>{listeners.add(l);return()=>{listeners.delete(l)}};
export function useAccount(){
 const s=useSyncExternalStore(subscribe,()=>state);
 return {...s,total:s.credits.reduce((n,c)=>n+c.available,0),signInWithGoogle,signOut,refresh:refreshAccount};
}
