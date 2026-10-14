import {emptyScene,type SceneOptions} from './scene';
import type {Project, Attachment, GenerationQuality} from './model';
import type {ExportWidth} from './renderer';
let dbPromise: Promise<IDBDatabase> | undefined;
function database() {
 return dbPromise ??= new Promise((resolve,reject)=>{
  let blocked=false;
  const req=indexedDB.open('thumbnail-studio-local',2);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('projects'))req.result.createObjectStore('projects',{keyPath:'id'});if(!req.result.objectStoreNames.contains('drafts'))req.result.createObjectStore('drafts');};
  req.onblocked=()=>{blocked=true;dbPromise=undefined;reject(new Error('Feche outras abas antigas do estúdio e tente novamente.'))};
  req.onsuccess=()=>{if(blocked){req.result.close();return}req.result.onversionchange=()=>{req.result.close();dbPromise=undefined};resolve(req.result)};req.onerror=()=>{dbPromise=undefined;reject(req.error)};
 });
}
// Escolhas feitas antes de gerar. Tudo aqui é real: modelo, intensidade (qualidade), texto na imagem e
// resolução ao baixar. Proporção fica 16:9 até o editor aceitar outras.
export interface ComposerOptions {model:string;quality:GenerationQuality;exportWidth:ExportWidth;textMode:'without-text'|'with-text';text:string}
export const defaultComposer=():ComposerOptions=>({model:'',quality:'high',exportWidth:1280,textMode:'without-text',text:''});
export interface BriefDraft {description:string;title:string;attachments:Attachment[];referenceId:string;libraryReferenceId:string;scene?:SceneOptions;composer?:ComposerOptions}
export const emptyBrief=():BriefDraft=>({description:'',title:'',attachments:[],referenceId:'discovery',libraryReferenceId:'',scene:emptyScene()});
export async function loadBrief():Promise<BriefDraft>{
 const db=await database();return new Promise((resolve,reject)=>{const req=db.transaction('drafts').objectStore('drafts').get('brief-v1');req.onsuccess=()=>resolve(req.result??emptyBrief());req.onerror=()=>reject(req.error)});
}
export async function saveBrief(draft:BriefDraft){
 const db=await database();return new Promise<void>((resolve,reject)=>{const tx=db.transaction('drafts','readwrite');tx.objectStore('drafts').put(draft,'brief-v1');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
}
export async function saveProject(project:Project) {
 const db=await database();
 await new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('projects','readwrite');
  tx.objectStore('projects').put(project);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });
}
export async function listProjects():Promise<Project[]> {
 const db=await database();
 return new Promise((resolve,reject)=>{
  const req=db.transaction('projects').objectStore('projects').getAll();
  req.onsuccess=()=>resolve((req.result as Project[]).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));req.onerror=()=>reject(req.error);
 });
}
export async function deleteProject(id:string) {
 const db=await database(); return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('projects','readwrite');tx.objectStore('projects').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
 });
}
export function readPreference(key:string):string[] {
 try {const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.filter(v=>typeof v==='string'):[];}catch{return []}
}
export function writePreference(key:string,value:string[]) {try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Favorites may remain session-only. */}}
export async function readImage(file:File):Promise<{src:string;ratio:number}> {
 if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Use uma imagem PNG, JPG ou WebP.');
 if(file.size>8*1024*1024)throw new Error('Escolha uma imagem de até 8 MB.');
 const bitmap=await createImageBitmap(file);
 try {
  if(bitmap.width*bitmap.height>40_000_000)throw new Error('A imagem é grande demais. Use até 40 megapixels.');
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return {src:canvas.toDataURL('image/png'),ratio:bitmap.width/bitmap.height};
 }finally{bitmap.close();}
}
export async function readAttachments(files:File[],kind:Attachment['kind']):Promise<Attachment[]> {
 if(files.length>6)throw new Error('Adicione até 6 arquivos por vez.');
 return Promise.all(files.map(async file=>{
  if(kind==='script'){
   if(!/\.(txt|md)$/i.test(file.name)||file.size>200_000)throw new Error('Para roteiro, use TXT ou MD de até 200 KB.');
   return {id:crypto.randomUUID(),name:file.name,kind,content:await file.text()};
  }
  const image=await readImage(file);return {id:crypto.randomUUID(),name:file.name,kind,src:image.src};
 }));
}
