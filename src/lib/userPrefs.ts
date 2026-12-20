import {useSyncExternalStore} from 'react';
import {getSupabase,hasAccountSession} from './account';

/*
 * Perfil do criador (nome, foto, @ das redes) e preferências pessoais (ícone do site, atalhos).
 * Primeiro neste navegador; com a conta conectada, também na tabela privada user_preferences (RLS: só o dono).
 * Nada daqui é publicado: o perfil só aparece para a própria pessoa.
 */
export type Social='youtube'|'instagram'|'tiktok'|'x'|'twitch';
export const socialLabels:Record<Social,string>={youtube:'YouTube',instagram:'Instagram',tiktok:'TikTok',x:'X',twitch:'Twitch'};
export type ActionId='refNext'|'refPrev'|'refFavorite'|'undo'|'redo'|'duplicate'|'deleteLayer';
export const actionLabels:Record<ActionId,{label:string;where:string}>={
 refNext:{label:'Próxima referência',where:'Estúdio'},refPrev:{label:'Referência anterior',where:'Estúdio'},refFavorite:{label:'Favoritar referência',where:'Referências'},
 undo:{label:'Desfazer',where:'Editor'},redo:{label:'Refazer',where:'Editor'},duplicate:{label:'Duplicar camada',where:'Editor'},deleteLayer:{label:'Apagar camada',where:'Editor'},
};
export const defaultShortcuts:Record<ActionId,string>={refNext:'ArrowRight',refPrev:'ArrowLeft',refFavorite:'F',undo:'Mod+Z',redo:'Mod+Shift+Z',duplicate:'Mod+D',deleteLayer:'Delete'};
export type FaviconId='aperture'|'solid'|'mono'|'spark'|'ticket';

export interface UserPrefs{
 name:string;avatar:string;socials:Partial<Record<Social,string>>;
 shortcuts:Record<ActionId,string>;favicon:FaviconId;updatedAt:number;
 /** Conta dona desta cópia local; outra conta no mesmo navegador nunca herda o perfil. */
 owner?:string;
}
const KEY='ts-user-prefs-v1';
const empty=():UserPrefs=>({name:'',avatar:'',socials:{},shortcuts:{...defaultShortcuts},favicon:'aperture',updatedAt:0});

export const cleanHandle=(v:string)=>v.trim().replace(/^https?:\/\/(www\.)?[^/]+\/(@)?/i,'').replace(/^@+/,'').replace(/[^\p{L}\p{N}._-]/gu,'').slice(0,40);
const isFavicon=(v:unknown):v is FaviconId=>typeof v==='string'&&['aperture','solid','mono','spark','ticket'].includes(v);
function sanitize(raw:unknown):UserPrefs{
 const r=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>,base=empty();
 const socials:UserPrefs['socials']={};const rs=(r.socials&&typeof r.socials==='object'?r.socials:{}) as Record<string,unknown>;
 (Object.keys(socialLabels) as Social[]).forEach(k=>{if(typeof rs[k]==='string'&&rs[k])socials[k]=cleanHandle(rs[k] as string)});
 const shortcuts={...base.shortcuts};const rk=(r.shortcuts&&typeof r.shortcuts==='object'?r.shortcuts:{}) as Record<string,unknown>;
 (Object.keys(defaultShortcuts) as ActionId[]).forEach(k=>{const v=rk[k];if(typeof v==='string'&&/^[\w+ ]{1,24}$/.test(v)&&v.length<=24)shortcuts[k]=v});
 const avatar=typeof r.avatar==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(r.avatar)&&r.avatar.length<=120000?r.avatar:'';
 return {name:typeof r.name==='string'?r.name.slice(0,60):'',avatar,socials,shortcuts,favicon:isFavicon(r.favicon)?r.favicon:'aperture',updatedAt:Number(r.updatedAt)||0,...(typeof r.owner==='string'&&r.owner?{owner:r.owner.slice(0,64)}:{})};
}
function read():UserPrefs{try{return sanitize(JSON.parse(localStorage.getItem(KEY)??'null'))}catch{return empty()}}

type Sync='local'|'saving'|'synced'|'error';
let state=read(),syncStatus:Sync='local' as Sync;
const listeners=new Set<()=>void>();
const emit=()=>{snap={prefs:state,sync:syncStatus};listeners.forEach(l=>l())};
let snap:{prefs:UserPrefs;sync:Sync}={prefs:state,sync:syncStatus};

function store(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{/* sem armazenamento: vale nesta sessão */}}

let timer=0;
function push(){
 window.clearTimeout(timer);
 timer=window.setTimeout(()=>{void (async()=>{
  try{
   if(!hasAccountSession())return;
   const supabase=await getSupabase();const uid=(await supabase?.auth.getSession())?.data.session?.user.id;if(!supabase||!uid)return;
   if(state.owner&&state.owner!==uid)return;
   syncStatus='saving';emit();
   const {error}=await supabase.from('user_preferences').upsert({user_id:uid,display_name:state.name||null,avatar:state.avatar||null,socials:state.socials,prefs:{shortcuts:state.shortcuts,favicon:state.favicon}});
   if(!error&&!state.owner){state={...state,owner:uid};store()}
   syncStatus=error?'error':'synced';emit();
  }catch{syncStatus='error';emit()}
 })()},600);
}

export function saveUserPrefs(patch:Partial<UserPrefs>){
 state=sanitize({...state,...patch,updatedAt:Date.now()});
 store();
 applyFavicon();emit();push();
}

// Ao entrar na conta: a versão mais recente vence (local ou nuvem).
export async function pullUserPrefs(){
 try{
  if(!hasAccountSession())return;
  const supabase=await getSupabase();const uid=(await supabase?.auth.getSession())?.data.session?.user.id;if(!supabase||!uid)return;
  const {data,error}=await supabase.from('user_preferences').select('display_name,avatar,socials,prefs,updated_at').eq('user_id',uid).maybeSingle();
  if(error){syncStatus='error';emit();return}
  // Cópia local de outra conta (computador compartilhado): descarta antes de qualquer envio.
  if(state.owner&&state.owner!==uid){state=empty();store();applyFavicon();emit()}
  if(!data){if(state.updatedAt)push();return}
  const remoteAt=Date.parse(data.updated_at)||0;
  if(remoteAt>=state.updatedAt){
   const p=(data.prefs??{}) as Record<string,unknown>;
   state=sanitize({name:data.display_name??'',avatar:data.avatar??'',socials:data.socials??{},shortcuts:p.shortcuts,favicon:p.favicon,updatedAt:remoteAt,owner:uid});
   store();
   applyFavicon();syncStatus='synced';emit();
  }else push();
 }catch{syncStatus='error';emit()}
}
export function forgetLocalUserPrefs(){try{localStorage.removeItem(KEY)}catch{/* ignore */}state=empty();applyFavicon();emit()}

export function useUserPrefs(){
 const s=useSyncExternalStore(l=>{listeners.add(l);return()=>{listeners.delete(l)}},()=>snap);
 return {...s,save:saveUserPrefs};
}
export const getUserPrefs=()=>state;

/* ---------- Atalhos ---------- */
export const isMac=typeof navigator!=='undefined'&&/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent);
const named:Record<string,string>={' ':'Space',Escape:'Esc'};
export function comboFrom(e:{key:string;ctrlKey:boolean;metaKey:boolean;shiftKey:boolean;altKey:boolean}):string|null{
 const k=e.key;if(['Control','Meta','Shift','Alt','AltGraph','CapsLock','Tab'].includes(k))return null;
 const key=named[k]??(k.length===1?k.toUpperCase():k);
 return [(e.ctrlKey||e.metaKey)&&'Mod',e.altKey&&'Alt',e.shiftKey&&k.length>1||e.shiftKey&&/[A-Z]/i.test(k)?'Shift':'',key].filter(Boolean).join('+');
}
export function matches(e:KeyboardEvent|React.KeyboardEvent,action:ActionId):boolean{
 const want=state.shortcuts[action]??defaultShortcuts[action];const got=comboFrom(e);
 if(!got)return false;
 // Refazer também aceita Ctrl+Y, o padrão do Windows.
 if(action==='redo'&&got==='Mod+Y')return true;
 if(action==='deleteLayer'&&want==='Delete'&&got==='Backspace')return true;
 return got===want;
}
export const prettyCombo=(c:string)=>c.split('+').map(p=>p==='Mod'?(isMac?'⌘':'Ctrl'):p==='ArrowRight'?'→':p==='ArrowLeft'?'←':p==='ArrowUp'?'↑':p==='ArrowDown'?'↓':p).join(' + ');

/* ---------- Ícone do site ---------- */
export const favicons:Record<FaviconId,{label:string;svg:string}>={
 aperture:{label:'Obturador',svg:'<rect width="48" height="48" rx="12" fill="#17191d"/><g fill="none" stroke="#ed9888" stroke-width="4"><circle cx="24" cy="24" r="15"/><path d="m24 9 8 15-8 15-8-15zM10 17h17M21 31h17"/></g>'},
 solid:{label:'Coral',svg:'<rect width="48" height="48" rx="24" fill="#ed9888"/><g fill="none" stroke="#17191d" stroke-width="4"><circle cx="24" cy="24" r="13"/><path d="m24 11 7 13-7 13-7-13z"/></g>'},
 mono:{label:'Papel',svg:'<rect width="48" height="48" rx="12" fill="#f1e8dc"/><g fill="none" stroke="#17191d" stroke-width="4"><circle cx="24" cy="24" r="15"/><path d="m24 9 8 15-8 15-8-15zM10 17h17M21 31h17"/></g>'},
 spark:{label:'Faísca',svg:'<rect width="48" height="48" rx="14" fill="#1d1430"/><path d="M24 6c2 10 8 16 18 18-10 2-16 8-18 18-2-10-8-16-18-18 10-2 16-8 18-18z" fill="#ffd84a"/>'},
 ticket:{label:'Play',svg:'<rect width="48" height="48" rx="12" fill="#ff5a4e"/><rect x="8" y="12" width="32" height="24" rx="7" fill="#fff"/><path d="M21 18v12l10-6z" fill="#ff5a4e"/>'},
};
export const faviconUrl=(id:FaviconId)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${favicons[id].svg}</svg>`);
export function applyFavicon(){
 if(typeof document==='undefined')return;
 const link=document.querySelector<HTMLLinkElement>('link[rel="icon"]');if(!link)return;
 link.href=state.favicon==='aperture'?'/favicon.svg':faviconUrl(state.favicon);
}

/* ---------- Foto de perfil: reduzida no navegador antes de salvar ---------- */
export async function shrinkAvatar(file:File):Promise<string>{
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('Use uma foto PNG, JPG ou WebP.');
 if(file.size>8*1024*1024)throw new Error('Foto grande demais (máximo 8 MB).');
 const bmp=await createImageBitmap(file);const side=256,c=document.createElement('canvas');c.width=c.height=side;
 const ctx=c.getContext('2d');if(!ctx)throw new Error('Não foi possível preparar a foto.');
 const s=Math.max(side/bmp.width,side/bmp.height),w=bmp.width*s,h=bmp.height*s;ctx.drawImage(bmp,(side-w)/2,(side-h)/2,w,h);bmp.close();
 for(const q of [.86,.75,.6,.45]){const url=c.toDataURL('image/webp',q);if(url.startsWith('data:image/webp')&&url.length<=110000)return url;const j=c.toDataURL('image/jpeg',q);if(j.length<=110000)return j}
 throw new Error('Não foi possível reduzir a foto.');
}
