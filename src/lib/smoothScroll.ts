import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import {useEffect} from 'react';

// Rolagem suave (Lenis) só onde for pedido, hoje a Conheça. Roda sobre a rolagem nativa:
// position: sticky, âncoras e leitores de tela continuam funcionando, e com
// "reduzir movimento" o Lenis desliga a suavização sozinho.
let current:Lenis|null=null;
export const smoothScroller=()=>current;

// Rola até uma posição: suave pelo Lenis quando ativo, nativo nos outros casos.
export function scrollToY(y:number){if(current)current.scrollTo(y,{duration:1.1});else window.scrollTo({top:y,behavior:'smooth'})}

export function useSmoothScroll(enabled=true){
 useEffect(()=>{
  if(!enabled)return;
  const lenis=new Lenis({autoRaf:true,lerp:.085,wheelMultiplier:.9,anchors:true,allowNestedScroll:true,stopInertiaOnNavigate:true});
  current=lenis;
  return()=>{lenis.destroy();if(current===lenis)current=null};
 },[enabled]);
}
