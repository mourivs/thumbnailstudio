import {Maximize2,RectangleHorizontal} from 'lucide-react';
import {exportWidths,type ExportWidth} from '../../lib/renderer';
import type {ComposerOptions} from '../../lib/storage';

// Só 16:9 existe de verdade no editor e na exportação; os demais ficam visíveis, mas bloqueados.
const ratios=[{id:'16:9',label:'16:9',note:'YouTube',ready:true},{id:'9:16',label:'9:16',note:'Shorts',ready:false},{id:'1:1',label:'1:1',note:'Quadrado',ready:false},{id:'4:3',label:'4:3',note:'Clássico',ready:false}];

// Resolução ao lado de modelo e intensidade, na barra do campo de texto.
export function ResolutionPick({value,onChange}:{value:ExportWidth;onChange:(w:ExportWidth)=>void}){
 return <label className="res-pick" title="Resolução da imagem"><Maximize2 size={13} aria-hidden="true"/><span className="sr-only">Resolução da imagem</span>
  <select aria-label="Resolução da imagem" value={value} onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} onChange={e=>onChange(Number(e.target.value) as ExportWidth)}>
   {exportWidths.map(w=><option key={w} value={w}>{w===3840?'4K · ':''}{w}×{w*9/16}</option>)}
  </select></label>;
}
// Resolução fica na barra do campo de texto; aqui fica só a proporção.
export function Composer({disabled}:{value?:ComposerOptions;onChange?:(next:ComposerOptions)=>void;disabled?:boolean}){
 return <div className="composer" role="group" aria-label="Proporção da imagem">
  <div className="composer-field"><RectangleHorizontal size={14} aria-hidden="true"/><span>Proporção</span>
   <div className="composer-seg" role="radiogroup" aria-label="Proporção">{ratios.map(r=><button key={r.id} type="button" role="radio" aria-checked={r.ready} aria-disabled={!r.ready} className={r.ready?'active':''} disabled={!r.ready||disabled} title={r.ready?r.note:r.note+' · em breve'}>{r.label}</button>)}</div></div>
  <p className="composer-note">Proporções além de 16:9 chegam depois.</p>
 </div>;
}
