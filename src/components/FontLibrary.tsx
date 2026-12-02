import {useEffect,useRef,useState} from 'react';
import {Heart,Search,Check} from 'lucide-react';
import {fontCatalog} from '../lib/fonts';
import type {TextLayer} from '../lib/model';
import {readPreference,writePreference} from '../lib/storage';
import {Modal} from './ui/Modal';
export function FontLibrary({layer,onChoose,onClose}:{layer:TextLayer;onChoose:(name:string)=>void;onClose:()=>void}){
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const [query,setQuery]=useState(''),[category,setCategory]=useState('Todas'),[favorites,setFavorites]=useState(()=>readPreference('ts-font-favorites')),[onlyFavorites,setOnlyFavorites]=useState(false),[error,setError]=useState(''),[loading,setLoading]=useState('');
 const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const shown=fontCatalog.filter(f=>(category==='Todas'||f.category===category)&&(!onlyFavorites||favorites.includes(f.name))&&normalize(f.name+' '+f.hint+' '+f.category).includes(normalize(query)));
 async function choose(name:string,weight:number){setLoading(name);setError('');try{const faces=await document.fonts.load(`${weight} 48px "${name}"`,layer.text||'AÇÃO');if(!faces.length)throw Error();if(alive.current)onChoose(name)}catch{if(alive.current)setError('Não foi possível carregar esta fonte. Tente novamente.')}finally{if(alive.current)setLoading('')}}
 return <Modal title="Banco de fontes" onClose={onClose} wide>
  <p className="font-library-intro">24 famílias para dar voz à sua thumbnail. Compare sua frase e mantenha as cores e os efeitos que já escolheu.</p>
  <div className="font-library-tools"><label className="style-search"><Search size={16}/><input aria-label="Buscar fontes" placeholder="Nome ou estilo, como quadrinhos" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="outline-button" aria-label="Mostrar fontes favoritas" aria-pressed={onlyFavorites} onClick={()=>setOnlyFavorites(!onlyFavorites)}><Heart size={16} fill={onlyFavorites?'currentColor':'none'}/>Favoritas</button></div>
  <div className="style-filters" aria-label="Categorias de fontes">{['Todas','Impacto','Expressivas','Gaming','Elegantes'].map(c=><button key={c} className={'chip '+(category===c?'active':'')} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
  <p className="subtle" role="status">{shown.length} fontes · prévia da sua frase</p>
  <div className="font-bank-grid">{shown.map(f=><article key={f.name} className={'font-bank-card '+(layer.font===f.name?'selected':'')}><div className="font-bank-meta"><span>{f.category}</span><button className="icon-button" aria-label={'Favoritar fonte '+f.name} aria-pressed={favorites.includes(f.name)} onClick={()=>{const next=favorites.includes(f.name)?favorites.filter(n=>n!==f.name):[...favorites,f.name];setFavorites(next);writePreference('ts-font-favorites',next)}}><Heart size={15} fill={favorites.includes(f.name)?'currentColor':'none'}/></button></div><button className="font-bank-select" disabled={Boolean(loading)} aria-label={'Aplicar fonte '+f.name} aria-pressed={layer.font===f.name} onClick={()=>void choose(f.name,f.weight)}><span className="font-bank-sample" style={{fontFamily:`"${f.name}"`,fontWeight:f.weight}}>{layer.text.trim()||'ISSO É INCRÍVEL!'}</span><strong>{f.name}{layer.font===f.name&&<Check size={14}/>}</strong><small>{loading===f.name?'Carregando…':f.hint}</small></button><p className="font-bank-pair">Combina com <span>{f.pair}</span></p></article>)}</div>
  {!shown.length&&<p className="font-library-intro">Nenhuma fonte neste filtro. Experimente outra busca ou desative Favoritas.</p>}{error&&<p role="alert" className="error">{error}</p>}
  <p className="subtle">Dica: use uma fonte de destaque e uma de apoio. 3D, contorno e recorte ficam nos estilos do editor. Trocar fontes não consome créditos.</p>
 </Modal>;
}
