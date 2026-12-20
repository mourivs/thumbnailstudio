import {allowedReference} from './contentPolicy';
import {useCallback,useEffect,useState} from 'react';
import {config} from './generation';
import type {VisualStudy} from '../components/ReferenceStudy';

export interface LibraryItem{id:string;title:string;channel:string;url?:string;provider?:string;study?:VisualStudy;country?:string;themes?:string[];views?:number;viralScore?:number;foodArtApproved?:boolean}
type Status='loading'|'ready'|'error';

// Acervo de thumbnails importadas (servidor local). Somente leitura: não gera nem cobra.
export function useLibrary(){
 const [items,setItems]=useState<LibraryItem[]>([]),[token,setToken]=useState(''),[status,setStatus]=useState<Status>('loading'),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  let alive=true;setStatus('loading');
  void config().then(async c=>{
   const response=await fetch('/api/generation/library',{headers:{'X-Studio-Token':c.token}});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(alive){setToken(c.token);setItems(Array.isArray(data.items)?(data.items as LibraryItem[]).filter(allowedReference):[]);setStatus('ready')}
  }).catch(()=>{if(alive)setStatus('error')});
  return()=>{alive=false};
 },[attempt]);
 const retry=useCallback(()=>setAttempt(n=>n+1),[]);
 return {items,token,status,retry};
}
