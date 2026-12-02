import {useState,type CSSProperties,type DragEvent,type MouseEvent} from 'react';
import {ArrowUpRight,Flame,Folder as FolderIcon,FolderOpen,FolderPlus,Gamepad2,Heart,Film,Camera,Music,Plus,Rocket,Smile,Star,Trash2,Trophy,Zap,Pencil,ImagePlus,type LucideIcon} from 'lucide-react';
import type {Project} from '../lib/model';
import {SceneCanvas} from './SceneCanvas';
import {Modal} from './ui/Modal';
import {folderColors,folderIcons,iconFromFile,useProjectFolders,MAX_PROJECT_FOLDERS,type ProjectFolder} from '../lib/projectFolders';
import {radioKeys} from './ui/Tabs';
import './ProjectsView.css';

const iconMap:Record<string,LucideIcon>={folder:FolderIcon,star:Star,heart:Heart,flame:Flame,zap:Zap,gamepad:Gamepad2,camera:Camera,music:Music,film:Film,trophy:Trophy,smile:Smile,rocket:Rocket};
const label:Record<string,string>={folder:'Pasta',star:'Estrela',heart:'Coração',flame:'Fogo',zap:'Raio',gamepad:'Jogo',camera:'Câmera',music:'Música',film:'Filme',trophy:'Troféu',smile:'Sorriso',rocket:'Foguete'};
const colorLabels=['Coral','Laranja','Amarelo','Verde','Turquesa','Azul','Violeta','Rosa','Cinza'];

export function FolderBadge({folder,size=18}:{folder:Pick<ProjectFolder,'color'|'icon'|'image'>;size?:number}){
 const Icon=iconMap[folder.icon]??FolderIcon;
 return <span className="folder-badge" style={{'--folder':folder.color,width:size+10,height:size+10} as CSSProperties} aria-hidden="true">
  {folder.image?<img src={folder.image} alt=""/>:<Icon size={size} strokeWidth={1.6}/>}
 </span>;
}

function FolderDialog({initial,onSave,onClose}:{initial?:ProjectFolder;onSave:(f:Omit<ProjectFolder,'id'>)=>void;onClose:()=>void}){
 const [name,setName]=useState(initial?.name??''),[color,setColor]=useState(initial?.color??folderColors[0]),[icon,setIcon]=useState(initial?.icon??'folder'),[image,setImage]=useState<string|undefined>(initial?.image),[error,setError]=useState('');
 return <Modal title={initial?'Editar pasta':'Nova pasta'} onClose={onClose}>
  <form className="folder-form" onSubmit={e=>{e.preventDefault();if(name.trim())try{onSave({name:name.trim(),color,icon,image})}catch(x){setError((x as Error).message)}}}>
   <label className="title-field">Nome<input value={name} onChange={e=>setName(e.target.value)} maxLength={40} autoFocus required placeholder="Ex.: Canal de games"/></label>
   <fieldset className="feed-group"><legend>Cor</legend>
    <div className="folder-colors" role="radiogroup" aria-label="Cor da pasta" onKeyDown={radioKeys}>{folderColors.map((c,i)=><button key={c} type="button" role="radio" aria-checked={color===c} tabIndex={color===c?0:-1} aria-label={colorLabels[i]} className={color===c?'active':''} style={{background:c}} onClick={()=>setColor(c)}/>)}</div>
   </fieldset>
   <fieldset className="feed-group"><legend>Ícone ou imagem</legend>
    <div className="folder-icons" role="radiogroup" aria-label="Ícone da pasta" onKeyDown={radioKeys}>{folderIcons.map(i=>{const I=iconMap[i];return <button key={i} type="button" role="radio" aria-checked={!image&&icon===i} tabIndex={icon===i?0:-1} aria-label={label[i]} className={!image&&icon===i?'active':''} onClick={()=>{setIcon(i);setImage(undefined)}}><I size={18} strokeWidth={1.6}/></button>})}</div>
     <label className={'folder-upload'+(image?' active':'')} title="Usar uma imagem sua"><ImagePlus size={18} strokeWidth={1.6}/><span className="sr-only">Usar uma imagem</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void iconFromFile(f).then(d=>{setImage(d);setError('')}).catch(x=>setError((x as Error).message))}}/></label>
   </fieldset>
   {error&&<p role="alert" className="error">{error}</p>}
   <div className="folder-preview"><FolderBadge folder={{color,icon,image}} size={22}/><strong>{name.trim()||'Sem nome'}</strong></div>
   <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancelar</button><button type="submit" className="primary-button" disabled={!name.trim()}>{initial?'Salvar':'Criar pasta'}</button></div>
  </form>
 </Modal>;
}

export function ProjectsView({projects,loading,hrefFor,onOpen,onRemove,onNew}:{projects:Project[];loading:boolean;hrefFor:(p:Project)=>string;onOpen:(e:MouseEvent<HTMLAnchorElement>,p:Project)=>void;onRemove:(id:string)=>void;onNew:()=>void}){
 const fs=useProjectFolders();
 const [current,setCurrent]=useState<string>('all'),[dialog,setDialog]=useState<'new'|ProjectFolder|null>(null),[dragOver,setDragOver]=useState(''),[deleting,setDeleting]=useState<ProjectFolder|null>(null);
 const active=fs.folders.find(f=>f.id===current);
 const scope=current==='all'||current==='none'||active?current:'all';
 const shown=projects.filter(p=>scope==='all'||(scope==='none'?!fs.assign[p.id]:fs.assign[p.id]===scope));
 const count=(id:string)=>projects.filter(p=>fs.assign[p.id]===id).length;
 const drop=(e:DragEvent,folderId:string|null)=>{e.preventDefault();setDragOver('');const id=e.dataTransfer.getData('text/project');if(id)fs.move(id,folderId)};
 const target=(id:string,folderId:string|null)=>({onDragOver:(e:DragEvent)=>{e.preventDefault();setDragOver(id)},onDragLeave:()=>setDragOver(''),onDrop:(e:DragEvent)=>drop(e,folderId)});
 return <main className="projects-page">
  <div className="section-heading"><div><span className="eyebrow">SEU ESPAÇO LOCAL</span><h1>Histórias em construção.</h1><p>Projetos salvos neste navegador. Limpar os dados do navegador remove estes arquivos.</p></div><button className="primary-button" onClick={onNew}><Plus size={18}/>Novo projeto</button></div>
  {fs.sessionOnly&&<p role="status" className="error">Pastas e organização mantidas só nesta sessão. Não foi possível gravar neste navegador; recarregar pode perder as alterações.</p>}
  {!loading&&projects.length>0&&<div className="project-folders" role="group" aria-label="Pastas de projetos">
   <button type="button" aria-pressed={scope==='all'} className={'folder-tab'+(scope==='all'?' active':'')} onClick={()=>setCurrent('all')}>Todos <small>{projects.length}</small></button>
   {fs.folders.length>0&&<button type="button" aria-pressed={scope==='none'} className={'folder-tab'+(scope==='none'?' active':'')+(dragOver==='none'?' drop':'')} onClick={()=>setCurrent('none')} {...target('none',null)}>Sem pasta <small>{projects.filter(p=>!fs.assign[p.id]).length}</small></button>}
   {fs.folders.map(f=><button key={f.id} type="button" aria-pressed={scope===f.id} className={'folder-tab'+(scope===f.id?' active':'')+(dragOver===f.id?' drop':'')} style={{'--folder':f.color} as CSSProperties} onClick={()=>setCurrent(f.id)} {...target(f.id,f.id)}><FolderBadge folder={f} size={14}/>{f.name} <small>{count(f.id)}</small></button>)}
   <button type="button" className="folder-tab add" disabled={fs.folders.length>=MAX_PROJECT_FOLDERS} onClick={()=>setDialog('new')}><FolderPlus size={15} strokeWidth={1.6}/>Nova pasta</button>
  </div>}
  {fs.folders.length>=MAX_PROJECT_FOLDERS&&<p role="status">Limite de 60 pastas atingido. As pastas existentes foram preservadas; use ou edite uma delas.</p>}
  {active&&<div className="folder-bar"><FolderBadge folder={active} size={18}/><strong>{active.name}</strong><span className="spacer"/><button type="button" className="text-button" onClick={()=>setDialog(active)}><Pencil size={14}/>Editar pasta</button><button type="button" className="text-button" onClick={()=>setDeleting(active)}><Trash2 size={14}/>Excluir pasta</button></div>}
  {loading?<p role="status">Carregando projetos…</p>:projects.length?(shown.length?<div className="project-grid">{shown.map(p=>{const f=fs.folders.find(x=>x.id===fs.assign[p.id]);return <article className="spot" key={p.id} draggable onDragStart={e=>{e.dataTransfer.setData('text/project',p.id);e.dataTransfer.effectAllowed='move'}}>
   <a className="project-open" href={hrefFor(p)} onClick={e=>onOpen(e,p)}><SceneCanvas scene={p.scene} small/><div><h2>{p.title}</h2><ArrowUpRight size={20}/></div><p>{new Date(p.updatedAt).toLocaleDateString('pt-BR')} · {p.origin==='pending'?'Geração pendente':p.versions.length+(p.versions.length===1?' versão':' versões')}</p></a>
   <label className="project-folder-pick">{f?<FolderBadge folder={f} size={13}/>:<FolderIcon size={14} strokeWidth={1.6} aria-hidden="true"/>}
    <select value={fs.assign[p.id]??''} onChange={e=>fs.move(p.id,e.target.value||null)} aria-label={'Pasta de '+p.title}><option value="">Sem pasta</option>{fs.folders.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
   <button className="icon-button delete-project" aria-label={'Excluir '+p.title} onClick={()=>onRemove(p.id)}><Trash2 size={16}/></button>
  </article>})}</div>:<div className="empty-state"><FolderOpen size={36} strokeWidth={1.4}/><h2>Esta pasta está vazia.</h2><p>Arraste um projeto até ela ou use o seletor de pasta no cartão.</p></div>)
  :<div className="empty-state"><FolderOpen size={42}/><h2>Sua próxima ideia começa aqui.</h2><p>Crie uma thumbnail para experimentar o editor.</p></div>}
  {dialog&&<FolderDialog initial={dialog==='new'?undefined:dialog} onClose={()=>setDialog(null)} onSave={f=>{if(dialog==='new'){const id=fs.create(f);setCurrent(id)}else fs.update(dialog.id,f);setDialog(null)}}/>}
  {deleting&&<Modal title="Excluir esta pasta?" onClose={()=>setDeleting(null)}><p>A pasta <strong>{deleting.name}</strong> será removida. Os projetos dela não são excluídos: voltam para “Sem pasta”.</p><div className="modal-actions"><button className="outline-button" onClick={()=>setDeleting(null)}>Cancelar</button><button className="primary-button" onClick={()=>{fs.remove(deleting.id);setCurrent('all');setDeleting(null)}}>Excluir pasta</button></div></Modal>}
 </main>;
}
