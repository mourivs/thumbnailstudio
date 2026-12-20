import {useEffect,useRef,useState} from 'react';
import {EdgeBlurMarqueeHero} from '../ui/edge-blur-marquee-hero';
import {useHeroThumbs,HERO_ROWS} from './useHeroThumbs';
import type {Go} from './Shell';
import './hero-reel.css';

// Abertura da Conheça em três tempos, presa na tela e guiada pela rolagem:
// 1) a promessa do estúdio no meio do túnel de thumbnails;
// 2) a câmera se afasta, o túnel aparece inteiro e entra a frase de impacto;
// 3) um mergulho para dentro do centro leva até "Como funciona".
// Com movimento reduzido vira duas telas estáticas.

const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const range=(p:number,a:number,b:number)=>clamp((p-a)/(b-a));
const smooth=(x:number)=>x*x*(3-2*x);
const ROW_SCALE=1.6; // o palco do túnel é 160% da tela: ao afastar, as bordas entram em cena

export function HeroReel(_props:{go?:Go}){
 const rows=useHeroThumbs();
 const root=useRef<HTMLElement>(null),[animated,setAnimated]=useState(false),[vh,setVh]=useState(()=>typeof window==='undefined'?800:window.innerHeight);
 const [phase,setPhase]=useState(0);

 useEffect(()=>{
  const mq=window.matchMedia('(prefers-reduced-motion: no-preference)');
  const update=()=>{setAnimated(mq.matches);setVh(window.innerHeight)};update();
  mq.addEventListener('change',update);window.addEventListener('resize',update);
  return()=>{mq.removeEventListener('change',update);window.removeEventListener('resize',update)};
 },[]);

 useEffect(()=>{
  const el=root.current;if(!el)return;
  if(!animated){for(const k of ['--cam','--oa','--ob','--sb','--veil','--out','--ya','--blur','--enter'])el.style.removeProperty(k);setPhase(0);return}
  let raf=0,last=-1;
  const tick=()=>{raf=0;
   const r=el.getBoundingClientRect(),h=window.innerHeight;
   // Entrada: enquanto a seção sobe, o túnel chega pequeno, como um cartão, e cresce até ocupar a tela.
   const e=smooth(clamp((h-r.top)/h));
   const p=clamp(-r.top/Math.max(1,r.height-h)),q=range(p,.1,1);
   const out=range(q,.12,.42),dive=smooth(range(q,.72,1));
   const cam=(.34+.66*e)*(1-smooth(out)*.4)*(1+dive*dive*3.4);
   const oa=range(p,.0,.1)*(1-range(q,.08,.3)),ob=range(q,.3,.46)*(1-range(q,.78,.94));
   const s=el.style;
   s.setProperty('--enter',e.toFixed(4));
   s.setProperty('--cam',cam.toFixed(4));s.setProperty('--oa',oa.toFixed(3));s.setProperty('--ya',((1-oa)*(q>.05?-60:40)).toFixed(1)+'px');
   s.setProperty('--ob',ob.toFixed(3));s.setProperty('--sb',(1.14-range(q,.3,.46)*.14+dive*.9).toFixed(3));
   s.setProperty('--veil',(.15+range(q,.2,.45)*.45).toFixed(3));s.setProperty('--out',range(q,.8,.95).toFixed(3));
   const ph=q<.3?0:q<.78?1:2;if(ph!==last){last=ph;setPhase(ph)}
  };
  const on=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  tick();window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',on);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',on);window.removeEventListener('resize',on)};
 },[animated]);

 // Cartões dimensionados para seis faixas preencherem o palco ampliado.
 const vw=typeof window==='undefined'?1280:window.innerWidth,stageH=Math.max(480,vh-53),cardW=Math.min(Math.round((stageH*ROW_SCALE/HERO_ROWS-16)*16/9),Math.round(vw*ROW_SCALE/2.3)),cardH=Math.round(cardW*9/16);

 return <section ref={root} className={'hreel'+(animated?' is-animated':'')} aria-label="Apresentação">
  <div className="hreel-stage landing-marquee">
   <div className="hreel-cam" aria-hidden={phase===2}>
    <EdgeBlurMarqueeHero rowImages={rows} rows={HERO_ROWS} directions={['ltr','rtl','ltr','rtl','ltr','rtl']} label="Thumbnails de exemplo geradas para o estúdio, com pessoas fictícias" className="hreel-marquee"
     background="transparent" backdrop={false} maxDpr={.85} samples={8} cardWidth={cardW} cardHeight={cardH} phoneCardWidth={cardW} phoneCardHeight={cardH} cardGap={16} rowGap={16} phoneRowGap={16} rainbow={40} speed={30}/>
   </div>
   <div className="hreel-veil" aria-hidden="true"/>
   <div className="landing-hero hreel-copy hreel-a" aria-hidden={phase!==0}>
    <h2 className="hreel-caps">Thumbnails que param o scroll</h2>
   </div>
   {animated&&<div className="landing-hero hreel-copy hreel-b" aria-hidden={phase!==1}>
    <h2 className="hreel-caps">Todo nicho. Todo estilo. <em>O seu vídeo.</em></h2>
   </div>}
   <div className="hreel-out" aria-hidden="true"/>
   <p className="hreel-credit">Imagens de exemplo geradas por IA para esta página, com pessoas fictícias.</p>
  </div>
  {!animated&&<div className="landing-hero hreel-static"><h2 className="hreel-caps">Todo nicho. Todo estilo. <em>O seu vídeo.</em></h2></div>}
 </section>;
}
