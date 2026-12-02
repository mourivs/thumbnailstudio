import {useEffect,useRef,useId,type ReactNode} from 'react';
import {X} from 'lucide-react';
export function Modal({title,onClose,children,wide=false}:{title:string;onClose:()=>void;children:ReactNode;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 const titleId=useId();
 useEffect(()=>{
  const el=ref.current!,previous=document.activeElement as HTMLElement|null;
  el.showModal();
  return()=>{el.close();if(previous?.isConnected)previous.focus({preventScroll:true})};
 },[]);
 return <dialog ref={ref} aria-labelledby={titleId} className={'modal '+(wide?'modal-wide':'')} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}>
  <header><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}><X size={20}/></button></header>{children}
 </dialog>
}
