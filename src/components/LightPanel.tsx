import {Sparkles,X} from 'lucide-react';
import {looks,type LookId,type LookLayer} from '../lib/looks';
import type {Composition} from '../lib/model';
import {Slider} from './ui/Slider';
import './light-panel.css';

/** Luz e textura: camadas de iluminação no estilo Photoshop. Manual e sem custo. */
export function LightPanel({scene,onChange}:{scene:Composition;onChange:(patch:Partial<Composition>)=>void}){
 const active=scene.looks??[];
 const has=(id:LookId)=>active.some(l=>l.id===id);
 const full=active.length>=3;
 const toggle=(id:LookId)=>{if(!has(id)&&full)return;onChange({looks:has(id)?active.filter(l=>l.id!==id):[...active,{id,amount:.6}]})};
 const setAmount=(id:LookId,amount:number)=>onChange({looks:active.map(l=>l.id===id?{...l,amount}:l)});
 return <section className="light-panel" aria-labelledby="light-panel-title">
  <h3 id="light-panel-title"><Sparkles size={16}/>Luz e textura</h3>
  <p className="light-hint">Camadas de luz por cima da imagem, como no Photoshop. Combine até três.</p>
  <div className="light-grid" role="group" aria-label="Estilos de luz">
   {looks.map(l=><button type="button" key={l.id} className={'light-chip'+(has(l.id)?' on':'')} aria-pressed={has(l.id)} disabled={full&&!has(l.id)} title={l.hint} onClick={()=>toggle(l.id)}>
    <i className="keep-colors" style={{background:l.swatch}} aria-hidden="true"/><span>{l.name}</span></button>)}
  </div>
  {full&&<p className="light-limit" role="status">Três luzes é o máximo. Remova uma para trocar.</p>}
  {active.length>0&&<div className="light-layers">{active.map((l:LookLayer)=>{const def=looks.find(d=>d.id===l.id);if(!def)return null;return <div className="light-layer" key={l.id}>
   <Slider label={def.name} ariaLabel={'Intensidade da luz '+def.name} min={0} max={100} value={Math.round(l.amount*100)} format={v=>v+'%'} onChange={v=>setAmount(l.id,v/100)}/>
   <button type="button" className="light-remove" aria-label={'Remover luz '+def.name} onClick={()=>toggle(l.id)}><X size={14}/></button></div>})}</div>}
  <Slider label="Grão" ariaLabel="Grão da imagem" min={0} max={100} value={Math.round((scene.grain??0)*100)} format={v=>v+'%'} onChange={v=>onChange({grain:v/100})}/>
  {(active.length>0||(scene.grain??0)>0)&&<button type="button" className="text-button" onClick={()=>onChange({looks:[],grain:0})}>Remover luz e textura</button>}
 </section>;
}
