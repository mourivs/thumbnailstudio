import {useEffect,useRef,useState} from 'react';
import {AlertCircle,AtSign,Check,Download,Images,Loader2,RotateCw,Search,Trash2,Wand2} from 'lucide-react';
import {config} from '../lib/generation';
import './reference-library.css';
import {ReferencePreview as Preview} from './ReferencePreview';
import {Modal} from './ui/Modal';
import {ReferenceStudy,type VisualStudy} from './ReferenceStudy';
import {SaveControls} from './SaveControls';
import {ChannelField} from './ChannelField';
import {libraryKey} from '../lib/collection';
import {parseChannelLines} from '../lib/channel';
import {useFeedPrefs,matchesFeed} from '../lib/feed';
import {eligibleHomeReference} from '../lib/homeReferences';
type Item={id:string;title:string;channel:string;url:string;provider:string;study?:VisualStudy;country?:string;themes?:string[]};
type State={items:Item[];job:{status:string;added:number;duplicates:number;failed:number;error?:string};youtubeConfigured:boolean;ytdlpInstalled:boolean;maxItems:number;maxBytes?:number};
// Busca tolerante: ignora @, acentos, espaços e letras repetidas ("@lucasneto" acha "Luccas Neto").
const searchKey=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[@\s._-]+/g,'');
const squash=(v:string)=>v.replace(/(.)\1+/g,'$1');
export default function ReferenceLibrary({onChoose}:{onChoose:(id:string)=>void}){
 const mounted=useRef(true);
 const searchRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
 const [removing,setRemoving]=useState(false),[removeItem,setRemoveItem]=useState<Item|null>(null),[removeError,setRemoveError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{if(notice)searchRef.current?.focus()},[notice]);
 const {prefs:feed}=useFeedPrefs();
 const [state,setState]=useState<State|null>(null),[token,setToken]=useState(''),[error,setError]=useState(''),[urls,setUrls]=useState(''),[provider,setProvider]=useState('ytdlp'),[limit,setLimit]=useState(10),[query,setQuery]=useState(''),[page,setPage]=useState(0),[sending,setSending]=useState(false),[importChoice,setImportChoice]=useState<boolean|null>(null);
 async function refresh(t:string){const r=await fetch('/api/generation/library',{headers:{'X-Studio-Token':t}});const data=await r.json();if(!r.ok)throw new Error(data.error);if(mounted.current)setState(data);}
 useEffect(()=>{let alive=true;void config().then(async c=>{if(!alive)return;setToken(c.token);await refresh(c.token)}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false}},[]);
 useEffect(()=>{if(!token||state?.job.status!=='running')return;let pending=false;const timer=setInterval(()=>{if(pending)return;pending=true;void refresh(token).catch(e=>{if(mounted.current)setError(e.message)}).finally(()=>{pending=false})},2000);return()=>clearInterval(timer)},[token,state?.job.status]);
 const lines=parseChannelLines(urls),invalid=lines.filter(l=>l.error);
 async function start(){setSending(true);setError('');try{const r=await fetch('/api/generation/library',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':token},body:JSON.stringify({provider,limit,urls:lines.map(l=>l.source)})});const data=await r.json();if(!r.ok)throw new Error(data.error);await refresh(token)}catch(e){setError((e as Error).message)}finally{setSending(false)}}
 async function remove(){if(!removeItem||removing)return;setRemoving(true);setRemoveError('');try{const r=await fetch('/api/generation/library/'+removeItem.id,{method:'DELETE',headers:{'X-Studio-Token':token}});if(!r.ok)throw new Error((await r.json()).error);const removed=removeItem.id;setState(s=>s?{...s,items:s.items.filter(i=>i.id!==removed)}:s);setRemoveItem(null);setNotice('Referência removida do acervo.')}catch(e){setRemoveError((e as Error).message)}finally{setRemoving(false)}}

 // Só aparece o que o cadastro permite; as thumbnails só são listadas depois de uma busca.
 const allowed=state?.items.filter(i=>eligibleHomeReference(i)&&matchesFeed({kind:'library',country:i.country,niche:i.themes??[],subtitle:i.channel},feed))??[],searching=query.trim().length>0,suggestions=[...new Set(allowed.map(i=>i.channel))].slice(0,12);
 const everyone=state?.items.filter(eligibleHomeReference)??[],q=searchKey(query),qs=squash(q),filtered=searching&&q?everyone.filter(i=>{const k=searchKey(i.title+' '+i.channel+' '+(i.url??''));return k.includes(q)||squash(k).includes(qs)}):[],pages=Math.max(1,Math.ceil(filtered.length/20)),current=Math.min(page,pages-1),busy=sending||state?.job.status==='running';
 // Com acervo já importado, o formulário fica recolhido para o foco ser as referências.
 const importOpen=importChoice??(!state||state.items.length===0||busy);
 const channelCount=new Set(everyone.map(i=>i.channel)).size,total=state?.items.length??0,cap=state?.maxItems??2000;
 const sourceReady=state?(provider==='youtube'?state.youtubeConfigured:state.ytdlpInstalled):false;
 const sourceText=!state?(error?'Acervo local fora do ar':'Verificando a importação…'):provider==='youtube'?(state.youtubeConfigured?'API do YouTube pronta · usa a sua cota':'Falta YOUTUBE_API_KEY no .env.local'):(state.ytdlpInstalled?'Pronto para importar':'yt-dlp não está instalado neste servidor');
 const ribbon=allowed.slice(0,10);
 const steps:[typeof AtSign,string,string][]=[[AtSign,'Escreva o @','Do canal que você admira. Pode ser vários.'],[Images,'Puxamos só as capas','Nada de vídeo. Nada de crédito gasto.'],[Wand2,'Use como referência','A IA segue a composição, não copia rosto nem texto.']];
 return <main className="projects-page imported-library lib-v2">
 <header className="lib-hero">
  <span className="eyebrow">ACERVO PRIVADO · NESTE COMPUTADOR</span>
  <h1>Referências para suas próximas ideias.</h1>
  <p className="lib-lead">Junte as capas dos canais que você admira num mural só seu. <strong>Só as imagens</strong>, sem baixar vídeos e sem gastar créditos.</p>
  <div className="lib-stats" aria-label="Resumo do acervo">
   <span className="lib-stat"><b>{state?everyone.length:'…'}</b>thumbnails</span>
   <span className="lib-stat"><b>{state?channelCount:'…'}</b>{channelCount===1?'canal':'canais'}</span>
   <span className="lib-stat lib-cap" title={total+' de '+cap+' referências · até '+Math.round((state?.maxBytes??400*1024*1024)/1024/1024)+' MB locais'}><span className="lib-meter" aria-hidden="true"><i style={{width:Math.min(100,total/cap*100)+'%'}}/></span><small>{total} de {cap} vagas</small></span>
  </div>
 </header>
 {ribbon.length>=4&&token?<div className="lib-ribbon" aria-hidden="true"><div className="lib-ribbon-track">{[...ribbon,...ribbon].map((i,n)=><span className="lib-ribbon-card" key={n}><Preview id={i.id} token={token}/></span>)}</div></div>
 :<ol className="lib-steps">{steps.map(([Icon,t,d],n)=><li key={t} style={{'--i':n} as React.CSSProperties}><span className="lib-step-n">{n+1}</span><Icon size={22} strokeWidth={1.6} aria-hidden="true"/><strong>{t}</strong><small>{d}</small></li>)}</ol>}

 <details className="import-details" open={importOpen} onToggle={e=>{const o=(e.currentTarget as HTMLDetailsElement).open;if(o!==importOpen)setImportChoice(o)}}><summary><Download size={16}/>Importar novas referências</summary>
 <div className="import-panel spot lib-import">
  <div className="import-urls"><ChannelField value={urls} onChange={setUrls} token={token} disabled={busy} describedBy="channel-help"/></div>
  <div id="channel-help" className="import-urls channel-help">
   {lines.length===0&&<p><strong>Comece a digitar o @ do canal</strong> e escolha na lista, ou cole o @ que aparece abaixo do nome do canal no YouTube, como <code>@AM3NlC</code>. Links de vídeos e playlists também funcionam.</p>}
   {invalid.length>0&&<p role="alert" className="error">{invalid[0].error}{invalid.length>1?' (+'+(invalid.length-1)+' linha(s) com o mesmo problema)':''}</p>}
   {lines.length>10&&<p role="alert" className="error">Use no máximo 10 canais por vez.</p>}
  </div>
  <div className="import-urls lib-qty" role="radiogroup" aria-label="Quantas capas por canal">
   <span className="lib-field-title"><Images size={15} aria-hidden="true"/>Quantas capas por canal</span>
   <div className="lib-seg">{[5,10,25,50].map(n=><button key={n} type="button" role="radio" aria-checked={limit===n} className={limit===n?'active':''} disabled={busy} onClick={()=>setLimit(n)}>{n}</button>)}</div>
  </div>
  <div className="import-urls lib-source">
   <span className={'lib-pill '+(sourceReady?'ok':state?'warn':'')}><i aria-hidden="true"/>{sourceText}</span>
   <label className="lib-source-pick">Origem<select aria-label="Origem" value={provider} onChange={e=>setProvider(e.target.value)} disabled={busy}><option value="ytdlp">yt-dlp local</option><option value="youtube">YouTube Data API</option></select></label>
  </div>
  <button className="primary-button import-urls lib-go" onClick={()=>void start()} disabled={!state||busy||!lines.length||invalid.length>0||lines.length>10||!Number.isInteger(limit)||limit<1||limit>50||!sourceReady}>{busy?'Importando…':'Importar referências'}{!busy&&lines.length>0&&!invalid.length&&<small aria-hidden="true">{lines.length} {lines.length===1?'canal':'canais'} · até {lines.length*limit} capas</small>}</button>
 </div></details>

 {error&&<div role="alert" className="error lib-offline"><span><strong>O acervo local não respondeu.</strong><small>{error}</small></span><button className="outline-button" onClick={()=>void config().then(c=>{setToken(c.token);return refresh(c.token)}).then(()=>setError('')).catch(e=>setError(e.message))}><RotateCw size={14}/>Tentar carregar acervo</button></div>}
 {state&&state.job.status!=='idle'&&<div role="status" className={'lib-job '+state.job.status}>
  <span className="lib-job-head">{state.job.status==='running'?<Loader2 size={15} className="spin" aria-hidden="true"/>:state.job.status==='failed'?<AlertCircle size={15} aria-hidden="true"/>:<Check size={15} aria-hidden="true"/>}{state.job.status==='running'?'Coleta em andamento':state.job.status==='failed'?'Coleta interrompida':'Coleta concluída'}</span>
  {state.job.status==='running'&&<span className="lib-job-bar" aria-hidden="true"><i/></span>}
  <span className="lib-job-counts"><span><b>+{state.job.added}</b> adicionadas</span><span>{state.job.duplicates} duplicadas</span><span>{state.job.failed} indisponíveis</span></span>{state.job.error&&<small>{state.job.error}</small>}
 </div>}

 <section className="lib-browse" aria-label="Explorar o acervo">
 <label className="lib-search"><span className="sr-only">Buscar por título ou canal</span><Search size={17} aria-hidden="true"/><input ref={searchRef} type="search" aria-label="Buscar por título ou canal" value={query} placeholder="Busque um canal ou parte do título" onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>
 {state&&!searching&&<div className="empty-state search-first"><h2>O que você quer ver?</h2><p>{allowed.length?'Toque num canal ou busque pelo título.':'Importe um canal acima para começar o seu mural.'}</p>{suggestions.length>0&&<div className="lib-channels">{suggestions.map(c=>{const first=allowed.find(i=>i.channel===c)!,count=allowed.filter(i=>i.channel===c).length;return <button key={c} type="button" className="lib-channel" onClick={()=>{setQuery(c);setPage(0)}}><span className="lib-channel-thumb">{token&&<Preview id={first.id} token={token}/>}</span><span className="lib-channel-name">{c}</span><small>{count} {count===1?'capa':'capas'}</small></button>})}</div>}</div>}
 <div className="imported-grid">{filtered.slice(current*20,current*20+20).map(item=><article className="spot" key={item.id}><Preview id={item.id} token={token} alt={item.title}/><h2>{item.title}</h2><ReferenceStudy study={item.study}/><p>{item.channel} · {item.provider==='youtube'?'API oficial':'yt-dlp'}</p><a href={item.url} target="_blank" rel="noreferrer">Ver vídeo original</a><div className="ref-actions"><button className="outline-button" onClick={()=>onChoose(item.id)}>Usar nesta thumbnail</button><SaveControls referenceKey={libraryKey(item.id)} title={item.title}/><button className="icon-button remove-ref" disabled={busy} title="Remover do acervo" onClick={()=>{setRemoveError('');setRemoveItem(item)}} aria-label={'Remover referência '+item.title}><Trash2 size={16}/></button></div></article>)}</div>
 {!state&&!error&&<p role="status">Carregando referências…</p>}{notice&&<p role="status">{notice}</p>}{state&&searching&&!filtered.length&&(query?<div className="empty-state"><h2>Nenhuma referência encontrada.</h2><p>Nenhum resultado para esta busca.</p><button className="outline-button" onClick={()=>setQuery('')}>Limpar busca</button></div>:<div className="empty-state"><h2>Seu acervo está vazio.</h2><p>Importe sua primeira referência usando um link do YouTube.</p></div>)}
 {searching&&<div className="import-pagination"><button className="outline-button" disabled={!current} onClick={()=>setPage(current-1)}>Página anterior</button><span>{current+1} / {pages}</span><button className="outline-button" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Próxima página</button></div>}
 </section>
 <p className="lib-footnote">Para usar uma imagem na geração, escolha a referência na janela Gerar com IA. Nada sai deste computador antes da sua confirmação.</p>
 {removeItem&&<Modal title="Remover esta referência?" onClose={()=>{if(!removing)setRemoveItem(null)}}><Preview id={removeItem.id} token={token} alt={removeItem.title}/><p><strong>{removeItem.title}</strong></p><p>A imagem sairá do acervo. Essa remoção não pode ser desfeita; projetos já gerados continuam preservados.</p>{removeError&&<p role="alert" className="error">{removeError} Tente novamente.</p>}<div className="modal-actions"><button className="outline-button" disabled={removing} onClick={()=>setRemoveItem(null)}>Cancelar</button><button className="primary-button" disabled={removing} onClick={()=>void remove()}>{removing?'Removendo…':'Confirmar remoção'}</button></div></Modal>} </main>;
}
