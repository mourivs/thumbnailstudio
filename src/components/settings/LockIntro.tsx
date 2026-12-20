import {useEffect,useState,type ReactNode} from 'react';

/*
 * Entrada da seção de dados: um cadeado 3D chega girando, o arco destrava e a seção aparece por trás.
 * Uma vez por visita à aba; com movimento reduzido, mostra o conteúdo direto.
 */
export function LockIntro({children}:{children:ReactNode}){
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const [phase,setPhase]=useState<'in'|'open'|'done'>(reduce?'done':'in');
 useEffect(()=>{if(phase==='done')return;const t1=window.setTimeout(()=>setPhase('open'),900),t2=window.setTimeout(()=>setPhase('done'),1700);return()=>{window.clearTimeout(t1);window.clearTimeout(t2)}},[phase==='done']);// eslint-disable-line react-hooks/exhaustive-deps
 return <div className={'lock-intro is-'+phase}>
  {phase!=='done'&&<div className="lock-stage" aria-hidden="true" onClick={()=>setPhase('done')}>
   <div className="lock3d"><i className="lock-shackle"/><i className="lock-body"><i className="lock-face front"><i className="lock-hole"/></i><i className="lock-face back"/><i className="lock-face side l"/><i className="lock-face side r"/><i className="lock-face top"/></i></div>
   <span className="lock-caption">{phase==='open'?'Desbloqueado':'Seus dados'}</span>
  </div>}
  <div className="lock-content">{children}</div>
 </div>;
}
