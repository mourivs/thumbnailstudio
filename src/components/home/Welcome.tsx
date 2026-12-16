import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,ArrowRight,Briefcase,Check,Clapperboard,Compass,Palette,PenTool,Sparkles,Users,UserRound,X} from 'lucide-react';
import {saveWelcome,welcomeCountries,welcomeNiches,type WelcomeAnswers,type WelcomeCraft,type WelcomeUse} from '../../lib/welcome';
import {loadFeed,type FeedPrefs} from '../../lib/feed';
import {Flag} from './Flag';
import './welcome-fonts.css';

const uses:{id:WelcomeUse;label:string;hint:string;icon:typeof Clapperboard}[]=[
 {id:'own',label:'Meu canal',hint:'Faço as thumbnails dos meus vídeos.',icon:Clapperboard},
 {id:'clients',label:'Canais de clientes',hint:'Edito ou crio thumbnails para outros criadores.',icon:Briefcase},
 {id:'team',label:'Equipe ou agência',hint:'Várias pessoas, vários canais.',icon:Users},
 {id:'explore',label:'Só conhecendo',hint:'Quero ver como funciona primeiro.',icon:Compass},
];
const crafts:{id:WelcomeCraft;label:string;hint:string;icon:typeof Clapperboard}[]=[
 {id:'scratch',label:'Faço do zero',hint:'Photoshop, Canva, Figma ou parecido.',icon:PenTool},
 {id:'ai',label:'Já uso IA',hint:'Gero imagens e ajusto depois.',icon:Sparkles},
 {id:'hire',label:'Contrato alguém',hint:'Um designer faz para mim.',icon:UserRound},
 {id:'new',label:'Ainda não faço',hint:'Estou começando agora.',icon:Palette},
];
const MAX_NICHES=3;
const joinPt=(l:string[])=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l[l.length-1];

/**
 * Welcome de primeira visita: quatro perguntas que definem o acervo de referências (país e nicho),
 * os atalhos do briefing e a saudação. Tudo fica neste navegador e pode ser refeito depois.
 */
// Frase de exemplo no estilo de thumbnail de cada nicho (só decoração; o nome do nicho é o rótulo acessível).
const NICHE_LOOKS:Record<string,{line:string;font:string;style:string}>={
 'Gameplay':{line:'ZEREI SEM MORRER',font:'"Anton"',style:'yellow'},
 'IRL':{line:'24H NA RUA',font:'"Bebas Neue"',style:'white'},
 'Vlog':{line:'mudei de vida',font:'"Permanent Marker"',style:'hand'},
 'Humor':{line:'NÃO AGUENTEI 😂',font:'"Luckiest Guy"',style:'tilt'},
 'Desafios':{line:'ÚLTIMO A SAIR',font:'"Anton"',style:'red'},
 'Música':{line:'REAGI AO HIT',font:'"Bungee"',style:'neon'},
 'Infantil':{line:'SURPRESA!',font:'"Titan One"',style:'candy'},
 'Esportes':{line:'GOL DE PLACA',font:'"Oswald"',style:'sport'},
 'Educação':{line:'EM 5 MINUTOS',font:'"Archivo Black"',style:'clean'},
 'Culinária & DIY':{line:'R$5 vs R$500',font:'"Lilita One"',style:'duo'},
 'Filmes & Séries':{line:'FINAL EXPLICADO',font:'"Cinzel"',style:'cinema'},
 'Notícias & TV':{line:'URGENTE',font:'"Russo One"',style:'news'},
};
export function Welcome({onDone,saveFeed}:{onDone:()=>void;saveFeed:(f:FeedPrefs)=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [step,setStep]=useState(0),[dir,setDir]=useState<1|-1>(1);
 const [a,setA]=useState<WelcomeAnswers>({use:null,niches:[],countries:[],craft:null});
 useEffect(()=>{const el=ref.current!;if(!el.open)el.showModal();return()=>{if(el.open)el.close()}},[]);
 useEffect(()=>{ref.current?.querySelector<HTMLElement>('#wel-title')?.focus({preventScroll:true})},[step]);

 const total=4,last=step===total;
 const go=(n:number)=>{setDir(n>step?1:-1);setStep(n)};
 const skip=()=>{saveWelcome({...a,skipped:true});onDone()};
 const finish=()=>{
  saveWelcome(a);
  if(a.niches.length||a.countries.length){const f=loadFeed();saveFeed({...f,countries:a.countries,niches:a.niches,done:true,on:true})}
  onDone();
 };
 const toggle=(k:'niches'|'countries',v:string,max=99)=>setA(p=>{const has=p[k].includes(v);if(!has&&p[k].length>=max)return p;return {...p,[k]:has?p[k].filter(x=>x!==v):[...p[k],v]}});
 const canNext=[Boolean(a.use),a.niches.length>0,a.countries.length>0,Boolean(a.craft)][step]??true;

 const choice=<T extends string>(list:{id:T;label:string;hint:string;icon:typeof Clapperboard}[],value:T|null,set:(v:T)=>void)=>
  <div className="wel-cards" role="radiogroup">{list.map(({id,label,hint,icon:Icon},i)=><button key={id} type="button" role="radio" aria-checked={value===id} className={'wel-card'+(value===id?' is-on':'')} style={{'--i':i} as React.CSSProperties}
   onClick={()=>{set(id);window.setTimeout(()=>go(step+1),260)}}><span className="wel-card-icon"><Icon size={20}/></span><strong>{label}</strong><small>{hint}</small><i className="wel-tick" aria-hidden="true"><Check size={12} strokeWidth={3}/></i></button>)}</div>;

 const chips=(k:'niches'|'countries',list:{v:string;label:ReactNode}[],max?:number)=>
  <div className="wel-chips">{list.map(({v,label},i)=>{const on=a[k].includes(v),full=!on&&max!==undefined&&a[k].length>=max;
   return <button key={v} type="button" aria-pressed={on} disabled={full} className={'wel-chip'+(on?' is-on':'')} style={{'--i':i} as React.CSSProperties} onClick={()=>toggle(k,v,max)}>{on&&<Check size={13} strokeWidth={3}/>}{label}</button>})}</div>;

 const screens:[string,string,ReactNode][]=[
  ['Para que você vai usar o estúdio?','Isso muda os atalhos e o que aparece primeiro.',choice(uses,a.use,v=>setA(p=>({...p,use:v})))],
  [a.use==='clients'||a.use==='team'?'Em quais nichos estão os canais?':'Qual é o seu nicho?',`Escolha até ${MAX_NICHES}. As referências desses nichos aparecem primeiro.`,<div className="wel-niche-grid">{welcomeNiches.map((n,i)=>{const on=a.niches.includes(n),full=!on&&a.niches.length>=MAX_NICHES,look=NICHE_LOOKS[n];return <button key={n} type="button" aria-pressed={on} aria-label={n} disabled={full} className={'wel-niche'+(on?' is-on':'')} style={{'--i':i} as React.CSSProperties} onClick={()=>toggle('niches',n,MAX_NICHES)}><span className={'wel-niche-art look-'+look.style} aria-hidden="true"><b style={{fontFamily:look.font}}>{look.line}</b></span><span className="wel-niche-name">{on&&<Check size={13} strokeWidth={3}/>}{n}</span></button>})}</div>],
  ['Para qual público você publica?','Mostramos referências dos maiores canais desses países.',chips('countries',welcomeCountries.map(c=>({v:c.name,label:<><Flag code={c.code}/>{c.name}</>})))],
  ['Como você faz thumbnails hoje?','Sem resposta certa: ajuda a explicar só o que for novo para você.',choice(crafts,a.craft,v=>setA(p=>({...p,craft:v})))],
 ];

 return <dialog ref={ref} className="welcome" aria-labelledby="wel-title" onCancel={e=>{e.preventDefault();skip()}}>
  <div className="wel-shell">
   <header className="wel-top">
    <div className="wel-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(step,total)} aria-label="Progresso do welcome"><i style={{width:`${Math.min(step,total)/total*100}%`}}/></div>
    <span className="wel-count">{last?'Pronto':`${step+1} de ${total}`}</span>
    {!last&&<button type="button" className="wel-skip" onClick={skip}>Pular<X size={14}/></button>}
   </header>

   <div className={'wel-body '+(dir>0?'is-fwd':'is-back')} key={step}>
    {!last?<>
     <p className="wel-eyebrow">Bem-vindo ao Thumbnail Studio</p>
     <h2 id="wel-title" tabIndex={-1}>{screens[step][0]}</h2>
     <p className="wel-sub">{screens[step][1]}</p>
     {screens[step][2]}
    </>:<div className="wel-done">
     <span className="wel-done-mark"><Check size={26} strokeWidth={2.6}/></span>
     <h2 id="wel-title" tabIndex={-1}>Seu estúdio está pronto.</h2>
     <p className="wel-sub">{a.niches.length?<>Referências de <b>{joinPt(a.niches)}</b></>:'Referências de todos os nichos'}{a.countries.length?<> de canais de <b>{joinPt(a.countries)}</b></>:''} vão aparecer primeiro. Você muda isso quando quiser em <b>Personalizar</b>.</p>
    </div>}
   </div>

   <footer className="wel-foot">
    {step>0?<button type="button" className="outline-button" onClick={()=>go(step-1)}><ArrowLeft size={16}/>Voltar</button>:<span/>}
    {last?<button type="button" className="primary-button" onClick={finish}>Começar a criar<ArrowRight size={16}/></button>
     :<button type="button" className="primary-button" disabled={!canNext} onClick={()=>go(step+1)}>Continuar<ArrowRight size={16}/></button>}
   </footer>
  </div>
 </dialog>;
}
