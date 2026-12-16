import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Lock,LogIn,Mail,Compass,Search,ShieldCheck,Sparkles,Type} from 'lucide-react';
import {plans,site,termsAccepted,acceptTerms} from '../../lib/site';
import {useAccount} from '../../lib/account';
import {EdgeBlurMarqueeHero,type EdgeBlurMarqueeImage} from '../ui/edge-blur-marquee-hero';
import {GlassPricing} from '../ui/glass-pricing';
import {L,type Go} from './Shell';

/*
 * Faixa do hero: thumbnails compostas no próprio canvas (foto + manchete com contorno), como o estúdio faz.
 * Fotos de banco do Unsplash (licença comercial) e uma ilustração gerada para o projeto, sem pessoa real.
 * Não usar thumbnails de canais reais em página pública.
 */
const u=(id:string,title:string,accent:string,alt:string,extra:Partial<EdgeBlurMarqueeImage>={}):EdgeBlurMarqueeImage=>({src:`https://images.unsplash.com/photo-${id}?w=720&q=70&auto=format&fit=crop`,title,accent,alt,...extra});
const marquee:EdgeBlurMarqueeImage[][]=[
 [u('1542751371-adc38448a05e','SETUP DE\nR$ 500','#ffd84a','Setup de jogos com luz neon'),{src:'/assets/burger-demo.png',title:'ISSO É UM\nHAMBÚRGUER?',accent:'#ff5a4e',alt:'Ilustração gerada para demonstração',align:'left'},u('1516035069371-29a1b244cc32','A CÂMERA QUE\nMUDOU TUDO','#5ee0b0','Câmera sobre a mesa',{font:'"Bebas Neue", sans-serif'}),u('1598550476439-6847785fcea6','PODCAST\nSEM CORTES','#ff5a4e','Microfone de podcast',{align:'right'}),u('1550745165-9bc0b252726f','O CONSOLE\nPROIBIDO','#7cc4ff','Console retrô')],
 [u('1574717024653-61fd2cf4d44d','EDITEI EM\n24 HORAS','#ffd84a','Edição de vídeo no computador',{align:'right'}),u('1511512578047-dfb367046420','ZEREI SEM\nPERDER','#5ee0b0','Controle de videogame',{font:'"Oswald", sans-serif'}),u('1478737270239-2f02b77fc618','GRAVEI UM\nÁLBUM','#ff5a4e','Estúdio de gravação'),u('1492691527719-9d1e07e534b4','FUI LONGE\nDEMAIS','#ffd84a','Fotógrafo ao ar livre',{align:'right'})],
 [u('1593508512255-86ab42a8e620','VIREI PRO EM\n30 DIAS','#7cc4ff','Jogador com headset'),u('1526170375885-4d8ecf77b99f','FOTO DE\n1970','#ffd84a','Câmera antiga',{font:'"Bebas Neue", sans-serif',align:'right'}),u('1559526324-4b87b5e36e44','MINHA MESA\nPERFEITA','#5ee0b0','Mesa de trabalho criativa'),u('1612287230202-1ff1d85d1bdf','LUZ DE\nCINEMA','#ff5a4e','Luzes de estúdio',{align:'right'})],
];
const how=[
 {n:'01',title:'Descreva o vídeo',text:'Uma frase basta. Anexe fotos, frames ou o roteiro se quiser dar mais contexto.'},
 {n:'02',title:'Escolha a referência',text:'Navegue por thumbnails reais organizadas por nicho, país e canal. A referência guia composição e ritmo, não é copiada.'},
 {n:'03',title:'Gere e ajuste',text:'Uma imagem por pedido confirmado. O texto vem em camadas: troque fonte, cor e posição e exporte em até 4K.'},
];
const fontSamples:[string,string][]=[['"Anton", sans-serif','fs-stroke'],['"Bebas Neue", sans-serif','fs-box'],['"Oswald", sans-serif','fs-shadow'],['"Barlow Condensed", sans-serif','fs-grad']];

const faq:[string,string][]=[
 ['Preciso saber escrever prompt?','Não. Você descreve o vídeo com suas palavras, escolhe uma referência de estilo e o estúdio monta o pedido.'],
 ['Meu rosto fica parecido?','Esse é um requisito de qualidade do estúdio, mas a IA pode errar. Revise cada resultado; você pode proteger o rosto em correções por área e voltar a qualquer versão.'],
 ['O texto da thumbnail é editável?','Sim. Textos adicionados no editor são camadas editáveis com 24 fontes e 8 estilos. Texto pedido para a IA desenhar faz parte da imagem.'],
 ['O que gasta crédito?','Só gerar ou corrigir com IA, sempre depois da sua confirmação. Editar texto, logo, ajustes e baixar não gastam crédito.'],
 ['Meus projetos são públicos?','Não. Projetos são privados por padrão. Nada é publicado sem uma ação sua.'],
 ['Vocês garantem mais visualizações?','Não. Uma boa thumbnail ajuda, mas nenhum serviço pode garantir cliques ou viralização.'],
];

function HowItWorks(){
 const [step,setStep]=useState(0);const refs=useRef<(HTMLLIElement|null)[]>([]);
 useEffect(()=>{if(typeof IntersectionObserver==='undefined')return;
  const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)setStep(Number((e.target as HTMLElement).dataset.step))},{rootMargin:'-45% 0px -45% 0px'});
  refs.current.forEach(el=>el&&io.observe(el));return()=>io.disconnect()},[]);
 return <section className="how" aria-labelledby="how-title">
  <div className="how-intro"><p className="eyebrow">Como funciona</p><h2 id="how-title">Do briefing à thumbnail editável, em três passos.</h2></div>
  <div className="how-grid">
   <div className={'how-stage s'+step} aria-hidden="true">
    <div className="how-frame keep-colors">
     <img src="/assets/burger-demo.png" alt="" className="how-img" width={1672} height={941}/>
     <div className="how-guides"><i/><i/><i/><i/><b className="how-box how-box-a">objeto</b><b className="how-box how-box-b">reação</b></div>
     <div className="how-brief"><span>Briefing</span><p>Provei o hambúrguer mais estranho de Tóquio: pão preto, frango gigante.<i className="how-caret"/></p></div>
     <div className="how-layer"><span className="how-text">ISSO É UM<br/><em>HAMBÚRGUER?</em></span><i className="h1"/><i className="h2"/><i className="h3"/><i className="h4"/><small>Texto · Anton · editável</small></div>
    </div>
    <ul className="how-meta">
     <li className="m0">1 frase · 3 fotos anexadas</li>
     <li className="m1">Referência: reação + objeto em destaque</li>
     <li className="m2"><span>720p</span><span>1080p</span><span>1440p</span><span className="on">4K</span></li>
    </ul>
    <p className="how-cap">Ilustração gerada para demonstração, sem pessoa real.</p>
   </div>
   <ol className="how-steps">{how.map((s,i)=><li key={s.n} data-step={i} ref={el=>{refs.current[i]=el}} className={step===i?'on':''}>
    <button type="button" onClick={()=>setStep(i)} aria-pressed={step===i}><span className="how-n">{s.n}</span><strong>{s.title}</strong><span className="how-t">{s.text}</span></button></li>)}</ol>
  </div>
 </section>;
}

function Bento(){
 return <section className="bento" aria-labelledby="bento-title">
  <div className="how-intro"><p className="eyebrow">Recursos</p><h2 id="bento-title">Feito para quem posta toda semana.</h2></div>
  <ul className="bento-grid">
   <li className="b-fonts"><h3>24 fontes, 8 estilos</h3><p>Texto em camadas, nunca queimado na imagem.</p>
    <div className="fs-stack keep-colors" aria-hidden="true">{fontSamples.map(([f,c])=><span key={c} className={c} style={{fontFamily:f}}>QUE DUPLA!</span>)}</div></li>
   <li className="b-face"><div className="face-art keep-colors" aria-hidden="true"><img src="/assets/burger-demo.png" alt="" loading="lazy"/><i className="face-ring"><b>rosto preservado</b></i><i className="face-area"><b>área corrigida</b></i></div>
    <h3>Rosto protegido</h3><p>Na correção por área, o rosto fica fora da máscara, detectado no seu navegador.</p></li>
   <li className="b-res"><h3>Até 4K</h3><p>Upscale sem gastar crédito, nos planos Intermediário e Avançado.</p>
    <div className="res-ladder" aria-hidden="true">{[['720p',33],['1080p',50],['1440p',67],['4K',100]].map(([l,w])=><span key={l} style={{width:w+'%'}}><b>{l}</b></span>)}</div></li>
   <li className="b-vers"><div className="vers-art keep-colors" aria-hidden="true">{['v1','v2','v3'].map(v=><figure key={v}><img src="/assets/burger-demo.png" alt="" loading="lazy"/><figcaption>{v}</figcaption></figure>)}</div>
    <h3>Versões e desfazer</h3><p>Compare lado a lado e volte para qualquer versão.</p></li>
   <li className="b-priv"><Lock size={22}/><h3>Privado por padrão</h3><p>Nada é publicado sem uma ação sua.</p></li>
   <li className="b-lib"><h3>Biblioteca de referências</h3><p>Filtre por nicho, país e canal e comece de um estilo que já funciona.</p>
    <div className="lib-facets" aria-hidden="true"><span>Nicho</span><span>País</span><span>Canal</span></div></li>
  </ul>
 </section>;
}

export function Landing({go}:{go:Go}){
 return <main className="landing-root">
  <EdgeBlurMarqueeHero rowImages={marquee} label="Thumbnails ilustrativas montadas com fotos de banco" className="landing-marquee" backdropWidth={66} backdropHeight={72} backdropSoftness={14} backdropOpacity={90} backdropBlur={14} cardWidth={380} cardHeight={214} phoneCardWidth={240} phoneCardHeight={135} phoneRowGap={180} rainbow={40}>
   <div className="landing-hero">
    <p className="eyebrow">Estúdio de thumbnails para YouTube</p>
    <h1>A thumbnail do seu vídeo, no estilo dos canais que mais crescem no seu nicho.</h1>
    <p className="landing-lead">Descreva o vídeo, escolha uma referência e receba uma imagem pronta para editar, com texto em camadas e o seu rosto como requisito de qualidade.</p>
    <div className="landing-cta"><L to="entrar" go={go} className="primary-button">Começar grátis<ArrowRight size={16}/></L><L to="precos" go={go} className="outline-button">Ver planos</L></div>
    <p className="landing-note">3 créditos por dia no plano grátis. Sem cartão.</p>
   </div>
  </EdgeBlurMarqueeHero>
  <div className="site-page landing">
   <HowItWorks/>
   <Bento/>
   <section className="landing-faq"><h2>Perguntas frequentes</h2><FaqList/></section>
   <section className="landing-final"><h2>Sua próxima thumbnail começa com uma frase.</h2><L to="entrar" go={go} className="primary-button">Começar grátis<ArrowRight size={16}/></L></section>
  </div>
 </main>;
}

function FaqList(){return <div className="faq-list">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>}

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
    <h1>3 créditos por dia. Todo dia. Mesmo no grátis.</h1>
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

const helpTopics:{id:string;title:string;icon:typeof Compass;items:[string,string][]}[]=[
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
 const [q,setQ]=useState('');
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const nq=norm(q.trim());
 const topics=helpTopics.map(t=>({...t,items:nq?t.items.filter(([a,b])=>norm(a+' '+b).includes(nq)):t.items})).filter(t=>t.items.length);
 const count=topics.reduce((n,t)=>n+t.items.length,0);
 return <main className="help2">
  <header className="help2-hero">
   <p className="eyebrow">Ajuda</p>
   <h1>Como podemos ajudar?</h1>
   <label className="help2-search"><Search size={18} aria-hidden="true"/><span className="sr-only">Buscar na ajuda</span>
    <input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Busque por créditos, 4K, rosto, referência…"/></label>
   <p className="help2-count" role="status">{nq?count?`${count} ${count===1?'resposta':'respostas'} para “${q.trim()}”`:`Nada sobre “${q.trim()}”. Tente outra palavra.`:''}</p>
  </header>
  {!nq&&<nav className="help2-topics" aria-label="Assuntos">{helpTopics.map(({id,title,icon:Icon,items},i)=><a key={id} href={'#'+id} style={{'--i':i} as React.CSSProperties}><span><Icon size={20}/></span><b>{title}</b><small>{items.length} respostas</small></a>)}</nav>}
  <div className="help2-groups">{topics.map(({id,title,items})=><section key={id} id={id} aria-labelledby={id+'-t'}><h2 id={id+'-t'}>{title}</h2>
   <div className="faq-list">{items.map(([a,b])=><details key={a} open={Boolean(nq)}><summary>{a}</summary><p>{b}</p></details>)}</div></section>)}</div>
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


