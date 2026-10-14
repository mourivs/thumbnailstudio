import {useSyncExternalStore} from 'react';

// Coleção pessoal de referências: salvos, favoritas e pastas criadas pelo usuário.
// Fica só neste navegador (localStorage). Nada aqui chama IA nem gera custo.
export type FolderTone='coral'|'blue'|'violet'|'green'|'amber'|'pink';
export const folderTones:FolderTone[]=['coral','blue','violet','green','amber','pink'];
export interface Folder{id:string;name:string;tone:FolderTone;createdAt:string}
export interface SavedReference{key:string;savedAt:string;favorite:boolean;folderIds:string[]}
export interface Collection{version:1;folders:Folder[];items:SavedReference[]}
export const MAX_FOLDERS=24,MAX_FOLDER_NAME=40,STORAGE_KEY='ts-collection-v1',LEGACY_FAVORITES='ts-reference-favorites';

// Chave estável: "style:<id>" para os estilos do estúdio e "library:<id>" para o acervo dos canais.
export const styleKey=(id:string)=>'style:'+id;
export const libraryKey=(id:string)=>'library:'+id;
export function parseKey(key:string):{kind:'style'|'library';id:string}|null{
 const [kind,...rest]=key.split(':'),id=rest.join(':');
 return (kind==='style'||kind==='library')&&id?{kind,id}:null;
}

export const emptyCollection=():Collection=>({version:1,folders:[],items:[]});
const nowIso=()=>new Date().toISOString();
const clean=(name:string)=>name.replace(/\s+/g,' ').trim().slice(0,MAX_FOLDER_NAME);

export function sanitize(value:unknown):Collection{
 const raw=(value&&typeof value==='object'?value:{}) as Partial<Collection>;
 const folders:Folder[]=[];
 for(const f of Array.isArray(raw.folders)?raw.folders:[]){
  if(!f||typeof f.id!=='string'||typeof f.name!=='string'||!clean(f.name))continue;
  if(folders.some(x=>x.id===f.id))continue;
  folders.push({id:f.id,name:clean(f.name),tone:folderTones.includes(f.tone)?f.tone:'coral',createdAt:typeof f.createdAt==='string'?f.createdAt:nowIso()});
  if(folders.length>=MAX_FOLDERS)break;
 }
 const ids=new Set(folders.map(f=>f.id)),items:SavedReference[]=[];
 for(const i of Array.isArray(raw.items)?raw.items:[]){
  if(!i||typeof i.key!=='string'||!parseKey(i.key)||items.some(x=>x.key===i.key))continue;
  items.push({key:i.key,savedAt:typeof i.savedAt==='string'?i.savedAt:nowIso(),favorite:i.favorite===true,folderIds:[...new Set(Array.isArray(i.folderIds)?i.folderIds.filter(id=>ids.has(id)):[])]});
 }
 return {version:1,folders,items};
}

// Funções puras: recebem a coleção e devolvem uma nova.
function upsert(c:Collection,key:string,change:(item:SavedReference)=>SavedReference,at=nowIso()):Collection{
 const existing=c.items.find(i=>i.key===key);
 if(existing)return {...c,items:c.items.map(i=>i.key===key?change(i):i)};
 return {...c,items:[change({key,savedAt:at,favorite:false,folderIds:[]}),...c.items]};
}
export const save=(c:Collection,key:string)=>upsert(c,key,i=>i);
export const unsave=(c:Collection,key:string):Collection=>({...c,items:c.items.filter(i=>i.key!==key)});
export const toggleFavorite=(c:Collection,key:string)=>upsert(c,key,i=>({...i,favorite:!i.favorite}));
export function setInFolder(c:Collection,key:string,folderId:string,inside:boolean):Collection{
 if(!c.folders.some(f=>f.id===folderId))return c;
 return upsert(c,key,i=>({...i,folderIds:inside?[...new Set([...i.folderIds,folderId])]:i.folderIds.filter(id=>id!==folderId)}));
}
export type FolderResult={collection:Collection;folder?:Folder;error?:string};
export function createFolder(c:Collection,name:string,tone?:FolderTone,id:string=crypto.randomUUID()):FolderResult{
 const value=clean(name);
 if(!value)return {collection:c,error:'Dê um nome à pasta.'};
 if(c.folders.length>=MAX_FOLDERS)return {collection:c,error:'Limite de '+MAX_FOLDERS+' pastas atingido.'};
 if(c.folders.some(f=>f.name.toLocaleLowerCase()===value.toLocaleLowerCase()))return {collection:c,error:'Já existe uma pasta com esse nome.'};
 const folder:Folder={id,name:value,tone:tone??folderTones[c.folders.length%folderTones.length],createdAt:nowIso()};
 return {collection:{...c,folders:[...c.folders,folder]},folder};
}
export function updateFolder(c:Collection,id:string,patch:{name?:string;tone?:FolderTone}):FolderResult{
 const current=c.folders.find(f=>f.id===id);
 if(!current)return {collection:c,error:'Pasta não encontrada.'};
 const name=patch.name===undefined?current.name:clean(patch.name);
 if(!name)return {collection:c,error:'Dê um nome à pasta.'};
 if(c.folders.some(f=>f.id!==id&&f.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return {collection:c,error:'Já existe uma pasta com esse nome.'};
 const folder={...current,name,tone:patch.tone??current.tone};
 return {collection:{...c,folders:c.folders.map(f=>f.id===id?folder:f)},folder};
}
// Excluir uma pasta nunca exclui as referências: elas continuam salvas, só sem a pasta.
export const deleteFolder=(c:Collection,id:string):Collection=>({...c,folders:c.folders.filter(f=>f.id!==id),items:c.items.map(i=>({...i,folderIds:i.folderIds.filter(f=>f!==id)}))});
export const folderCount=(c:Collection,id:string)=>c.items.filter(i=>i.folderIds.includes(id)).length;

// ---- Armazenamento externo observável (compartilhado entre componentes) ----
let state:Collection|null=null;
const listeners=new Set<()=>void>();
let persistError=false;

function read():Collection{
 try{
  const stored=localStorage.getItem(STORAGE_KEY);
  if(stored)return sanitize(JSON.parse(stored));
  // Migração: favoritos antigos viram itens favoritos. A chave antiga é preservada.
  const legacy=JSON.parse(localStorage.getItem(LEGACY_FAVORITES)||'[]');
  if(Array.isArray(legacy)){
   const items=legacy.filter((v):v is string=>typeof v==='string'&&v.length>0).map(id=>({key:styleKey(id),savedAt:nowIso(),favorite:true,folderIds:[]}));
   return sanitize({version:1,folders:[],items});
  }
 }catch{/* leitura indisponível: começa vazio */}
 return emptyCollection();
}
export const getCollection=():Collection=>state??=read();
export function commit(next:Collection){
 state=next;
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));persistError=false}catch{persistError=true}
 listeners.forEach(l=>l());
}
export const collectionPersistFailed=()=>persistError;
function subscribe(listener:()=>void){
 listeners.add(listener);
 const onStorage=(e:StorageEvent)=>{if(e.key===STORAGE_KEY||e.key===null){state=null;listener()}};
 window.addEventListener('storage',onStorage);
 return()=>{listeners.delete(listener);window.removeEventListener('storage',onStorage)};
}
export function useCollection(){
 const collection=useSyncExternalStore(subscribe,getCollection,getCollection);
 return {
  collection,
  isSaved:(key:string)=>collection.items.some(i=>i.key===key),
  isFavorite:(key:string)=>collection.items.find(i=>i.key===key)?.favorite===true,
  save:(key:string)=>commit(save(getCollection(),key)),
  unsave:(key:string)=>commit(unsave(getCollection(),key)),
  toggleFavorite:(key:string)=>commit(toggleFavorite(getCollection(),key)),
  setInFolder:(key:string,folderId:string,inside:boolean)=>commit(setInFolder(getCollection(),key,folderId,inside)),
  createFolder:(name:string,tone?:FolderTone)=>{const r=createFolder(getCollection(),name,tone);if(!r.error)commit(r.collection);return r},
  updateFolder:(id:string,patch:{name?:string;tone?:FolderTone})=>{const r=updateFolder(getCollection(),id,patch);if(!r.error)commit(r.collection);return r},
  deleteFolder:(id:string)=>commit(deleteFolder(getCollection(),id)),
 };
}
// Somente para testes em navegador: força releitura do armazenamento.
export function resetCollectionCache(){state=null;listeners.forEach(l=>l())}
