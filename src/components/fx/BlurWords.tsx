import {motion,useReducedMotion} from 'motion/react';
import {createElement,type ElementType} from 'react';

// Adaptado de "Blur Out Up" (21st.dev, educalvolpz): palavras saem de um leve desfoque e sobem para o lugar.
// Com movimento reduzido, o texto aparece pronto. O texto completo fica em aria-label.
export interface Word{text:string;em?:boolean}
const EASE=[0.22,1,0.36,1] as const;

export function BlurWords({words,as='span',className,delay=0,stagger=0.06}:{words:Word[];as?:ElementType;className?:string;delay?:number;stagger?:number}){
 const reduced=useReducedMotion();
 const label=words.map(w=>w.text).join(' ');
 const children=words.map((w,i)=>{
  const Tag=w.em?motion.em:motion.span;
  return <span key={i} aria-hidden="true" className="blur-word-slot">
   <Tag className="blur-word" initial={reduced?false:{opacity:0,y:12,filter:'blur(8px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} transition={{duration:reduced?0:.6,delay:reduced?0:delay+i*stagger,ease:EASE}}>{w.text}</Tag>
   {i<words.length-1?' ':''}
  </span>;
 });
 return createElement(as,{className},<span className="sr-only">{label}</span>,children);
}
