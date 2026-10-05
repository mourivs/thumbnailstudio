import {useEffect,useRef,useState,type CSSProperties,type Dispatch,type SetStateAction} from 'react';
import {ArrowRight,ChevronLeft,ChevronRight,Heart,Check,ImagePlus,Clapperboard,FileText,Lock,X,Maximize2,LayoutGrid,Sparkles} from 'lucide-react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {references,createProject,type Reference,type Project,type Attachment} from '../lib/model';
import {readAttachments,readPreference,writePreference,type BriefDraft} from '../lib/storage';
import {loadImage} from '../lib/renderer';
import {Modal} from './ui/Modal';
import {GenerationDialog} from './GenerationDialog';
import {ReferenceOptions} from './ReferenceOptions';
import {pendingGeneration} from '../lib/generation';
gsap.registerPlugin(ScrollTrigger);

function CircularDiscovery({onChoose}:{onChoose:(ref:Reference)=>void}){
 const root=useRef<HTMLElement>(null);
 const [index,setIndex]=useState(2),[grid,setGrid]=useState(false);
 useEffect(()=>{
  if(grid||!root.current)return;
  const mm=gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)',()=>{
   const ctx=gsap.context(()=>{
    gsap.fromTo('.orbit-gallery',{y:28,rotate:-2},{y:-16,rotate:2,ease:'none',scrollTrigger:{trigger:root.current,start:'top bottom',end:'bottom center',scrub:.4}});
   },root);
   return()=>ctx.revert();
  });
  return()=>mm.revert();
 },[grid]);
 const active=references[index];
 return <section className="discovery" ref={root} aria-labelledby="discovery-heading">
  <div className="section-heading"><div><span className="eyebrow">EXPLORAÇÃO OPCIONAL</span><h2 id="discovery-heading">Outras formas de contar.</h2></div><button className="text-button" onClick={()=>setGrid(!grid)}><LayoutGrid size={15}/>{grid?'Ver carrossel':'Ver em grade'}</button></div>
  {grid?<div className="reference-grid">{references.map(r=><button key={r.id} onClick={()=>onChoose(r)}><img src={r.image} alt="" loading="lazy"/><strong>{r.title}</strong><span>Usar referência <ArrowRight size={14}/></span></button>)}</div>:
  <div className="orbit-layout">
   <div className="orbit-labels" aria-label="Famílias de composição">{references.map((r,i)=><button key={r.id} className={index===i?'active':''} aria-pressed={index===i} onClick={()=>setIndex(i)}><span className="orbit-dot"/>{r.title}</button>)}</div>
   <div className="orbit-stage"><div className="orbit-gallery">{[-1,0,1].map(offset=>{const r=references[(index+offset+references.length)%references.length];return <button key={offset} className={'orbit-photo orbit-'+(offset+1)} onClick={()=>offset?setIndex((index+offset+references.length)%references.length):onChoose(r)} aria-label={offset?'Explorar '+r.title:'Usar '+r.title}><img src={r.image} alt={r.title} loading="lazy"/></button>})}</div>
    <div className="orbit-actions"><button className="icon-button" aria-label="Estilo anterior" onClick={()=>setIndex((index+4)%5)}><ChevronLeft size={18}/></button><button className="outline-button" onClick={()=>onChoose(active)}>Usar este estilo <ArrowRight size={15}/></button><button className="icon-button" aria-label="Próximo estilo" onClick={()=>setIndex((index+1)%5)}><ChevronRight size={18}/></button></div>
   </div>
  </div>}
 </section>
}

export default function Home({onCreate,draft,onDraft,onNew,openLibrary=false}:{onCreate:(project:Project)=>void;draft:BriefDraft;onDraft:Dispatch<SetStateAction<BriefDraft>>;onNew:()=>void;openLibrary?:boolean}){
 const [niche,setNiche]=useState('Todos'),[favorites,setFavorites]=useState(()=>readPreference('ts-reference-favorites')),[onlyFavorites,setOnlyFavorites]=useState(false);
 const [focusId,setFocusId]=useState(draft.referenceId);const selected=draft.referenceId;const setSelected=(referenceId:string)=>onDraft(d=>({...d,referenceId}));
 const {description,title,attachments}=draft;const setDescription=(description:string)=>onDraft(d=>({...d,description}));const setTitle=(title:string)=>onDraft(d=>({...d,title}));const [showTitle,setShowTitle]=useState(Boolean(title));const setAttachments=(value:SetStateAction<Attachment[]>)=>onDraft(d=>({...d,attachments:typeof value==='function'?value(d.attachments):value}));
 const [error,setError]=useState(''),[uploading,setUploading]=useState(false);
 const [modal,setModal]=useState<'generate'|'preview'|'real'|null>(()=>pendingGeneration()?'real':null),[creating,setCreating]=useState(false);
 const textarea=useRef<HTMLTextAreaElement>(null),swipe=useRef<number|null>(null);
 const filtered=references.filter(r=>(niche==='Todos'||r.niche.includes(niche))&&(!onlyFavorites||favorites.includes(r.id)));
 const focusIndex=Math.max(0,filtered.findIndex(r=>r.id===focusId)),focus=filtered[focusIndex];
 const chosen=references.find(r=>r.id===selected)!;
 useEffect(()=>{if(openLibrary)document.getElementById('reference-section')?.scrollIntoView({behavior:'instant'})},[openLibrary]);
 function favorite(id:string){const next=favorites.includes(id)?favorites.filter(v=>v!==id):[...favorites,id];setFavorites(next);writePreference('ts-reference-favorites',next)}
 function cycle(direction:number){if(filtered.length)setFocusId(filtered[(focusIndex+direction+filtered.length)%filtered.length].id)}
 async function attach(files:FileList|null,kind:Attachment['kind']){
  if(!files?.length)return;setError('');setUploading(true);
  try{if(attachments.length+files.length>6)throw new Error('Use no máximo 6 materiais neste projeto.');const result=await readAttachments([...files],kind);setAttachments(a=>[...a,...result])}catch(e){setError((e as Error).message)}finally{setUploading(false)}
 }
 async function generate(){
  if(creating)return;setCreating(true);setError('');
  try{await loadImage(chosen.image);onCreate(createProject(description,title,chosen,attachments));}catch{setError('Não foi possível abrir a imagem demonstrativa. Tente novamente.');setCreating(false)}
 }
 function choose(r:Reference){setSelected(r.id);setFocusId(r.id);setNiche('Todos');setOnlyFavorites(false);textarea.current?.focus();textarea.current?.scrollIntoView({block:'center',behavior:'instant'})}
 const slots=filtered.length>=5?[-2,-1,0,1,2]:filtered.map((_,i)=>i-Math.floor(filtered.length/2));
 return <main className="home">
  <div className="draft-actions"><button className="outline-button" onClick={()=>{textarea.current?.focus();textarea.current?.scrollIntoView({block:'center'})}}>Descrever meu vídeo <ArrowRight size={16}/></button><button className="text-button" onClick={onNew}>Novo projeto</button></div>
  <section id="reference-section" aria-labelledby="home-heading">
   <div className="home-heading"><div><span className="eyebrow">01 / REFERÊNCIA</span><h1 id="home-heading">Encontre o olhar do seu vídeo.</h1><p>Escolha a composição que combina com a sua história.</p></div>
    <div className="filters" aria-label="Filtrar referências">{['Todos','Gameplay','IRL','Vlog'].map(n=><button key={n} aria-pressed={niche===n} className={'chip '+(niche===n?'active':'')} onClick={()=>setNiche(n)}>{n}</button>)}<button aria-label="Mostrar referências favoritas" aria-pressed={onlyFavorites} className={'favorite-filter '+(onlyFavorites?'active':'')} onClick={()=>setOnlyFavorites(!onlyFavorites)}><Heart size={16} fill={onlyFavorites?'currentColor':'none'}/><span>Favoritos</span></button></div>
   </div>
   {focus?<><div className="fan-stage" aria-label="Carrossel de referências" onPointerDown={e=>{if(e.pointerType==='touch')swipe.current=e.clientX}} onPointerUp={e=>{if(swipe.current!==null&&Math.abs(e.clientX-swipe.current)>50)cycle(e.clientX<swipe.current?1:-1);swipe.current=null}}>
    {slots.map(offset=>{const r=filtered[(focusIndex+offset+filtered.length)%filtered.length];return <button key={r.id} className={'fan-card '+(offset===0?'in-focus':'')} style={{'--slot':offset,'--distance':Math.abs(offset),zIndex:10-Math.abs(offset)} as CSSProperties} tabIndex={offset===0?0:-1} onClick={()=>setFocusId(r.id)} aria-label={'Visualizar '+r.title}><img src={r.image} alt={r.title} loading={offset===0?'eager':'lazy'}/>{selected===r.id&&offset===0&&<span className="photo-check"><Check size={17}/></span>}</button>})}
    {filtered.length>1&&<><button className="fan-arrow left icon-button" aria-label="Referência anterior" onClick={()=>cycle(-1)}><ChevronLeft size={21}/></button><button className="fan-arrow right icon-button" aria-label="Próxima referência" onClick={()=>cycle(1)}><ChevronRight size={21}/></button></>}
   </div>
   <div className="fan-caption" aria-live="polite"><h2>{focus.title}</h2><p>{focus.description}</p><div className="fan-actions">{selected===focus.id?<span className="selected-label"><Check size={15}/>Referência selecionada</span>:<button className="outline-button" onClick={()=>setSelected(focus.id)}>Usar referência <Check size={15}/></button>}<button className="icon-button" aria-label={'Favoritar '+focus.title} aria-pressed={favorites.includes(focus.id)} onClick={()=>favorite(focus.id)}><Heart size={18} fill={favorites.includes(focus.id)?'currentColor':'none'}/></button><button className="text-button" onClick={()=>setModal('preview')}><Maximize2 size={14}/>Ver maior</button></div><span className="counter">{focusIndex+1} de {filtered.length}</span></div></>:
   <div className="empty-state"><Heart/><h2>Nenhuma referência por aqui.</h2><p>Salve favoritas ou escolha outro filtro.</p><button className="outline-button" onClick={()=>{setOnlyFavorites(false);setNiche('Todos')}}>Ver todas as referências</button></div>}
  </section>
  <ReferenceOptions selected={draft.libraryReferenceId} onChoose={libraryReferenceId=>onDraft(d=>({...d,libraryReferenceId}))}/>
  <section id="brief" className="brief-panel" aria-labelledby="brief-title">
   <div className="brief-main"><span className="eyebrow">02 / SEU VÍDEO</span><label className="brief-label" htmlFor="description" id="brief-title">Conte o que acontece no vídeo <span>• Obrigatório</span></label><textarea ref={textarea} id="description" value={description} maxLength={2000} onChange={e=>setDescription(e.target.value)} placeholder="Ex.: viajei ao Japão e encontrei um hambúrguer preto…" rows={3}/>
    {showTitle?<label className="title-field">Título opcional<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} placeholder="Dê um nome ao projeto"/></label>:<button className="text-button add-title" onClick={()=>setShowTitle(true)}>＋ Adicionar título</button>}
   </div>
   <div className="brief-materials"><h3>Materiais de apoio <span>Opcional</span></h3>{([{kind:'photo',label:'Fotos',icon:ImagePlus},{kind:'frame',label:'Frames do vídeo',icon:Clapperboard},{kind:'script',label:'Roteiro',icon:FileText}] as const).map(({kind,label,icon:Icon})=><label className="upload-button" key={kind}><Icon size={18}/>{label}<span>＋</span><input aria-label={'Adicionar '+label.toLowerCase()} type="file" multiple disabled={uploading} accept={kind==='script'?'.txt,.md':'image/png,image/jpeg,image/webp'} onChange={e=>{void attach(e.target.files,kind);e.target.value=''}}/></label>)}<p className="privacy"><Lock size={12}/>Anexos locais. Envio à IA somente após confirmação.</p>{uploading&&<p role="status">Preparando arquivos…</p>}</div>
   {attachments.length>0&&<div className="attachments">{attachments.map(a=><div key={a.id}>{a.src?<img src={a.src} alt=""/>:<FileText size={18}/>}<span>{a.name}</span><button className="icon-button" aria-label={'Remover '+a.name} onClick={()=>setAttachments(v=>v.filter(i=>i.id!==a.id))}><X size={14}/></button></div>)}</div>}
   {draft.libraryReferenceId&&<p className="brief-inspiration">Inspiração visual do acervo selecionada. Confira a miniatura na revisão antes de gerar. <button className="text-button" onClick={()=>onDraft(d=>({...d,libraryReferenceId:''}))}>Remover inspiração</button></p>}<div className="brief-footer"><div className="chosen-reference"><img src={chosen.image} alt=""/><div><small>Referência selecionada</small><strong>{chosen.title}</strong></div></div><div className="generate-action"><button className="primary-button real-generation-link" disabled={!description.trim()||uploading} onClick={()=>setModal('real')}>Gerar com IA <Sparkles size={14}/></button><button className="text-button" disabled={!description.trim()||uploading} onClick={()=>setModal('generate')}>Criar thumbnail demo <ArrowRight size={17}/></button><small>{description.trim()?'Uma imagem por confirmação. Revise a reserva antes de gerar.':'Adicione uma descrição para continuar.'}</small></div></div>
  </section>
  {error&&<p className="error" role="alert">{error}</p>}
  {pendingGeneration()&&<button className="outline-button resume-generation" onClick={()=>setModal('real')}>Retomar geração em andamento</button>}
  <CircularDiscovery onChoose={choose}/>
  {modal==='real'&&<GenerationDialog libraryReferenceId={draft.libraryReferenceId} onReferenceChange={libraryReferenceId=>onDraft(d=>({...d,libraryReferenceId}))} description={description} title={title} reference={chosen} attachments={attachments} onClose={()=>setModal(null)} onCreate={onCreate}/>}<footer className="home-footer"><span>THUMBNAIL STUDIO</span><span>Feito para dar forma à sua próxima ideia.</span><span>Protótipo · 2026</span></footer>
  {modal==='preview'&&focus&&<Modal title={focus.title} onClose={()=>setModal(null)} wide><img className="full-reference" src={focus.image} alt={focus.title}/><p>{focus.description}</p><button className="primary-button" onClick={()=>{setSelected(focus.id);setModal(null)}}>Usar esta referência</button></Modal>}
  {modal==='generate'&&<Modal title="Vamos experimentar o editor?" onClose={()=>{if(!creating)setModal(null)}}><div className="demo-explanation"><Sparkles size={28}/><p>Você vai abrir uma <strong>imagem demonstrativa pronta</strong>, com a composição escolhida. O texto e o logo poderão ser editados e exportados de verdade.</p><p>Seu briefing e seus anexos ficam no projeto, mas <strong>não são usados por IA</strong> nesta versão. Nenhum crédito será cobrado.</p></div><div className="modal-actions"><button className="outline-button" disabled={creating} onClick={()=>setModal(null)}>Voltar</button><button className="primary-button" disabled={creating} onClick={()=>void generate()}>{creating?'Carregando exemplo…':'Abrir editor demonstrativo'}<ArrowRight size={17}/></button></div>{error&&<p role="alert" className="error">{error}</p>}</Modal>}
 </main>
}
