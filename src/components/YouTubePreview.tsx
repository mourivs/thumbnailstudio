import {useState} from 'react';
import {EllipsisVertical} from 'lucide-react';
import type {Composition} from '../lib/model';
import {SceneCanvas} from './SceneCanvas';
import {Modal} from './ui/Modal';

// Mostra a thumbnail do jeito que o YouTube a apresenta: feed, busca, celular e barra lateral.
// Canal, visualizações e duração são de exemplo e só existem nesta janela.
type Mode='feed'|'search'|'mobile'|'side';
const modes:{id:Mode;label:string}[]=[{id:'feed',label:'Página inicial'},{id:'search',label:'Busca'},{id:'mobile',label:'Celular'},{id:'side',label:'Relacionados'}];

function Meta({title,channel,compact}:{title:string;channel:string;compact?:boolean}){
 return <div className="yt-meta">
  {!compact&&<span className="yt-avatar" aria-hidden="true">{(channel.trim()[0]??'S').toUpperCase()}</span>}
  <div><h3>{title}</h3><p>{channel}</p><p>128 mil visualizações · há 2 dias</p></div>
  <EllipsisVertical size={18} aria-hidden="true" className="yt-more"/>
 </div>;
}
function Thumb({scene,duration}:{scene:Composition;duration:string}){
 return <div className="yt-thumb"><SceneCanvas scene={scene} small/><span className="yt-duration">{duration}</span></div>;
}

export function YouTubePreview({scene,title,onClose}:{scene:Composition;title:string;onClose:()=>void}){
 const [mode,setMode]=useState<Mode>('feed'),[dark,setDark]=useState(true),[channel,setChannel]=useState('Seu canal');
 const shown=title.trim()||'Título do seu vídeo';
 return <Modal title="Como aparece no YouTube" onClose={onClose} wide>
  <div className="yt-controls">
   <div className="yt-modes" role="group" aria-label="Onde mostrar">{modes.map(m=><button key={m.id} type="button" aria-pressed={mode===m.id} className={mode===m.id?'active':''} onClick={()=>setMode(m.id)}>{m.label}</button>)}</div>
   <label className="yt-channel"><span>Canal</span><input value={channel} maxLength={40} onChange={e=>setChannel(e.target.value)}/></label>
   <label className="yt-theme"><input type="checkbox" role="switch" checked={dark} onChange={e=>setDark(e.target.checked)}/><span className="yt-switch" aria-hidden="true"/>Tema escuro</label>
  </div>
  <div className={'yt-stage yt-'+mode+(dark?' dark':' light')}>
   {mode==='feed'&&<div className="yt-grid">
    <article className="yt-card main"><Thumb scene={scene} duration="12:48"/><Meta title={shown} channel={channel}/></article>
    {[0,1].map(i=><article key={i} className="yt-card ghost" aria-hidden="true"><div className="yt-thumb ghost-thumb"/><div className="yt-meta"><span className="yt-avatar"/><div><h3/><p/></div></div></article>)}
   </div>}
   {mode==='search'&&<div className="yt-list">
    <article className="yt-row main"><Thumb scene={scene} duration="12:48"/><div className="yt-meta"><div><h3>{shown}</h3><p>128 mil visualizações · há 2 dias</p><p className="yt-chan"><span className="yt-avatar sm" aria-hidden="true">{(channel.trim()[0]??'S').toUpperCase()}</span>{channel}</p></div></div></article>
    <article className="yt-row ghost" aria-hidden="true"><div className="yt-thumb ghost-thumb"/><div className="yt-meta"><div><h3/><p/></div></div></article>
   </div>}
   {mode==='mobile'&&<div className="yt-phone"><article className="yt-card main"><Thumb scene={scene} duration="12:48"/><Meta title={shown} channel={channel}/></article></div>}
   {mode==='side'&&<div className="yt-list side">
    <article className="yt-row compact main"><Thumb scene={scene} duration="12:48"/><div className="yt-meta"><div><h3>{shown}</h3><p>{channel}</p><p>128 mil visualizações</p></div></div></article>
    {[0,1].map(i=><article key={i} className="yt-row compact ghost" aria-hidden="true"><div className="yt-thumb ghost-thumb"/><div className="yt-meta"><div><h3/><p/></div></div></article>)}
   </div>}
  </div>
  <p className="subtle">Confira se o assunto e as palavras continuam claros em tamanho pequeno. Canal, visualizações e duração são de exemplo.</p>
 </Modal>;
}
