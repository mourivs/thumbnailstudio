import {useEffect,useState} from 'react';
export function ReferencePreview({id,token,alt=''}:{id:string;token:string;alt?:string}){
 const [src,setSrc]=useState(''),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();let url='';setSrc('');setFailed(false);
  void fetch('/api/generation/library/'+encodeURIComponent(id),{headers:{'X-Studio-Token':token},signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>{if(!controller.signal.aborted){url=URL.createObjectURL(blob);setSrc(url)}}).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
  return()=>{controller.abort();if(url)URL.revokeObjectURL(url)};
 },[id,token,retry]);
 return src?<img src={src} alt={alt} width={320} height={180}/>:<div className="reference-placeholder" role="status">{failed?<>Prévia indisponível<button type="button" className="text-button" onClick={()=>setRetry(n=>n+1)}>Tentar carregar prévia</button></>:'Carregando prévia…'}</div>;
}
