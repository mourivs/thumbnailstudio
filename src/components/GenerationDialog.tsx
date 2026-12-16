import {useEffect,useRef,useState} from 'react';
import {Sparkles,ArrowRight,RefreshCw} from 'lucide-react';
import {Modal} from './ui/Modal';
import {ReferencePreview} from './ReferencePreview';
import {ReferenceStudy,type VisualStudy} from './ReferenceStudy';
import {eligibleHomeReference} from '../lib/homeReferences';
import type {Attachment,GenerationText,Project,Reference} from '../lib/model';
import type {ComposerOptions} from '../lib/storage';
import {config,findPending,discardEdit,prepareEdit,prepareGeneration,sendGeneration,getJob,finishGeneration,type GenerationConfig,type GenerationJob} from '../lib/generation';

export function GenerationDialog({description,title,reference,attachments,onClose,onCreate,editProject,correction,onPrepared,libraryReferenceId='',onReferenceChange,editMask,composer}:{composer?:ComposerOptions;editMask?:string|null;libraryReferenceId?:string;onReferenceChange?:(id:string)=>void;onPrepared?:(p:Project)=>void;editProject?:Project;correction?:string;description:string;title:string;reference:Reference;attachments:Attachment[];onClose:()=>void;onCreate:(p:Project)=>void}){
 const [attempt,setAttempt]=useState(0);
 const [settings,setSettings]=useState<GenerationConfig|null>(null),[model,setModel]=useState(composer?.model||'openai-sunburst');
 const [consent,setConsent]=useState(false),[error,setError]=useState(''),[running,setRunning]=useState(false),[elapsed,setElapsed]=useState(0);
 const [draft,setDraft]=useState<Project|null>(null),[job,setJob]=useState<GenerationJob|null>(null);
 const [textMode,setTextMode]=useState<GenerationText['mode']>(composer?.textMode??'without-text'),[imageText,setImageText]=useState(composer?.text??'');
 const [library,setLibrary]=useState<{id:string;title:string;channel:string;study?:VisualStudy}[]>([]),[libraryId,setLibraryId]=useState(editProject?.libraryReferenceId??libraryReferenceId);
 const [libraryQuery,setLibraryQuery]=useState(''),[showLibrary,setShowLibrary]=useState(false),[libraryPage,setLibraryPage]=useState(0),[libraryError,setLibraryError]=useState('');
 const visibleLibrary=library.filter(i=>(i.title+' '+i.channel).toLocaleLowerCase().includes(libraryQuery.toLocaleLowerCase()));
 const referenceId=draft?.libraryReferenceId??libraryId;
 const selectedLibrary=library.find(i=>i.id===referenceId);
 function chooseReference(id:string){setLibraryId(id);onReferenceChange?.(id);setShowLibrary(false)}
 const alive=useRef(true),busy=useRef(false);
 const fullText=draft?.description??description,[briefText,sceneText='']=fullText.split(/\n\nDetalhes da cena escolhidos pelo usuário:\n/);
 const summary={text:briefText.trim(),scene:sceneText.split('\n').map(l=>l.replace(/^- /,'').trim()).filter(Boolean)};
 const compact=Boolean(composer)&&!editProject&&!draft?.pendingEdit;
 const selected=settings?.models.find(m=>m.id===(draft?.generation?.model??model));
 const blocked=!settings?'':settings.busy?'Já existe uma geração em andamento. Retome o pedido ou aguarde sua conclusão.':!selected?.configured?'Este fornecedor não está configurado. Escolha um modelo disponível ou configure sua chave no servidor.':settings.maxRequests!==null&&settings.requestsUsed>=settings.maxRequests?'O limite de pedidos foi atingido. Revise o limite local antes de gerar novamente.':selected&&!selected.available?'A reserva necessária não cabe no orçamento local disponível. Revise as reservas e o orçamento antes de continuar.':'';
 useEffect(()=>{alive.current=true;void Promise.all([config(),findPending()]).then(([c,p])=>{if(!alive.current)return;setSettings(c);void fetch('/api/generation/library',{headers:{'X-Studio-Token':c.token}}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{if(alive.current)setLibrary((data.items??[]).filter(eligibleHomeReference))}).catch(()=>{if(alive.current)setLibraryError('Não foi possível carregar o acervo. Feche e abra a janela para tentar novamente.')});setModel((composer?.model?c.models.find(m=>m.id===composer.model&&m.available):undefined)?.id??(c.models.find(m=>m.id==='openai-flare'&&m.available)??c.models.find(m=>m.available))?.id??c.models[0]?.id??'');setDraft(p);}).catch(e=>{if(alive.current)setError(e.message)});return()=>{alive.current=false}},[attempt]);
 useEffect(()=>{if(!running)return;const start=Date.now();const timer=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(timer)},[running]);
 async function watch(p:Project,c:GenerationConfig,first?:GenerationJob){
  let current:GenerationJob;
  try{current=first??await getJob(p.generation!.jobId,c.token)}catch(e){if((e as {status?:number}).status!==404)throw e;current=await sendGeneration(p,p.generation!.model,c.token)}
  setJob(current);
  while(current.status==='running'&&alive.current){await new Promise(r=>setTimeout(r,1500));if(!alive.current)return;current=await getJob(p.generation!.jobId,c.token);setJob(current);}
  if(!alive.current)return;
  if(current.status==='succeeded'){const result=await finishGeneration(p,current,c.token);if(alive.current)onCreate(result)}
  else throw new Error(current.error??'Pedido sem resultado. Confira a cobrança no fornecedor.');
 }
 async function generate(resume=false){
  if(busy.current||!settings)return;busy.current=true;setRunning(true);setError('');
  try{
   if(resume&&draft){await watch(draft,settings);return;}
   if(draft)throw new Error('Retome o pedido existente antes de começar outro.');
   if(!consent||!selected?.available)throw new Error('Confirme o envio e configure o fornecedor.');
   if(!editProject&&textMode==='with-text'&&!imageText.trim())throw new Error('Informe o texto que deve aparecer na imagem.');
   const p=editProject?await prepareEdit(editProject,correction??'',model,editMask):await prepareGeneration(description,title,reference,attachments,model,{mode:textMode,text:textMode==='with-text'?imageText.trim():''},libraryId,composer?{quality:composer.quality,exportWidth:composer.exportWidth}:{});setDraft(p);onPrepared?.(p);
   const first=await sendGeneration(p,model,settings.token);await watch(p,settings,first);
  }catch(e){if(alive.current)setError((e as Error).message)}finally{busy.current=false;if(alive.current)setRunning(false)}
 }
 return <Modal title={editProject||draft?.pendingEdit?"Revisar correção por IA":"Uma nova imagem para sua história."} onClose={onClose}>
  <div className="real-generation"><span className="eyebrow"><Sparkles size={14}/> GERAÇÃO REAL · TESTE LOCAL</span>
   <div className="generation-summary"><strong>{editProject?'Correção da thumbnail':'Resumo do seu vídeo'}</strong>{summary.text?<p className="generation-brief">“{summary.text}”</p>:null}{summary.scene.length>0&&<ul className="generation-scene" aria-label="Na cena">{summary.scene.map(t=><li key={t}>{t}</li>)}</ul>}<small>Composição: {reference.title} · {draft?.attachments.length??attachments.length} materiais de apoio</small><p>Fotos de pessoas orientam a identidade; a referência do acervo inspira o estilo. Confira a identidade e os detalhes no resultado.</p></div>
   {!(editProject||draft?.pendingEdit)&&!compact&&<fieldset className="generation-text-options" disabled={running||Boolean(draft)}><legend>Texto na geração</legend>
    <div className="generation-text-choices">{(['without-text','with-text'] as const).map(mode=><label key={mode}><input type="radio" name="generation-text-mode" value={mode} checked={(draft?.generationText?.mode??textMode)===mode} onChange={()=>setTextMode(mode)}/>{mode==='with-text'?'Com texto':'Sem texto'}</label>)}</div>
    {(draft?.generationText?.mode??textMode)==='with-text'&&<label htmlFor="generated-image-text">O que deve estar escrito?<textarea id="generated-image-text" rows={2} maxLength={120} value={draft?.generationText?.text??imageText} onChange={e=>setImageText(e.target.value)} placeholder="Ex.: NINGUÉM ESPERAVA ISSO!" required aria-describedby="generation-text-help"/></label>}
    <p id="generation-text-help" className="subtle">{(draft?.generationText?.mode??textMode)==='with-text'?'A IA integra a frase à imagem. Esse texto não vira uma camada editável; confira a grafia. Para alterá-lo depois, solicite uma correção por IA no editor, com novo custo.':'A IA recebe a orientação de criar a composição sem texto. Você pode adicionar sua frase no editor.'}</p>
   </fieldset>}
   {(editProject||draft?.pendingEdit)&&<div className="generation-unavailable"><strong>Correção solicitada</strong><p>{draft?.pendingEdit?.instruction??correction}</p>{(draft?.pendingEdit?.mask??editMask)&&<><p><strong>Correção em área.</strong> A IA só pode alterar a região pintada; o restante é recomposto a partir da imagem atual, com uma transição suave nas bordas.</p><img className="mask-preview" src={(draft?.pendingEdit?.mask??editMask)!} alt="Área selecionada em branco; o restante em preto será preservado"/></>}<p>A imagem atual e as fotos de identidade serão enviadas. Textos editáveis e logo ficam separados. A versão anterior será preservada.</p></div>}
   {compact&&<ul className="generation-recap"><li><span>Texto na imagem</span><strong>{(draft?.generationText?.mode??textMode)==='with-text'?'“'+(draft?.generationText?.text??imageText)+'”':'Sem texto'}</strong></li><li><span>Inspiração</span><strong>{selectedLibrary?.title??(referenceId?'Referência do acervo':'Só a composição')}</strong></li><li><span>Resolução</span><strong>{draft?.exportWidth??composer?.exportWidth??1280} px</strong></li></ul>}
   {!editProject&&!compact&&<section className="visual-reference-picker" aria-label="Inspiração visual"><h3>Inspiração visual do acervo</h3><p className="subtle">A composição orienta a organização. A imagem escolhida será enviada como inspiração de estilo, não como foto de identidade.</p>{referenceId&&settings?<div className="selected-inspiration"><ReferencePreview id={referenceId} token={settings.token}/><strong>{selectedLibrary?.title??'Referência selecionada'}</strong><ReferenceStudy study={selectedLibrary?.study}/></div>:<p>Somente a direção de composição; nenhuma imagem do acervo selecionada.</p>}
   {!draft&&<button className="outline-button" disabled={running||!settings} onClick={()=>setShowLibrary(v=>!v)} aria-expanded={showLibrary}>{referenceId?'Trocar inspiração visual':'Escolher inspiração visual'}</button>}
   {!draft&&referenceId&&<button className="text-button" disabled={running} onClick={()=>chooseReference('')}>Usar somente composição</button>}
   {libraryError&&<p role="alert">{libraryError}</p>}
   {showLibrary&&settings&&<div><label>Buscar inspiração por título ou canal<input type="search" value={libraryQuery} onChange={e=>{setLibraryQuery(e.target.value);setLibraryPage(0)}}/></label><div className="visual-reference-grid">{visibleLibrary.slice(libraryPage*6,libraryPage*6+6).map(item=><article key={item.id}><ReferencePreview id={item.id} token={settings.token}/><button className="outline-button" aria-pressed={libraryId===item.id} onClick={()=>chooseReference(item.id)}>Usar {item.title}</button><small>{item.channel}</small></article>)}</div>{!visibleLibrary.length&&<p>{libraryQuery?'Nenhum resultado para esta busca.':'Seu acervo está vazio. Importe uma referência na página Referências.'}</p>}<div className="import-pagination"><button className="outline-button" disabled={!libraryPage} onClick={()=>setLibraryPage(p=>p-1)}>Anterior</button><span>{libraryPage+1} / {Math.max(1,Math.ceil(visibleLibrary.length/6))}</span><button className="outline-button" disabled={(libraryPage+1)*6>=visibleLibrary.length} onClick={()=>setLibraryPage(p=>p+1)}>Próximas referências</button></div></div>}
   </section>}
   {!settings&&!error&&<p role="status">Conectando ao servidor local…</p>}
   {settings&&<>{compact?<p className="generation-model-line">Modelo: <strong>{selected?.label??model}</strong> <small>· troque no campo de texto da tela inicial</small></p>:<label>Modelo<select aria-label="Modelo de geração" value={draft?.generation?.model??model} disabled={running||Boolean(draft)} onChange={e=>setModel(e.target.value)}>{settings.models.map(m=><option key={m.id} value={m.id}>{m.label}{!m.configured?' · sem chave':!m.available?' · bloqueado pelo limite':''}</option>)}</select></label>}
    <div className="generation-cost"><span>Reserva de segurança (não é o preço)<strong>US$ {selected?.reserveUsd.toFixed(2)}</strong></span><span>Orçamento local comprometido<strong>US$ {settings.reservedUsd.toFixed(2)} / {settings.budgetUsd.toFixed(2)}</strong></span></div>
    <details className="accounting-details"><summary>Detalhes do orçamento e das reservas</summary>{settings.accounting&&<div className="generation-cost"><span>Gasto estimado<strong>US$ {settings.accounting.estimatedUsd.toFixed(5)}</strong></span><span>Reserva pendente<strong>US$ {settings.accounting.reservedUsd.toFixed(2)}</strong></span><span>Disponível no limite local<strong>US$ {settings.accounting.availableUsd.toFixed(2)}</strong></span><span>Cobrança confirmada<strong>{settings.accounting.confirmedUsd===null?'Não conciliada':'US$ '+settings.accounting.confirmedUsd.toFixed(5)}</strong></span></div>}
    <p className="subtle">A reserva apenas separa parte do orçamento local antes do pedido. Não é uma cobrança nem representa o saldo da sua conta OpenAI. Quando o fornecedor informa uso compatível, a reserva é substituída por estimativa de gasto. A fatura não é consultada automaticamente. Pedidos com falha ou uso desconhecido ficam reservados até revisão.</p></details>
    {blocked&&!draft&&<div className="generation-unavailable" role="status"><strong>Geração indisponível neste momento</strong><p>{blocked}</p><p>A demonstração e os ajustes manuais continuam disponíveis.</p></div>}
    {!draft&&<label className="generation-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Confirmo o envio desta descrição e dos {attachments.length} materiais, da referência visual selecionada e, em correções, da imagem atual ao fornecedor escolhido e o custo da geração. Tenho autorização para usar as imagens.</span></label>}
   </>}
   {draft&&<p className="generation-unavailable">Pedido existente: <strong>{draft.title}</strong>. Retomar continua o mesmo pedido, sem criar um pedido duplicado. Para descartar um pedido finalizado, exclua seu projeto em Projetos.</p>}
   {running&&<div role="status" className="generation-progress"><RefreshCw size={18}/><span>{job?.status==='succeeded'?'Salvando imagem…':'Aguardando o fornecedor…'} {elapsed}s<br/><small>Pode levar alguns minutos. Fechar esta janela não cancela o pedido; você poderá retomá-lo.</small></span></div>}
   {draft?.pendingEdit&&!running&&<button className="outline-button" onClick={()=>void discardEdit(draft).then(onCreate).catch(e=>setError(e.message))}>Manter imagem anterior</button>}
   {error&&<div role="alert" className="error generation-error"><p>{error}</p>{!settings&&<button type="button" className="outline-button" onClick={()=>{setError('');setAttempt(a=>a+1)}}>Tentar de novo</button>}</div>}
   {error&&/cota|limite de uso/i.test(error)&&settings&&!running&&<div className="generation-unavailable" role="status"><strong>Tente outro modelo</strong><p>A cota é da conta no fornecedor. Estes modelos estão configurados:</p><div className="scene-chips">{settings.models.filter(m=>m.configured&&m.available&&m.id!==(draft?.generation?.model??model)&&!draft).map(m=><button key={m.id} type="button" className="chip" onClick={()=>{setModel(m.id);setError('')}}>{m.label}</button>)}</div></div>}
   <div className="modal-actions"><button className="outline-button" onClick={onClose}>{running?'Continuar depois':'Voltar'}</button>{draft?<button className="primary-button" disabled={running||!settings} onClick={()=>void generate(true)}>Retomar pedido</button>:<button className="primary-button" disabled={running||Boolean(blocked)||!consent||!selected?.available||(!editProject&&textMode==='with-text'&&!imageText.trim())} onClick={()=>void generate()}>{editProject?'Confirmar correção paga':'Gerar uma imagem'} <ArrowRight size={16}/></button>}</div>
  </div>
 </Modal>;
}
