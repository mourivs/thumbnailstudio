import {useMemo} from 'react';
import type {EdgeBlurMarqueeImage} from '../ui/edge-blur-marquee-hero';
import {heroThumbs} from './heroThumbs';

export const HERO_ROWS=6;

// Distribui as thumbnails em 6 faixas, alternando nichos para não repetir vizinhos.
export function useHeroThumbs(){
 return useMemo(()=>{
  const byNiche=new Map<string,typeof heroThumbs>();
  for(const t of heroThumbs){const l=byNiche.get(t.niche)??[];l.push(t);byNiche.set(t.niche,l)}
  const order:typeof heroThumbs=[],lists=[...byNiche.values()];
  for(let i=0;order.length<heroThumbs.length;i++)for(const l of lists)if(l[i])order.push(l[i]);
  const rows:EdgeBlurMarqueeImage[][]=Array.from({length:HERO_ROWS},()=>[]);
  order.forEach((t,i)=>rows[i%HERO_ROWS].push({src:`/hero/${t.id}.webp`,alt:t.title?`Thumbnail de exemplo: ${t.title.replace('\n',' ')}`:`Thumbnail de exemplo de jogo`,title:t.title,fx:t.fx,accent:t.accent,align:t.align}));
  return rows;
 },[]);
}
