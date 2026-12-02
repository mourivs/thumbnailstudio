import {useSyncExternalStore} from 'react';

// Pastas de projetos: ficam à parte dos projetos (que não são alterados) e só neste navegador.
export interface ProjectFolder{id:string;name:string;color:string;icon:string;image?:string}
export interface FolderState{folders:ProjectFolder[];assign:Record<string,string>}
const KEY='ts-project-folders-v1',EVENT='ts-project-folders-change';
export const MAX_PROJECT_FOLDERS=60;
export const folderColors=['#ff6b5b','#f5a524','#e9c46a','#3ecf8e','#2dd4bf','#4da3ff','#8b7cf6','#ec6fb6','#9aa3b2'];
export const folderIcons=['folder','star','heart','flame','zap','gamepad','camera','music','film','trophy','smile','rocket'] as const;
const empty=():FolderState=>({folders:[],assign:{}});

function read():FolderState{
 try{
  const r=JSON.parse(localStorage.getItem(KEY)??'null');
  if(!r||!Array.isArray(r.folders))return empty();
  // Preserva inclusive acervos antigos acima do limite; só novas criações são limitadas.
  const folders:ProjectFolder[]=r.folders.filter((f:ProjectFolder)=>f&&typeof f.id==='string'&&typeof f.name==='string')
   .map((f:ProjectFolder)=>({id:f.id,name:f.name.slice(0,40),color:folderColors.includes(f.color)?f.color:folderColors[0],icon:(folderIcons as readonly string[]).includes(f.icon)?f.icon:'folder',image:typeof f.image==='string'&&f.image.startsWith('data:image/')?f.image:undefined}));
  const ids=new Set(folders.map(f=>f.id)),assign:Record<string,string>={};
  for(const [p,f] of Object.entries(r.assign??{}))if(typeof f==='string'&&ids.has(f))assign[p]=f;
  return {folders,assign};
 }catch{return empty()}
}
let snapshot={...read(),sessionOnly:false};
function write(next:FolderState){
 let sessionOnly=false;
 try{localStorage.setItem(KEY,JSON.stringify(next))}catch{sessionOnly=true}
 // A memória é a fonte de verdade após falha, inclusive em outros hooks e remontagens.
 snapshot={...next,sessionOnly};
 window.dispatchEvent(new Event(EVENT));
}
const subscribe=(notify:()=>void)=>{
 const sync=(e:StorageEvent)=>{if((e.key===KEY||e.key===null)&&!snapshot.sessionOnly){snapshot={...read(),sessionOnly:false};notify()}};
 window.addEventListener(EVENT,notify);window.addEventListener('storage',sync);
 return()=>{window.removeEventListener(EVENT,notify);window.removeEventListener('storage',sync)};
};

export function useProjectFolders(){
 const state=useSyncExternalStore(subscribe,()=>snapshot);
 const commit=(fn:(s:FolderState)=>FolderState)=>write(fn(snapshot));
 return {
  ...state,
  create:(f:Omit<ProjectFolder,'id'>)=>{if(snapshot.folders.length>=MAX_PROJECT_FOLDERS)throw new Error('Limite de 60 pastas atingido. Use ou edite uma pasta existente.');const id=crypto.randomUUID();commit(s=>({...s,folders:[...s.folders,{...f,id}]}));return id},
  update:(id:string,patch:Partial<Omit<ProjectFolder,'id'>>)=>commit(s=>({...s,folders:s.folders.map(f=>f.id===id?{...f,...patch}:f)})),
  remove:(id:string)=>commit(s=>({folders:s.folders.filter(f=>f.id!==id),assign:Object.fromEntries(Object.entries(s.assign).filter(([,f])=>f!==id))})),
  move:(projectId:string,folderId:string|null)=>commit(s=>{const assign={...s.assign};if(folderId)assign[projectId]=folderId;else delete assign[projectId];return {...s,assign}}),
 };
}

// Reduz a imagem escolhida para um ícone pequeno antes de guardar.
export function iconFromFile(file:File,size=96):Promise<string>{
 return new Promise((resolve,reject)=>{
  if(!file.type.startsWith('image/'))return reject(new Error('Escolha um arquivo de imagem.'));
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d')!,s=Math.min(img.width,img.height);
   x.drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,size,size);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',0.82));
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível ler a imagem.'))};
  img.src=url;
 });
}
