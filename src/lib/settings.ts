import {useSyncExternalStore} from 'react';

export type Theme='system'|'light'|'dark';
export type LibraryView='fan'|'grid';
export interface Settings{theme:Theme;view:LibraryView}
const KEY='ts-settings-v1';
const defaults:Settings={theme:'system',view:'fan'};

function read():Settings{
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)??'{}');
  return {
   theme:['system','light','dark'].includes(raw.theme)?raw.theme:defaults.theme,
   view:raw.view==='grid'?'grid':'fan',
  };
 }catch{return defaults}
}

let state=read();
const listeners=new Set<()=>void>();
const dark=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;

// "system" segue o sistema; o resultado vai para <html data-theme>.
export function applyTheme(theme=state.theme){
 const resolved=theme==='system'?(dark?.matches===false?'light':'dark'):theme;
 document.documentElement.dataset.theme=resolved;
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
