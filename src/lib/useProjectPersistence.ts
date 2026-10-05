import {useCallback,useEffect,useRef,useState,type RefObject} from 'react';
import {saveProject} from './storage';
import type {Project} from './model';
export type SaveGuard=RefObject<null|(()=>Promise<void>)>;
export function useProjectPersistence(project:Project,guard:SaveGuard){
 const latest=useRef(project),saved=useRef<Project|null>(null),queue=useRef<Promise<void>>(Promise.resolve());
 const [status,setStatus]=useState('Salvando…');latest.current=project;
 const flush=useCallback(()=>{
  const write=async()=>{while(saved.current!==latest.current){const snapshot=latest.current;setStatus('Salvando…');try{await saveProject(snapshot);saved.current=snapshot}catch(e){setStatus('Não salvo: armazenamento indisponível');throw e}}setStatus('Salvo neste navegador')};
  queue.current=queue.current.catch(()=>{}).then(write);return queue.current;
 },[]);
 useEffect(()=>{setStatus('Salvando…');const timer=setTimeout(()=>void flush().catch(()=>{}),400);return()=>clearTimeout(timer)},[project,flush]);
 useEffect(()=>{guard.current=flush;const warn=(e:BeforeUnloadEvent)=>{if(saved.current!==latest.current){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>{guard.current=null;window.removeEventListener('beforeunload',warn)}},[guard,flush]);
 return {saveStatus:status,retrySave:flush};
}
