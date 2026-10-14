import {animate,useReducedMotion} from 'motion/react';
import {useEffect,useRef} from 'react';

// Adaptado de "Number Ticker" (21st.dev, danielpetho): conta até o valor. Sem movimento: valor direto.
export function NumberTicker({value,duration=.9,className}:{value:number;duration?:number;className?:string}){
 const ref=useRef<HTMLSpanElement>(null),previous=useRef(0),reduced=useReducedMotion();
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  if(reduced||previous.current===value){el.textContent=String(value);previous.current=value;return}
  const controls=animate(previous.current,value,{duration,ease:[0.22,1,0.36,1],onUpdate:v=>{el.textContent=String(Math.round(v))}});
  previous.current=value;
  return()=>controls.stop();
 },[value,duration,reduced]);
 return <span ref={ref} className={className} style={{fontVariantNumeric:'tabular-nums'}}>{value}</span>;
}
