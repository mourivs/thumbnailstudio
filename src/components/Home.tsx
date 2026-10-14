import {useEffect,useMemo,useState,type Dispatch,type SetStateAction} from 'react';
import {Aperture,ChevronDown,ArrowRight,ImagePlus,Clapperboard,FileText,Lock,X,Sparkles} from 'lucide-react';
import {references,createProject,type Project,type Attachment} from '../lib/model';
import {readAttachments,listProjects,type BriefDraft} from '../lib/storage';
import {loadImage} from '../lib/renderer';
import {BRIEF_MAX,emptyScene,sceneBlock,sceneParts,type SceneOptions} from '../lib/scene';
import {LivePreview} from './home/LivePreview';
import {SceneBuilder} from './home/SceneBuilder';
import {Composer} from './home/Composer';
import {PromptInput} from './ui/ai-chat-input';
import {FeedPreferences} from './home/FeedPreferences';
import {useFeedPrefs} from '../lib/feed';
import {config,type ModelOption} from '../lib/generation';
import type {GenerationQuality} from '../lib/model';
import {defaultComposer} from '../lib/storage';
import {useLibrary} from '../lib/useLibrary';
import {Modal} from './ui/Modal';
import {SceneCanvas} from './SceneCanvas';
import {GenerationDialog} from './GenerationDialog';
import {ReferencePreview} from './ReferencePreview';
import {ReferenceExplorer} from './home/ReferenceExplorer';
import {pendingGeneration} from '../lib/generation';

// Pontos de partida para o briefing. São só texto: o usuário edita antes de usar.
const starters=[
 {label:'Reação a algo inesperado',text:'Eu reagi a algo que ninguém esperava: '},
 {label:'Antes e depois',text:'O antes e depois de '},
 {label:'Desafio extremo',text:'Aceitei um desafio extremo: '},
 {label:'Review honesto',text:'Testei e dou meu review honesto de '},
 {label:'Tutorial rápido',text:'Aprenda em poucos minutos como '},
];
const modelLabel=(m:ModelOption)=>m.label+(!m.configured?' · sem chave':'');
const effortLabels=['Rápida','Equilibrada','Máxima'],effortIds:GenerationQuality[]=['low','medium','high'];
const greeting=()=>{const h=new Date().getHours();return h<5?'Boa madrugada':h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'};

export default function Home({onCreate,draft,onDraft,onNavigate,openLibrary=false}:{onCreate:(project:Project)=>void;draft:BriefDraft;onDraft:Dispatch<SetStateAction<BriefDraft>>;onNew:()=>void;onNavigate:(page:'projects'|'editor',id?:string)=>void;openLibrary?:boolean}){
 const {description,title,attachments}=draft;
 const setDescription=(value:string)=>onDraft(d=>({...d,description:value}));
 const setTitle=(value:string)=>onDraft(d=>({...d,title:value}));
 const setAttachments=(value:SetStateAction<Attachment[]>)=>onDraft(d=>({...d,attachments:typeof value==='function'?value(d.attachments):value}));
 const [styleOpen,setStyleOpen]=useState(false),[showTitle,setShowTitle]=useState(Boolean(title)),[error,setError]=useState(''),[uploading,setUploading]=useState(false),[creating,setCreating]=useState(false);
 const [modal,setModal]=useState<'generate'|'real'|null>(null);
 const [recent,setRecent]=useState<Project[]>([]);
 const [modelOpts,setModelOpts]=useState<ModelOption[]>([]);
 const library=useLibrary();
 const {prefs:feed,save:saveFeed}=useFeedPrefs();
 const [feedOpen,setFeedOpen]=useState(false);
 const feedCount=feed.countries.length+feed.niches.length+feed.channels.length;
 const scene=draft.scene??emptyScene(),sceneExtra=sceneBlock(scene),fullDescription=description.trimEnd()+sceneExtra,limit=BRIEF_MAX-sceneExtra.length,photos=attachments.filter(a=>a.kind==='photo').length;
 const setScene=(value:SceneOptions)=>onDraft(d=>({...d,scene:value}));
 const chosen=references.find(r=>r.id===draft.referenceId)??references[0];
 const inspiration=library.items.find(i=>i.id===draft.libraryReferenceId);
 const generated=useMemo(()=>recent.filter(p=>p.origin!=='pending').slice(0,4),[recent]);
 useEffect(()=>{let alive=true;void config().then(c=>{if(alive)setModelOpts([...c.models].sort((a,b)=>Number(/openai/i.test(b.id+b.label))-Number(/openai/i.test(a.id+a.label))))}).catch(()=>{});return()=>{alive=false}},[]);
 function onSettings(s:{model:string;effort:string}){
  const id=modelOpts.find(m=>modelLabel(m)===s.model)?.id,quality=effortIds[effortLabels.indexOf(s.effort)];
  if(!id||!quality)return;
  onDraft(d=>{const c=d.composer??defaultComposer();return c.model===id&&c.quality===quality?d:{...d,composer:{...c,model:id,quality}}});
 }
 useEffect(()=>{let alive=true;void listProjects().then(p=>{if(alive)setRecent(p)}).catch(()=>{});return()=>{alive=false}},[]);
 useEffect(()=>{if(openLibrary)document.getElementById('reference-section')?.scrollIntoView({behavior:'instant'})},[openLibrary]);

 async function attach(files:FileList|null,kind:Attachment['kind']){
  if(!files?.length)return;setError('');setUploading(true);
  try{if(attachments.length+files.length>6)throw new Error('Use no máximo 6 materiais neste projeto.');const result=await readAttachments([...files],kind);setAttachments(a=>[...a,...result])}
  catch(e){setError((e as Error).message)}finally{setUploading(false)}
 }
 async function generate(){
  if(creating)return;setCreating(true);setError('');
  try{await loadImage(chosen.image);onCreate(createProject(description,title,chosen,attachments))}
  catch{setError('Não foi possível abrir a imagem demonstrativa. Tente novamente.');setCreating(false)}
 }
 function useStarter(text:string){
  setDescription(description.trim()?description.replace(/\s*$/,' ')+text:text);
  requestAnimationFrame(()=>{const el=document.getElementById('brief')?.querySelector('textarea');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length)}});
 }

 const canSend=Boolean(description.trim())&&!uploading&&fullDescription.length<=BRIEF_MAX;
 return <main className="home home-min">
  <header className="min-hero">
   <Aperture size={30} strokeWidth={1.5} aria-hidden="true"/>
   <h1>{greeting()}. O que vamos criar hoje?</h1>
  </header>

  <section id="brief" className="min-prompt" aria-label="Descrição do vídeo">
   <div className="prompt-beam">
    <PromptInput
     ariaLabel="Conte o que acontece no vídeo"
     placeholder="Conte o que acontece no seu vídeo…"
     value={description} onChange={setDescription}
     beam alwaysExpanded expandedMaxWidth={760} keepValueOnSubmit
     submitLabel="Gerar com IA" disabled={!canSend}
     models={modelOpts.map(modelLabel)} defaultModel={(()=>{const m=modelOpts.find(m=>m.id===draft.composer?.model);return m?modelLabel(m):undefined})()}
     efforts={effortLabels} defaultEffort={effortLabels[effortIds.indexOf(draft.composer?.quality??'high')]}
     onSettingsChange={onSettings}
     panel={<div className="prompt-panel">
      {showTitle?<label className="title-field">Título do projeto<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} placeholder="Dê um nome ao projeto"/></label>:<button type="button" className="text-button add-title" onClick={()=>setShowTitle(true)}>＋ Adicionar título</button>}
      <div className="brief-materials"><h3>Suas fotos e arquivos <span>Opcional</span></h3>
       {([{kind:'photo',label:'Fotos',icon:ImagePlus},{kind:'frame',label:'Frames do vídeo',icon:Clapperboard},{kind:'script',label:'Roteiro',icon:FileText}] as const).map(({kind,label,icon:Icon})=>
        <label className="upload-button" key={kind}><Icon size={18}/>{label}<span>＋</span><input aria-label={'Adicionar '+label.toLowerCase()} type="file" multiple disabled={uploading} accept={kind==='script'?'.txt,.md':'image/png,image/jpeg,image/webp'} onChange={e=>{void attach(e.target.files,kind);e.target.value=''}}/></label>)}
       <p className="privacy"><Lock size={12}/>Seus arquivos ficam neste aparelho. Só vão para a IA depois que você confirmar.</p>{uploading&&<p role="status">Preparando arquivos…</p>}
      </div>
      <SceneBuilder scene={scene} onChange={setScene} photos={photos}/>
      <Composer value={draft.composer} onChange={composer=>onDraft(d=>({...d,composer}))}/>
     </div>} panelLabel="Cena, tamanho e arquivos"
     onSubmit={(_,meta)=>{if(meta.attachments.length)void readAttachments(meta.attachments,'photo').then(r=>setAttachments(a=>[...a,...r].slice(0,6))).catch(e=>setError((e as Error).message));setModal('real')}}/>
   </div>
   {!description.trim()&&<div className="starter-row" aria-label="Ideias para começar">{starters.map(s=><button key={s.label} type="button" className="chip" onClick={()=>useStarter(s.text)}>{s.label}</button>)}</div>}
   {description.trim()&&<div className="min-actions"><span className="char-count" aria-live="off">{description.length}/{limit}</span><button className="text-button" disabled={!canSend} onClick={()=>setModal('generate')}>Criar thumbnail demo <ArrowRight size={15}/></button></div>}
  </section>

  {attachments.length>0&&<div className="attachments min-attachments">{attachments.map(a=><div key={a.id}>{a.src?<img src={a.src} alt=""/>:<FileText size={18}/>}<span>{a.name}</span><button className="icon-button" aria-label={'Remover '+a.name} onClick={()=>setAttachments(v=>v.filter(i=>i.id!==a.id))}><X size={14}/></button></div>)}</div>}
  {error&&<p className="error" role="alert">{error}</p>}

  <details className="min-fold" open={styleOpen||openLibrary} onToggle={e=>setStyleOpen(e.currentTarget.open)}>
   <summary><span className="chosen-reference"><img src={chosen.image} alt=""/><span><small>Estilo</small><strong>{chosen.title}</strong></span></span>{inspiration&&library.token&&<span className="inspiration-thumb" title={'Inspiração: '+inspiration.title}><ReferencePreview id={inspiration.id} token={library.token}/></span>}<ChevronDown size={16} aria-hidden="true" className="fold-chevron"/></summary>
   <div className="min-fold-body">
    <ReferenceExplorer styleId={draft.referenceId} libraryId={draft.libraryReferenceId} library={library}
     onUseStyle={referenceId=>onDraft(d=>({...d,referenceId}))} onUseLibrary={libraryReferenceId=>onDraft(d=>({...d,libraryReferenceId:d.libraryReferenceId===libraryReferenceId?'':libraryReferenceId}))}/>
   </div>
  </details>



  <div className="feed-line">
   <button type="button" className="text-button" onClick={()=>setFeedOpen(true)}>{feed.done&&feedCount>0?'Meu acervo: '+[...feed.countries,...feed.niches].slice(0,3).join(', ')+(feedCount>3?' +'+(feedCount-3):'')+' · editar':'Personalizar o acervo: país, nichos e canais'}</button>
  </div>
  {feedOpen&&<FeedPreferences items={library.items} initial={feed} onSave={saveFeed} onClose={()=>setFeedOpen(false)}/>}

  {description.trim()&&<aside className="min-preview" aria-label="Prévia da composição"><LivePreview reference={chosen} title={title} parts={sceneParts(scene)}/></aside>}

  {generated.length>0&&<section className="min-recent" aria-labelledby="recent-title">
   <div className="recent-head"><h2 id="recent-title">Continue de onde parou</h2><a className="text-button" href="/?view=projects" onClick={e=>{if(e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();onNavigate('projects')}}>Ver todos <ArrowRight size={14}/></a></div>
   <ul>{generated.slice(0,3).map(p=><li key={p.id}><a href={'/?view=editor&project='+encodeURIComponent(p.id)} onClick={e=>{if(e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();onNavigate('editor',p.id)}}><SceneCanvas scene={p.scene} small/><span><strong>{p.title}</strong><small>{new Date(p.updatedAt).toLocaleDateString('pt-BR')} · {p.versions.length} {p.versions.length===1?'versão':'versões'}</small></span></a></li>)}</ul>
  </section>}

  {pendingGeneration()&&<button className="outline-button resume-generation" onClick={()=>setModal('real')}>Retomar geração em andamento</button>}
  {modal==='real'&&<GenerationDialog composer={draft.composer??defaultComposer()} libraryReferenceId={draft.libraryReferenceId} onReferenceChange={libraryReferenceId=>onDraft(d=>({...d,libraryReferenceId}))} description={fullDescription} title={title} reference={chosen} attachments={attachments} onClose={()=>setModal(null)} onCreate={onCreate}/>}
  {modal==='generate'&&<Modal title="Vamos experimentar o editor?" onClose={()=>{if(!creating)setModal(null)}}><div className="demo-explanation"><Sparkles size={28}/><p>Você vai abrir uma <strong>imagem demonstrativa pronta</strong>, com a composição escolhida. O texto e o logo poderão ser editados e exportados de verdade.</p><p>Seu briefing e seus anexos ficam no projeto, mas <strong>não são usados por IA</strong> nesta versão. Nenhum crédito será cobrado.</p></div><div className="modal-actions"><button className="outline-button" disabled={creating} onClick={()=>setModal(null)}>Voltar</button><button className="primary-button" disabled={creating} onClick={()=>void generate()}>{creating?'Carregando exemplo…':'Abrir editor demonstrativo'}<ArrowRight size={17}/></button></div>{error&&<p role="alert" className="error">{error}</p>}</Modal>}
 </main>;
}









