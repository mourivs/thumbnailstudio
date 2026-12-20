// Rascunho de Política de Privacidade e Termos de Uso. Revisar com advogado antes do lançamento público.
// Campos entre colchetes dependem de decisões do proprietário (razão social, contato do encarregado, foro).
import {useEffect,useState,type ReactNode} from 'react';
import {Cloud,Database,FileCheck2,HardDrive,Image as ImageIcon,Lock,ScrollText,ShieldCheck,Sparkles,TriangleAlert,UserRound} from 'lucide-react';

const UPDATED='20/12/2026';
const CONTROLLER='[Nome ou razão social do responsável, CPF/CNPJ]';
const DPO_EMAIL='[e-mail do encarregado de dados]';

type Section={id:string;title:string;body:ReactNode};

/** Índice lateral que acompanha a leitura (scrollspy). */
function useActive(ids:string[]){
 const [active,setActive]=useState(ids[0]);
 useEffect(()=>{if(typeof IntersectionObserver==='undefined')return;
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)setActive(e.target.id)},{rootMargin:'-30% 0px -60% 0px'});
  ids.forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el)});return()=>io.disconnect()},[ids]);
 return active;
}

function LegalShell({theme,eyebrow,title,lead,hero,highlights,sections,other}:{theme:'privacy'|'terms';eyebrow:string;title:string;lead:string;hero:ReactNode;highlights:{icon:typeof Lock;title:string;text:string}[];sections:Section[];other:{href:string;label:string}}){
 const active=useActive(sections.map(s=>s.id));
 return <main className={'legal2 legal2-'+theme}>
  <header className="legal2-hero">
   <div className="legal2-hero-copy">
    <p className="eyebrow">{eyebrow}</p>
    <h1>{title}</h1>
    <p className="legal2-lead">{lead}</p>
    <p className="legal2-meta">Versão preliminar de {UPDATED} · ainda passará por revisão jurídica antes da abertura pública.</p>
   </div>
   <div className="legal2-art" aria-hidden="true">{hero}</div>
  </header>

  <ul className="legal2-highlights">{highlights.map(({icon:Icon,title,text},i)=><li key={title} style={{'--i':i} as React.CSSProperties}><span><Icon size={18}/></span><strong>{title}</strong><p>{text}</p></li>)}</ul>

  <div className="legal2-body">
   <nav className="legal2-toc" aria-label="Seções">
    <p>Nesta página</p>
    <ol>{sections.map((s,i)=><li key={s.id}><a href={'#'+s.id} aria-current={active===s.id?'location':undefined}><span>{String(i+1).padStart(2,'0')}</span>{s.title}</a></li>)}</ol>
    <a className="legal2-other" href={other.href}>{other.label} →</a>
   </nav>
   <article className="legal2-doc">{sections.map((s,i)=><section key={s.id} id={s.id}><h2><span>{String(i+1).padStart(2,'0')}</span>{s.title}</h2>{s.body}</section>)}</article>
  </div>
 </main>;
}

const privacySections:Section[]=[
 {id:'quem',title:'Quem cuida dos seus dados',body:<p>O controlador é {CONTROLLER}. Dúvidas e pedidos sobre seus dados: {DPO_EMAIL}.</p>},
 {id:'quais',title:'Quais dados usamos',body:<><ul>
  <li><strong>Conta:</strong> nome, e-mail e foto do perfil Google, quando você entra com Google.</li>
  <li><strong>Perfil do estúdio (opcional):</strong> nome de exibição, foto que você enviar (reduzida no seu aparelho), @ das redes sociais, ícone do site e atalhos de teclado. Ficam neste navegador e, quando você entra com Google, numa tabela privada da sua conta. Ninguém mais vê.</li>
  <li><strong>Uso de créditos:</strong> plano, créditos concedidos e gastos, datas.</li>
  <li><strong>Materiais do projeto:</strong> descrição, título, fotos, frames, roteiros e logos que você anexar.</li>
  <li><strong>Resultados:</strong> imagens geradas ou editadas, versões e camadas de texto.</li>
  <li><strong>Técnicos:</strong> endereço IP e registros mínimos de segurança, para limitar abuso.</li>
 </ul><p>Fotos de rosto podem ser dados pessoais sensíveis quando usadas para identificar alguém. A detecção de rosto do editor roda no seu aparelho e não envia a imagem a ninguém.</p></>},
 {id:'para-que',title:'Para que usamos e com qual base legal',body:<><ul>
  <li>Criar e editar thumbnails que você pediu: execução do contrato (LGPD art. 7º, V).</li>
  <li>Guardar seu perfil do estúdio e suas preferências: execução do contrato (art. 7º, V).</li>
  <li>Controlar créditos e prevenir fraude ou abuso: legítimo interesse (art. 7º, IX) e execução do contrato.</li>
  <li>Enviar fotos de pessoas para geração por IA: seu consentimento no momento da confirmação (art. 11, I), que pode ser retirado a qualquer momento.</li>
 </ul><p>Não vendemos seus dados e não usamos suas fotos para treinar modelos próprios.</p></>},
 {id:'compartilhamento',title:'Com quem compartilhamos',body:<><ul>
  <li><strong>Fornecedores de IA (OpenAI e Google):</strong> só depois que você confirma “Gerar com IA” ou uma correção. Eles recebem a descrição e os materiais daquele pedido.</li>
  <li><strong>Supabase:</strong> conta, créditos, perfil do estúdio e preferências, armazenados em São Paulo (sa-east-1).</li>
  <li>Autoridades, quando houver obrigação legal.</li>
 </ul><p>Alguns fornecedores processam dados fora do Brasil. Nesses casos aplicamos as salvaguardas previstas na LGPD (art. 33).</p></>},
 {id:'prazo',title:'Por quanto tempo guardamos',body:<p>Projetos ficam até você excluí-los. A conta fica até você pedir a exclusão. Registros de segurança e de consumo podem ser mantidos pelo prazo legal necessário, sem o conteúdo das imagens.</p>},
 {id:'direitos',title:'Seus direitos',body:<p>Você pode confirmar, acessar, corrigir, levar seus dados para outro serviço, pedir a eliminação e retirar o consentimento. Em <a href="/?view=settings">Ajustes › Dados</a> há botões para baixar seus dados, apagar os dados deste navegador e excluir sua conta. Também pode reclamar à ANPD.</p>},
 {id:'seguranca',title:'Segurança',body:<p>Usamos conexão cifrada, acesso por conta com regras por usuário no banco de dados, limites de requisição e chaves de fornecedores guardadas apenas no servidor. Nenhum sistema é totalmente imune a falhas. Em caso de incidente relevante, avisaremos você e a ANPD.</p>},
 {id:'cookies',title:'Cookies e armazenamento local',body:<p>Usamos apenas armazenamento necessário: sessão de login, rascunhos, projetos, perfil do estúdio e preferências no seu navegador. Ao sair da conta, o perfil é apagado deste navegador. Não usamos cookies de publicidade.</p>},
];

const termsSections:Section[]=[
 {id:'servico',title:'O serviço',body:<p>O Thumbnail Studio ajuda a criar thumbnails com edição manual e geração por IA. Cada geração confirmada produz uma imagem. Operações manuais (texto, logo, ajustes, exportação) não consomem créditos.</p>},
 {id:'conta',title:'Sua conta',body:<p>Você precisa ter 18 anos, ou 13 anos com autorização do responsável, e manter o acesso à sua conta Google seguro.</p>},
 {id:'conteudo',title:'Seu conteúdo',body:<p>O que você envia e as imagens geradas a partir disso são seus. Você declara ter direito de usar as fotos, marcas e materiais enviados e autorização das pessoas que aparecem neles. Você nos concede apenas a licença necessária para processar o pedido.</p>},
 {id:'proibido',title:'Uso proibido',body:<p>É proibido criar conteúdo ilegal, sexual envolvendo menores, que se passe por outra pessoa sem autorização, difamatório, que viole direitos autorais ou marcas, ou que engane o público sobre fatos. Podemos recusar pedidos e suspender contas que violem estas regras.</p>},
 {id:'referencias',title:'Referências de terceiros',body:<p>Thumbnails de outros canais exibidas na biblioteca servem apenas de consulta de estilo. Elas não são enviadas automaticamente ao gerador e não devem ser copiadas.</p>},
 {id:'limites',title:'Limites da IA',body:<p>A IA pode errar grafia, alterar detalhes ou não preservar fielmente a aparência de uma pessoa. Revise cada resultado antes de publicar. Não garantimos resultados de audiência, cliques ou viralização.</p>},
 {id:'creditos',title:'Créditos e planos',body:<p>Preços, créditos e regras de reembolso serão informados antes de qualquer cobrança. Pedidos que falharem por erro nosso não consomem crédito.</p>},
 {id:'encerramento',title:'Encerramento',body:<p>Você pode excluir sua conta a qualquer momento em Ajustes › Dados. Podemos encerrar o serviço avisando com antecedência razoável, com prazo para você baixar seus projetos.</p>},
 {id:'foro',title:'Lei e foro',body:<p>Valem as leis brasileiras, incluindo o Código de Defesa do Consumidor. Foro: [cidade/UF do responsável].</p>},
];

/** Diagrama: o que fica no aparelho e o que só sai quando você confirma. */
function DataFlow(){
 return <div className="flow">
  <div className="flow-node flow-device"><HardDrive size={22}/><b>Seu aparelho</b><small>rascunhos, projetos, detecção de rosto</small></div>
  <div className="flow-gate"><i className="flow-line"/><span className="flow-lock"><Lock size={14}/>só ao confirmar</span><i className="flow-dot"/></div>
  <div className="flow-node flow-ai"><Sparkles size={22}/><b>Fornecedor de IA</b><small>só o pedido confirmado</small></div>
  <div className="flow-node flow-db"><Database size={20}/><b>Conta e créditos</b><small>Supabase · São Paulo</small></div>
 </div>;
}

/** Contrato em camadas: as quatro regras que mais importam. */
function TermsArt(){
 return <div className="contract">
  {['Seu conteúdo é seu','1 imagem por geração','A IA pode errar','Sem promessa de viralização'].map((t,i)=><div key={t} className="contract-sheet" style={{'--i':i} as React.CSSProperties}><span>{String(i+1).padStart(2,'0')}</span>{t}<FileCheck2 size={16}/></div>)}
 </div>;
}

export function Privacy(){
 return <LegalShell theme="privacy" eyebrow="Política de Privacidade" title="Seus dados ficam no seu aparelho até você confirmar." lead="Rascunhos, projetos e a detecção de rosto rodam no seu aparelho. Nada vai para a IA sem um clique seu em Gerar."
  hero={<DataFlow/>} sections={privacySections} other={{href:'/?view=termos',label:'Ler os Termos de Uso'}}
  highlights={[
   {icon:HardDrive,title:'No seu aparelho',text:'Rascunhos, projetos e preferências ficam neste navegador.'},
   {icon:Cloud,title:'Só ao confirmar',text:'A IA recebe a descrição e os materiais daquele pedido, e só ele.'},
   {icon:ShieldCheck,title:'Sem venda, sem treino',text:'Não vendemos dados nem usamos suas fotos para treinar modelos próprios.'},
   {icon:UserRound,title:'Você no controle',text:'Baixe, apague ou exclua tudo em Ajustes › Dados.'},
  ]}/>;
}

export function Terms(){
 return <LegalShell theme="terms" eyebrow="Termos de Uso" title="Regras curtas para criar sem surpresa." lead="O que você cria é seu. Cada geração confirmada produz uma imagem. A IA ajuda, mas não substitui sua revisão."
  hero={<TermsArt/>} sections={termsSections} other={{href:'/?view=privacidade',label:'Ler a Política de Privacidade'}}
  highlights={[
   {icon:ImageIcon,title:'Seu conteúdo',text:'Imagens e materiais são seus; só processamos o pedido.'},
   {icon:ScrollText,title:'Manual é grátis',text:'Texto, logo, ajustes e exportação não gastam crédito.'},
   {icon:TriangleAlert,title:'Revise antes de publicar',text:'A IA pode errar grafia, detalhes ou a aparência.'},
   {icon:Lock,title:'Uso responsável',text:'Nada ilegal, enganoso ou que imite alguém sem autorização.'},
  ]}/>;
}

export default Privacy;
