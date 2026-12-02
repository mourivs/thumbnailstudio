import {useState} from 'react';
import {Check} from 'lucide-react';
import {Modal} from '../ui/Modal';
import {countriesOf,defaultLanguages,languages,type FeedPrefs} from '../../lib/feed';
import type {Profile} from '../../lib/profile';

// Cadastro de teste (sem senha, sem servidor): nome, e-mail e os idiomas dos canais que a pessoa quer ver.
export function Signup({initial,feed,onSave,onClose}:{initial:Profile|null;feed:FeedPrefs;onSave:(p:Profile,f:FeedPrefs)=>void;onClose:()=>void}){
 const [name,setName]=useState(initial?.name??''),[email,setEmail]=useState(initial?.email??'');
 const current=feed.done?languages.filter(l=>l.countries.every(c=>feed.countries.includes(c))).map(l=>l.id):defaultLanguages;
 const [langs,setLangs]=useState<string[]>(current.length?current:defaultLanguages);
 const toggle=(id:string)=>setLangs(l=>l.includes(id)?l.filter(x=>x!==id):[...l,id]);
 const valid=name.trim().length>0&&/^\S+@\S+\.\S+$/.test(email.trim())&&langs.length>0;
 return <Modal wide title={initial?'Seu cadastro':'Crie seu cadastro de teste'} onClose={onClose}>
  <form className="signup" onSubmit={e=>{e.preventDefault();if(!valid)return;
   onSave({name:name.trim(),email:email.trim(),createdAt:initial?.createdAt??new Date().toISOString()},{...feed,countries:countriesOf(langs),done:true,on:true})}}>
   <p className="feed-intro">Este cadastro é de teste: fica só neste navegador. Mais tarde ele vira o login com Google. Escolha os idiomas dos canais que você quer ver; os outros não aparecem nas referências.</p>
   <label className="title-field">Nome<input value={name} onChange={e=>setName(e.target.value)} maxLength={60} autoComplete="name" required/></label>
   <label className="title-field">E-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} maxLength={120} autoComplete="email" required/></label>
   <fieldset className="feed-group"><legend>Idiomas dos canais</legend>
    <div className="feed-chips">{languages.map(l=><button key={l.id} type="button" className={'chip'+(langs.includes(l.id)?' active':'')} aria-pressed={langs.includes(l.id)} onClick={()=>toggle(l.id)}>{langs.includes(l.id)&&<Check size={13} aria-hidden="true"/>}{l.label}</button>)}</div>
   </fieldset>
   <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Agora não</button><button type="submit" className="primary-button" disabled={!valid}>{initial?'Salvar':'Criar cadastro'}</button></div>
  </form>
 </Modal>;
}
