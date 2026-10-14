import {Navbar,NavBody,NavItems,MobileNav,MobileNavHeader,MobileNavMenu,MobileNavToggle,NavbarLogo,type NavItem} from './components/ui/resizable-navbar';
import {lazy,Suspense,useEffect,useRef,useState,type MouseEvent,type SetStateAction} from 'react';
import {AccountMenu} from './components/AccountMenu';
import {flushSync} from 'react-dom';
import {Aperture,Plus,Trash2,ArrowUpRight,FolderOpen} from 'lucide-react';
import Home from './components/Home';
import {SpotlightLayer} from './components/fx/SpotlightLayer';
import {GridBackdrop} from './components/fx/GridBackdrop';
import {NavIcon} from './components/NavIcon';
import {listProjects,saveProject,deleteProject,loadBrief,saveBrief,emptyBrief,type BriefDraft} from './lib/storage';
import {removeRemoteResult} from './lib/generation';
import type {Project} from './lib/model';
import {SceneCanvas} from './components/SceneCanvas';
import {Modal} from './components/ui/Modal';
const ReferenceLibrary=lazy(()=>import('./components/ReferenceLibrary'));
const Editor=lazy(()=>import('./components/Editor'));
const Dashboard=lazy(()=>import('./components/Dashboard'));
const Settings=lazy(()=>import('./components/Settings'));
type Page='home'|'editor'|'projects'|'references'|'dashboard'|'settings';
function route(){const p=new URLSearchParams(location.search);const view=p.get('view');return {page:(['editor','projects','references','dashboard','settings'].includes(view??'')?view:'home') as Page,id:p.get('project')??''};}
function href(page:Page,id=''){return page==='home'?'/':'/?view='+page+(id?'&project='+encodeURIComponent(id):'');}
export default function App(){
 const [locationState,setLocationState]=useState(route),[project,setProject]=useState<Project|null>(null),[loading,setLoading]=useState(false);
 const {page,id}=locationState;
 const [projects,setProjects]=useState<Project[]>([]),[error,setError]=useState(''),[removeId,setRemoveId]=useState<string|null>(null),[removing,setRemoving]=useState(false),[newBrief,setNewBrief]=useState(false);
 const [briefStatus,setBriefStatus]=useState('');
 const [brief,setBrief]=useState<BriefDraft>(emptyBrief),[briefReady,setBriefReady]=useState(false),[briefError,setBriefError]=useState('');
 const [menuOpen,setMenuOpen]=useState(false);
 const focusRequested=useRef(false);
 const transientProject=useRef<Project|null>(null);
 const briefRef=useRef(brief),savedBrief=useRef<BriefDraft|null>(null),saveGuard=useRef<null|(()=>Promise<void>)>(null),routeRef=useRef(locationState),transition=useRef(false);
 briefRef.current=brief;routeRef.current=locationState;
 useEffect(()=>{let active=true;void loadBrief().then(value=>{if(active){savedBrief.current=value;setBrief(value);setBriefReady(true)}}).catch(()=>{if(active){setBriefError('Não foi possível recuperar o rascunho. Feche outras abas antigas do estúdio e tente novamente antes de começar.')}});return()=>{active=false}},[]);
 function changeBrief(value:SetStateAction<BriefDraft>){const next=typeof value==='function'?value(briefRef.current):value;briefRef.current=next;setBrief(next)}
 async function persistBrief(){if(!briefReady)return;const value=briefRef.current;setBriefStatus('Salvando rascunho…');try{await saveBrief(value);savedBrief.current=value;if(briefRef.current===value)setBriefStatus('Rascunho salvo neste navegador');setBriefError('')}catch{setBriefStatus('');setBriefError('Rascunho não salvo. Libere espaço no navegador e tente novamente.');throw Error('Rascunho não salvo.')}}
 useEffect(()=>{if(briefReady&&savedBrief.current!==brief)void persistBrief().catch(()=>{});},[brief,briefReady]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(briefReady&&briefRef.current!==savedBrief.current){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[briefReady]);
 async function navigate(next:Page,nextId='',pop=false){
  if(transition.current)return;transition.current=true;
  try{await saveGuard.current?.();if(briefReady&&savedBrief.current!==briefRef.current)await persistBrief();setError('');if(!pop)history.pushState(null,'',href(next,nextId));focusRequested.current=true;
   const apply=()=>{setLocationState({page:next,id:nextId});window.scrollTo(0,0)};
   const start=(document as Document&{startViewTransition?:(cb:()=>void)=>unknown}).startViewTransition;
   // Transição nativa entre telas; sem suporte ou com movimento reduzido, troca direto.
   if(start&&!matchMedia('(prefers-reduced-motion: reduce)').matches)start.call(document,()=>flushSync(apply));else apply();}
  catch{if(pop)history.replaceState(null,'',href(routeRef.current.page,routeRef.current.id));setError('Não foi possível salvar suas alterações. Tente salvar novamente ou exporte a imagem antes de sair.');}
  finally{transition.current=false}
 }
 useEffect(()=>{const back=()=>{const next=route();void navigate(next.page,next.id,true)};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)});
 function link(e:MouseEvent<HTMLAnchorElement>,next:Page,nextId=''){if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();void navigate(next,nextId);}
  const navEntries:NavItem[]=([{key:'home',label:'Estúdio',kind:'studio'},{key:'projects',label:'Projetos',kind:'projects'},{key:'references',label:'Referências',kind:'references'},{key:'dashboard',label:'Painel',kind:'dashboard'},{key:'settings',label:'Ajustes',kind:'settings'}] as const).map(n=>({name:n.label,link:href(n.key),active:page===n.key||(page==='editor'&&n.key==='home'),icon:<NavIcon kind={n.kind}/>,onClick:e=>link(e,n.key)}));
 useEffect(()=>{let active=true;setLoading(page==='projects'||page==='editor');
  if(page==='projects'||page==='editor')void listProjects().then(items=>{if(!active)return;setProjects(items);if(page==='editor'){const found=items.find(p=>p.id===id)??(transientProject.current?.id===id?transientProject.current:null);if(found&&found.origin!=='pending')setProject(found);else{setProject(null);setError(found?'Retome a geração pelo Estúdio.':'Projeto não encontrado neste navegador.')}}}).catch(()=>{if(active){if(page==='editor'&&transientProject.current?.id===id)setProject(transientProject.current);setError('Não foi possível acessar os projetos locais.')}}).finally(()=>{if(active)setLoading(false)});
  document.title=({home:'Estúdio',projects:'Projetos',references:'Referências',editor:'Editor',dashboard:'Painel',settings:'Configurações'}[page])+' · Thumbnail Studio';
  return()=>{active=false};
 },[page,id]);
 useEffect(()=>{if(!loading&&focusRequested.current){document.getElementById('main-content')?.focus({preventScroll:true});focusRequested.current=false}},[page,id,loading]);
 async function create(p:Project){transientProject.current=p;try{await saveProject(p);await navigate('editor',p.id)}catch{setProject(p);history.pushState(null,'',href('editor',p.id));setLocationState({page:'editor',id:p.id});setError('Não foi possível salvar o projeto. Exporte sua imagem e tente salvar novamente.')}}
 async function startNew(){try{const fresh=emptyBrief();await saveBrief(fresh);savedBrief.current=fresh;briefRef.current=fresh;setBrief(fresh);setNewBrief(false);await navigate('home')}catch{setBriefError('Não foi possível iniciar outro rascunho. O anterior foi mantido.')}}
 const requestNew=()=>{if(brief.description||brief.title||brief.attachments.length||brief.libraryReferenceId||brief.referenceId!=='discovery')setNewBrief(true);else void navigate('home')};
 return <><GridBackdrop/><SpotlightLayer/><a className="skip-link" href="#main-content">Pular para o conteúdo</a><header className="app-header-shell"><Navbar>
   <NavBody>
    <NavbarLogo href="/" onClick={e=>link(e,'home')}><Aperture size={28} strokeWidth={1.6}/><span>Thumbnail Studio</span></NavbarLogo>
    <nav aria-label="Navegação principal" className="flex flex-1 justify-center"><NavItems items={navEntries}/></nav>
    <div className="header-right"><AccountMenu/></div>
   </NavBody>
   <MobileNav>
    <MobileNavHeader>
     <NavbarLogo href="/" onClick={e=>link(e,'home')}><Aperture size={26} strokeWidth={1.6}/><span>Thumbnail Studio</span></NavbarLogo>
     <div className="flex items-center gap-1"><AccountMenu/><MobileNavToggle isOpen={menuOpen} onClick={()=>setMenuOpen(v=>!v)}/></div>
    </MobileNavHeader>
    <MobileNavMenu isOpen={menuOpen} onClose={()=>setMenuOpen(false)}>
     <nav aria-label="Navegação principal" className="flex flex-col gap-1">{navEntries.map(n=><a key={n.link} href={n.link} aria-current={n.active?'page':undefined} className={'flex min-h-12 items-center gap-3 rounded-xl px-3 text-base '+(n.active?'bg-white/12 text-white':'text-neutral-300')} onClick={e=>{n.onClick?.(e);setMenuOpen(false)}}><span aria-hidden="true">{n.icon}</span>{n.name}</a>)}</nav>
    </MobileNavMenu>
   </MobileNav>
  </Navbar></header>
 <div id="main-content" tabIndex={-1}>{page==='home'&&briefStatus&&<p className="draft-save-status" role="status">{briefStatus}</p>}{error&&<p role="alert" className="error app-error">{error}</p>}{briefError&&<div role="alert" className="error app-error">{briefError} <button className="outline-button" onClick={()=>{if(briefReady)void persistBrief().catch(()=>{});else void loadBrief().then(value=>{savedBrief.current=value;setBrief(value);setBriefReady(true);setBriefError('')}).catch(()=>{})}}>Tentar salvar / recuperar rascunho</button></div>}
 {page==='dashboard'?<Suspense fallback={<p role="status" className="loading-screen">Abrindo painel…</p>}><Dashboard onNavigate={next=>void navigate(next)}/></Suspense>:page==='settings'?<Suspense fallback={<p role="status" className="loading-screen">Abrindo configurações…</p>}><Settings/></Suspense>:page==='references'?<Suspense fallback={<p role="status" className="loading-screen">Abrindo acervo…</p>}><ReferenceLibrary onChoose={referenceId=>{changeBrief(b=>({...b,libraryReferenceId:referenceId}));void navigate('home')}}/></Suspense>:page==='home'?(briefReady?<Home draft={brief} onDraft={changeBrief} onNew={requestNew} onNavigate={(next,nextId)=>void navigate(next,nextId)} onCreate={p=>void create(p)}/>:<p role="status" className="loading-screen">Recuperando seu rascunho…</p>):page==='editor'?(loading?<p role="status" className="loading-screen">Abrindo projeto…</p>:project?<Suspense fallback={<p role="status" className="loading-screen">Preparando seu estúdio…</p>}><Editor key={project.id} initial={project} saveGuard={saveGuard} onBack={()=>void navigate('home')}/></Suspense>:<main className="empty-state"><h1>Não foi possível abrir este projeto.</h1><a className="outline-button" href={href('projects')} onClick={e=>link(e,'projects')}>Ver projetos</a></main>):<main className="projects-page"><div className="section-heading"><div><span className="eyebrow">SEU ESPAÇO LOCAL</span><h1>Histórias em construção.</h1><p>Projetos salvos neste navegador. Limpar os dados do navegador remove estes arquivos.</p></div><button className="primary-button" onClick={requestNew}><Plus size={18}/>Novo projeto</button></div>{loading?<p role="status">Carregando projetos…</p>:projects.length?<div className="project-grid">{projects.map(p=><article className="spot" key={p.id}><a className="project-open" href={href(p.origin==='pending'?'home':'editor',p.origin==='pending'?'':p.id)} onClick={e=>link(e,p.origin==='pending'?'home':'editor',p.origin==='pending'?'':p.id)}><SceneCanvas scene={p.scene} small/><div><h2>{p.title}</h2><ArrowUpRight size={20}/></div><p>{new Date(p.updatedAt).toLocaleDateString('pt-BR')} · {p.origin==='pending'?'Geração pendente':p.versions.length+(p.versions.length===1?' versão':' versões')}</p></a><button className="icon-button delete-project" aria-label={'Excluir '+p.title} onClick={()=>setRemoveId(p.id)}><Trash2 size={16}/></button></article>)}</div>:<div className="empty-state"><FolderOpen size={42}/><h2>Sua próxima ideia começa aqui.</h2><p>Crie uma thumbnail para experimentar o editor.</p></div>}</main>}</div>
 {newBrief&&<Modal title="Começar outro rascunho?" onClose={()=>setNewBrief(false)}><p>O briefing atual e seus anexos serão retirados deste rascunho. Seus projetos salvos e pedidos de IA continuam preservados.</p><div className="modal-actions"><button className="outline-button" onClick={()=>setNewBrief(false)}>Continuar rascunho</button><button className="primary-button" onClick={()=>void startNew()}>Iniciar novo rascunho</button></div></Modal>}
 {removeId&&<Modal title="Excluir projeto local?" onClose={()=>{if(!removing)setRemoveId(null)}}><p>O projeto, seus materiais neste navegador e o resultado no servidor local serão removidos. O registro de consumo será mantido. Essa ação não pode ser desfeita.</p><div className="modal-actions"><button className="outline-button" disabled={removing} onClick={()=>setRemoveId(null)}>Cancelar</button><button className="primary-button" disabled={removing} onClick={async()=>{setRemoving(true);try{const removingProject=projects.find(p=>p.id===removeId);if(removingProject)await removeRemoteResult(removingProject);await deleteProject(removeId);setRemoveId(null);setProjects(await listProjects())}catch{setError('Não foi possível excluir o projeto.')}finally{setRemoving(false)}}}>{removing?'Excluindo…':'Excluir projeto'}</button></div>{error&&<p role="alert" className="error">{error}</p>}</Modal>}
 </>;
}


