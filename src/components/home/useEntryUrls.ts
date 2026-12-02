import {useCallback,useEffect,useRef,useState} from 'react';
import type {Entry} from './entries';

// Quantas imagens do acervo ficam abertas como blob ao mesmo tempo.
const KEEP=14;

// URLs carregáveis pela galeria WebGL. Estilos do estúdio já são arquivos locais;
// o acervo dos canais exige o cabeçalho X-Studio-Token, então só vira URL (blob)
// quando entra na janela pedida, e as mais antigas são liberadas.
export function useEntryUrls(entries:Entry[],wanted:string[],token:string){
 const [urls,setUrls]=useState<Record<string,string>>({}),[failed,setFailed]=useState<Record<string,true>>({}),[attempt,setAttempt]=useState(0);
 const blobs=useRef(new Map<string,string>()),inflight=useRef(new Map<string,AbortController>()),latest=useRef(entries);
 const cacheToken=useRef(token),wantedRef=useRef(wanted);
 latest.current=entries;
 wantedRef.current=wanted;
 const wantedKey=wanted.join('|');

 useEffect(()=>{
  if(cacheToken.current!==token){
   for(const c of inflight.current.values())c.abort();inflight.current.clear();
   for(const url of blobs.current.values())URL.revokeObjectURL(url);blobs.current.clear();
   cacheToken.current=token;setUrls({});setFailed({});
  }
  const keep=new Set(wanted);
  for(const [key,c] of inflight.current)if(!keep.has(key)){c.abort();inflight.current.delete(key)}
  const trim=()=>{
   const dropped:string[]=[];
   for(const key of blobs.current.keys()){
    if(blobs.current.size-dropped.length<=KEEP)break;
    if(!wantedRef.current.includes(key))dropped.push(key);
   }
   if(dropped.length){
    for(const key of dropped){URL.revokeObjectURL(blobs.current.get(key)!);blobs.current.delete(key)}
    setUrls(u=>{const next={...u};for(const key of dropped)delete next[key];return next});
   }
  };
  for(const key of wanted){
   const entry=latest.current.find(e=>e.key===key);
   if(!entry||entry.missing||entry.image||!token||blobs.current.has(key)||inflight.current.has(key))continue;
   const controller=new AbortController();inflight.current.set(key,controller);
   setFailed(f=>{if(!f[key])return f;const {[key]:_,...rest}=f;return rest});
   void fetch('/api/generation/library/'+encodeURIComponent(entry.id),{headers:{'X-Studio-Token':token},signal:controller.signal})
    .then(r=>{if(!r.ok)throw Error();return r.blob()})
    .then(blob=>{if(controller.signal.aborted)return;const url=URL.createObjectURL(blob);blobs.current.set(key,url);setUrls(u=>({...u,[key]:url}));trim()})
    .catch(()=>{if(!controller.signal.aborted)setFailed(f=>({...f,[key]:true}))})
    .finally(()=>{if(inflight.current.get(key)===controller)inflight.current.delete(key)});
  }
  // Libera as mais antigas fora da janela. Map mantém a ordem de inserção.
  trim();
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[wantedKey,token,attempt]);

 useEffect(()=>()=>{
  for(const c of inflight.current.values())c.abort();
  inflight.current.clear();
  for(const url of blobs.current.values())URL.revokeObjectURL(url);
  blobs.current.clear();
 },[]);

 const urlFor=useCallback((entry:Entry)=>entry.missing?'':entry.image??urls[entry.key]??'',[urls]);
 const retry=useCallback((key:string)=>{setFailed(f=>{const {[key]:_,...rest}=f;return rest});setAttempt(n=>n+1)},[]);
 return {urlFor,failed,retry};
}
