import {motion,useReducedMotion} from 'motion/react';
import type {ReactNode,ElementType} from 'react';

// Entrada suave ao rolar a página (uma vez). Sem movimento reduzido, o conteúdo já aparece completo.
export function Reveal({children,delay=0,y=22,as='div',className}:{children:ReactNode;delay?:number;y?:number;as?:'div'|'section'|'li'|'article';className?:string}){
 const reduced=useReducedMotion();
 const Tag=motion[as] as ElementType;
 if(reduced)return <Tag className={className}>{children}</Tag>;
 return <Tag className={className} initial={{opacity:0,y}} whileInView={{opacity:1,y:0}} viewport={{once:true,margin:'0px 0px -8% 0px'}} transition={{duration:.6,delay,ease:[0.22,1,0.36,1]}}>{children}</Tag>;
}
