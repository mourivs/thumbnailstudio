import {useEffect,useId,useRef,useState} from 'react';
import {ChevronDown,LogIn,LogOut,Ticket} from 'lucide-react';
import {tierLabel,useAccount} from '../lib/account';

// Menu da conta no cabeçalho. Sem Supabase configurado, mostra o avatar local de sempre.
export function AccountMenu(){
 const account=useAccount(),[open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),panel=useId();
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',esc);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',esc)};
 },[open]);

 if(account.status==='disabled')return <span className="avatar" title="Espaço local">G</span>;
 if(account.status==='loading')return <span className="avatar" aria-busy="true" title="Carregando conta">…</span>;
 if(account.status==='signed-out')return <div className="account" ref={root}>
  <button type="button" className="outline-button account-login" onClick={()=>void account.signInWithGoogle()}><LogIn size={15}/>Entrar com Google</button>
  {account.error&&<p role="alert" className="account-error">{account.error}</p>}
 </div>;

 const name=account.user?.user_metadata?.full_name??account.user?.email??'Conta';
 return <div className="account" ref={root}>
  <button type="button" className="account-chip" aria-expanded={open} aria-controls={panel} onClick={()=>setOpen(o=>!o)}>
   <Ticket size={15}/><strong>{account.total}</strong><span>hoje</span><ChevronDown size={14}/>
  </button>
  {open&&<div className="account-panel" id={panel} role="dialog" aria-label="Sua conta">
   <p className="account-name"><strong>{name}</strong><small>{account.plan?'Plano '+account.plan.name:'Plano Grátis'}</small></p>
   <h3>Seus créditos de hoje</h3>
   <ul>{account.credits.map(c=><li key={c.tier} className={c.available>0?'':'spent'}><span>{tierLabel[c.tier]}</span><strong>{c.available}</strong></li>)}</ul>
   <p className="account-note">O primeiro crédito do dia é Avançado, o segundo Intermediário e o terceiro Grátis. Renovam todo dia. Ainda não são cobrados: a geração com IA continua seguindo o orçamento local.</p>
   {account.error&&<p role="alert" className="account-error">{account.error}</p>}
   <button type="button" className="text-button" onClick={()=>{setOpen(false);void account.signOut()}}><LogOut size={14}/>Sair</button>
  </div>}
 </div>;
}
