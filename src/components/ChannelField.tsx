import {useEffect,useId,useRef,useState} from 'react';
import {AlertCircle,AtSign,Check,X} from 'lucide-react';
import {parseChannelLines} from '../lib/channel';

// Campo de canais da importação: sugere canais do catálogo local enquanto a pessoa digita
// e mostra a foto de cada @ reconhecido. A foto vem do servidor local (que consulta só o @ no YouTube).
type Suggestion={handle:string;name:string;country?:string;subscribers?:number;themes?:string[]};
const avatarCache=new Map<string,string|null>();
const missingHandles=new Set<string>();
const compact=(n?:number)=>!n?'':new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(n)+' inscritos';

export function ChannelAvatar({handle,token,size=28,onMissing}:{handle:string;token:string;size?:number;onMissing?:(missing:boolean)=>void}){
 const key=handle.replace(/^@/,'').toLowerCase();
 const [src,setSrc]=useState<string|null|undefined>(()=>avatarCache.get(key));
 const onMissingRef=useRef(onMissing);onMissingRef.current=onMissing;
 useEffect(()=>{
  if(!token||!key)return;
  if(avatarCache.has(key)){setSrc(avatarCache.get(key));onMissingRef.current?.(missingHandles.has(key));return}
  const controller=new AbortController();setSrc(undefined);
  void fetch('/api/generation/channels/avatar/'+encodeURIComponent(key),{headers:{'X-Studio-Token':token},signal:controller.signal})
   .then(async r=>{if(r.status===404&&(await r.json().catch(()=>({}))).missing){missingHandles.add(key);onMissingRef.current?.(true)}if(!r.ok)throw Error();return r.blob()})
   .then(b=>{const url=URL.createObjectURL(b);avatarCache.set(key,url);setSrc(url);onMissingRef.current?.(false)})
   .catch(()=>{if(!controller.signal.aborted){avatarCache.set(key,null);setSrc(null)}});
  return()=>controller.abort();
 },[key,token]);
 const style={width:size,height:size};
 if(src)return <img className="ch-avatar" src={src} alt="" style={style}/>;
 return <span className={'ch-avatar ch-avatar-fallback'+(src===undefined?' is-loading':'')} style={{...style,fontSize:size*.42}} aria-hidden="true">{key.slice(0,1).toUpperCase()}</span>;
}

export function ChannelField({value,onChange,token,disabled,describedBy}:{value:string;onChange:(v:string)=>void;token:string;disabled?:boolean;describedBy?:string}){
 const id=useId(),listId=id+'-list';
 const ref=useRef<HTMLTextAreaElement>(null);
 const [caret,setCaret]=useState(0),[focused,setFocused]=useState(false),[items,setItems]=useState<Suggestion[]>([]),[active,setActive]=useState(0),[dismissed,setDismissed]=useState('');
 const [names,setNames]=useState<Record<string,string>>({}),[missing,setMissing]=useState<Record<string,boolean>>({});
 const [settled,setSettled]=useState(value);
 // Linha onde está o cursor: é ela que alimenta as sugestões.
 const start=value.lastIndexOf('\n',Math.max(0,caret-1))+1,endRaw=value.indexOf('\n',caret),end=endRaw<0?value.length:endRaw;
 const current=value.slice(start,end).trim();
 const query=/^@?[\p{L}\p{N}_.-]{1,60}$/u.test(current)?current.replace(/^@/,''):'';
 useEffect(()=>{const t=window.setTimeout(()=>setSettled(value),450);return()=>window.clearTimeout(t)},[value]);
 useEffect(()=>{
  if(!token||!query||!focused){setItems([]);return}
  const controller=new AbortController();
  const t=window.setTimeout(()=>{void fetch('/api/generation/channels?limit=6&q='+encodeURIComponent(query),{headers:{'X-Studio-Token':token},signal:controller.signal})
   .then(r=>r.ok?r.json():{channels:[]}).then((d:{channels?:Suggestion[]})=>{
    // Se o @ digitado já é exatamente o sugerido, não há o que completar.
    const list=(d.channels??[]).filter(c=>c.handle!==query.toLowerCase()||(d.channels??[]).length>1);
    setItems(list);setActive(0);
   }).catch(()=>{})},120);
  return()=>{window.clearTimeout(t);controller.abort()};
 },[query,token,focused]);
 const open=focused&&items.length>0&&dismissed!==query;

 function pick(s:Suggestion){
  const before=value.slice(0,start),after=value.slice(end);
  const insert='@'+s.handle+(after.startsWith('\n')?'':'\n');
  const next=before+insert+after;
  onChange(next);setNames(n=>({...n,[s.handle]:s.name}));setItems([]);
  const pos=before.length+insert.length;
  requestAnimationFrame(()=>{const el=ref.current;if(el){el.focus();el.setSelectionRange(pos,pos);setCaret(pos)}});
 }
 function onKey(e:React.KeyboardEvent<HTMLTextAreaElement>){
  if(!open)return;
  if(e.key==='ArrowDown'){e.preventDefault();setActive(a=>(a+1)%items.length)}
  else if(e.key==='ArrowUp'){e.preventDefault();setActive(a=>(a-1+items.length)%items.length)}
  else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();pick(items[active])}
  else if(e.key==='Escape'){e.preventDefault();setDismissed(query)}
 }
 // Cartões acompanham o texto na hora; a foto só é pedida depois que a linha para de mudar.
 const lines=parseChannelLines(value),stable=new Set(parseChannelLines(settled).map(l=>l.input));
 // @ digitado à mão: se estiver no catálogo local, mostra o nome do canal no cartão.
 useEffect(()=>{
  if(!token)return;
  const missing=parseChannelLines(settled).map(l=>l.source?.startsWith('@')?l.source.slice(1).toLowerCase():'').filter(h=>h&&!(h in names));
  if(!missing.length)return;
  const controller=new AbortController();
  for(const h of missing.slice(0,10))void fetch('/api/generation/channels?limit=1&q='+encodeURIComponent(h),{headers:{'X-Studio-Token':token},signal:controller.signal})
   .then(r=>r.ok?r.json():{channels:[]}).then((d:{channels?:Suggestion[]})=>{const hit=d.channels?.[0];setNames(n=>({...n,[h]:hit?.handle===h?hit.name:''}))}).catch(()=>{});
  return()=>controller.abort();
 },[settled,token,names]);
 const removeLine=(n:number)=>{const kept=value.split('\n').map(l=>l.trim()).filter(Boolean).filter((_,i)=>i!==n);onChange(kept.join('\n')+(kept.length?'\n':''))};

 return <div className="ch-field">
  <label className="import-urls lib-field"><span className="lib-field-title"><AtSign size={15} aria-hidden="true"/>Canais do YouTube, um por linha</span>
   <span className="ch-input">
    <textarea ref={ref} rows={3} value={value} disabled={disabled} placeholder={'@AM3NlC'+String.fromCharCode(10)+'@canalfoco'} aria-describedby={describedBy}
     role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={open?listId+'-'+active:undefined}
     onChange={e=>{onChange(e.target.value);setCaret(e.target.selectionStart)}} onSelect={e=>setCaret(e.currentTarget.selectionStart)}
     onKeyDown={onKey} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}/>
    {open&&<ul id={listId} role="listbox" className="ch-suggest" aria-label="Canais sugeridos">{items.map((s,i)=><li key={s.handle} id={listId+'-'+i} role="option" aria-selected={i===active} className={i===active?'active':''}
     onMouseDown={e=>{e.preventDefault();pick(s)}} onMouseEnter={()=>setActive(i)}>
     <ChannelAvatar handle={s.handle} token={token} size={34}/>
     <span className="ch-suggest-text"><strong>{s.name}</strong><small>@{s.handle}{s.country?' · '+s.country:''}{s.subscribers?' · '+compact(s.subscribers):''}</small></span>
     {s.themes?.[0]&&<span className="ch-suggest-tag">{s.themes[0]}</span>}
    </li>)}<li className="ch-suggest-hint" aria-hidden="true">↑↓ para escolher · Enter para completar</li></ul>}
   </span>
  </label>
  {lines.length>0&&<ul className="ch-cards" aria-label="Canais reconhecidos">{lines.map((l,n)=>{const handle=l.source?.startsWith('@')?l.source.slice(1):'';const gone=Boolean(handle&&missing[handle.toLowerCase()]);return <li key={n+l.input} className={l.error||gone?'bad':'ok'}>
   {l.error||gone?<span className="ch-avatar ch-avatar-fallback bad" style={gone?{width:36,height:36}:undefined} aria-hidden="true"><AlertCircle size={15}/></span>:handle&&stable.has(l.input)?<ChannelAvatar handle={handle} token={token} size={36} onMissing={m=>setMissing(v=>v[handle.toLowerCase()]===m?v:{...v,[handle.toLowerCase()]:m})}/>:handle?<span className="ch-avatar ch-avatar-fallback is-loading" style={{width:36,height:36,fontSize:15}} aria-hidden="true">{handle.slice(0,1).toUpperCase()}</span>:<span className="ch-avatar ch-avatar-fallback" aria-hidden="true"><Check size={15}/></span>}
   <span className="ch-card-text"><strong>{handle?names[handle.toLowerCase()]||'@'+handle:l.input}</strong><small>{l.error?'Use só o @, sem espaços':gone?'Não existe no YouTube · confira o @':handle?(names[handle.toLowerCase()]?'@'+handle:'canal do YouTube'):'link do YouTube'}</small></span>
   <button type="button" className="ch-card-remove" aria-label={'Tirar '+l.input+' da lista'} disabled={disabled} onClick={()=>removeLine(n)}><X size={13} aria-hidden="true"/></button>
  </li>})}</ul>}
 </div>;
}
