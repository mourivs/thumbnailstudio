import {Maximize2,RectangleHorizontal} from 'lucide-react';
import {exportWidths,type ExportWidth} from '../../lib/renderer';
import {defaultComposer,type ComposerOptions} from '../../lib/storage';

// Só 16:9 existe de verdade no editor e na exportação; os demais ficam visíveis, mas bloqueados.
const ratios=[{id:'16:9',label:'16:9',note:'YouTube',ready:true},{id:'9:16',label:'9:16',note:'Shorts',ready:false},{id:'1:1',label:'1:1',note:'Quadrado',ready:false},{id:'4:3',label:'4:3',note:'Clássico',ready:false}];

// Modelo e intensidade ficam no campo de texto; aqui ficam resolução e proporção.
export function Composer({value,onChange,disabled}:{value?:ComposerOptions;onChange:(next:ComposerOptions)=>void;disabled?:boolean}){
 const opts=value??defaultComposer();
 const set=<K extends keyof ComposerOptions>(key:K,v:ComposerOptions[K])=>onChange({...opts,[key]:v});
 return <div className="composer" role="group" aria-label="Tamanho da imagem">
  <label className="composer-field"><Maximize2 size={14} aria-hidden="true"/><span>Resolução</span>
   <select aria-label="Resolução" value={opts.exportWidth} disabled={disabled} onChange={e=>set('exportWidth',Number(e.target.value) as ExportWidth)}>
    {exportWidths.map(w=><option key={w} value={w}>{w} × {w*9/16}{w===1280?' · padrão':w===3840?' · 4K':''}</option>)}
   </select></label>
  <div className="composer-field"><RectangleHorizontal size={14} aria-hidden="true"/><span>Proporção</span>
   <div className="composer-seg" role="radiogroup" aria-label="Proporção">{ratios.map(r=><button key={r.id} type="button" role="radio" aria-checked={r.ready} aria-disabled={!r.ready} className={r.ready?'active':''} disabled={!r.ready||disabled} title={r.ready?r.note:r.note+' · em breve'}>{r.label}</button>)}</div></div>
  <p className="composer-note">Proporções além de 16:9 chegam depois.</p>
 </div>;
}
