import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,LogIn,Mail,Compass,Search,ShieldCheck,Sparkles,Type} from 'lucide-react';
import {plans,site,termsAccepted,acceptTerms} from '../../lib/site';
import {useAccount} from '../../lib/account';
import {HomeIntro} from './HomeIntro';
import {fontCatalog} from '../../lib/fonts';
import {presets} from '../../lib/model';
import {HeroReel} from './HeroReel';
import {useSmoothScroll} from '../../lib/smoothScroll';
import {GlassPricing} from '../ui/glass-pricing';
import {L,type Go} from './Shell';
import {FaqChat,type Faq} from './FaqChat';
import {FeatureReel} from './FeatureReel';
import './pricing.css';

// Faixa do hero: thumbnails originais geradas para o projeto (ver heroThumbs.ts).
const how=[
 {n:'01',title:'Descreva o vídeo',text:'Uma frase basta. Anexe fotos, frames ou o roteiro se quiser dar mais contexto.'},
 {n:'02',title:'Escolha a referência',text:'Navegue por thumbnails reais organizadas por nicho, país e canal. A referência guia composição e ritmo, não é copiada.'},
 {n:'03',title:'Gere e ajuste',text:'Uma imagem por pedido confirmado. O texto vem em camadas: troque fonte, cor e posição e exporte em até 4K.'},
];

const faq:Faq[]=[
 ['Preciso saber escrever prompt?','Não. Você descreve o vídeo com suas palavras, escolhe uma referência de estilo e o estúdio monta o pedido.','Prompt'],
 ['Meu rosto fica parecido?','Esse é um requisito de qualidade do estúdio, mas a IA pode errar. Revise cada resultado; você pode proteger o rosto em correções por área e voltar a qualquer versão.','Meu rosto'],
 ['O texto da thumbnail é editável?',`Sim. Textos adicionados no editor são camadas editáveis com ${fontCatalog.length} fontes e ${presets.length} estilos. Texto pedido para a IA desenhar faz parte da imagem.`,'Texto editável'],
 ['O que gasta crédito?','Só gerar ou corrigir com IA, sempre depois da sua confirmação. Editar texto, logo, ajustes e baixar não gastam crédito.','Créditos'],
 ['Meus projetos são públicos?','Não. Projetos são privados por padrão. Nada é publicado sem uma ação sua.','Privacidade'],
 ['Vocês garantem mais visualizações?','Não. Uma boa thumbnail ajuda, mas nenhum serviço pode garantir cliques ou viralização.','Visualizações'],
];

function HowItWorks(){
 const [step,setStep]=useState(0);const refs=useRef<(HTMLLIElement|null)[]>([]);
 // Só para experimentar: o texto e a resolução escolhidos aqui não geram nada.
 const [brief,setBrief]=useState('Provei o hambúrguer mais estranho de Tóquio: pão preto, frango gigante.');const [res,setRes]=useState('4K');
 // O passo só troca quando o texto do card chega no centro da tela (onde fica o palco), nunca no meio do caminho.
 useEffect(()=>{let raf=0;
  const tick=()=>{raf=0;const mid=window.innerHeight/2;let next=0;
   refs.current.forEach((el,i)=>{const t=el?.querySelector('button');if(!t)return;const r=t.getBoundingClientRect();if(r.top+r.height/2<=mid+4)next=i});
   setStep(s=>s===next?s:next)};
  const on=()=>{if(!raf)raf=requestAnimationFrame(tick)};tick();
  window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',on);
  return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',on);window.removeEventListener('resize',on)}},[]);
 return <section className="how" aria-labelledby="how-title">
  <div className="how-intro"><p className="eyebrow">Como funciona</p><h2 id="how-title">Do briefing à thumbnail editável, em três passos.</h2></div>
  <div className="how-grid">
   <div className={'how-stage s'+step}>
    <div className="how-frame keep-colors">
     <img src="/assets/burger-demo.png" alt="" className="how-img" width={1672} height={941}/>
     <div className="how-guides" aria-hidden="true"><i/><i/><i/><i/><b className="how-box how-box-a">objeto</b><b className="how-box how-box-b">reação</b></div>
     <label className="how-brief" inert={step!==0}><span>Briefing · exemplo, não gera imagem</span>
      <textarea value={brief} onChange={e=>setBrief(e.target.value.slice(0,160))} rows={3} spellCheck={false} placeholder="Descreva seu vídeo em uma frase"/></label>
     <div className="how-layer" aria-hidden="true"><span className="how-text">ISSO É UM<br/><em>HAMBÚRGUER?</em></span><i className="h1"/><i className="h2"/><i className="h3"/><i className="h4"/><small>Texto · Anton · editável</small></div>
    </div>
    <ul className="how-meta">
     <li className="m0" aria-hidden={step!==0}>1 frase · 3 fotos anexadas</li>
     <li className="m1" aria-hidden={step!==1}>Referência: reação + objeto em destaque</li>
     <li className="m2" inert={step!==2} role="radiogroup" aria-label="Resolução de exemplo">{['720p','1080p','1440p','4K'].map(r=><button key={r} type="button" role="radio" aria-checked={res===r} className={res===r?'on':''} onClick={()=>setRes(r)}>{r}</button>)}</li>
    </ul>
    <p className="how-cap">Ilustração gerada para demonstração, sem pessoa real.</p>
   </div>
   <ol className="how-steps">{how.map((s,i)=><li key={s.n} data-step={i} ref={el=>{refs.current[i]=el}} className={step===i?'on':''}>
    <button type="button" onClick={()=>setStep(i)} aria-pressed={step===i}><span className="how-n">{s.n}</span><strong>{s.title}</strong><span className="how-t">{s.text}</span></button></li>)}</ol>
  </div>
 </section>;
}

export function Landing({go}:{go:Go}){
 useSmoothScroll();
 return <main className="landing-root">
  <HomeIntro go={go}/>
  <HeroReel go={go}/>
  <div className="site-page landing">
   <HowItWorks/>
   <FeatureReel/>
   <section className="landing-faq" aria-labelledby="faq-title"><div className="how-intro"><p className="eyebrow">Dúvidas</p><h2 id="faq-title">Pergunte ao estúdio.</h2></div><FaqChat items={faq}/></section>
   <section className="landing-final"><h2>Sua próxima thumbnail começa com uma frase.</h2><L to="entrar" go={go} className="primary-button">Começar grátis<ArrowRight size={16}/></L></section>
  </div>
 </main>;
}


const tiers=[{k:'Avançado',t:'1º crédito do dia',c:'tier-adv'},{k:'Intermediário',t:'2º crédito do dia',c:'tier-mid'},{k:'Grátis',t:'3º crédito do dia',c:'tier-free'}];
const compare:[string,(p:typeof plans[number])=>string|boolean][]=[
 ['Créditos por dia',p=>String(p.daily)],
 ['Créditos bônus por dia',p=>p.bonus>0?'+'+p.bonus:false],
 ['Projetos',p=>p.projects],
 ['Texto editável, logo e exportação',()=>true],
 ['Correção por área com proteção de rosto',()=>true],
 ['Exportação até 4K',p=>p.upscale],
];

export function Pricing({go}:{go:Go}){
 return <main className="pricing2">
  <header className="pricing2-hero">
   <div className="pricing2-copy">
    <p className="eyebrow">Planos</p>
    <h1 className="p-title"><span className="p-big" aria-hidden="true">3</span><span><span className="sr-only">3 </span>créditos por dia.<br/><em>Todo dia.</em> Mesmo no grátis.</span></h1>
    <p className="legal2-lead">O primeiro crédito do dia usa o nível mais alto. Planos pagos somam créditos bônus. Editar texto, logo e exportar nunca gasta crédito.</p>
   </div>
   <div className="meter" aria-hidden="true">
    <div className="meter-head"><span>Hoje</span><b>3</b><small>renovam à meia-noite · Brasília</small></div>
    <ol>{tiers.map((t,i)=><li key={t.k} className={t.c} style={{'--i':i} as React.CSSProperties}><i/><span><b>{t.k}</b><small>{t.t}</small></span></li>)}</ol>
   </div>
  </header>

  <GlassPricing plans={plans.map(p=>({id:p.id,name:p.name,popular:p.id==='medium',price:p.id==='free'?'R$ 0':p.price??'Preço em breve',
   features:[p.daily+' créditos por dia',...(p.bonus>0?['+'+p.bonus+' créditos bônus por dia']:[]),p.projects,'Correção por área com proteção de rosto',...(p.upscale?['Exportação até 4K']:[])],
   cta:p.id==='free'?<L to="entrar" go={go} className="primary-button">Começar grátis</L>:<button type="button" className="outline-button" disabled>Disponível em breve</button>}))}/>

  <section className="pricing2-section" aria-labelledby="cmp-title">
   <h2 id="cmp-title">Compare os planos</h2>
   <div className="cmp-wrap"><table className="cmp">
    <thead><tr><th scope="col"><span className="sr-only">Recurso</span></th>{plans.map(p=><th key={p.id} scope="col" className={p.id==='medium'?'is-pop':''}>{p.name}</th>)}</tr></thead>
    <tbody>{compare.map(([label,get])=><tr key={label}><th scope="row">{label}</th>{plans.map(p=>{const v=get(p);return <td key={p.id} className={p.id==='medium'?'is-pop':''}>{v===true?<Check size={16} aria-label="Incluso"/>:v===false?<span className="cmp-no" aria-label="Não incluso">—</span>:v}</td>})}</tr>)}</tbody>
   </table></div>
  </section>

  <section className="pricing2-section pricing2-rules" aria-labelledby="rules-title">
   <h2 id="rules-title">Como os créditos funcionam</h2>
   <ul>
    <li><b>1 crédito = 1 imagem.</b> Cada geração confirmada produz uma imagem, nunca um lote.</li>
    <li><b>Do mais alto para o mais baixo.</b> O 1º crédito do dia é Avançado, o 2º Intermediário e o 3º Grátis.</li>
    <li><b>Manual não gasta.</b> Texto, logo, ajustes e exportação são livres.</li>
    <li><b>Erro nosso não gasta.</b> Pedido que falhar por erro do estúdio não consome crédito.</li>
   </ul>
   <p className="settings-note">Nenhuma cobrança acontece sem você confirmar o plano e o valor. Preços e pacotes avulsos serão publicados antes da abertura das assinaturas.</p>
  </section>
 </main>;
}

const helpTopics:{id:string;title:string;icon:typeof Compass;items:Faq[]}[]=[
 {id:'comecar',title:'Começar',icon:Compass,items:[
  ['Preciso saber design?','Não. Você descreve o vídeo, escolhe uma referência e recebe uma imagem pronta para ajustar.'],
  ['O que é uma referência?','Uma thumbnail de um canal do seu nicho. A IA segue composição e ritmo; rosto, texto e marca não são copiados.'],
  ['Posso testar sem gastar?','Sim. "Testar com imagem demo" abre o editor com uma imagem de exemplo, sem IA e sem crédito.'],
 ]},
 {id:'creditos',title:'Créditos e planos',icon:Sparkles,items:[
  ['Quantos créditos eu tenho?','3 por dia em qualquer plano, renovados à meia-noite (Brasília). Planos pagos somam bônus.'],
  ['O que gasta crédito?','Só gerar com IA ou pedir uma correção por IA. Cada pedido confirmado gera uma imagem.'],
  ['E se der erro?','Pedido que falhar por erro do estúdio não consome crédito.'],
 ]},
 {id:'editor',title:'Editor e exportação',icon:Type,items:[
  ['O texto vem na imagem?','Não. O texto fica em camadas editáveis: troque fonte, cor, posição e estilo quando quiser.'],
  ['Em que tamanho posso baixar?','Hoje em 720p, 1080p, 1440p e 4K. Quando as assinaturas abrirem, o 4K fica nos planos Intermediário e Avançado.'],
  ['Meu rosto é preservado?','É um requisito de qualidade, mas a IA pode alterar detalhes. Na correção por área, o rosto fica fora da máscara. Revise antes de publicar.'],
 ]},
 {id:'dados',title:'Conta e dados',icon:ShieldCheck,items:[
  ['Meus projetos são públicos?','Não. Projetos são privados por padrão. Nada é publicado sem uma ação sua.'],
  ['Como apago meus dados?','Em Ajustes › Dados você baixa, apaga os dados do navegador ou exclui a conta.'],
  ['Vocês garantem mais visualizações?','Não. Uma boa thumbnail ajuda, mas nenhum serviço pode garantir cliques ou viralização.'],
 ]},
];

export function Help({go}:{go:Go}){
 const [q,setQ]=useState(''),[topic,setTopic]=useState(helpTopics[0].id);
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const nq=norm(q.trim());
 const hits:Faq[]=nq?helpTopics.flatMap(t=>t.items).filter(([a,b])=>norm(a+' '+b).includes(nq)):[];
 const current=helpTopics.find(t=>t.id===topic)??helpTopics[0];
 const tabKeys=(e:React.KeyboardEvent<HTMLDivElement>)=>{const i=helpTopics.findIndex(t=>t.id===topic),n=helpTopics.length;
  const j=e.key==='ArrowRight'||e.key==='ArrowDown'?(i+1)%n:e.key==='ArrowLeft'||e.key==='ArrowUp'?(i-1+n)%n:e.key==='Home'?0:e.key==='End'?n-1:-1;
  if(j<0)return;e.preventDefault();setTopic(helpTopics[j].id);(e.currentTarget.querySelectorAll('button')[j] as HTMLButtonElement|undefined)?.focus()};
 return <main className="help2">
  <header className="help2-hero">
   <p className="eyebrow">Ajuda</p>
   <h1>Como podemos ajudar?</h1>
   <label className="help2-search"><Search size={18} aria-hidden="true"/><span className="sr-only">Buscar na ajuda</span>
    <input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Busque por créditos, 4K, rosto, referência…"/></label>
   <p className="help2-count" role="status">{nq?hits.length?`${hits.length} ${hits.length===1?'resposta':'respostas'} para “${q.trim()}”`:`Nada sobre “${q.trim()}”. Tente outra palavra.`:''}</p>
  </header>
  {nq?(hits.length>0&&<FaqChat key={nq} items={hits} label="Resultados da busca"/>):<section className="help2-desk" aria-label="Perguntas por assunto">
   <div className="help2-index" role="tablist" aria-label="Assuntos" onKeyDown={tabKeys}>{helpTopics.map(({id,title,icon:Icon,items},i)=>
    <button key={id} type="button" role="tab" aria-selected={id===topic} tabIndex={id===topic?0:-1} className={id===topic?'on':''} onClick={()=>setTopic(id)} style={{'--i':i} as React.CSSProperties}>
     <span className="hx-n">{String(i+1).padStart(2,'0')}</span><span className="hx-t"><b>{title}</b><small>{items.length} respostas</small></span><Icon size={18} aria-hidden="true" className="hx-i"/></button>)}</div>
   <FaqChat key={current.id} items={current.items} label={current.title}/>
  </section>}
  <section className="help2-contact"><div><h2>Não achou?</h2>
   {site.supportEmail?<p>Escreva para a gente. Diga o que fazia, o que esperava e, se puder, mande um print. Não envie senhas nem dados de pagamento.</p>:<p>O canal de suporte será publicado antes da abertura do beta.</p>}</div>
   <div className="help2-contact-actions">{site.supportEmail&&<a className="primary-button" href={'mailto:'+site.supportEmail+'?subject='+encodeURIComponent('Problema no Thumbnail Studio')}><Mail size={15}/>Escrever para o suporte</a>}
    <L to="privacidade" go={go} className="outline-button">Privacidade</L><L to="termos" go={go} className="outline-button">Termos de uso</L></div>
  </section>
 </main>;
}

export function SignIn({go}:{go:Go}){
 const account=useAccount(),[ok,setOk]=useState(termsAccepted());
 if(account.status==='signed-in')return <main className="site-page auth-page"><section className="dash-card auth-card"><h1>Você já entrou</h1><p>{account.user?.email}</p><L to="home" go={go} className="primary-button">Ir para o estúdio<ArrowRight size={16}/></L></section></main>;
 return <main className="site-page auth-page"><section className="dash-card auth-card">
  <h1>Entrar</h1><p>Use sua conta Google para receber seus 3 créditos diários e guardar seu plano.</p>
  <label className="auth-terms"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/><span>Li e aceito os <a href="/?view=termos" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="/?view=privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>
  <button type="button" className="primary-button" disabled={!ok||account.status==='disabled'||account.status==='loading'} onClick={()=>{acceptTerms();void account.signInWithGoogle()}}><LogIn size={16}/>Entrar com Google</button>
  {account.status==='disabled'&&<p className="settings-note">O login não está configurado nesta cópia do estúdio.</p>}
  {account.error&&<p role="alert" className="account-error">{account.error}</p>}
  <p className="settings-note">Você também pode usar o estúdio sem conta. Os projetos ficam só neste navegador. <L to="home" go={go}>Continuar sem entrar</L></p>
 </section></main>;
}


