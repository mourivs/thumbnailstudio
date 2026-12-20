import {matches} from '../lib/userPrefs';
import {BorderBeam} from './ui/border-beam';
import './FontLibrary.css';
import '../font-library.css';
import {FontLibrary} from './FontLibrary';
import {useEffect,useRef,useState} from 'react';
import {Box,Sun,Contrast,Sparkles,UserRound,ArrowLeft,ArrowRight,Check,Download,Undo2,Redo2,Plus,Type,ImagePlus,Lock,ChevronDown,Send,Heart,Search,Trash2,GitCompareArrows,MonitorPlay,Save,MessageSquare,History,Layers,Crop,Copy,Grid3x3,Shapes,ChevronUp,SlidersHorizontal,RotateCw} from 'lucide-react';
import {applyPreset,clone,sameComposition,createText,createShape,shapeKinds,fonts,presets,references,type Composition,type Project,type TextLayer,type ShapeLayer,type ShapeKind,type Family} from '../lib/model';
import {find,layerOf,scaleUniform,type Patch} from '../lib/transform';
import {readImage,readPreference,writePreference} from '../lib/storage';
import {textBounds} from '../lib/renderer';
import {fontCatalog,fontCategories} from '../lib/fonts';
import {ExportDialog} from './ExportDialog';
import {SceneCanvas} from './SceneCanvas';
import {AreaMask,type AreaInfo} from './AreaMask';
import {Modal} from './ui/Modal';
import {GenerationDialog} from './GenerationDialog';
import {useProjectPersistence,type SaveGuard} from '../lib/useProjectPersistence';
import {tabKeys} from './ui/Tabs';
import {YouTubePreview} from './YouTubePreview';
import {motion} from 'motion/react';
import {pendingGeneration} from '../lib/generation';
import {Slider,ControlGroup} from './ui/Slider';
import {LightPanel} from './LightPanel';
import './style-presets.css';

export default function Editor({initial,onBack,saveGuard}:{initial:Project;onBack:()=>void;saveGuard:SaveGuard}){
 const [project,setProject]=useState(initial),[selected,setSelected]=useState<string|null>(initial.scene.texts[0]?.id??null);
 const [past,setPast]=useState<Composition[]>([]),[future,setFuture]=useState<Composition[]>([]);
 const projectRef=useRef(project),logoRequest=useRef(0);projectRef.current=project;
 useEffect(()=>()=>{logoRequest.current++},[]);
 const {saveStatus,retrySave}=useProjectPersistence(project,saveGuard);
 const [notice,setNotice]=useState(''),[error,setError]=useState('');
 const [fontSection,setFontSection]=useState<(typeof fontCategories)[number]>('Impacto');
 const [inspectorTab,setInspectorTab]=useState<'styles'|'controls'>('styles');
 const currentVersion=[...project.versions].reverse().find(v=>sameComposition(v.scene,project.scene));
 const [mobileTab,setMobileTab]=useState<'text'|'chat'|'versions'>('text');
 const [family,setFamily]=useState('Todos'),[query,setQuery]=useState(''),[favorites,setFavorites]=useState(()=>readPreference('ts-style-favorites')),[onlyFavorites,setOnlyFavorites]=useState(false);
 const [chat,setChat]=useState(''),[modal,setModal]=useState<'download'|'compare'|'preview'|'fonts'|null>(null);
 const [compareId,setCompareId]=useState(initial.versions[0]?.id??'');
 const [editRequest,setEditRequest]=useState<string|null>(()=>initial.pendingEdit?.instruction??null);
 const [livePreview,setLivePreview]=useState(false),[shapeMenu,setShapeMenu]=useState(false),[showGuides,setShowGuides]=useState(false);
 useEffect(()=>{
  if(!shapeMenu)return;
  const away=(e:PointerEvent)=>{if(!(e.target as HTMLElement).closest('.shape-menu-wrap'))setShapeMenu(false)};
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setShapeMenu(false)};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',esc);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',esc)};
 },[shapeMenu]);
 const [areaMode,setAreaMode]=useState(false),[areaMask,setAreaMask]=useState<string|null>(null),[areaShare,setAreaShare]=useState(0),[areaInfo,setAreaInfo]=useState<AreaInfo>({hasEdit:false,protectedShare:0,removedByProtection:false});
 useEffect(()=>{const canvas=document.querySelector('.canvas-panel .scene');if(!canvas)return;const observer=new IntersectionObserver(entries=>setLivePreview(entries[0].boundingClientRect.bottom<=100),{rootMargin:'-100px 0px 0px 0px'});observer.observe(canvas);return()=>observer.disconnect()},[]);
 const noticeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const layer=project.scene.texts.find(t=>t.id===selected),logoSelected=project.scene.logo?.id===selected;
 const reference=references.find(r=>r.id===project.referenceId);
 useEffect(()=>()=>{if(noticeTimer.current)clearTimeout(noticeTimer.current)},[]);
 function toast(text:string){setNotice(text);if(noticeTimer.current)clearTimeout(noticeTimer.current);noticeTimer.current=setTimeout(()=>setNotice(''),3500)}
 const lastCommit=useRef<{key:string;at:number}|null>(null);
 // Ajustes contínuos (um slider arrastado) viram uma única entrada no histórico de desfazer.
 function commit(next:Composition|((current:Composition)=>Composition),key?:string){
  const current=projectRef.current,scene=typeof next==='function'?next(current.scene):next;
  const now=Date.now(),last=lastCommit.current,merge=Boolean(key)&&last!==null&&last.key===key&&now-last.at<900;
  lastCommit.current=key?{key,at:now}:null;
  if(!merge)setPast(p=>[...p,clone(current.scene)].slice(-50));
  setFuture([]);
  projectRef.current={...current,scene,updatedAt:new Date().toISOString()};
  setProject(p=>({...p,scene,updatedAt:projectRef.current.updatedAt}));
 }
 function undo(){lastCommit.current=null;if(!past.length)return;const scene=past[past.length-1];setPast(p=>p.slice(0,-1));setFuture(f=>[clone(project.scene),...f]);setProject(p=>({...p,scene:clone(scene),updatedAt:new Date().toISOString()}));}
 function redo(){lastCommit.current=null;if(!future.length)return;setPast(p=>[...p,clone(project.scene)]);const scene=future[0];setFuture(f=>f.slice(1));setProject(p=>({...p,scene:clone(scene),updatedAt:new Date().toISOString()}));}
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if((e.target as HTMLElement).closest('input,textarea,select,[contenteditable],dialog'))return;
   const k=e.key.toLowerCase();
   if(matches(e,'redo')){e.preventDefault();redo();return}
   if(matches(e,'undo')){e.preventDefault();undo();return}
   if((e.target as HTMLElement).closest('button,a,[role=tab]'))return;
   const f=find(project.scene,selected);
   if(matches(e,'duplicate')&&f){e.preventDefault();duplicate();return}
   if(k==='escape'&&selected){setSelected(null);return}
   if(!f)return;
   if(matches(e,'deleteLayer')){e.preventDefault();removeSelected();return}
   const step=e.shiftKey?10:2,layer=layerOf(project.scene,f);
   const arrows:Record<string,[number,number]>={arrowleft:[-step,0],arrowright:[step,0],arrowup:[0,-step],arrowdown:[0,step]};
   if(arrows[k]){e.preventDefault();const [dx,dy]=arrows[k];transform(f.id,{x:Math.round((layer as TextLayer).x+dx),y:Math.round((layer as TextLayer).y+dy)});return}
   if(k==='+'||k==='='||k==='-'){e.preventDefault();const factor=k==='-'?1/1.06:1.06;transform(f.id,scaleUniform(f.kind,layer,factor));return}
   if((k==='['||k===']')&&f.kind!=='logo'){e.preventDefault();transform(f.id,{rotation:Math.round((((layer as TextLayer).rotation??0)+(k==='['?-5:5)+540)%360-180)});return}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 function updateLayer(patch:Partial<TextLayer>){
  if(!layer)return;
  let next={...layer,...patch};
  const ctx=document.createElement('canvas').getContext('2d')!;
  let bounds=textBounds(ctx,next);
  if(bounds.height>680){next={...next,size:Math.max(20,Math.floor(next.size*670/bounds.height))};bounds=textBounds(ctx,next);}
  next={...next,x:Math.max(12,Math.min(1280-next.width-12,next.x)),y:Math.max(12,Math.min(708-bounds.height,next.y))};
  commit({...project.scene,texts:project.scene.texts.map(t=>t.id===layer.id?next:t)},layer.id+Object.keys(patch).join());
 }
 function addText(){if(project.scene.texts.length>=8){toast('Use até 8 camadas de texto neste protótipo.');return}const t=createText('NOVO TEXTO');t.y=100;t.size=68;commit({...project.scene,texts:[...project.scene.texts,t]});setSelected(t.id);setMobileTab('text');}
 async function uploadLogo(file?:File){
  if(!file)return;setError('');const request=++logoRequest.current;
  try{const img=await readImage(file);if(request!==logoRequest.current)return;const id=crypto.randomUUID();commit(scene=>({...scene,logo:{id,...img,x:1060,y:36,width:Math.min(160,648*img.ratio)}}));setSelected(id);setMobileTab('text');}catch(e){if(request===logoRequest.current)setError((e as Error).message)}
 }
 function move(id:string,x:number,y:number){
  const l=project.scene.logo;if(!l||l.id!==id)return;
  commit({...project.scene,logo:{...l,x:Math.min(1280-l.width,x),y:Math.min(720-l.width/l.ratio,y)}},id+'move');
 }
 // Resultado dos gestos no canvas (arrastar, alças, rotação, pinça): uma entrada de histórico por gesto.
 function transform(id:string,patch:Patch){
  const s=project.scene;
  if(s.logo?.id===id)commit({...s,logo:{...s.logo,...patch,id}} as Composition,id+'gesture');
  else if(s.shapes?.some(x=>x.id===id))commit({...s,shapes:s.shapes.map(x=>x.id===id?{...x,...patch,id} as ShapeLayer:x)},id+'gesture');
  else commit({...s,texts:s.texts.map(t=>t.id===id?{...t,...patch,id} as TextLayer:t)},id+'gesture');
 }
 const shapes=project.scene.shapes??[];
 const shape=shapes.find(s=>s.id===selected);
 function updateShape(patch:Partial<ShapeLayer>){if(!shape)return;commit({...project.scene,shapes:shapes.map(s=>s.id===shape.id?{...s,...patch}:s)},shape.id+Object.keys(patch).join())}
 function addShape(kind:ShapeKind){
  if(shapes.length>=12){toast('Use até 12 formas neste projeto.');return}
  const s=createShape(kind);commit({...project.scene,shapes:[...shapes,s]});setSelected(s.id);setMobileTab('text');setShapeMenu(false);
 }
 function duplicate(){
  const f=find(project.scene,selected);if(!f||f.kind==='logo')return;
  const copy={...layerOf(project.scene,f),id:crypto.randomUUID(),x:Math.min(1100,(layerOf(project.scene,f) as TextLayer).x+36),y:Math.min(620,(layerOf(project.scene,f) as TextLayer).y+36)};
  if(f.kind==='text'){if(project.scene.texts.length>=8){toast('Use até 8 camadas de texto neste protótipo.');return}commit({...project.scene,texts:[...project.scene.texts,copy as TextLayer]})}
  else{if(shapes.length>=12){toast('Use até 12 formas neste projeto.');return}commit({...project.scene,shapes:[...shapes,copy as ShapeLayer]})}
  setSelected(copy.id);toast('Camada duplicada.');
 }
 function removeSelected(){
  const f=find(project.scene,selected);if(!f)return;
  if(f.kind==='logo')commit({...project.scene,logo:null});
  else if(f.kind==='shape')commit({...project.scene,shapes:shapes.filter(s=>s.id!==f.id)});
  else commit({...project.scene,texts:project.scene.texts.filter(t=>t.id!==f.id)});
  setSelected(null);
 }
 // Ordem de empilhamento dentro do mesmo tipo de camada.
 function reorder(direction:1|-1){
  const f=find(project.scene,selected);if(!f||f.kind==='logo')return;
  const list=f.kind==='text'?project.scene.texts:shapes,i=list.findIndex(l=>l.id===f.id),j=i+direction;
  if(j<0||j>=list.length)return;
  const next=[...list];[next[i],next[j]]=[next[j],next[i]];
  commit(f.kind==='text'?{...project.scene,texts:next as TextLayer[]}:{...project.scene,shapes:next as ShapeLayer[]});
 }
 function adjustImage(patch:Partial<Composition>){commit({...project.scene,...patch},'image'+Object.keys(patch).join())}
 function saveVersion(scene=project.scene,label='Edição manual'){
  if(project.versions.length>=20){toast('Limite de 20 versões neste projeto demonstrativo.');return}
  const version={id:crypto.randomUUID(),label,scene:clone(scene),date:new Date().toISOString()};
  setProject(p=>({...p,versions:[...p.versions,version],updatedAt:version.date}));toast('Versão criada. Aguarde a confirmação de salvamento.');
 }
 function requestCorrection(message=chat){if(message.trim())setEditRequest(message.trim());}
 function simulateChat(message=chat){
  if(!message.trim())return;
  const normalized=message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');let scene=clone(project.scene),reply='';
  if(normalized.includes('contraste')){scene.contrast=Math.min(1.5,scene.contrast+.12);reply='Demonstração: apliquei um ajuste local de contraste. Nenhuma IA foi utilizada.'}
  else if(normalized.includes('quent')){scene.warmth=Math.min(.3,scene.warmth+.08);reply='Demonstração: apliquei um tom quente à imagem. Nenhuma IA foi utilizada.'}
  else if(normalized.includes('3d')){scene.texts=scene.texts.map(t=>applyPreset(t,'solid'));reply='Demonstração: apliquei o estilo 3D aos textos editáveis. Nenhuma IA foi utilizada.'}
  else if(normalized.includes('recorte')){scene.texts=scene.texts.map(t=>applyPreset(t,'paper'));reply='Demonstração: apliquei papel recortado aos textos. A imagem e os rostos não foram alterados.'}
  else reply='O chat está em modo demonstrativo. Experimente “mais contraste”, “tons quentes”, “texto 3D” ou “texto recorte”. Alterações generativas de rosto, roupa ou cenário ainda não estão conectadas.';
  if(JSON.stringify(scene)!==JSON.stringify(project.scene)){commit(scene);saveVersion(scene,'Ajuste demonstrativo');}
  setProject(p=>({...p,messages:[...p.messages,{id:crypto.randomUUID(),role:'user',text:message},{id:crypto.randomUUID(),role:'assistant',text:reply}],updatedAt:new Date().toISOString()}));setChat('');
 }
 const shownPresets=presets.filter(p=>(family==='Todos'||p.family===family||p.dim===family)&&(!onlyFavorites||favorites.includes(p.id))&&(p.name+' '+p.family).toLowerCase().includes(query.toLowerCase()));
 const chatPanel=<aside id="editor-chat" className={'chat-panel panel '+(mobileTab==='chat'?'mobile-visible':'')} aria-label={project.origin==='generated'?'Ajustes por IA':'Ajustes demonstrativos'}>
  <div className="panel-heading"><h2>Ajustar com IA {project.origin!=='generated'&&<span className="tiny-badge">Demo</span>}</h2><p>{project.origin==='generated'?'Descreva a mudança. Revise o custo antes de confirmar.':'Explore os ajustes locais demonstrativos.'}</p></div>
  <div className="chat-messages" aria-live="polite">{project.messages.slice(-8).map(m=><div key={m.id} className={'message '+m.role}><span className="message-avatar">{m.role==='user'?<UserRound size={14}/>:<Sparkles size={14}/>}</span><p>{m.text}</p></div>)}</div>
  <div className="chat-options">{([['Mais contraste',Contrast],['Tons quentes',Sun],['Texto 3D',Box]] as const).map(([t,Icon])=><button className="chip chat-chip" key={t} onClick={()=>project.origin==='generated'?requestCorrection(t):simulateChat(t)}><Icon size={13} aria-hidden="true"/>{t}</button>)}</div>
  <details className="materials-details"><summary>Referência e materiais <ChevronDown size={16}/></summary>{reference?<><img className="reference-mini" src={reference.image} alt={reference.title}/><p>{reference.title}</p></>:<p>Referência original indisponível. A imagem e suas camadas foram preservadas.</p>}{project.attachments.length?<div className="material-list">{project.attachments.map(a=><div key={a.id}>{a.src&&<img src={a.src} alt={a.name}/>}<span>{a.name}</span><button className="icon-button" aria-label={'Remover material '+a.name} onClick={()=>setProject(p=>({...p,attachments:p.attachments.filter(f=>f.id!==a.id),updatedAt:new Date().toISOString()}))}><Trash2 size={12}/></button></div>)}</div>:<small>Nenhum material anexado.</small>}<p className="privacy"><Lock size={12}/>{project.origin==='generated'?'Materiais enviados ao fornecedor na geração; cópia local neste projeto.':'Materiais somente neste navegador.'}</p></details>
  <BorderBeam size="sm" colorVariant="colorful" duration={5} borderRadius={14}><form className="chat-composer" onSubmit={e=>{e.preventDefault();project.origin==='generated'?requestCorrection():simulateChat()}}><label className="sr-only" htmlFor="chat-input">{project.origin==='generated'?'Pedido de correção por IA':'Pedido de ajuste demonstrativo'}</label><textarea id="chat-input" rows={3} value={chat} maxLength={500} onChange={e=>setChat(e.target.value)} placeholder={project.origin==='generated'?'O que você quer ajustar?':'Ajuste rápido: contraste, tons quentes ou texto 3D'}/><button className="send-button" aria-label={project.origin==='generated'?'Revisar correção por IA':'Aplicar ajuste demonstrativo'} disabled={!chat.trim()}><Send size={16}/></button></form></BorderBeam>{project.origin==='generated'&&areaMask&&<p className="area-chip" role="status"><Crop size={13}/>{areaInfo.hasEdit?'Correção em área: '+Math.max(1,Math.round(areaShare*100))+'% da imagem.':'Correção na imagem inteira, exceto o rosto protegido ('+Math.max(1,Math.round(areaShare*100))+'% editável).'}{areaInfo.protectedShare>0&&areaInfo.hasEdit&&' Rosto protegido incluído.'} <button className="text-button" onClick={()=>setAreaMode(true)}>Ajustar</button></p>}<small className="subtle">{project.origin==='generated'?'Correções geram uma nova versão. Texto e logo manuais continuam sem créditos.':'Somente ajustes locais simulados. Sem créditos.'}</small>
 </aside>;
 const versions=<section id="editor-versions" className={'versions-panel panel '+(mobileTab==='versions'?'mobile-visible':'')} aria-label="Histórico de versões"><div className="panel-heading-row"><h2>Versões</h2><button className="text-button" onClick={()=>saveVersion()}><Plus size={15}/>Salvar versão</button></div><p className="version-current" role="status">{currentVersion?'Versão '+(project.versions.indexOf(currentVersion)+1)+' · Atual':'Edição com alterações após a versão salva'}</p><div className="version-row">{project.versions.map((v,i)=><button key={v.id} className={'version-item '+(v.id===currentVersion?.id?'current':'')} onClick={()=>{setCompareId(v.id);setModal('compare')}} aria-label={'Comparar versão '+(i+1)}><SceneCanvas scene={v.scene} small/><span>Versão {i+1}{v.id===currentVersion?.id?' · Atual':''}</span><small>{v.label}</small></button>)}</div><button className="text-button small-preview-link" onClick={()=>setModal('preview')}>Ver leitura em tamanho pequeno <ArrowRight size={14}/></button></section>;

 return <main className="editor-page">
  {editRequest!==null&&<GenerationDialog onPrepared={p=>setProject(p)} editProject={project} correction={editRequest} description={project.description} title={project.title} reference={reference??{id:project.referenceId,title:"Referência original indisponível",description:"",niche:[],image:project.scene.background,phrase:""}} attachments={project.attachments} editMask={areaMask} onClose={()=>setEditRequest(null)} onCreate={p=>{setAreaMask(null);setAreaShare(0);setAreaMode(false);setProject(p.protect===undefined&&project.protect?{...p,protect:project.protect}:p);setPast([]);setFuture([]);setEditRequest(null);setChat('');toast(p.versions.length>project.versions.length?'Correção salva. Compare com a versão anterior.':'Imagem anterior mantida.')}}/>}
  {pendingGeneration()===project.id&&editRequest===null&&<button className="outline-button" onClick={()=>setEditRequest(project.pendingEdit?.instruction??'')}>Retomar correção em andamento</button>}

  <div inert={Boolean(project.pendingEdit)}>
  <div className="project-toolbar"><div><button className="text-button breadcrumb" onClick={onBack}><ArrowLeft size={14}/>Estúdio <span>/ {project.origin==='generated'?'Imagem gerada por IA':'Projeto demonstrativo'}</span></button><h1>{project.title}</h1></div><div className="project-actions"><span className={'save-status '+(saveStatus.startsWith('Não')?'error':'')} role="status"><Check size={14}/>{saveStatus}</span><button className="outline-button compare-button" aria-label="Comparar" onClick={()=>setModal('compare')}><GitCompareArrows size={17}/><span>Comparar</span></button><button className="outline-button compare-button" aria-label="Prévia no YouTube" onClick={()=>setModal('preview')}><MonitorPlay size={17}/><span>YouTube</span></button><button className="primary-button" onClick={()=>setModal('download')}><Download size={17}/>Baixar</button></div></div>
  <div className="save-recovery" hidden={!saveStatus.startsWith('Não')} role="alert"><p>Alterações ainda não salvas. Libere espaço no navegador e tente novamente, ou exporte sua imagem antes de sair.</p><button className="outline-button" onClick={()=>void retrySave().catch(()=>{})}>Tentar salvar novamente</button><button className="outline-button" onClick={()=>setModal('download')}>Exportar imagem</button></div><div className="editor-demo-note"><span className="status-dot"/>{project.origin==='generated'?(project.generationText?.mode==='with-text'?'Texto da IA incorporado à imagem. Você pode acrescentar novas camadas editáveis.':'Imagem gerada por IA. Adicione textos editáveis se quiser. Revise os detalhes antes de usar.'):'Imagem demonstrativa. Textos, logo e exportação funcionam de verdade.'}</div>
  <div className={'mobile-live-preview '+(livePreview?'is-visible':'')} aria-label="Prévia durante os ajustes"><SceneCanvas scene={project.scene} small/><span>Prévia da edição atual</span></div><div className="editor-layout">{chatPanel}<div className="editor-center"><section className="canvas-panel panel"><div className="canvas-toolbar"><span>Thumbnail <b>· 16:9</b></span><div><button className="icon-button" aria-label="Desfazer edição" title="Desfazer (Ctrl Z)" disabled={!past.length} onClick={undo}><Undo2 size={17}/></button><button className="icon-button" aria-label="Refazer edição" title="Refazer" disabled={!future.length} onClick={redo}><Redo2 size={17}/></button><button className={'icon-button '+(showGuides?'toggled':'')} aria-label="Guias de composição" aria-pressed={showGuides} title="Guias: terços, margem segura e área do indicador de duração do YouTube" onClick={()=>setShowGuides(v=>!v)}><Grid3x3 size={17}/></button></div></div><AreaMask active={areaMode} value={areaMask} protect={project.protect??null} image={project.scene.background} onProtect={p=>setProject(pr=>({...pr,protect:p??undefined,updatedAt:new Date().toISOString()}))} onChange={(m,s,info)=>{setAreaMask(m);setAreaShare(s);setAreaInfo(info)}}><SceneCanvas scene={project.scene} selected={selected} onSelect={setSelected} onTransform={transform} onActivate={()=>document.getElementById('layer-text')?.focus()} guides={showGuides}/></AreaMask><div className="canvas-caption"><span>{layer?'Texto selecionado':shape?'Forma selecionada':logoSelected?'Logo selecionado':'Selecione uma camada na imagem'}</span><span>Arraste, gire pelas alças ou use a pinça. Edição manual sem créditos de IA.</span></div><div className="canvas-tools"><button className="outline-button" onClick={addText}><Plus size={16}/>Texto</button><div className="shape-menu-wrap"><button className="outline-button" aria-haspopup="menu" aria-expanded={shapeMenu} onClick={()=>setShapeMenu(v=>!v)}><Shapes size={16}/>Formas</button>{shapeMenu&&<div className="shape-menu" role="menu">{shapeKinds.map(k=><button role="menuitem" key={k.id} onClick={()=>addShape(k.id)}><span className={'shape-glyph shape-'+k.id} style={{color:k.color}}/>{k.name}</button>)}</div>}</div><label className="outline-button upload-inline"><ImagePlus size={16}/>Logo<input aria-label="Adicionar logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void uploadLogo(e.target.files?.[0]);e.target.value=''}}/></label>{project.origin==='generated'&&<button className={'outline-button '+(areaMode?'active':'')} aria-pressed={areaMode} onClick={()=>setAreaMode(v=>!v)}><Crop size={16}/>{areaMode?'Concluir seleção de área':'Selecionar área para IA'}</button>}<button className="text-button" onClick={()=>saveVersion()}><Save size={15}/>Salvar versão</button></div></section>
   <nav className="mobile-editor-tabs" aria-label="Painéis do editor">{([{id:'text',label:'Texto',icon:Type},{id:'chat',label:'Ajustar',icon:MessageSquare},{id:'versions',label:'Versões',icon:History}] as const).map(({id,label,icon:Icon})=><button key={id} className={mobileTab===id?'active':''} aria-pressed={mobileTab===id} aria-controls={'editor-'+id} onClick={()=>setMobileTab(id)}><Icon size={17}/>{label}</button>)}</nav>
   {versions}
  </div><aside id="editor-text" className={'inspector panel '+(mobileTab==='text'?'mobile-visible':'')} aria-label="Estilos e controles de texto">
   <div className="panel-heading-row"><h2>{layer?'Estilos de texto':shape?'Forma':logoSelected?'Logo':'Imagem e camadas'}</h2><button className="icon-button" aria-label="Mostrar estilos favoritos" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(!onlyFavorites)}><Heart size={19} fill={onlyFavorites?'currentColor':'none'}/></button></div>
   <label className="layer-selector"><Layers size={15}/><select aria-label="Selecionar camada" value={selected??''} onChange={e=>setSelected(e.target.value)}><option value="">Escolha uma camada</option>{project.scene.texts.map((t,i)=><option value={t.id} key={t.id}>Texto {i+1}: {t.text.slice(0,22)}</option>)}{shapes.map((sh,i)=><option value={sh.id} key={sh.id}>Forma {i+1}: {shapeKinds.find(k=>k.id===sh.kind)?.name}</option>)}{project.scene.logo&&<option value={project.scene.logo.id}>Logo</option>}</select></label>
   {layer?<><label className="sr-only" htmlFor="layer-text">Texto da thumbnail</label><textarea id="layer-text" value={layer.text} rows={2} maxLength={180} onChange={e=>updateLayer({text:e.target.value})}/>
    <div className="inspector-tabs" role="tablist" aria-label="Ferramentas de texto" onKeyDown={tabKeys}>{([{id:'styles',label:'Estilos'},{id:'controls',label:'Ajustes'}] as const).map(t=><button role="tab" id={'tab-'+t.id} aria-controls={'panel-'+t.id} aria-selected={inspectorTab===t.id} tabIndex={inspectorTab===t.id?0:-1} key={t.id} onClick={()=>setInspectorTab(t.id)}>{t.label}{inspectorTab===t.id&&<motion.span layoutId="inspector-tab" className="tab-underline" aria-hidden="true" transition={{type:'spring',bounce:.1,duration:.35}}/>}</button>)}</div>
    <div role="tabpanel" id="panel-styles" aria-labelledby="tab-styles" hidden={inspectorTab!=='styles'}>
    <label className="style-search"><Search size={14}/><input aria-label="Buscar estilos" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar estilo"/></label>
    <div className="style-filters" aria-label="Família de estilos">{(['Todos','2D','3D','Impacto','Recorte','Gaming','Editorial','Vlog'] as ('Todos'|'2D'|Family)[]).map(f=><button className={'chip '+(family===f?'active':'')} key={f} aria-pressed={family===f} onClick={()=>setFamily(f)}>{f}</button>)}</div>
    <div className="preset-grid">{shownPresets.map(p=><div className={'preset-tile '+(layer.preset===p.id?'selected':'')} key={p.id}><button className="preset-select" aria-label={'Aplicar estilo '+p.name} aria-pressed={layer.preset===p.id} onClick={()=>updateLayer(applyPreset(layer,p.id))}><span className={'preset-word keep-colors preset-'+p.id} style={{fontFamily:`"${p.font}"`,fontWeight:fontCatalog.find(f=>f.name===p.font)?.weight}}>{p.sample}</span><small>{p.name}</small>{layer.preset===p.id&&<Check className="preset-check" size={14}/>}</button><button className="preset-heart" aria-label={'Favoritar estilo '+p.name} aria-pressed={favorites.includes(p.id)} onClick={()=>{const next=favorites.includes(p.id)?favorites.filter(v=>v!==p.id):[...favorites,p.id];setFavorites(next);writePreference('ts-style-favorites',next)}}><Heart size={11} fill={favorites.includes(p.id)?'currentColor':'none'}/></button></div>)}</div>{!shownPresets.length&&<p className="subtle">Nenhum estilo neste filtro.</p>}
    <h3 className="font-inline-title">Fontes <span>{fontCatalog.length} famílias</span></h3>
    <div className="style-filters font-inline-cats" aria-label="Seções de fontes">{fontCategories.map(c=><button key={c} className={'chip '+(fontSection===c?'active':'')} aria-pressed={fontSection===c} onClick={()=>setFontSection(c)}>{c}</button>)}</div>
    <div className="font-inline-grid" role="list" aria-label="Fontes da seção com prévia">{fontCatalog.filter(f=>f.category===fontSection).map(f=><button role="listitem" key={f.id} className={'font-inline-tile '+(layer.font===f.name?'selected':'')} aria-pressed={layer.font===f.name} aria-label={'Aplicar fonte '+f.name} onClick={()=>updateLayer({font:f.name})}><span className="font-inline-sample" style={{fontFamily:`"${f.name}"`,fontWeight:f.weight}}>{layer.text.trim().slice(0,18)||'Aa Texto'}</span><small>{f.name}</small>{layer.font===f.name&&<Check className="preset-check" size={14}/>}</button>)}</div>
    </div><button className="outline-button font-library-open" onClick={()=>setModal('fonts')}><Type size={16}/>Banco de fontes <span>{fontCatalog.length} famílias</span></button><div role="tabpanel" aria-labelledby="tab-controls" hidden={inspectorTab!=='controls'} className="text-controls" id="panel-controls"><label className="ts-select">Fonte<select aria-label="Fonte do texto" value={layer.font} onChange={e=>updateLayer({font:e.target.value})}>{fonts.map(f=><option key={f} style={{fontFamily:f}}>{f}</option>)}</select></label>
     <ControlGroup title="Texto">
      <Slider label="Tamanho" ariaLabel="Tamanho do texto" min={18} max={280} value={layer.size} onChange={v=>updateLayer({size:v})}/>
      <div className="ts-colors"><span className="ts-slider-label">Cores</span><label className="ts-swatch"><input aria-label="Cor do texto" type="color" value={layer.color} onChange={e=>updateLayer({color:e.target.value})}/><span>Texto</span></label><label className="ts-swatch"><input aria-label="Cor do efeito" title="Cor do efeito" type="color" value={layer.accent} onChange={e=>updateLayer({accent:e.target.value})}/><span>Efeito</span></label></div>
     </ControlGroup>
     <ControlGroup title="Efeitos">
      {(layer.depth>0||presets.find(p=>p.id===layer.preset)?.depth)&&<Slider label="Profundidade" ariaLabel="Profundidade 3D" min={0} max={22} value={layer.depth} onChange={v=>updateLayer({depth:v})}/>}
      <Slider label="Contorno" min={0} max={12} value={layer.outline} onChange={v=>updateLayer({outline:v})}/>
      <Slider label="Sombra" min={0} max={20} value={layer.shadow} onChange={v=>updateLayer({shadow:v})}/>
      <Slider label="Brilho" ariaLabel="Brilho do texto" min={0} max={30} value={layer.glow??0} onChange={v=>updateLayer({glow:v})}/>
     </ControlGroup>
     <ControlGroup title="3D de verdade">
      <div className="ts-3d-presets" role="group" aria-label="Ângulos 3D prontos">{([['Reto',0,0,0],['Chão',56,0,36],['Parede esq.',0,-50,36],['Parede dir.',0,50,36],['Herói',-26,-32,44]] as const).map(([name,x,y,e])=><button type="button" key={name} className={'chip '+((layer.tiltX??0)===x&&(layer.tiltY??0)===y&&(layer.extrude??0)===e?'active':'')} aria-pressed={(layer.tiltX??0)===x&&(layer.tiltY??0)===y&&(layer.extrude??0)===e} onClick={()=>updateLayer({tiltX:x,tiltY:y,extrude:e})}>{name}</button>)}</div>
      <Slider label="Inclinar para trás" ariaLabel="Inclinação 3D vertical" min={-75} max={75} value={layer.tiltX??0} format={v=>v+'°'} onChange={v=>updateLayer({tiltX:v})}/>
      <Slider label="Girar de lado" ariaLabel="Inclinação 3D horizontal" min={-75} max={75} value={layer.tiltY??0} format={v=>v+'°'} onChange={v=>updateLayer({tiltY:v})}/>
      <Slider label="Profundidade 3D" ariaLabel="Extrusão 3D" min={0} max={60} value={layer.extrude??0} format={v=>v+' px'} onChange={v=>updateLayer({extrude:v})}/>
      <div className="ts-3d-flip"><button type="button" className="chip" aria-pressed={Boolean(layer.flipX)} onClick={()=>updateLayer({flipX:!layer.flipX})}>Espelhar ↔</button><button type="button" className="chip" aria-pressed={Boolean(layer.flipY)} onClick={()=>updateLayer({flipY:!layer.flipY})}>Virar ↕</button></div>
     </ControlGroup>
     <ControlGroup title="Transformar">
      <Slider label="Rotação" ariaLabel="Rotação do texto" min={-180} max={180} value={layer.rotation??0} format={v=>v+'°'} onChange={v=>updateLayer({rotation:v})}/>
      <Slider label="Opacidade" ariaLabel="Opacidade do texto" min={10} max={100} value={Math.round((layer.opacity??1)*100)} format={v=>v+'%'} onChange={v=>updateLayer({opacity:v/100})}/>
     </ControlGroup>
     <details><summary>Posição, largura e alinhamento <ChevronDown size={14}/></summary><Slider label="Horizontal" ariaLabel="Posição horizontal do texto" min={12} max={Math.max(12,1268-layer.width)} value={layer.x} onChange={v=>updateLayer({x:v})}/><Slider label="Vertical" ariaLabel="Posição vertical do texto" min={12} max={640} value={layer.y} onChange={v=>updateLayer({y:v})}/><Slider label="Largura" ariaLabel="Largura do texto" min={250} max={1180} value={layer.width} onChange={v=>updateLayer({width:v})}/><Slider label="Espaçamento" ariaLabel="Espaçamento entre letras" min={0} max={8} value={layer.spacing} onChange={v=>updateLayer({spacing:v})}/><label>Alinhar<select aria-label="Alinhamento do texto" value={layer.align} onChange={e=>updateLayer({align:e.target.value as TextLayer['align']})}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label></details>
    </div><div className="layer-actions"><button className="text-button" onClick={duplicate}><Copy size={14}/>Duplicar</button><button className="text-button" aria-label="Trazer para frente" onClick={()=>reorder(1)}><ChevronUp size={14}/>Frente</button><button className="text-button" aria-label="Enviar para trás" onClick={()=>reorder(-1)}><ChevronDown size={14}/>Trás</button><button className="text-button delete-layer" onClick={removeSelected}><Trash2 size={14}/>Excluir texto</button></div></>:
   shape?<div className="text-controls"><h3>{shapeKinds.find(k=>k.id===shape.kind)?.name}</h3>
    <label>Cor<input aria-label="Cor da forma" type="color" value={shape.color} onChange={e=>updateShape({color:e.target.value})}/></label>
    <Slider label="Espessura" ariaLabel="Espessura da forma" min={3} max={32} value={shape.stroke} onChange={v=>updateShape({stroke:v})}/>
    {shape.kind!=='underline'&&<label>Preenchida<input aria-label="Preencher forma" type="checkbox" checked={shape.filled} onChange={e=>updateShape({filled:e.target.checked})}/></label>}
    <Slider label="Rotação" ariaLabel="Rotação da forma" min={-180} max={180} value={shape.rotation} format={v=>v+'°'} onChange={v=>updateShape({rotation:v})}/>
    <Slider label="Opacidade" ariaLabel="Opacidade da forma" min={10} max={100} value={Math.round(shape.opacity*100)} format={v=>v+'%'} onChange={v=>updateShape({opacity:v/100})}/>
    <div className="layer-actions"><button className="text-button" onClick={duplicate}><Copy size={14}/>Duplicar</button><button className="text-button" aria-label="Trazer para frente" onClick={()=>reorder(1)}><ChevronUp size={14}/>Frente</button><button className="text-button" aria-label="Enviar para trás" onClick={()=>reorder(-1)}><ChevronDown size={14}/>Trás</button><button className="text-button delete-layer" onClick={removeSelected}><Trash2 size={14}/>Excluir forma</button></div></div>:
   logoSelected&&project.scene.logo?<div className="text-controls"><h3>Seu logo</h3><Slider label="Largura" ariaLabel="Largura do logo" min={Math.min(40,648*project.scene.logo.ratio)} max={Math.min(400,648*project.scene.logo.ratio)} value={project.scene.logo.width} onChange={v=>{const l=project.scene.logo!;const width=v;commit({...project.scene,logo:{...l,width,x:Math.min(l.x,1280-width),y:Math.min(l.y,720-width/l.ratio)}})}}/><Slider label="Horizontal" ariaLabel="Posição horizontal do logo" min={0} max={1280-project.scene.logo.width} value={project.scene.logo.x} onChange={v=>move(project.scene.logo!.id,v,project.scene.logo!.y)}/><Slider label="Vertical" ariaLabel="Posição vertical do logo" min={0} max={Math.max(0,720-project.scene.logo.width/project.scene.logo.ratio)} value={project.scene.logo.y} onChange={v=>move(project.scene.logo!.id,project.scene.logo!.x,v)}/><button className="text-button delete-layer" onClick={removeSelected}><Trash2 size={14}/>Remover logo</button></div>:<div className="inspector-empty"><div className="image-adjust"><h3><SlidersHorizontal size={16}/>Imagem</h3>
     <Slider label="Contraste" ariaLabel="Contraste da imagem" min={70} max={150} value={Math.round(project.scene.contrast*100)} format={v=>v+'%'} onChange={v=>adjustImage({contrast:v/100})}/>
     <Slider label="Saturação" ariaLabel="Saturação da imagem" min={0} max={200} value={Math.round((project.scene.saturation??1)*100)} format={v=>v+'%'} onChange={v=>adjustImage({saturation:v/100})}/>
     <Slider label="Luminosidade" ariaLabel="Luminosidade da imagem" min={60} max={140} value={Math.round((project.scene.brightness??1)*100)} format={v=>v+'%'} onChange={v=>adjustImage({brightness:v/100})}/>
     <Slider label="Calor" ariaLabel="Calor da imagem" min={0} max={30} value={Math.round(project.scene.warmth*100)} format={v=>v+'%'} onChange={v=>adjustImage({warmth:v/100})}/>
     <Slider label="Vinheta" ariaLabel="Vinheta da imagem" min={0} max={80} value={Math.round((project.scene.vignette??0)*100)} format={v=>v+'%'} onChange={v=>adjustImage({vignette:v/100})}/>
     <button className="text-button" onClick={()=>commit({...project.scene,contrast:1,saturation:1,brightness:1,warmth:0,vignette:0})}><RotateCw size={14}/>Redefinir imagem</button></div>
     <LightPanel scene={project.scene} onChange={adjustImage}/>
     <p>Selecione uma camada na imagem ou adicione uma nova.</p><div className="layer-actions"><button className="outline-button" onClick={addText}><Plus size={16}/>Adicionar texto</button><button className="outline-button" onClick={()=>addShape('arrow')}><Shapes size={16}/>Seta</button></div></div>}
   <small className="inspector-note">Arraste, escale pelos cantos, gire pela alça. Setas movem, + e − escalam, [ ] giram, Del exclui, Ctrl+D duplica.</small>
  </aside></div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<div className="toast" role="status"><Check size={16}/>{notice}</div>}
  {modal==='fonts'&&layer&&<FontLibrary layer={layer} onClose={()=>setModal(null)} onChoose={font=>{updateLayer({font});setModal(null)}}/>}
  {modal==='download'&&<ExportDialog scene={project.scene} title={project.title} defaultWidth={project.exportWidth} onClose={()=>setModal(null)} onExport={toast}/>}
  {modal==='compare'&&<Modal title="Compare antes de escolher." onClose={()=>setModal(null)} wide>{!project.versions.length?<p>Nenhuma versão salva. Salve uma versão para comparar.</p>:<><div className="comparison"><div><label>Versão salva<select aria-label="Versão para comparar" value={compareId} onChange={e=>setCompareId(e.target.value)}>{project.versions.map((v,i)=><option key={v.id} value={v.id}>Versão {i+1} · {v.label}</option>)}</select></label><SceneCanvas scene={project.versions.find(v=>v.id===compareId)?.scene??project.versions[0]?.scene??project.scene} small/></div><div><p>Edição atual</p><SceneCanvas scene={project.scene} small/></div></div><p className="subtle">Mesmo enquadramento. Restaurar troca a edição atual; você pode desfazer para recuperá-la.</p><div className="modal-actions"><button className="outline-button" onClick={()=>setModal(null)}>Manter edição atual</button><button className="primary-button" onClick={()=>{const v=project.versions.find(v=>v.id===compareId);if(v){commit(clone(v.scene));setSelected(v.scene.texts[0]?.id??null);toast('Versão restaurada. Use Desfazer para recuperar a edição anterior.');setModal(null)}}}>Restaurar versão {project.versions.findIndex(v=>v.id===compareId)+1}</button></div></>}</Modal>}
  {modal==='preview'&&<YouTubePreview scene={project.scene} title={project.title} onClose={()=>setModal(null)}/>}
 </div></main>;
}

