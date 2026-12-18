import {useEffect,useId,useRef,useState} from 'react';
import {ChevronDown,LogIn,LogOut,Ticket} from 'lucide-react';
import {tierLabel,useAccount} from '../lib/account';
import {useProfile} from '../lib/profile';

// Menu da conta no cabeçalho. Sem Supabase configurado, mostra o avatar local de sempre.
export function AccountMenu(){
 const account=useAccount(),[open,setOpen]=useState(false),root=useRef<HTMLDivElement>(null),chip=useRef<HTMLButtonElement>(null),panel=useId();
 const {sessionOnly}=useProfile();
 const warning=sessionOnly?<p role="status" className="account-error">Cadastro de teste mantido só nesta sessão. Não foi possível gravar neste navegador; recarregar pode perder as alterações.</p>:null;
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){setOpen(false);chip.current?.focus()}};
  const out=(e:FocusEvent)=>{if(root.current&&!root.current.contains(e.target as Node))setOpen(false)};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',esc);document.addEventListener('focusin',out);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',esc);document.removeEventListener('focusin',out)};
 },[open]);

 if(account.status==='disabled')return <div className="account"><span className="avatar" title="Espaço local">G</span>{warning}</div>;
 if(account.status==='loading')return <div className="account"><span className="avatar" role="status" aria-label="Carregando conta" aria-busy="true">…</span>{warning}</div>;
 if(account.status==='signed-out')return <div className="account" ref={root}>
  <button type="button" className="outline-button account-login" aria-label="Entrar com Google" onClick={()=>void account.signInWithGoogle()}><LogIn size={15} aria-hidden="true"/><span>Entrar<span className="account-login-extra"> com Google</span></span></button>
  {account.error&&<p role="alert" className="account-error">{account.error}</p>}
  {warning}
 </div>;

 const name=account.user?.user_metadata?.full_name??account.user?.email??'Conta';
 return <div className="account" ref={root}>
  <button type="button" ref={chip} className="account-chip" aria-label={'Sua conta: '+account.total+' créditos hoje'} aria-expanded={open} aria-controls={open?panel:undefined} onClick={()=>setOpen(o=>!o)}>
   <Ticket size={15}/><strong>{account.total}</strong><span>hoje</span><ChevronDown size={14}/>
  </button>
  {open&&<div className="account-panel" id={panel} role="region" aria-label="Sua conta">
   <p className="account-name"><strong>{name}</strong><small>{account.plan?'Plano '+account.plan.name:'Plano Grátis'}</small></p>
   <h3>Seus créditos de hoje</h3>
   <ul>{account.credits.map(c=><li key={c.tier} className={c.available>0?'':'spent'}><span>{tierLabel[c.tier]}</span><strong>{c.available}</strong></li>)}</ul>
   <p className="account-note">O primeiro crédito do dia é Avançado, o segundo Intermediário e o terceiro Grátis. Renovam todo dia. Por enquanto não são cobrados e o nível não muda o modelo nem a qualidade: a geração com IA segue o orçamento local.</p>
   {account.error&&<p role="alert" className="account-error">{account.error}</p>}
   <button type="button" className="text-button" onClick={()=>{setOpen(false);void account.signOut()}}><LogOut size={14}/>Sair</button>
  </div>}
  {warning}
 </div>;
}
