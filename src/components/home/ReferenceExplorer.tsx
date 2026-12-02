import {Fragment,useEffect,useMemo,useRef,useState,type CSSProperties,type PointerEvent,type KeyboardEvent,type MouseEvent} from 'react';
import {Check,ChevronLeft,ChevronRight,Folder as FolderIcon,FolderPlus,Heart,Bookmark,LayoutGrid,GalleryHorizontal,SlidersHorizontal,Maximize2,Search,Pencil,Trash2,Layers,Tv,Sparkles,X,GripVertical} from 'lucide-react';
import {useCollection,folderCount,type Folder} from '../../lib/collection';
import type {useLibrary} from '../../lib/useLibrary';
import {AppIcon} from '../AppIcon';
import {Modal} from '../ui/Modal';
import MorphGallery from '../ui/morph-gallery';
import {ReferenceStudy} from '../ReferenceStudy';
import {SaveControls} from '../SaveControls';
import {FolderDialog,DeleteFolderDialog} from './CollectionDialogs';
import {EntryImage,useEntries,type Entry} from './entries';
import {useEntryUrls} from './useEntryUrls';
import {getSettings} from '../../lib/settings';
import {useFeedPrefs,feedActive,matchesFeed} from '../../lib/feed';

type Scope='all'|'styles'|'channels'|'favorites'|'saved'|`folder:${string}`;
type Sort='default'|'name'|'saved'|'views'|'viral'|'country';
type View='fan'|'grid';
const themeOrder=['Gameplay','IRL','Vlog','Humor','Desafios','Música','Infantil','Esportes','Educação','Culinária & DIY','Filmes & Séries','Notícias & TV'];
const compact=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1});
const viewsLabel=(n?:number)=>n===undefined?'':compact.format(n)+' visualizações';
const PAGE=12;
const scopeFolder=(scope:Scope)=>scope.startsWith('folder:')?scope.slice(7):'';

export function ReferenceExplorer({styleId,libraryId,onUseStyle,onUseLibrary,library}:{
 styleId:string;libraryId:string;onUseStyle:(id:string)=>void;onUseLibrary:(id:string)=>void;library:ReturnType<typeof useLibrary>;
}){
 const store=useCollection(),{collection}=store;
 const {prefs:feed,save:saveFeed}=useFeedPrefs();
 const hasFeed=feed.done&&(feed.countries.length+feed.niches.length+feed.channels.length)>0;
 const entries=useEntries(library.items,collection,library.status==='ready');
 const [scope,setScope]=useState<Scope>('all'),[niche,setNiche]=useState('Todos'),[channel,setChannel]=useState(''),[country,setCountry]=useState(''),[query,setQuery]=useState(''),[sort,setSort]=useState<Sort>('default'),[view,setView]=useState<View>(()=>getSettings().view);
 const [focusKey,setFocusKey]=useState<string>('style:'+styleId),[preview,setPreview]=useState<string|null>(null),[folderDialog,setFolderDialog]=useState<'new'|Folder|null>(null),[deleting,setDeleting]=useState<Folder|null>(null),[dropTarget,setDropTarget]=useState(''),[notice,setNotice]=useState('');
 const filtersRef=useRef<HTMLDetailsElement>(null),press=useRef(0),[shown,setShown]=useState(PAGE);

 // Painel de filtros avançados: fecha ao tocar fora ou com Esc, para nunca cobrir os cartões.
 useEffect(()=>{
  const close=(e:Event)=>{const d=filtersRef.current;if(d?.open&&(e.type==='keydown'?(e as globalThis.KeyboardEvent).key==='Escape':!d.contains(e.target as Node)))d.open=false};
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',close);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close)};
 },[]);

 const activeFolder=collection.folders.find(f=>f.id===scopeFolder(scope));
 // Pasta excluída enquanto estava aberta: volta para a coleção completa.
 useEffect(()=>{if(scope.startsWith('folder:')&&!activeFolder)setScope('saved')},[scope,activeFolder]);

 const channels=useMemo(()=>[...new Set(library.items.map(i=>i.channel))].sort(),[library.items]);
 const countries=useMemo(()=>[...new Set(entries.map(e=>e.country).filter((c):c is string=>Boolean(c)))].sort((a,b)=>a.localeCompare(b,'pt-BR')),[entries]);
 const niches=useMemo(()=>{const present=new Set(entries.flatMap(e=>e.missing?[]:e.niche));return ['Todos',...themeOrder.filter(t=>present.has(t)),...[...present].filter(t=>!themeOrder.includes(t)).sort()]},[entries]);
 const savedIndex=useMemo(()=>new Map(collection.items.map((i,n)=>[i.key,n])),[collection.items]);
 const counts=useMemo(()=>({
  all:entries.filter(e=>!e.missing).length,styles:entries.filter(e=>e.kind==='style').length,channels:library.items.length,
  favorites:collection.items.filter(i=>i.favorite).length,saved:collection.items.length,
 }),[entries,library.items.length,collection.items]);

 const filtered=useMemo(()=>{
  const q=query.trim().toLocaleLowerCase();
  let list=entries.filter(e=>{
   const item=collection.items.find(i=>i.key===e.key);
   if(scope==='all'&&e.missing)return false;
   if(scope==='styles'&&e.kind!=='style')return false;
   if(scope==='channels'&&(e.kind!=='library'||e.missing))return false;
   if(scope==='favorites'&&!item?.favorite)return false;
   if(scope==='saved'&&!item)return false;
   if(scope.startsWith('folder:')&&!item?.folderIds.includes(scopeFolder(scope)))return false;
   if((scope==='all'||scope==='channels')&&!matchesFeed(e,feed))return false;
   if(niche!=='Todos'&&!e.niche.includes(niche))return false;
   if(country&&e.country!==country)return false;
   if(channel&&!(e.kind==='library'&&e.subtitle===channel))return false;
   if(q&&!(e.title+' '+e.subtitle+' '+e.description).toLocaleLowerCase().includes(q))return false;
   return true;
  });
  if(sort==='name')list=[...list].sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'));
  if(sort==='country')list=[...list].sort((a,b)=>(a.country??'￿').localeCompare(b.country??'￿','pt-BR')||a.subtitle.localeCompare(b.subtitle,'pt-BR')||(b.views??-1)-(a.views??-1));
  if(sort==='views')list=[...list].sort((a,b)=>(b.views??-1)-(a.views??-1));
  if(sort==='viral')list=[...list].sort((a,b)=>(b.viralScore??-1)-(a.viralScore??-1));
  if(sort==='saved')list=[...list].sort((a,b)=>(savedIndex.get(a.key)??1e9)-(savedIndex.get(b.key)??1e9));
  return list;
 },[entries,collection.items,scope,niche,country,channel,query,sort,savedIndex,feed]);

 // Mostra a lista aos poucos: o acervo pode ter centenas de imagens.
 useEffect(()=>setShown(PAGE),[scope,niche,country,channel,query,sort,view]);
 const focusIndex=Math.max(0,filtered.findIndex(e=>e.key===focusKey)),focus=filtered[focusIndex];

 // A galeria só mantém imagens abertas perto do slide em foco: o acervo pode ter centenas.
 const windowKeys=useMemo(()=>{
  const n=filtered.length;
  return n?[...new Set([-2,-1,0,1,2].map(d=>filtered[(focusIndex+d+n)%n].key))]:[];
 },[filtered,focusIndex]);
 const urls=useEntryUrls(entries,windowKeys,library.token);
 const galleryItems=useMemo(()=>filtered.map(e=>({id:e.key,alt:e.title,src:windowKeys.includes(e.key)?urls.urlFor(e):''})),[filtered,windowKeys,urls.urlFor]);
 const galleryKey=useMemo(()=>filtered.map(e=>e.key).join('|'),[filtered]);
 const isInUse=(e:Entry)=>e.kind==='style'?e.id===styleId:e.id===libraryId;
 const use=(e:Entry)=>{if(e.missing)return;if(e.kind==='style')onUseStyle(e.id);else onUseLibrary(e.id)};
 const cycle=(direction:number)=>{if(filtered.length)setFocusKey(filtered[(focusIndex+direction+filtered.length)%filtered.length].key)};
 const previewEntry=preview?entries.find(e=>e.key===preview):undefined;
 const previewIndex=previewEntry?filtered.findIndex(e=>e.key===previewEntry.key):-1;

 function dropOn(e:React.DragEvent,target:'saved'|'favorites'|{folder:Folder}){
  e.preventDefault();setDropTarget('');
  const key=e.dataTransfer.getData('text/plain');
  if(!entries.some(x=>x.key===key&&!x.missing))return;
  const title=entries.find(x=>x.key===key)!.title;
  if(target==='saved'){store.save(key);setNotice('“'+title+'” salva na coleção.')}
  else if(target==='favorites'){if(!store.isFavorite(key))store.toggleFavorite(key);setNotice('“'+title+'” adicionada às favoritas.')}
  else{store.setInFolder(key,target.folder.id,true);setNotice('“'+title+'” salva em '+target.folder.name+'.')}
 }
 const dropProps=(id:string,target:Parameters<typeof dropOn>[1])=>({
  onDragOver:(e:React.DragEvent)=>{e.preventDefault();e.dataTransfer.dropEffect='copy';setDropTarget(id)},
  onDragLeave:()=>setDropTarget(t=>t===id?'':t),
  onDrop:(e:React.DragEvent)=>dropOn(e,target),
 });
 const groupOf=(e:Entry)=>e.kind==='style'?'Estilos do estúdio':(e.country??'Sem país')+' · '+e.subtitle;
 const pick=(next:Scope)=>{setScope(next);setNotice('')};
 const pressF=(e:KeyboardEvent,key:string)=>{
  const tag=(e.target as HTMLElement).tagName;
  if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&tag!=='INPUT'&&tag!=='TEXTAREA'&&tag!=='SELECT'){e.preventDefault();store.toggleFavorite(key)}
 };
 function tilt(e:PointerEvent<HTMLElement>){
  if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  e.currentTarget.style.setProperty('--ry',(x*7).toFixed(2)+'deg');e.currentTarget.style.setProperty('--rx',(-y*7).toFixed(2)+'deg');
 }
 const untilt=(e:PointerEvent<HTMLElement>)=>{e.currentTarget.style.removeProperty('--ry');e.currentTarget.style.removeProperty('--rx')};

 const scopes:{id:Scope;label:string;icon:typeof Layers;count:number;target?:'saved'|'favorites'}[]=[
  {id:'all',label:'Tudo',icon:Layers,count:counts.all},
  {id:'styles',label:'Estilos do estúdio',icon:Sparkles,count:counts.styles},
  {id:'channels',label:'Acervo dos canais',icon:Tv,count:counts.channels},
  {id:'favorites',label:'Favoritas',icon:Heart,count:counts.favorites,target:'favorites'},
  {id:'saved',label:'Salvas',icon:Bookmark,count:counts.saved,target:'saved'},
 ];
 const filtering=Boolean(query||niche!=='Todos'||country||channel);
 const emptyCopy=filtering?['Nenhuma referência encontrada.','Ajuste a busca ou os filtros.']
  :scope==='favorites'?['Nenhuma favorita ainda.','Toque no coração de qualquer referência para guardá-la aqui.']
  :scope==='saved'?['Sua coleção está vazia.','Use o marcador para salvar referências e organizá-las em pastas.']
  :activeFolder?['Esta pasta está vazia.','Arraste uma referência até a pasta ou use o marcador de qualquer cartão.']
  :scope==='channels'&&library.status==='ready'&&!library.items.length?['O acervo dos canais está vazio.','Importe thumbnails na página Referências para vê-las aqui.']
  :['Nenhuma referência encontrada.','Ajuste a busca ou os filtros.'];

 const cardActions=(e:Entry)=><div className="ref-actions">
  {e.missing?<button className="text-button" onClick={()=>store.unsave(e.key)}><X size={14}/>Remover dos salvos</button>:<>
   <button className={'outline-button use-button'+(isInUse(e)?' in-use':'')} aria-pressed={isInUse(e)} aria-label={(e.kind==='style'?(isInUse(e)?'Estilo em uso: ':'Usar estilo: '):(isInUse(e)?'Inspiração em uso: ':'Usar como inspiração: '))+e.title} onClick={()=>use(e)}>
    {isInUse(e)?<><Check size={14}/>{e.kind==='style'?'Estilo em uso':'Inspiração em uso'}</>:e.kind==='style'?'Usar estilo':'Usar como inspiração'}
   </button>
   <SaveControls referenceKey={e.key} title={e.title}/></>}
 </div>;

 return <section id="reference-section" className="explorer" aria-labelledby="explorer-title">
  <div className="explorer-head">
   <h2 id="explorer-title"><span className="step-dot" aria-hidden="true">2</span>Escolha o estilo</h2>
   <div className="view-toggle" role="group" aria-label="Modo de exibição">
    <button className={'chip icon-chip'+(view==='fan'?' active':'')} aria-pressed={view==='fan'} aria-label="Leque" title="Leque" onClick={()=>setView('fan')}><GalleryHorizontal size={16}/></button>
    <button className={'chip icon-chip'+(view==='grid'?' active':'')} aria-pressed={view==='grid'} aria-label="Grade" title="Grade" onClick={()=>setView('grid')}><LayoutGrid size={16}/></button>
   </div>
  </div>

  <div className="explorer-body">
   <nav className="collection-rail" aria-label="Coleções e pastas">
    <ul>
     {scopes.map(s=><li key={s.id}><button className={'rail-item'+(scope===s.id?' active':'')+(dropTarget===s.id?' drop':'')} aria-pressed={scope===s.id} title={s.label} onClick={()=>pick(s.id)} {...(s.target?dropProps(s.id,s.target):{})}><s.icon size={16}/><span>{s.label}</span><small>{s.count}</small></button></li>)}
    </ul>
    <div className="rail-folders"><span className="rail-title">Minhas pastas</span>
     <ul>{collection.folders.map(f=><li key={f.id}><button className={'rail-item'+(scope==='folder:'+f.id?' active':'')+(dropTarget===f.id?' drop':'')} aria-pressed={scope==='folder:'+f.id} title={f.name} onClick={()=>pick(('folder:'+f.id) as Scope)} {...dropProps(f.id,{folder:f})}><AppIcon icon={FolderIcon} tone={f.tone} size={24}/><span>{f.name}</span><small>{folderCount(collection,f.id)}</small></button></li>)}</ul>
     <button className="text-button new-folder" onClick={()=>setFolderDialog('new')}><FolderPlus size={15}/>Nova pasta</button>
     {collection.folders.length===0&&<p className="muted rail-hint">Crie pastas por estilo, canal ou ideia e arraste referências para elas.</p>}
    </div>
   </nav>

   <div className="explorer-main">
    <div className="explorer-tools">
     {hasFeed&&<div className="feed-toggle"><button type="button" className={'chip'+(feedActive(feed)?' active':'')} aria-pressed={feedActive(feed)} onClick={()=>saveFeed({...feed,on:!feed.on})}>{feedActive(feed)?'Mostrando só o meu acervo':'Mostrando tudo'}</button></div>}
     <label className="search-field"><Search size={15}/><span className="sr-only">Buscar referências</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por título, canal ou ideia"/></label>
     <div className="filters" aria-label="Filtrar por tema">{niches.map(n=><button key={n} aria-pressed={niche===n} className={'chip '+(niche===n?'active':'')} onClick={()=>setNiche(n)}>{n}</button>)}</div>
     <details className="more-filters" ref={filtersRef} onChange={()=>{if(filtersRef.current)filtersRef.current.open=false}}>
      <summary aria-label="Mais filtros" title="Mais filtros"><SlidersHorizontal size={16}/></summary>
      <div className="more-filters-body">
     {countries.length>0&&<label className="select-field">País<select value={country} onChange={e=>setCountry(e.target.value)} aria-label="Filtrar referências por país"><option value="">Todos</option>{countries.map(c=><option key={c} value={c}>{c}</option>)}</select></label>}
     {channels.length>0&&<label className="select-field">Canal<select value={channel} onChange={e=>setChannel(e.target.value)} aria-label="Filtrar referências por canal"><option value="">Todos</option>{channels.map(c=><option key={c} value={c}>{c}</option>)}</select></label>}
     <label className="select-field">Ordem<select value={sort} onChange={e=>setSort(e.target.value as Sort)}><option value="default">Padrão</option><option value="name">Nome (A–Z)</option><option value="saved">Salvas por último</option><option value="country">País e canal</option><option value="views">Mais visualizações</option><option value="viral">Mais views por inscrito</option></select></label>
      </div>
     </details>
    </div>

    {activeFolder&&<div className="folder-banner"><AppIcon icon={FolderIcon} tone={activeFolder.tone} size={34}/><div><strong>{activeFolder.name}</strong><span>{folderCount(collection,activeFolder.id)} referência(s)</span></div>
     <button className="outline-button" onClick={()=>setFolderDialog(activeFolder)}><Pencil size={14}/>Editar pasta</button><button className="text-button" onClick={()=>setDeleting(activeFolder)}><Trash2 size={14}/>Excluir pasta</button></div>}
    {sort==='viral'&&<p className="muted filter-note">Views por inscrito = visualizações do vídeo divididas pelos inscritos atuais do canal. Mede alcance relativo, não prevê resultado, e vídeos recentes tendem a aparecer menores. Estilos do estúdio e vídeos sem dados ficam no fim.</p>}
    {library.status==='error'&&(scope==='all'||scope==='channels'||scope==='saved'||scope==='favorites'||scope.startsWith('folder:'))&&<p role="status" className="muted filter-note">Não foi possível carregar o acervo dos canais. <button className="text-button" onClick={library.retry}>Tentar novamente</button></p>}
    {library.status==='loading'&&<p role="status" className="muted filter-note">Carregando o acervo dos canais…</p>}
    <p className="sr-only" role="status" aria-live="polite">{notice}</p>
    {notice&&<p className="drop-notice" aria-hidden="true"><Check size={14}/>{notice}</p>}

    {focus?(view==='fan'?<>
     <div className="morph-row">
     {filtered.length>1&&<button className="morph-arrow icon-button" aria-label="Referência anterior" onClick={()=>cycle(-1)}><ChevronLeft size={21}/></button>}
     <div className="morph-stage" onKeyDown={e=>pressF(e,focus.key)} onPointerDown={e=>{press.current=e.clientX}} onClick={(e:MouseEvent<HTMLElement>)=>{if(focus.missing||(e.target as HTMLElement).closest('button')||Math.abs(e.clientX-press.current)>10)return;setPreview(focus.key)}}>
      <MorphGallery key={galleryKey} items={galleryItems} height="auto" className="aspect-video" index={focusIndex} onIndexChange={i=>setFocusKey(filtered[i].key)}
       thumbnails={false} arrows={false} announce={false} duration={900} labels={{region:'Carrossel de referências',previous:'Referência anterior',next:'Próxima referência'}}/>
      {focus.missing?<div className="reference-placeholder morph-overlay">Imagem indisponível</div>
       :!urls.urlFor(focus)&&<div className="reference-placeholder morph-overlay" role="status">{urls.failed[focus.key]?<>Prévia indisponível<button type="button" className="text-button" onClick={()=>urls.retry(focus.key)}>Tentar carregar prévia</button></>:'Carregando prévia…'}</div>}
      {isInUse(focus)&&<span className="photo-check"><Check size={17}/></span>}
     </div>
     {filtered.length>1&&<button className="morph-arrow icon-button" aria-label="Próxima referência" onClick={()=>cycle(1)}><ChevronRight size={21}/></button>}
     </div>
     <div className="fan-caption" aria-live="polite"><h3 translate={focus.kind==='library'?'no':undefined}>{focus.title}</h3><p translate={focus.kind==='library'?'no':undefined}>{focus.kind==='library'?focus.subtitle:focus.description}</p>
      <div className="fan-actions">{cardActions(focus)}<button className="text-button" onClick={()=>setPreview(focus.key)}><Maximize2 size={14}/>Ver maior</button></div>
      <span className="counter">{focusIndex+1} de {filtered.length}</span></div>
    </>:<><ul className="ref-grid" aria-label="Referências">
     {filtered.slice(0,shown).map((e,n,all)=><Fragment key={e.key}>{sort==='country'&&(n===0||groupOf(all[n-1])!==groupOf(e))&&<li className="group-heading" role="presentation"><h3>{groupOf(e)}</h3></li>}<li style={{'--i':Math.min(n,12)} as CSSProperties}>
      <article className={'ref-card spot'+(isInUse(e)?' in-use':'')} draggable={!e.missing} onKeyDown={ev=>pressF(ev,e.key)} onDragStart={ev=>{ev.dataTransfer.setData('text/plain',e.key);ev.dataTransfer.effectAllowed='copy'}} onPointerMove={tilt} onPointerLeave={untilt}>
       <button className="ref-thumb" onClick={()=>!e.missing&&setPreview(e.key)} aria-label={'Ver maior: '+e.title} disabled={e.missing}><EntryImage entry={e} token={library.token} alt=""/>
        <span className={'kind-badge '+e.kind}>{e.kind==='style'?'Estilo':'Canal'}</span>{isInUse(e)&&<span className="photo-check"><Check size={15}/></span>}{!e.missing&&<span className="drag-hint" aria-hidden="true"><GripVertical size={14}/></span>}</button>
       <div className="ref-info"><h3>{e.title}</h3><p>{e.subtitle}{e.country?' · '+e.country:''}{e.views!==undefined?' · '+viewsLabel(e.views):''}</p></div>
       {cardActions(e)}
      </article></li></Fragment>)}
    </ul>
    {filtered.length>shown&&<div className="show-more"><span>Mostrando {shown} de {filtered.length}</span><button className="outline-button" onClick={()=>setShown(n=>n+PAGE)}>Mostrar mais {Math.min(PAGE,filtered.length-shown)}</button></div>}</>):
    <div className="empty-state"><Heart/><h3>{emptyCopy[0]}</h3><p>{emptyCopy[1]}</p>{filtering&&<button className="outline-button" onClick={()=>{setQuery('');setNiche('Todos');setCountry('');setChannel('')}}>Limpar filtros</button>}{scope!=='all'&&<button className="text-button" onClick={()=>pick('all')}>Ver todas as referências</button>}</div>}
   </div>
  </div>

  {previewEntry&&<Modal title={previewEntry.title} onClose={()=>setPreview(null)} wide>
   <div className="preview-frame"><EntryImage entry={previewEntry} token={library.token} alt={previewEntry.title} eager/></div>
   <p>{previewEntry.description}</p>
   {previewEntry.study&&<ReferenceStudy study={previewEntry.study}/>}
   <div className="preview-actions">{cardActions(previewEntry)}
    {previewIndex>=0&&filtered.length>1&&<span className="preview-nav"><button className="icon-button" aria-label="Referência anterior na lista" onClick={()=>setPreview(filtered[(previewIndex-1+filtered.length)%filtered.length].key)}><ChevronLeft size={18}/></button><span className="counter">{previewIndex+1} de {filtered.length}</span><button className="icon-button" aria-label="Próxima referência na lista" onClick={()=>setPreview(filtered[(previewIndex+1)%filtered.length].key)}><ChevronRight size={18}/></button></span>}
   </div>
  </Modal>}
  {folderDialog&&<FolderDialog folder={folderDialog==='new'?undefined:folderDialog} onClose={()=>setFolderDialog(null)} onDone={f=>{if(folderDialog==='new')pick(('folder:'+f.id) as Scope)}}/>}
  {deleting&&<DeleteFolderDialog folder={deleting} onClose={()=>setDeleting(null)} onDone={()=>pick('saved')}/>}
 </section>;
}


