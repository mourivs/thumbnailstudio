import {useSyncExternalStore} from 'react';

export type Theme='system'|'light'|'dark'|'grain'|'kraft'|'velvet'|'slate';
export const skins=['grain','kraft','velvet','slate'] as const;
export type LibraryView='fan'|'grid';
export interface Settings{theme:Theme;view:LibraryView}
const KEY='ts-settings-v1';
const defaults:Settings={theme:'system',view:'fan'};

function read():Settings{
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)??'{}');
  return {
   theme:['system','light','dark',...skins].includes(raw.theme)?raw.theme:defaults.theme,
   view:raw.view==='grid'?'grid':'fan',
  };
 }catch{return defaults}
}

let state=read();
const listeners=new Set<()=>void>();
const dark=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;

// "system" segue o sistema; o resultado vai para <html data-theme>.
// Temas com textura partem do escuro e trocam fundo, superfícies e grão por <html data-skin>.
export function applyTheme(theme=state.theme){
 const skin=(skins as readonly string[]).includes(theme)?theme:'';
 const resolved=skin?'dark':theme==='system'?(dark?.matches===false?'light':'dark'):theme;
 const root=document.documentElement;root.dataset.theme=resolved;
 if(skin)root.dataset.skin=skin;else delete root.dataset.skin;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',({grain:'#121316',kraft:'#1c1612',velvet:'#1a1116',slate:'#10161d'} as Record<string,string>)[skin]??(resolved==='light'?'#ffffff':'#141519'));
}
dark?.addEventListener('change',()=>{if(state.theme==='system')applyTheme()});

export function updateSettings(patch:Partial<Settings>){
 state={...state,...patch};
 try{localStorage.setItem(KEY,JSON.stringify(state))}catch{/* sem armazenamento: vale só nesta sessão */}
 applyTheme();
 listeners.forEach(l=>l());
}
export const getSettings=()=>state;
export function useSettings(){
 const s=useSyncExternalStore(l=>{listeners.add(l);return()=>{listeners.delete(l)}},()=>state);
 return [s,updateSettings] as const;
}
