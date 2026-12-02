import {useSyncExternalStore} from 'react';

// Cadastro de teste: fica só neste navegador e não cria conta de verdade.
// Serve para validar o fluxo de escolhas antes de ligar o login com Google.
export interface Profile{name:string;email:string;createdAt:string}
const KEY='ts-profile-v1',EVENT='ts-profile-change';

function read():Profile|null{
 try{
  const r=JSON.parse(localStorage.getItem(KEY)??'null');
  return r&&typeof r.name==='string'&&typeof r.email==='string'?{name:r.name,email:r.email,createdAt:String(r.createdAt??'')}:null;
 }catch{return null}
}
let snapshot={profile:read(),sessionOnly:false};
export function loadProfile():Profile|null{return snapshot.profile}
export function saveProfile(p:Profile|null){
 let sessionOnly=false;
 try{if(p)localStorage.setItem(KEY,JSON.stringify(p));else localStorage.removeItem(KEY)}catch{sessionOnly=true}
 snapshot={profile:p,sessionOnly};
 window.dispatchEvent(new Event(EVENT));
}
const subscribe=(notify:()=>void)=>{
 const sync=(e:StorageEvent)=>{if((e.key===KEY||e.key===null)&&!snapshot.sessionOnly){snapshot={profile:read(),sessionOnly:false};notify()}};
 window.addEventListener(EVENT,notify);window.addEventListener('storage',sync);
 return()=>{window.removeEventListener(EVENT,notify);window.removeEventListener('storage',sync)};
};
export function useProfile(){
 const state=useSyncExternalStore(subscribe,()=>snapshot);
 return {...state,save:saveProfile};
}
