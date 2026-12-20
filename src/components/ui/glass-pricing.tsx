/**
 * Cartões de plano em vidro — estrutura adaptada de "Vitra Glass Pricing" (Code and Chill, via 21st.dev).
 * Mantido: vidro com borda iridescente girando, inclinação com brilho seguindo o ponteiro, entrada escalonada.
 * Removido: foto de fundo externa, odômetro e alternância mensal/anual (preços ainda não definidos).
 * Paleta grafite e coral do estúdio; tudo parado com movimento reduzido ou toque.
 */
import {useEffect,useState,type CSSProperties,type PointerEvent,type ReactNode} from 'react';
import {motion,useReducedMotion,useSpring} from 'motion/react';
import {Check} from 'lucide-react';

export interface GlassPlan {id:string;name:string;price:string;features:string[];popular?:boolean;cta:ReactNode}

function useFinePointer(){const [f,setF]=useState(false);useEffect(()=>{const mq=window.matchMedia('(hover: hover) and (pointer: fine)');const on=()=>setF(mq.matches);on();mq.addEventListener('change',on);return()=>mq.removeEventListener('change',on)},[]);return f}

function PlanCard({plan,index,tilt}:{plan:GlassPlan;index:number;tilt:boolean}){
 const rx=useSpring(0,{stiffness:120,damping:20}),ry=useSpring(0,{stiffness:120,damping:20}),gx=useSpring(0,{stiffness:260,damping:30}),gy=useSpring(0,{stiffness:260,damping:30});
 const [glare,setGlare]=useState(false);
 const move=(e:PointerEvent<HTMLElement>)=>{if(!tilt)return;const r=e.currentTarget.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;
  ry.set((px-.5)*9);rx.set((.5-py)*7);gx.set(e.clientX-r.left);gy.set(e.clientY-r.top);if(!glare)setGlare(true)};
 const leave=()=>{rx.set(0);ry.set(0);setGlare(false)};
 return <li className={'gp-slot'+(plan.popular?' is-popular':'')} data-plan={plan.id} style={{'--gp-d':`${.1+index*.12}s`} as CSSProperties} onPointerMove={move} onPointerLeave={leave}>
  <motion.article className="gp-card" aria-labelledby={'gp-'+plan.id} style={{rotateX:rx,rotateY:ry,transformPerspective:1100}}>
   <div className="gp-rim" aria-hidden="true"><i/></div>
   <div className="gp-sheen" aria-hidden="true"/>
   <motion.div className="gp-glare" aria-hidden="true" style={{x:gx,y:gy}} animate={{opacity:glare?1:0}} transition={{duration:.5}}/>
   {plan.popular&&<span className="gp-pop">Recomendado</span>}
   <header><h2 id={'gp-'+plan.id}>{plan.name}</h2><p className="gp-price">{plan.price}</p></header>
   <hr className="gp-rule"/>
   <ul className="gp-feats">{plan.features.map((f,j)=><li key={f} style={{'--gp-d':`${.35+index*.12+j*.04}s`} as CSSProperties}><span><Check size={12} strokeWidth={2.4}/></span>{f}</li>)}</ul>
   <div className="gp-cta">{plan.cta}</div>
  </motion.article>
 </li>;
}

export function GlassPricing({plans}:{plans:GlassPlan[]}){
 const reduce=useReducedMotion()??false,fine=useFinePointer();
 return <ul className={'gp-grid'+(reduce?' gp-still':'')}>{plans.map((p,i)=><PlanCard key={p.id} plan={p} index={i} tilt={fine&&!reduce}/>)}</ul>;
}
