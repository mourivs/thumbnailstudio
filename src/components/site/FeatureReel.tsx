import {useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Lock} from 'lucide-react';
import {heroThumbs} from './heroThumbs';
import {fontCatalog} from '../../lib/fonts';
import {presets} from '../../lib/model';
import './feature-reel.css';

// Recursos da Conheça: um rolo horizontal preso na tela. A rolagem empurra os capítulos;
// quando um capítulo chega ao centro ele recebe "on" e a animação dele toca inteira,
// mesmo que a pessoa role rápido. Em telas estreitas ou com movimento reduzido vira
// uma lista vertical, e cada capítulo anima ao entrar na tela.

const img=(id:string)=>`/hero/${id}.webp`;

const fontSamples:[string,string][]=[['"Anton", sans-serif','fs-stroke'],['"Bebas Neue", sans-serif','fs-box'],['"Oswald", sans-serif','fs-shadow'],['"Archivo Black", sans-serif','fs-grad']];

const niches=[...new Set(heroThumbs.map(t=>t.niche))];
const countries=['Brasil','Estados Unidos','Espanha','México','França'];
const sizes=['Grandes','Em alta','Novos','Favoritos'];

// Biblioteca de exemplo: os filtros trocam as imagens da grade, mas não filtram nada de verdade.
function LibDemo(){
 const [n,setN]=useState(0),[c,setC]=useState(0),[s,setS]=useState(0),[last,setLast]=useState('n');
 const shown=useMemo(()=>{
  const niche=niches[n%niches.length],main=heroThumbs.filter(t=>t.niche===niche),rest=heroThumbs.filter(t=>t.niche!==niche);
  const seed=c*7+s*13,pick=rest.filter((_,i)=>(i+seed)%5===0).slice(0,2);
  const list=[...main,...pick];const k=(c+s)%list.length;return list.slice(k).concat(list.slice(0,k)).slice(0,6);
 },[n,c,s]);
 const facets:[string,string,string,()=>void][]=[
  ['n','Nicho',niches[n%niches.length],()=>{setN(v=>v+1);setLast('n')}],
  ['c','País',countries[c%countries.length],()=>{setC(v=>v+1);setLast('c')}],
  ['s','Canal',sizes[s%sizes.length],()=>{setS(v=>v+1);setLast('s')}],
 ];
 return <div className="fr-lib">
  <div className="fr-lib-grid" aria-hidden="true">{shown.map((t,k)=><img key={t.id+'-'+n+'-'+c+'-'+s} src={img(t.id)} alt="" loading="lazy" style={{'--k':k} as CSSProperties}/>)}</div>
  <div className="lib-facets" role="group" aria-label="Filtros de exemplo: trocam as imagens, não filtram nada">{facets.map(([key,label,value,fn])=>
   <button key={key} type="button" className={last===key?'on':''} onClick={fn} aria-label={`${label}: ${value}. Trocar`}><small>{label}</small><b key={value}>{value}</b></button>)}</div>
 </div>;
}

interface Chapter{key:string;title:string;text:string;detail:string;art:ReactNode}
const chapters:Chapter[]=[
 {key:'fonts',title:`${fontCatalog.length} fontes, ${presets.length} estilos.`,text:'O texto vem em camadas, nunca queimado na imagem. Troque fonte, cor, contorno e posição quando quiser.',detail:'Contorno · caixa · sombra · degradê',
  art:<div className="fr-fonts keep-colors"><img src={img('food3')} alt="" loading="lazy"/>{fontSamples.map(([f,c],k)=><span key={c} className={c} style={{fontFamily:f,'--k':k} as CSSProperties}>PIZZA GIGANTE</span>)}</div>},
 {key:'face',title:'Seu rosto fica de fora.',text:'Na correção por área, o rosto é detectado no seu navegador e fica fora da máscara. Só o que você marcou muda.',detail:'Detecção local · máscara por área',
  art:<div className="fr-face keep-colors"><div className="fr-face-cam"><img src={img('food1')} alt="" loading="lazy"/><i className="fr-ring"/><i className="fr-area"/></div>
   <b className="fr-tag fr-tag-face">rosto preservado</b><b className="fr-tag fr-tag-area">área corrigida</b></div>},
 {key:'res',title:'De 720p a 4K.',text:'Hoje até 4K para todos. Quando as assinaturas abrirem, o 4K fica nos planos Intermediário e Avançado. O texto continua editável.',detail:'720p · 1080p · 1440p · 4K',
  art:<div className="fr-res keep-colors"><img src={img('sport1')} alt="" loading="lazy"/><div className="fr-res-ladder">{['720p','1080p','1440p','4K'].map((l,k)=><span key={l} style={{'--k':k} as CSSProperties}>{l}</span>)}</div></div>},
 {key:'vers',title:'Toda versão fica guardada.',text:'Mude a cor, o texto, o enquadramento. Compare lado a lado e volte para qualquer versão quando quiser.',detail:'Histórico · comparar · desfazer',
  art:<div className="fr-vers keep-colors">{[['v1','Original',''],['v2','Cor ajustada',''],['v3','Com título','NÃO ACREDITO'],['v4','Novo corte','NÃO ACREDITO']].map(([v,label,text],k)=>
   <figure key={v} className={'fr-v'+(k+1)} style={{'--k':k} as CSSProperties}><img src={img('game2')} alt="" loading="lazy"/>{text&&<span>{text}</span>}<figcaption>{v} · {label}</figcaption></figure>)}</div>},
 {key:'priv',title:'Privado por padrão.',text:'Seus projetos, fotos e versões são só seus. Nada é publicado sem uma ação sua.',detail:'Projetos privados · você decide o que sai',
  art:<div className="fr-priv keep-colors">{['vlog1','sport3','humor2','chal2','food4','game4'].map((id,k)=><figure key={id} style={{'--k':k} as CSSProperties}><img src={img(id)} alt="" loading="lazy"/></figure>)}<div className="fr-lock"><Lock size={40} strokeWidth={1.7}/><span>Só você vê</span></div></div>},
 {key:'lib',title:'Comece de um estilo que já funciona.',text:'Thumbnails de canais grandes, organizadas por nicho, país e canal. Escolha uma e o estúdio segue a linguagem dela.',detail:'Clique nos filtros para trocar os exemplos',
  art:<LibDemo/>},
];

const DWELL=.72;
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=(x:number)=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;

export function FeatureReel(){
 const root=useRef<HTMLElement>(null),track=useRef<HTMLDivElement>(null),panels=useRef<(HTMLElement|null)[]>([]);
 const [pinned,setPinned]=useState(false);
 const N=chapters.length;

 useEffect(()=>{
  const mq=window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
  const update=()=>setPinned(mq.matches);update();mq.addEventListener('change',update);return()=>mq.removeEventListener('change',update);
 },[]);

 // Fora do modo preso: cada capítulo liga quando entra na tela.
 useEffect(()=>{
  if(pinned)return;const tr=track.current;if(tr)tr.style.transform='';
  if(typeof IntersectionObserver==='undefined'){panels.current.forEach(p=>p?.classList.add('on'));return}
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)e.target.classList.add('on')},{threshold:.45});
  panels.current.forEach(p=>p&&io.observe(p));return()=>io.disconnect();
 },[pinned]);

 useEffect(()=>{
  if(!pinned)return;const el=root.current,tr=track.current;if(!el||!tr)return;
  let raf=0,step=0;
  const measure=()=>{const first=panels.current[0];step=first?first.offsetWidth+64:0};measure();
  const tick=()=>{raf=0;
   const r=el.getBoundingClientRect(),p=clamp(-r.top/Math.max(1,r.height-window.innerHeight));
   const raw=p*N,i=Math.min(N-1,Math.floor(raw)),f=raw-i,pos=i<N-1?i+ease(clamp((f-DWELL)/(1-DWELL))):N-1;
   tr.style.transform=`translate3d(${(-pos*step).toFixed(1)}px,0,0)`;el.style.setProperty('--p',p.toFixed(4));
   panels.current.forEach((pl,j)=>{if(!pl)return;const d=Math.abs(pos-j);pl.style.setProperty('--a',(1-clamp(d)).toFixed(3));pl.classList.toggle('on',d<.12)});
  };
  const on=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  const resize=()=>{measure();on()};
  tick();window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',resize);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',on);window.removeEventListener('resize',resize)};
 },[pinned,N]);

 // Foco por teclado num capítulo fora da tela: rola a página até ele (o trilho é movido pela rolagem).
 const focusChapter=(j:number)=>{const el=root.current;if(!pinned||!el)return;
  const top=el.getBoundingClientRect().top+window.scrollY,span=el.offsetHeight-window.innerHeight;
  const y=top+Math.min(1,(j+.02)/N)*span;if(Math.abs(window.scrollY-y)>8)window.scrollTo({top:y,behavior:'instant' as ScrollBehavior})};
 return <section ref={root} className={'freel'+(pinned?' is-pinned':'')} style={{'--n':N} as CSSProperties} aria-labelledby="freel-title">
  <div className="freel-stage">
   <header className="freel-head">
    <div><p className="eyebrow">Recursos</p><h2 id="freel-title">Feito para quem posta toda semana.</h2></div>
    <i className="freel-bar" aria-hidden="true"/>
   </header>
   <div className="freel-view"><div ref={track} className="freel-track">
    {chapters.map((c,j)=><article key={c.key} ref={el=>{panels.current[j]=el}} className={'freel-panel is-'+c.key} aria-labelledby={'fr-h-'+c.key} onFocus={()=>focusChapter(j)}>
     <div className="freel-art" aria-hidden={c.key!=='lib'}>{c.art}</div>
     <div className="freel-copy"><span className="freel-num" aria-hidden="true">{String(j+1).padStart(2,'0')} — {String(N).padStart(2,'0')}</span><h3 id={'fr-h-'+c.key}>{c.title}</h3><p>{c.text}</p><small>{c.detail}</small></div>
    </article>)}
   </div></div>
  </div>
 </section>;
}
