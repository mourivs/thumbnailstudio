import {useMemo} from 'react';
import {Eye} from 'lucide-react';
import {createText,type Composition,type Reference} from '../../lib/model';
import {SceneCanvas} from '../SceneCanvas';

// Prévia local da composição escolhida com o título do usuário. Não chama IA e não cobra:
// é a mesma composição do "thumbnail demo"; a imagem final da IA pode ser diferente.
export function LivePreview({reference,title,parts}:{reference:Reference;title:string;parts:string[]}){
 const headline=(title.trim()||reference.phrase).slice(0,40).toUpperCase();
 const scene=useMemo<Composition>(()=>({background:reference.image,texts:[createText(headline)],logo:null,contrast:1,warmth:0}),[reference.image,headline]);
 return <figure className="live-preview">
  <div className="live-frame"><SceneCanvas scene={scene} small/></div>
  <figcaption>
   <span className="live-label"><Eye size={14}/>Prévia da composição</span>
   <strong>{reference.title}</strong>
   {parts.length>0&&<ul aria-label="Sua cena">{parts.slice(0,6).map(p=><li key={p}>{p}</li>)}</ul>}
   <small>Mostra o estilo e o seu título. A imagem final é criada só quando você confirma “Gerar com IA”.</small>
  </figcaption>
 </figure>;
}
