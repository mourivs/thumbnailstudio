import type {CSSProperties, ReactNode} from 'react';

/**
 * Controle deslizante no visual do estúdio: rótulo e valor na mesma linha, trilho cheio até o valor.
 * Continua sendo um <input type="range"> nativo (teclado, leitor de tela e testes funcionam igual).
 */
export function Slider({label,ariaLabel,value,min,max,step=1,onChange,format,icon}:{
 label:string;ariaLabel?:string;value:number;min:number;max:number;step?:number;
 onChange:(value:number)=>void;format?:(value:number)=>string;icon?:ReactNode;
}){
 const p=max>min?((value-min)/(max-min))*100:0;
 return <label className="ts-slider">
  <span className="ts-slider-head">{icon}<span className="ts-slider-label">{label}</span><output className="ts-slider-value">{format?format(value):value}</output></span>
  <input type="range" aria-label={ariaLabel??label} min={min} max={max} step={step} value={value}
   style={{'--p':p+'%'} as CSSProperties} onChange={e=>onChange(+e.target.value)}/>
 </label>;
}

export function ControlGroup({title,children}:{title:string;children:ReactNode}){
 return <section className="ts-group" aria-label={title}><h4 className="ts-group-title">{title}</h4>{children}</section>;
}
