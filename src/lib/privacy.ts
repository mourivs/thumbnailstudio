// Direitos do titular (LGPD art. 18): acesso/portabilidade (exportar) e eliminação (apagar dados e conta).
import {listProjects} from './storage';
import {removeRemoteResult} from './generation';
import {getSupabase} from './account';

const LOCAL_KEY=/^ts-/;
const localKeys=()=>{const keys:string[]=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&LOCAL_KEY.test(k))keys.push(k)}}catch{/* armazenamento bloqueado */}return keys};

/** Gera um JSON com tudo que o estúdio guarda sobre a pessoa neste navegador e na conta. */
export async function exportMyData():Promise<Blob>{
 const preferences:Record<string,unknown>={};
 for(const k of localKeys()){try{const v=localStorage.getItem(k);preferences[k]=v?JSON.parse(v):v}catch{preferences[k]=localStorage.getItem(k)}}
 let account:unknown=null;
 const supabase=await getSupabase();
 if(supabase){
  const {data:{session}}=await supabase.auth.getSession();
  if(session){
   const [profile,credits,prefs]=await Promise.all([
    supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle(),
    supabase.from('credit_entries').select('*').eq('user_id',session.user.id),
    supabase.from('user_preferences').select('*').eq('user_id',session.user.id).maybeSingle(),
   ]);
   account={id:session.user.id,email:session.user.email,created_at:session.user.created_at,profile:profile.data,credit_entries:credits.data??[],user_preferences:prefs.data??null};
  }
 }
 const projects=await listProjects().catch(()=>[]);
 const data={exported_at:new Date().toISOString(),format:'thumbnail-studio-export-v1',account,projects,preferences};
 return new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
}

export function downloadBlob(blob:Blob,name:string){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

/** Apaga projetos (inclusive cópias de resultados no servidor), rascunhos e preferências deste navegador. */
export async function eraseLocalData(){
 const projects=await listProjects().catch(()=>[]);
 const failures:string[]=[];
 for(const p of projects)try{await removeRemoteResult(p)}catch{failures.push(p.title||p.id)}
 for(const k of localKeys())try{localStorage.removeItem(k)}catch{/* segue */}
 await import('./userPrefs').then(m=>m.forgetLocalUserPrefs()).catch(()=>{});
 await new Promise<void>((resolve,reject)=>{const r=indexedDB.deleteDatabase('thumbnail-studio-local');r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Feche as outras abas do estúdio e tente de novo.'))});
 return {failures};
}

/** Exclui a conta no servidor (perfil, créditos e login) e encerra a sessão. */
export async function deleteAccount(){
 const supabase=await getSupabase();
 if(!supabase)throw new Error('Conta não configurada.');
 const {error}=await supabase.rpc('delete_my_account');
 if(error)throw new Error('Não foi possível excluir a conta agora. Tente novamente ou escreva para o suporte.');
 await supabase.auth.signOut().catch(()=>{});
}
