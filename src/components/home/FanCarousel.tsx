import {useRef,useState,type CSSProperties,type KeyboardEvent} from 'react';
import {Check,ChevronLeft,ChevronRight} from 'lucide-react';
import type {Entry} from './entries';
import {useEntryUrls} from './useEntryUrls';
import {matches} from '../../lib/userPrefs';
import '../../fan.css';

// Leque de referências: cinco cartões 16:9 (dois de cada lado), sempre contidos na coluna principal.
export function FanCarousel({items,chosenKey,startKey,onUse,token}:{items:Entry[];chosenKey:string;startKey?:string;token:string;onUse:(entry:Entry)=>void}){
 const [focusKey,setFocusKey]=useState(startKey??chosenKey);
 const swipe=useRef<number|null>(null);
 const focus=Math.max(0,items.findIndex(r=>r.key===focusKey));
 const slots=Array.from({length:Math.min(5,items.length)},(_,i)=>i-Math.floor((Math.min(5,items.length)-1)/2));
 const visible=slots.map(offset=>items[(focus+offset+items.length)%items.length]).filter(Boolean);
 const {urlFor,failed,retry}=useEntryUrls(items,visible.map(e=>e.key),token);
 const n=items.length;if(!n)return null;
 const at=(offset:number)=>items[((focus+offset)%n+n)%n];
 const cycle=(d:number)=>setFocusKey(at(d).key);
 const current=at(0),used=current.key===chosenKey;
 const key=(e:KeyboardEvent)=>{if(matches(e,'refNext')){e.preventDefault();cycle(1)}else if(matches(e,'refPrev')){e.preventDefault();cycle(-1)}};
 return <section className="fan" aria-label="Estilos de referência" onKeyDown={key}>
  <div className="fan-stage" onPointerDown={e=>{if(e.pointerType==='touch')swipe.current=e.clientX}} onPointerUp={e=>{if(swipe.current!==null&&Math.abs(e.clientX-swipe.current)>50)cycle(e.clientX<swipe.current?1:-1);swipe.current=null}}>
   {slots.map(o=>{const r=at(o),src=urlFor(r);return <button key={r.key} type="button" className={'fan-card'+(o===0?' in-focus':'')} style={{'--slot':o,'--d':Math.abs(o),zIndex:10-Math.abs(o)} as CSSProperties} data-far={Math.abs(o)===2?'':undefined} tabIndex={o===0?0:-1} aria-label={o===0?r.title+' (em foco)':'Ver '+r.title} onClick={()=>setFocusKey(r.key)}>
    {src?<img src={src} alt="" loading={o===0?'eager':'lazy'} decoding="async" draggable={false}/>:<span className="reference-placeholder">{failed[r.key]?'Prévia indisponível':'Carregando prévia…'}</span>}
   </button>})}
   {n>1&&<><button type="button" className="fan-arrow left" aria-label="Referência anterior" onClick={()=>cycle(-1)}><ChevronLeft size={20}/></button><button type="button" className="fan-arrow right" aria-label="Próxima referência" onClick={()=>cycle(1)}><ChevronRight size={20}/></button></>}
  </div>
  <div className="fan-caption" aria-live="polite"><h2>{current.title}</h2><p>{current.description}</p>
   {current.kind==='library'&&<small>{current.subtitle}</small>}
   <div className="fan-actions">{used?<span className="fan-used"><Check size={15}/>{current.kind==='library'?'Referência escolhida':'Estilo escolhido'}</span>:<button type="button" className="outline-button" onClick={()=>onUse(current)}>{current.kind==='library'?'Usar esta referência':'Usar este estilo'}</button>}<span className="fan-count">{focus+1} de {n}</span></div>
   {failed[current.key]&&<button type="button" className="text-button" onClick={()=>retry(current.key)}>Tentar carregar prévia</button>}
  </div>
 </section>;
}
