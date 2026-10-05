import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {Brush,Eraser,Trash2} from 'lucide-react';
import {WIDTH,HEIGHT} from '../lib/renderer';

const regions:{id:string;label:string;rect:[number,number,number,number]}[]=[
 {id:'left',label:'Metade esquerda',rect:[0,0,.5,1]},
 {id:'right',label:'Metade direita',rect:[.5,0,1,1]},
 {id:'top',label:'Parte superior',rect:[0,0,1,.5]},
 {id:'bottom',label:'Parte inferior',rect:[0,.5,1,1]},
 {id:'center',label:'Centro',rect:[.25,.15,.75,.85]},
];
const coral='#ed9888';
const make=()=>{const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;return c};

// Wraps the scene with a paint overlay. The mask is white (editable) on black, 1280x720, exported as a PNG data URL.
export function AreaMask({active,value,onChange,children}:{active:boolean;value:string|null;onChange:(mask:string|null,percent:number)=>void;children:ReactNode}){
 const display=useRef<HTMLCanvasElement>(null),mask=useRef<HTMLCanvasElement|null>(null),last=useRef<{x:number;y:number}|null>(null);
 const [brush,setBrush]=useState(70),[erase,setErase]=useState(false),[percent,setPercent]=useState(0);
 const masks=()=>{mask.current??=make();return mask.current};
 function emit(){
  const small=document.createElement('canvas');small.width=128;small.height=72;
  const sctx=small.getContext('2d',{willReadFrequently:true})!;sctx.drawImage(masks(),0,0,128,72);
  const px=sctx.getImageData(0,0,128,72).data;let on=0;for(let i=3;i<px.length;i+=4)if(px[i]>127)on++;
  const share=on/(128*72);setPercent(share);
  if(share<0.005){onChange(null,0);return}
  const out=make(),ctx=out.getContext('2d')!;ctx.fillStyle='#000';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.drawImage(masks(),0,0);
  onChange(out.toDataURL('image/png'),share);
 }
 function clear(notify=true){
  masks().getContext('2d')!.clearRect(0,0,WIDTH,HEIGHT);display.current?.getContext('2d')!.clearRect(0,0,WIDTH,HEIGHT);setPercent(0);
  if(notify)onChange(null,0);
 }
 // The editor clears the selection after a correction finishes.
 useEffect(()=>{if(value===null&&percent>0)clear(false)},[value]); // eslint-disable-line react-hooks/exhaustive-deps
 function paint(ctx:CanvasRenderingContext2D,color:string,from:{x:number;y:number},to:{x:number;y:number}){
  ctx.globalCompositeOperation=erase?'destination-out':'source-over';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=brush;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
 }
 function point(e:PointerEvent<HTMLCanvasElement>){const r=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*HEIGHT/r.height}}
 function down(e:PointerEvent<HTMLCanvasElement>){if(!active)return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);last.current=p;stroke(p,p)}
 function stroke(a:{x:number;y:number},b:{x:number;y:number}){paint(masks().getContext('2d')!,'#fff',a,b);paint(display.current!.getContext('2d')!,coral,a,b)}
 function move(e:PointerEvent<HTMLCanvasElement>){if(!last.current)return;const p=point(e);stroke(last.current,p);last.current=p}
 function up(){if(!last.current)return;last.current=null;emit()}
 function fill([x0,y0,x1,y1]:[number,number,number,number]){
  clear(false);
  const targets:[CanvasRenderingContext2D,string][]=[[masks().getContext('2d')!,'#fff'],[display.current!.getContext('2d')!,coral]];
  for(const [ctx,color] of targets){ctx.globalCompositeOperation='source-over';ctx.fillStyle=color;ctx.fillRect(x0*WIDTH,y0*HEIGHT,(x1-x0)*WIDTH,(y1-y0)*HEIGHT)}
  emit();
 }
 return <>
  <div className="area-stack">{children}
   {(active||percent>0)&&<canvas ref={display} className={'area-overlay '+(active?'is-active':'')} width={WIDTH} height={HEIGHT} aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>}
  </div>
  {active&&<div className="area-tools" role="group" aria-label="Seleção de área para correção por IA">
   <p className="subtle">Pinte a parte da imagem que a IA pode mudar. O restante é recomposto a partir da imagem atual. A seleção não garante resultado perfeito.</p>
   <div className="area-row">
    <button type="button" className={'chip '+(!erase?'active':'')} aria-pressed={!erase} onClick={()=>setErase(false)}><Brush size={13}/> Pincel</button>
    <button type="button" className={'chip '+(erase?'active':'')} aria-pressed={erase} onClick={()=>setErase(true)}><Eraser size={13}/> Borracha</button>
    <label className="area-size">Tamanho<input aria-label="Tamanho do pincel" type="range" min="20" max="220" value={brush} onChange={e=>setBrush(+e.target.value)}/></label>
    <button type="button" className="text-button" onClick={()=>clear()} disabled={!percent}><Trash2 size={13}/> Limpar</button>
   </div>
   <div className="area-row" role="group" aria-label="Atalhos de região">{regions.map(r=><button type="button" key={r.id} className="chip" onClick={()=>fill(r.rect)}>{r.label}</button>)}</div>
   <p className="area-status" role="status">{percent>0?'Área selecionada: '+Math.max(1,Math.round(percent*100))+'% da imagem.':'Nenhuma área selecionada. A correção atuará na imagem inteira.'}</p>
  </div>}
 </>;
}
