import {useEffect,useRef,useState,type ReactNode,type CSSProperties} from 'react';
import {ArrowRight,Pause,Play} from 'lucide-react';
import {SocialIcon} from '../settings/SocialIcon';
import {L,type Go} from './Shell';
import './home-intro.css';

// Parte informativa da home, antes do túnel de thumbnails.
// Cada bloco lê a própria posição na tela e escreve --p (0 → 1) para o CSS animar.
// Com movimento reduzido nada é preso à rolagem: tudo aparece parado.

const clamp=(v:number)=>Math.min(1,Math.max(0,v));
function useReduced(){
 const [r,setR]=useState(()=>typeof window!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const mq=matchMedia('(prefers-reduced-motion: reduce)');const f=()=>setR(mq.matches);mq.addEventListener('change',f);return()=>mq.removeEventListener('change',f)},[]);
 return r;
}
// Progresso do elemento: 0 quando o topo entra por baixo, 1 quando o fim sai por cima (ou o trecho preso acaba).
function useScrollVar(mode:'pin'|'pass'='pass'){
 const ref=useRef<HTMLElement>(null);const reduced=useReduced();
 useEffect(()=>{const el=ref.current;if(!el)return;if(reduced){el.style.setProperty('--p','1');return}
  let raf=0;const tick=()=>{raf=0;const r=el.getBoundingClientRect(),h=innerHeight;
   const p=mode==='pin'?clamp(-r.top/Math.max(1,r.height-h)):clamp((h-r.top)/(h+r.height));
   el.style.setProperty('--p',p.toFixed(4))};
  const on=()=>{if(!raf)raf=requestAnimationFrame(tick)};tick();
  addEventListener('scroll',on,{passive:true});addEventListener('resize',on);
  return()=>{cancelAnimationFrame(raf);removeEventListener('scroll',on);removeEventListener('resize',on)}},[reduced,mode]);
 return ref;
}

// Vídeo mudo que toca sozinho na tela; tem botão de pausar (WCAG 2.2.2). Com movimento reduzido, só toca se a pessoa pedir.
function Clip({src,poster,label}:{src:string;poster:string;label:string}){
 const ref=useRef<HTMLVideoElement>(null);const reduced=useReduced();
 const [paused,setPaused]=useState(reduced),[playing,setPlaying]=useState(false);
 const want=useRef(!reduced);want.current=!paused;
 useEffect(()=>{const v=ref.current;if(!v)return;
  const io=new IntersectionObserver(([e])=>{if(e.isIntersecting&&want.current){v.preload='auto';void v.play().catch(()=>{})}else v.pause()},{threshold:.35});
  io.observe(v);return()=>io.disconnect()},[]);
 const toggle=()=>{const v=ref.current;if(!v)return;if(v.paused){setPaused(false);v.preload='auto';void v.play().catch(()=>{})}else{setPaused(true);v.pause()}};
 return <div className="hi-video-wrap">
  <video ref={ref} className="hi-video" src={src} poster={poster} muted loop playsInline preload="none" aria-label={label} disablePictureInPicture onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
  <button type="button" className="hi-video-toggle" onClick={toggle} aria-label={playing?'Pausar vídeo: '+label:'Tocar vídeo: '+label}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
 </div>;
}

function Words({text}:{text:string}){
 const words=text.split(' ');
 return <>{words.map((w,i)=><span key={i} className="hi-w" style={{'--i':i/(words.length-1)} as CSSProperties}>{w} </span>)}</>;
}

const clips:{key:string;n:string;title:ReactNode;body:string;src:string;poster:string;label:string}[]=[
 {key:'a',n:'Descreva',title:<>Conte o vídeo.<br/>Escolha o estilo.</>,body:'Uma frase sobre o vídeo e uma referência do acervo. Antes de gerar, você vê o custo e confirma. Nada é cobrado sem o seu ok.',src:'/home/clip-a.mp4',poster:'/home/clip-a.jpg',label:'Gravação do estúdio: descrevendo o vídeo e escolhendo uma referência'},
 {key:'b',n:'Edite',title:<>O texto é seu.<br/>Em camadas.</>,body:'O título fica numa camada separada da imagem. Troque a frase, a fonte e o estilo quantas vezes quiser, sem gastar crédito.',src:'/home/clip-b.mp4',poster:'/home/clip-b.jpg',label:'Gravação do editor: adicionando um título e trocando os estilos'},
 {key:'c',n:'Finalize',title:<>Compare.<br/>Exporte.</>,body:'Cada versão fica guardada. Compare lado a lado e baixe em até 4K, sem marca d’água.',src:'/home/clip-c.mp4',poster:'/home/clip-c.jpg',label:'Gravação do editor: comparando versões e abrindo a exportação'},
];

export function HomeIntro({go}:{go:Go}){
 const top=useScrollVar('pin'),manifesto=useScrollVar('pin'),maker=useScrollVar();
 return <div className="hi">
  <section ref={top} className="hi-top" aria-labelledby="hi-title">
   <div className="hi-top-stage">
    <div className="hi-top-copy">
     <p className="hi-kicker">Estúdio de thumbnails para YouTube</p>
     <h1 id="hi-title" className="hi-wordmark">Thumbnail<br/><em>Studio</em></h1>
     <p className="hi-lead">Descreva o vídeo, a IA cria a imagem e você finaliza o texto em camadas. Tudo no mesmo lugar.</p>
     <div className="hi-cta"><L to="entrar" go={go} className="primary-button hi-go">Começar grátis<ArrowRight size={17}/></L><L to="precos" go={go} className="hi-link">Ver planos</L></div>
     <p className="hi-note">3 créditos por dia no plano grátis · sem cartão</p>
    </div>
    <div className="hi-device">
     <div className="hi-device-glow" aria-hidden="true"/>
     <div className="hi-device-frame"><Clip src="/home/clip-b.mp4" poster="/home/clip-b.jpg" label="Gravação do editor do Thumbnail Studio"/></div>
    </div>
   </div>
  </section>

  <section ref={manifesto} className="hi-manifesto" aria-label="Para que serve">
   <div className="hi-manifesto-stage">
    <p className="hi-manifesto-text"><Words text="Um bom vídeo merece uma capa que faça a pessoa parar. O Thumbnail Studio junta referência, IA e edição manual num lugar só, e o texto continua editável até o fim."/></p>
   </div>
  </section>

  <section className="hi-clips" aria-labelledby="hi-clips-title">
   <h2 id="hi-clips-title" className="hi-section-title">Como usa, em três passos.</h2>
   {clips.map((c,i)=><article key={c.key} className={'hi-clip'+(i%2?' is-flip':'')}>
    <div className="hi-clip-copy"><p className="hi-step"><span>{String(i+1).padStart(2,'0')}</span>{c.n}</p><h3>{c.title}</h3><p>{c.body}</p></div>
    <div className="hi-clip-media"><Clip src={c.src} poster={c.poster} label={c.label}/></div>
   </article>)}
  </section>

  <section ref={maker} className="hi-maker" aria-labelledby="hi-maker-title">
   <div className="hi-maker-card keep-colors">
    <div className="hi-maker-mark" aria-hidden="true">GM</div>
    <div>
     <p className="hi-kicker">Quem está por trás</p>
     <h2 id="hi-maker-title">Feito por Gabriel Moura.</h2>
     <p className="hi-maker-text">Criador de conteúdo e editor. O Thumbnail Studio nasceu da rotina de quem posta toda semana e precisa de uma capa forte sem abrir três programas.</p>
     <a className="hi-handle" href="https://www.youtube.com/@mourivs" target="_blank" rel="noopener noreferrer"><SocialIcon social="youtube" size={18}/>@mourivs</a>
    </div>
   </div>
  </section>
 </div>;
}
