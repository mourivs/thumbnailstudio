// Partes do site carregadas sempre (rodapé e 404). As páginas maiores ficam em Pages.tsx, sob demanda.
import {useEffect,type MouseEvent,type ReactNode} from 'react';
import {ArrowRight,Compass,FolderOpen,Gauge,LifeBuoy,Sparkles,type LucideIcon} from 'lucide-react';
import {site} from '../../lib/site';

export type Go=(e:MouseEvent<HTMLAnchorElement>,view:string)=>void;
export const L=({to,go,className,children}:{to:string;go:Go;className?:string;children:ReactNode})=>
 <a href={to==='home'?'/':'/?view='+to} className={className} onClick={e=>go(e,to)}>{children}</a>;

const lost:[string,string,string,LucideIcon][]=[['home','Estúdio','Comece uma thumbnail nova',Sparkles],['projects','Projetos','Abra o que você já salvou',FolderOpen],['references','Referências','Navegue por nicho e país',Compass],['precos','Planos','Créditos diários e limites',Gauge],['ajuda','Ajuda','Perguntas frequentes',LifeBuoy]];

export function NotFound({go}:{go:Go}){
 // Página de erro não deve ser indexada; a tag sai quando o usuário navega para outra tela.
 useEffect(()=>{const m=document.createElement('meta');m.name='robots';m.content='noindex';document.head.appendChild(m);return()=>m.remove();},[]);
 const asked=(location.pathname+location.search).slice(0,80);
 return <main className="site-page nf-page">
  <figure className="nf-thumb" aria-hidden="true">
   <span className="nf-code">404</span>
   <span className="nf-headline">SUMIU<br/>DO FEED?</span>
   <span className="nf-time">0:00</span>
  </figure>
  <div className="nf-copy">
   <p className="eyebrow">Erro 404</p>
   <h1>Esta página não existe</h1>
   <p>O endereço <code>{asked}</code> pode ter mudado ou estar incompleto. Seus projetos continuam salvos.</p>
   <L to="home" go={go} className="primary-button">Voltar ao estúdio<ArrowRight size={16}/></L>
  </div>
  <nav className="nf-links" aria-label="Atalhos">
   {lost.map(([to,label,hint,Icon])=><L key={to} to={to} go={go}><Icon size={16} aria-hidden="true"/><span><strong>{label}</strong><small>{hint}</small></span></L>)}
  </nav>
 </main>;
}

export function SiteFooter({go}:{go:Go}){
 return <footer className="site-footer">
  <span>© {new Date().getFullYear()} {site.name}</span>
  <nav aria-label="Rodapé">
   <L to="inicio" go={go}>Conheça</L><L to="precos" go={go}>Planos</L><L to="ajuda" go={go}>Ajuda</L>
   <L to="privacidade" go={go}>Privacidade</L><L to="termos" go={go}>Termos</L>
   {site.supportEmail&&<a href={'mailto:'+site.supportEmail}>Contato</a>}
   {site.social.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener">{s.label}</a>)}
  </nav>
 </footer>;
}

