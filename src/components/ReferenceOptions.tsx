import {useEffect,useState} from 'react';
import {config} from '../lib/generation';
import {ReferencePreview} from './ReferencePreview';
import {ReferenceStudy,type VisualStudy} from './ReferenceStudy';
import './reference-library.css';
type Item={id:string;title:string;channel:string;url?:string;study?:VisualStudy};
export function ReferenceOptions({selected,onChoose}:{selected?:string;onChoose:(id:string)=>void}){
 const [items,setItems]=useState<Item[]>([]),[token,setToken]=useState(''),[channel,setChannel]=useState(''),[page,setPage]=useState(0),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{let alive=true;void config().then(async c=>{const response=await fetch('/api/generation/library',{headers:{'X-Studio-Token':c.token}});if(!response.ok)throw Error();const data=await response.json();if(alive){setToken(c.token);setItems(data.items??[])}}).catch(()=>{if(alive)setError('Não foi possível carregar as referências dos canais. Recarregue a página para tentar novamente.')}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[]);
 const filtered=items.filter(i=>!channel||i.channel===channel).reverse(),pages=Math.max(1,Math.ceil(filtered.length/6));
 return <section className="channel-reference-options" aria-labelledby="channel-reference-title"><div className="section-heading"><div><span className="eyebrow">ACERVO PRIVADO</span><h2 id="channel-reference-title">Thumbnails dos canais</h2><p>Escolha uma imagem para orientar cor, luz e acabamento. Selecionar não gera nem cobra.</p></div></div>
 {loading?<p role="status">Carregando referências dos canais…</p>:error?<p role="status">{error}</p>:<><label>Filtrar referências por canal<select value={channel} onChange={e=>{setChannel(e.target.value);setPage(0)}}><option value="">Todos os canais</option>{[...new Set(items.map(i=>i.channel))].sort().map(c=><option key={c} value={c}>{c}</option>)}</select></label>
 <div className="imported-grid">{filtered.slice(page*6,page*6+6).map(item=><article key={item.id}><ReferencePreview id={item.id} token={token} alt={item.title}/><h3>{item.title}</h3><p>{item.channel}{item.url&&<> · <a href={item.url} target="_blank" rel="noreferrer noopener">Ver vídeo original</a></>}</p><button className="outline-button" aria-pressed={selected===item.id} onClick={()=>onChoose(item.id)}>{selected===item.id?'Inspiração selecionada':'Usar como inspiração'}</button><ReferenceStudy study={item.study}/></article>)}</div>
 {!items.length&&<p>As imagens importadas em Referências aparecem aqui.</p>}{pages>1&&<div className="import-pagination"><button className="outline-button" disabled={!page} onClick={()=>setPage(p=>p-1)}>Thumbnails anteriores</button><span>{page+1} / {pages}</span><button className="outline-button" disabled={page+1>=pages} onClick={()=>setPage(p=>p+1)}>Mais thumbnails</button></div>}</>}
 </section>;
}
