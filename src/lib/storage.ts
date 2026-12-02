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
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
function invalidDraft(field:string):never{throw new Error(`O rascunho salvo contém dados inválidos (${field}). O original foi preservado. Recupere os dados antes de iniciar outro rascunho.`)}
function draftText(value:Record<string,unknown>,key:string,fallback:string){
 const text=value[key];if(text===undefined)return fallback;if(typeof text!=='string')return invalidDraft(key);return text;
}
// Compatibilidade somente em leitura: completa campos ausentes, sem regravar,
// descartar anexos ou substituir tipos corrompidos por um rascunho vazio.
function normalizeBrief(value:unknown):BriefDraft{
 if(value===undefined)return emptyBrief();
 if(!isRecord(value))return invalidDraft('rascunho');
 const defaults=emptyBrief(),rawAttachments=value.attachments??[];
 if(value.attachments===null||!Array.isArray(rawAttachments))return invalidDraft('anexos');
 const attachments=rawAttachments.map((a:unknown)=>{
  if(!isRecord(a)||typeof a.id!=='string'||typeof a.name!=='string'||!['photo','frame','script'].includes(a.kind as string))return invalidDraft('anexo');
  if(a.kind==='script'?typeof a.content!=='string':typeof a.src!=='string')return invalidDraft('conteúdo do anexo');
  return {...a} as unknown as Attachment;
 });
 let scene=emptyScene();
 if(value.scene!==undefined){
  if(!isRecord(value.scene))return invalidDraft('cena');
  const stored=value.scene;scene={...stored,...scene};
  for(const key of ['who','action','holding','expression','place','mood','framing','avoid'] as const)scene[key]=draftText(stored,key,scene[key]);
  if(stored.people!==undefined){if(typeof stored.people!=='number'||!Number.isInteger(stored.people)||stored.people<0)return invalidDraft('pessoas');scene.people=stored.people;}
  if(stored.extras!==undefined){if(!Array.isArray(stored.extras)||!stored.extras.every(x=>typeof x==='string'))return invalidDraft('extras da cena');scene.extras=[...stored.extras];}
 }
 let composer:ComposerOptions|undefined;
 if(value.composer!==undefined){
  if(!isRecord(value.composer))return invalidDraft('opções de geração');
  const stored=value.composer,base=defaultComposer();
  const quality=stored.quality===undefined?base.quality:stored.quality;
  const exportWidth=stored.exportWidth===undefined?base.exportWidth:stored.exportWidth;
  const textMode=stored.textMode===undefined?base.textMode:stored.textMode;
  if(!['low','medium','high'].includes(quality as string)||![1280,1920,2560,3840].includes(exportWidth as number)||!['without-text','with-text'].includes(textMode as string))return invalidDraft('opções de geração');
  composer={...stored,model:draftText(stored,'model',base.model),text:draftText(stored,'text',base.text),quality:quality as GenerationQuality,exportWidth:exportWidth as ExportWidth,textMode:textMode as ComposerOptions['textMode']};
 }
 return {...value,description:draftText(value,'description',defaults.description),title:draftText(value,'title',defaults.title),referenceId:draftText(value,'referenceId',defaults.referenceId),libraryReferenceId:draftText(value,'libraryReferenceId',defaults.libraryReferenceId),attachments,scene,...(composer?{composer}:{})};
}
export async function loadBrief():Promise<BriefDraft>{
 const db=await database();return new Promise((resolve,reject)=>{const req=db.transaction('drafts').objectStore('drafts').get('brief-v1');req.onsuccess=()=>{try{resolve(normalizeBrief(req.result))}catch(e){reject(e)}};req.onerror=()=>reject(req.error)});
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
  const tx=db.transaction('projects','readwrite');tx.objectStore('projects').delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('A exclusão foi interrompida. O projeto foi preservado.'));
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
