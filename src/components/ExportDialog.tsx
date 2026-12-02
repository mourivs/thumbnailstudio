import {useEffect,useRef,useState} from 'react';
import {Download} from 'lucide-react';
import {Modal} from './ui/Modal';
import {SceneCanvas} from './SceneCanvas';
import {exportScene,exportWidths,loadImage,type ExportWidth} from '../lib/renderer';
import {prepareUpscale,upscaleConfig,type UpscaleMethod,type UpscaleJob} from '../lib/upscale';
import type {Composition} from '../lib/model';
import './ExportDialog.css';

export function ExportDialog({scene,title,defaultWidth=1280,onClose,onExport}:{scene:Composition;title:string;defaultWidth?:ExportWidth;onClose:()=>void;onExport:(message:string)=>void}){
 const [width,setWidth]=useState<ExportWidth>(defaultWidth),[format,setFormat]=useState<'png'|'jpeg'>('png'),[method,setMethod]=useState<UpscaleMethod>('conventional');
 const [neural,setNeural]=useState(false),[connection,setConnection]=useState('Verificando modelo local…');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[sourceSize,setSourceSize]=useState('');
 const [prepared,setPrepared]=useState<{background:string;url:string;job:UpscaleJob;scene:Composition}|null>(null);
 const [before,setBefore]=useState(false),[zoom,setZoom]=useState(false),[beforeUrl,setBeforeUrl]=useState('');
 const active=useRef<AbortController|null>(null),urls=useRef<string[]>([]),mounted=useRef(true);
 useEffect(()=>{
  mounted.current=true;let current=true;
  upscaleConfig().then(c=>{if(current){setNeural(c.neuralAvailable);setConnection(c.neuralAvailable?'Real-ESRGAN disponível neste computador.':'Modelo neural não instalado. Ampliação convencional disponível.');}}).catch(()=>{if(current)setConnection('Servidor local indisponível. Exportação padrão continua disponível.');});
  return()=>{current=false;mounted.current=false;active.current?.abort();urls.current.forEach(URL.revokeObjectURL);};
 },[]);
 useEffect(()=>{let current=true;setSourceSize('');loadImage(scene.background).then(img=>{if(current)setSourceSize(`${img.naturalWidth} × ${img.naturalHeight} px`)}).catch(()=>{});return()=>{current=false}},[scene.background]);
 useEffect(()=>{active.current?.abort();active.current=null;setBusy(false);release()},[scene]);
 function release(){urls.current.forEach(URL.revokeObjectURL);urls.current=[];setPrepared(null);setBeforeUrl('');setBefore(false);setError('');}
 function close(){active.current?.abort();onClose();}
 async function prepare(){
  if(active.current)return;setBusy(true);setError('');const controller=new AbortController();active.current=controller;
  try{
   const result=await prepareUpscale(scene.background,width,method,controller.signal);
   const [afterBlob,beforeBlob]=await Promise.all([exportScene({...scene,background:result.background},'png',width),exportScene(scene,'png',width)]);
   controller.signal.throwIfAborted();
   const url=URL.createObjectURL(afterBlob),original=URL.createObjectURL(beforeBlob);urls.current.push(url,original);
   setPrepared({...result,url,scene});setBeforeUrl(original);
  }catch(e){if(!controller.signal.aborted&&mounted.current)setError((e as Error).message);}
  finally{if(active.current===controller){active.current=null;if(mounted.current)setBusy(false);}}
 }
 async function download(){
  if(active.current)return;setBusy(true);setError('');const controller=new AbortController();active.current=controller;
  try{
   const blob=await exportScene(prepared?.scene===scene?{...scene,background:prepared.background}:scene,format,width);
   controller.signal.throwIfAborted();
   if(!mounted.current)return;
   const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(title.replace(/[^\p{L}\p{N}\s]/gu,'').trim().replace(/\s+/g,'-').slice(0,60)||'thumbnail')+(width===1280?'':`-${width}x${width*9/16}`)+'.'+(format==='jpeg'?'jpg':'png');a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
   onExport(`Arquivo exportado em ${width} × ${width*9/16}.`);onClose();
  }catch(e){if(!controller.signal.aborted&&mounted.current)setError((e as Error).message||'Não foi possível exportar. Tente uma resolução menor.');}
  finally{if(active.current===controller){active.current=null;if(mounted.current)setBusy(false);}}
 }
 const needsPreparation=width!==1280||method==='neural';
 return <Modal title="Sua thumbnail, pronta para sair." onClose={close}>
  <div className="upscale-dialog">
   {prepared?<><div className="upscale-compare-tools"><button className="outline-button" aria-pressed={before} onClick={()=>setBefore(v=>!v)}>{before?'Ver resultado':'Ver antes'}</button><label><input type="checkbox" checked={zoom} onChange={e=>setZoom(e.target.checked)}/>Zoom 100%</label></div><div className={'upscale-preview '+(zoom?'actual-size':'')} tabIndex={0} aria-label="Comparação da thumbnail; role para examinar em zoom de 100%"><img src={before?beforeUrl:prepared.url} width={width} height={width*9/16} alt={before?'Antes: fonte ampliada sem super-resolução':'Resultado preparado com textos na resolução final'}/></div><p role="status">{before?'Antes · ampliação do navegador':'Resultado · '+(prepared.job.actualMethod==='neural'?'Real-ESRGAN local':prepared.job.actualMethod==='source'?'fonte já suficiente':'ampliação convencional')}{prepared.job.cacheHit?' · base reaproveitada':''}</p></>:<SceneCanvas scene={scene} small/>}
   <p>Fonte disponível: {sourceSize||'carregando…'}. Original e camadas preservados.</p>
   <div className="upscale-fields">
    <label>Resolução<select aria-label="Resolução de exportação" value={width} disabled={busy} onChange={e=>{release();setWidth(Number(e.target.value) as ExportWidth);}}>{exportWidths.map(w=><option key={w} value={w}>{w} × {w*9/16} px{w===3840?' · 4K UHD':''}</option>)}</select></label>
    <label>Formato<select aria-label="Formato de exportação" value={format} disabled={busy} onChange={e=>setFormat(e.target.value as 'png'|'jpeg')}><option value="png">PNG · máxima nitidez</option><option value="jpeg">JPG · arquivo compacto</option></select></label>
   </div>
   <label>Método<select aria-label="Método de upscale" value={method} disabled={busy} onChange={e=>{release();setMethod(e.target.value as UpscaleMethod);}}><option value="conventional">Convencional · sem créditos</option><option value="neural" disabled={!neural}>Super-resolução local · sem créditos{!neural?' · indisponível':''}</option></select></label>
   <p className="subtle">{method==='neural'?'A IA local amplia a imagem base. Confira rostos e palavras incorporadas: detalhes podem mudar. Textos editáveis são desenhados separadamente.':'Ampliação convencional aumenta o tamanho sem reconstruir detalhes por IA. Textos editáveis são desenhados na resolução final.'}</p>
   <details><summary>Processamento e privacidade</summary><p>{connection} O upscale roda neste computador. Nenhuma imagem é enviada a um fornecedor e nenhum crédito de geração é usado. A prévia fica disponível temporariamente; baixe para guardar o resultado.</p></details>
   {error&&<p className="error" role="alert">{error}</p>}
   {busy&&<p role="status">Preparando arquivo e camadas… Você pode cancelar.</p>}
   <div className="modal-actions">{busy?<button className="outline-button" onClick={close}>Cancelar e fechar</button>:needsPreparation&&!prepared?<button className="primary-button" onClick={()=>void prepare()}>Preparar upscale · sem créditos</button>:<button className="primary-button" onClick={()=>void download()}><Download size={17}/>{prepared?'Aprovar e baixar':'Baixar arquivo'}</button>}</div>
  </div>
 </Modal>;
}
