import {useEffect} from 'react';

// Adaptado de "Spotlight Card" (21st.dev, preetsuthar17): um brilho coral segue o ponteiro sobre qualquer
// elemento com a classe .spot. Um único ouvinte global; só mouse/caneta; sem movimento reduzido não faz nada.
export function SpotlightLayer(){
 useEffect(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,target:HTMLElement|null=null,x=0,y=0;
  const apply=()=>{raf=0;if(!target)return;const r=target.getBoundingClientRect();target.style.setProperty('--sx',(x-r.left).toFixed(0)+'px');target.style.setProperty('--sy',(y-r.top).toFixed(0)+'px')};
  const move=(e:PointerEvent)=>{
    if(reduced.matches||e.pointerType==='touch')return;
    const el=(e.target as Element|null)?.closest?.('.spot,.panel') as HTMLElement|null;
    if(!el)return;target=el;x=e.clientX;y=e.clientY;if(!raf)raf=requestAnimationFrame(apply);
  };
  document.addEventListener('pointermove',move,{passive:true});
  return()=>{document.removeEventListener('pointermove',move);if(raf)cancelAnimationFrame(raf)};
 },[]);
 return null;
}
