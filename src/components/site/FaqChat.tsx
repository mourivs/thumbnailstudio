import {useEffect,useId,useRef,useState,type KeyboardEvent} from 'react';
import {MessageCircleQuestion} from 'lucide-react';
import './faq.css';

/*
 * FAQ em forma de conversa: no alto, palavras-chave; ao clicar, a conversa sai com um "pop out"
 * e a nova entra com "pop in" (pergunta, digitando, resposta). Setas, Home e End navegam entre as
 * palavras-chave. Sem movimento quando o sistema pede movimento reduzido.
 */
export type Faq=[question:string,answer:string,keyword?:string];

const lead=/^(como|o que|posso|preciso|quanto|quantos|quais|qual|meu|minha|meus|minhas|vocês|voce|você|é|onde|por que|tem|existe|consigo|dá para|da para)\s+/i;
// Sem palavra-chave definida: usa o começo da pergunta, sem a palavra interrogativa.
function keywordOf([q,,k]:Faq){if(k)return k;const words=q.replace(/[?¿!.]/g,'').replace(lead,'').split(/\s+/).slice(0,3).join(' ');return words.charAt(0).toUpperCase()+words.slice(1)}

export function FaqChat({items,label='Perguntas frequentes',start=0}:{items:Faq[];label?:string;start?:number}){
 const [cur,setCur]=useState(Math.min(start,Math.max(0,items.length-1)));
 const [shown,setShown]=useState(cur);
 const [phase,setPhase]=useState<'idle'|'out'|'typing'>('idle');
 const chips=useRef<(HTMLButtonElement|null)[]>([]),thread=useRef<HTMLDivElement>(null),timers=useRef<number[]>([]);
 const id=useId();
 useEffect(()=>{setCur(c=>Math.min(c,Math.max(0,items.length-1)));setShown(c=>Math.min(c,Math.max(0,items.length-1)))},[items.length]);
 useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);
 const pick=(i:number,focus=false)=>{if(i===cur||i<0||i>=items.length)return;setCur(i);if(focus)chips.current[i]?.focus();
  timers.current.forEach(clearTimeout);timers.current=[];
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(reduce){setShown(i);setPhase('idle');return}
  setPhase('out');
  timers.current.push(window.setTimeout(()=>{setShown(i);setPhase('typing')},220),window.setTimeout(()=>setPhase('idle'),220+520));
  if(window.matchMedia?.('(max-width:760px)').matches){const r=thread.current?.getBoundingClientRect();if(r&&(r.top<0||r.top>window.innerHeight*.6))thread.current?.scrollIntoView({block:'center',behavior:'smooth'})}};
 const keys=(e:KeyboardEvent)=>{const k=e.key;const n=items.length;
  if(k==='ArrowDown'||k==='ArrowRight'){e.preventDefault();pick((cur+1)%n,true)}
  else if(k==='ArrowUp'||k==='ArrowLeft'){e.preventDefault();pick((cur-1+n)%n,true)}
  else if(k==='Home'){e.preventDefault();pick(0,true)}else if(k==='End'){e.preventDefault();pick(items.length-1,true)}};
 if(!items.length)return null;
 const [q,a]=items[shown];
 return <div className="qa">
  <div className="qa-chips" role="tablist" aria-label={label} onKeyDown={keys}>
   {items.map((item,i)=><button key={item[0]} ref={el=>{chips.current[i]=el}} type="button" role="tab" id={`${id}-t${i}`} aria-controls={`${id}-p`} aria-selected={i===cur} tabIndex={i===cur?0:-1}
    className={'qa-chip'+(i===cur?' on':'')} style={{'--i':i} as React.CSSProperties} onClick={()=>pick(i)} title={item[0]}>{keywordOf(item)}</button>)}
  </div>
  <div ref={thread} className={'qa-thread is-'+phase} role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${cur}`}>
   <div className="qa-head"><MessageCircleQuestion size={16} aria-hidden="true"/><span>Estúdio</span><i className="qa-dot-on" aria-hidden="true"/></div>
   <p key={'q'+shown} className="qa-bubble qa-q">{q}</p>
   <div aria-live="polite">{phase==='typing'?<p className="qa-bubble qa-a qa-typing"><span className="sr-only">Respondendo…</span><i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/></p>:<p key={'a'+shown} className="qa-bubble qa-a">{a}</p>}</div>
  </div>
 </div>;
}
