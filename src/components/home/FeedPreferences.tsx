import {useMemo,useState} from 'react';
import {Check,Search} from 'lucide-react';
import {Modal} from '../ui/Modal';
import {languages,type FeedPrefs} from '../../lib/feed';
import type {LibraryItem} from '../../lib/useLibrary';

const themeOrder=['Gameplay','IRL','Vlog','Humor','Desafios','Música','Infantil','Esportes','Educação','Culinária & DIY','Filmes & Séries','Notícias & TV'];
const toggle=(list:string[],v:string)=>list.includes(v)?list.filter(x=>x!==v):[...list,v];

function Chips({title,hint,options,selected,onToggle}:{title:string;hint?:string;options:{id:string;label:string;note?:string}[];selected:string[];onToggle:(id:string)=>void}){
 return <fieldset className="feed-group"><legend>{title}{hint&&<small>{hint}</small>}</legend>
  <div className="feed-chips">{options.map(o=><button key={o.id} type="button" className={'chip'+(selected.includes(o.id)?' active':'')} aria-pressed={selected.includes(o.id)} onClick={()=>onToggle(o.id)}>{selected.includes(o.id)&&<Check size={13} aria-hidden="true"/>}{o.label}{o.note&&<small>{o.note}</small>}</button>)}</div>
 </fieldset>;
}

export function FeedPreferences({items,initial,onSave,onClose}:{items:LibraryItem[];initial:FeedPrefs;onSave:(next:FeedPrefs)=>void;onClose:()=>void}){
 const [draft,setDraft]=useState<FeedPrefs>(initial),[query,setQuery]=useState('');
 const countries=useMemo(()=>{const m=new Map<string,number>();items.forEach(i=>{if(i.country)m.set(i.country,(m.get(i.country)??0)+1)});return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'))},[items]);
 const themes=useMemo(()=>{const m=new Map<string,number>();items.forEach(i=>i.themes?.forEach(t=>m.set(t,(m.get(t)??0)+1)));const known=themeOrder.filter(t=>m.has(t)),extra=[...m.keys()].filter(t=>!themeOrder.includes(t)).sort();return [...known,...extra].map(t=>({id:t,label:t,note:String(m.get(t))}))},[items]);
 const channels=useMemo(()=>{
  const m=new Map<string,{n:number;country?:string}>();
  items.forEach(i=>{const c=m.get(i.channel);m.set(i.channel,{n:(c?.n??0)+1,country:i.country??c?.country})});
  return [...m].map(([name,v])=>({name,...v})).sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name,'pt-BR'));
 },[items]);
 const present=new Set(countries.map(c=>c[0]));
 const shownChannels=channels.filter(c=>c.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).slice(0,40);
 const set=(patch:Partial<FeedPrefs>)=>setDraft(d=>({...d,...patch}));
 const total=draft.countries.length+draft.niches.length+draft.channels.length;
 const langActive=(l:typeof languages[number])=>{const ps=l.countries.filter(c=>present.has(c));return ps.length>0&&ps.every(c=>draft.countries.includes(c))};
 const toggleLang=(id:string)=>{
  const l=languages.find(x=>x.id===id)!,ps=l.countries.filter(c=>present.has(c));
  set({countries:langActive(l)?draft.countries.filter(c=>!ps.includes(c)):[...new Set([...draft.countries,...ps])]});
 };
 return <Modal wide title="Personalize o seu acervo" onClose={onClose}>
  <div className="feed-prefs">
   <p className="feed-intro">Escolha o que você quer ver. O acervo mostra só isso, sem o resto. Você pode mudar quando quiser e, sem escolher nada, vê tudo. Se você estiver logado, essas escolhas também ficam salvas na sua conta (só para você; nada é publicado).</p>

   <Chips title="Idioma dos canais" hint="marca os países desse idioma" options={languages.filter(l=>l.countries.some(c=>present.has(c))).map(l=>({id:l.id,label:l.label}))}
    selected={languages.filter(langActive).map(l=>l.id)} onToggle={toggleLang}/>
   <Chips title="País" options={countries.map(([c,n])=>({id:c,label:c,note:String(n)}))} selected={draft.countries} onToggle={c=>set({countries:toggle(draft.countries,c)})}/>
   <Chips title="Nichos" hint="IRL, games, humor…" options={themes} selected={draft.niches} onToggle={t=>set({niches:toggle(draft.niches,t)})}/>

   <fieldset className="feed-group"><legend>Canais que eu assisto<small>suas thumbnails favoritas entram sempre</small></legend>
    <label className="search-field"><Search size={15} aria-hidden="true"/><span className="sr-only">Buscar canal</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar canal pelo nome"/></label>
    {draft.channels.length>0&&<div className="feed-chips">{draft.channels.map(c=><button key={c} type="button" className="chip active" aria-pressed="true" onClick={()=>set({channels:toggle(draft.channels,c)})}><Check size={13} aria-hidden="true"/>{c}</button>)}</div>}
    <ul className="feed-channels">{shownChannels.map(c=><li key={c.name}><button type="button" aria-pressed={draft.channels.includes(c.name)} className={draft.channels.includes(c.name)?'active':''} onClick={()=>set({channels:toggle(draft.channels,c.name)})}><span>{c.name}</span><small>{c.country?c.country+' · ':''}{c.n} {c.n===1?'thumbnail':'thumbnails'}</small></button></li>)}</ul>
    {channels.length===0&&<p className="muted">O acervo ainda está vazio. Importe thumbnails na página Referências.</p>}
   </fieldset>

   <div className="modal-actions">
    <button type="button" className="text-button" onClick={()=>set({countries:[],niches:[],channels:[]})} disabled={!total}>Limpar tudo</button>
    <button type="button" className="outline-button" onClick={onClose}>Cancelar</button>
    <button type="button" className="primary-button" onClick={()=>{onSave({...draft,done:true,on:true});onClose()}}>{total?'Salvar meu acervo ('+total+')':'Ver tudo'}</button>
   </div>
  </div>
 </Modal>;
}
