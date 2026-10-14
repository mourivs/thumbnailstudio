import {useState,type FormEvent} from 'react';
import {Check,FolderPlus,BookmarkX,Trash2,Folder as FolderIcon} from 'lucide-react';
import {Modal} from '../ui/Modal';
import {AppIcon} from '../AppIcon';
import {folderTones,folderCount,MAX_FOLDERS,MAX_FOLDER_NAME,useCollection,type Folder,type FolderTone} from '../../lib/collection';

const toneLabel:Record<FolderTone,string>={coral:'Coral',blue:'Azul',violet:'Violeta',green:'Verde',amber:'Âmbar',pink:'Rosa'};

function TonePicker({value,onChange}:{value:FolderTone;onChange:(tone:FolderTone)=>void}){
 return <div role="radiogroup" aria-label="Cor da pasta" className="tone-picker">{folderTones.map(t=>
  <button key={t} type="button" role="radio" aria-checked={value===t} aria-label={toneLabel[t]} className={'tone-swatch tone-'+t+(value===t?' on':'')} onClick={()=>onChange(t)}>{value===t&&<Check size={13}/>}</button>)}</div>;
}

// Criar ou renomear pasta.
export function FolderDialog({folder,onClose,onDone}:{folder?:Folder;onClose:()=>void;onDone?:(folder:Folder)=>void}){
 const store=useCollection();
 const [name,setName]=useState(folder?.name??''),[tone,setTone]=useState<FolderTone>(folder?.tone??folderTones[store.collection.folders.length%folderTones.length]),[error,setError]=useState('');
 function submit(e:FormEvent){
  e.preventDefault();
  const result=folder?store.updateFolder(folder.id,{name,tone}):store.createFolder(name,tone);
  if(result.error||!result.folder){setError(result.error??'Não foi possível salvar a pasta.');return}
  onDone?.(result.folder);onClose();
 }
 return <Modal title={folder?'Editar pasta':'Nova pasta'} onClose={onClose}>
  <form onSubmit={submit} className="folder-form">
   <label>Nome da pasta<input autoFocus value={name} maxLength={MAX_FOLDER_NAME} onChange={e=>{setName(e.target.value);setError('')}} placeholder="Ex.: Gameplay épico, Vlogs, Tutoriais"/></label>
   <TonePicker value={tone} onChange={setTone}/>
   {error&&<p role="alert" className="error">{error}</p>}
   <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancelar</button><button type="submit" className="primary-button" disabled={!name.trim()}>{folder?'Salvar pasta':'Criar pasta'}</button></div>
  </form>
 </Modal>;
}

export function DeleteFolderDialog({folder,onClose,onDone}:{folder:Folder;onClose:()=>void;onDone:()=>void}){
 const store=useCollection(),count=folderCount(store.collection,folder.id);
 return <Modal title="Excluir esta pasta?" onClose={onClose}>
  <p>A pasta <strong>{folder.name}</strong> será removida{count?', mas as '+count+' referência'+(count>1?'s':'')+' continuam salvas na sua coleção':''}. Nenhuma imagem é apagada.</p>
  <div className="modal-actions"><button className="outline-button" onClick={onClose}>Cancelar</button><button className="primary-button" onClick={()=>{store.deleteFolder(folder.id);onDone();onClose()}}><Trash2 size={15}/>Excluir pasta</button></div>
 </Modal>;
}

// Salvar uma referência: escolhe as pastas (várias) ou apenas guarda em "Salvas".
export function SaveDialog({referenceKey,title,onClose}:{referenceKey:string;title:string;onClose:()=>void}){
 const store=useCollection();
 const item=store.collection.items.find(i=>i.key===referenceKey);
 const [creating,setCreating]=useState(store.collection.folders.length===0),[name,setName]=useState(''),[error,setError]=useState('');
 function create(e:FormEvent){
  e.preventDefault();
  const result=store.createFolder(name);
  if(result.error||!result.folder){setError(result.error??'');return}
  store.setInFolder(referenceKey,result.folder.id,true);setName('');setCreating(false);setError('');
 }
 const full=store.collection.folders.length>=MAX_FOLDERS;
 return <Modal title="Salvar em pastas" onClose={onClose}>
  <p className="save-subject">{title}</p>
  {store.collection.folders.length>0?<fieldset className="folder-checks"><legend>Pastas</legend>{store.collection.folders.map(f=>
   <label key={f.id} className="folder-check"><input type="checkbox" checked={item?.folderIds.includes(f.id)??false} onChange={e=>store.setInFolder(referenceKey,f.id,e.target.checked)}/><AppIcon icon={FolderIcon} tone={f.tone} size={30}/><span>{f.name}</span><small>{folderCount(store.collection,f.id)}</small></label>)}</fieldset>
   :<p className="muted">Você ainda não tem pastas. Crie uma para separar suas referências por estilo.</p>}
  {creating?<form className="inline-folder" onSubmit={create}><label>Nova pasta<input autoFocus value={name} maxLength={MAX_FOLDER_NAME} onChange={e=>{setName(e.target.value);setError('')}} placeholder="Nome da pasta"/></label><button className="primary-button" type="submit" disabled={!name.trim()}>Criar e salvar aqui</button></form>
   :<button className="text-button" onClick={()=>setCreating(true)} disabled={full}><FolderPlus size={15}/>{full?'Limite de pastas atingido':'Nova pasta'}</button>}
  {error&&<p role="alert" className="error">{error}</p>}
  <p role="status" className="save-state">{item?(item.folderIds.length?'Salva em '+item.folderIds.length+' pasta'+(item.folderIds.length>1?'s':'')+'.':'Salva na coleção, sem pasta.'):'Marque uma pasta para salvar.'}</p>
  <div className="modal-actions">
   {item?<button className="text-button" onClick={()=>{store.unsave(referenceKey);onClose()}}><BookmarkX size={15}/>Remover dos salvos</button>:<button className="outline-button" onClick={()=>store.save(referenceKey)}>Salvar sem pasta</button>}
   <button className="primary-button" onClick={onClose}>Concluir</button>
  </div>
 </Modal>;
}
