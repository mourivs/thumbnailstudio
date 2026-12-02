import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {Brush,Eraser,Trash2,ShieldCheck,Crop,ScanFace} from 'lucide-react';
import {WIDTH,HEIGHT} from '../lib/renderer';
import {detectFaces,faceProtection} from '../lib/faces';

type Layer='edit'|'protect';
export interface AreaInfo{hasEdit:boolean;protectedShare:number;removedByProtection:boolean}
const regions:{id:string;label:string;rect:[number,number,number,number]}[]=[
 {id:'left',label:'Metade esquerda',rect:[0,0,.5,1]},
 {id:'right',label:'Metade direita',rect:[.5,0,1,1]},
 {id:'top',label:'Parte superior',rect:[0,0,1,.5]},
 {id:'bottom',label:'Parte inferior',rect:[0,.5,1,1]},
 {id:'center',label:'Centro',rect:[.25,.15,.75,.85]},
];
const colors:Record<Layer,string>={edit:'#ed9888',protect:'#6aa7ff'};
const make=()=>{const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;return c};
const share=(canvas:HTMLCanvasElement)=>{
 const small=document.createElement('canvas');small.width=128;small.height=72;
 const ctx=small.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(canvas,0,0,128,72);
 const px=ctx.getImageData(0,0,128,72).data;let on=0;for(let i=3;i<px.length;i+=4)if(px[i]>127)on++;
 return on/(128*72);
};
const toPng=(whiteLayer:HTMLCanvasElement)=>{const out=make(),ctx=out.getContext('2d')!;ctx.fillStyle='#000';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.drawImage(whiteLayer,0,0);return out.toDataURL('image/png')};

// Paint overlay over the scene with two layers: "edit" (area the AI may change) and "protect" (faces/regions it must not touch).
// The mask sent for correction is: edit (or the whole image when nothing is painted) minus protect. White = editable.
export function AreaMask({active,value,protect,image,onChange,onProtect,children}:{active:boolean;value:string|null;protect:string|null;image:string;onChange:(mask:string|null,share:number,info:AreaInfo)=>void;onProtect:(mask:string|null)=>void;children:ReactNode}){
 const displays={edit:useRef<HTMLCanvasElement>(null),protect:useRef<HTMLCanvasElement>(null)};
 const masks=useRef<Record<Layer,HTMLCanvasElement>|null>(null),last=useRef<{x:number;y:number}|null>(null),restored=useRef<string|null|undefined>(undefined);
 const [layer,setLayer]=useState<Layer>('edit'),[brush,setBrush]=useState(70),[erase,setErase]=useState(false);
 const autoRan=useRef<string|null>(null),[faces,setFaces]=useState<{state:'idle'|'loading'|'error'}|{state:'done';count:number}>({state:'idle'});
 const detection=useRef(0),protectRevision=useRef(0),mounted=useRef(true),currentImage=useRef(image);currentImage.current=image;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;detection.current++;autoRan.current=null}},[]);
 const [editShare,setEditShare]=useState(0),[protectShare,setProtectShare]=useState(0),[removed,setRemoved]=useState(false);
 const m=()=>{masks.current??={edit:make(),protect:make()};return masks.current};
 const shown=active||editShare>0||protectShare>0;
 function repaint(l:Layer){
  const ctx=displays[l].current?.getContext('2d');if(!ctx)return;
  ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,WIDTH,HEIGHT);ctx.drawImage(m()[l],0,0);
  ctx.globalCompositeOperation='source-in';ctx.fillStyle=colors[l];ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.globalCompositeOperation='source-over';
 }
 useEffect(()=>{repaint('edit');repaint('protect')},[shown]); // eslint-disable-line react-hooks/exhaustive-deps
 // Recomputes the mask to send: edit (or everything) minus protect.
 function emit(notifyProtect=false){
  const e=share(m().edit),p=share(m().protect);setEditShare(e);setProtectShare(p);
  // Limites de tamanho são validados antes da correção. Nunca transformar uma área
  // pequena ou totalmente protegida em autorização para alterar a imagem inteira.
  const hasEdit=e>0,hasProtect=p>0;
  if(notifyProtect){protectRevision.current++;const next=hasProtect?toPng(m().protect):null;restored.current=next;onProtect(next);}
  if(!hasEdit&&!hasProtect){setRemoved(false);onChange(null,0,{hasEdit:false,protectedShare:0,removedByProtection:false});return}
  const eff=make(),ctx=eff.getContext('2d')!;
  if(hasEdit)ctx.drawImage(m().edit,0,0);else{ctx.fillStyle='#fff';ctx.fillRect(0,0,WIDTH,HEIGHT)}
  if(hasProtect){ctx.globalCompositeOperation='destination-out';ctx.drawImage(m().protect,0,0)}
  const s=share(eff),lost=hasEdit&&hasProtect&&s<e-0.002;setRemoved(lost);
  onChange(toPng(eff),s,{hasEdit,protectedShare:hasProtect?p:0,removedByProtection:lost});
 }
 function clear(l:Layer){
  m()[l].getContext('2d')!.clearRect(0,0,WIDTH,HEIGHT);repaint(l);emit(l==='protect');
 }
 // Restore external changes, including removal; locally emitted masks are already drawn.
 useEffect(()=>{
  if(restored.current===protect)return;restored.current=protect;
  const revision=++protectRevision.current;let cancelled=false;
  if(!protect){m().protect.getContext('2d')!.clearRect(0,0,WIDTH,HEIGHT);repaint('protect');emit();return}
  const img=new Image();img.onload=()=>{
   if(cancelled||revision!==protectRevision.current)return;
   const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;const ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(img,0,0,WIDTH,HEIGHT);
   const d=ctx.getImageData(0,0,WIDTH,HEIGHT);for(let i=0;i<d.data.length;i+=4){const on=d.data[i]>127;d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=on?255:0}
   m().protect.getContext('2d')!.putImageData(d,0,0);repaint('protect');emit();
  };img.src=protect;
  return()=>{cancelled=true;restored.current=undefined};
 },[protect]); // eslint-disable-line react-hooks/exhaustive-deps
 // The editor clears the area after a correction finishes; the protection stays.
 useEffect(()=>{if(value===null&&editShare>0){m().edit.getContext('2d')!.clearRect(0,0,WIDTH,HEIGHT);repaint('edit');emit()}},[value]); // eslint-disable-line react-hooks/exhaustive-deps
 // Local face detection fills the protect layer; the user can still refine it with brush and eraser.
 async function findFaces(){
  const request=++detection.current,revision=protectRevision.current;
  setFaces({state:'loading'});
  try{
   const boxes=await detectFaces(image);
   if(!mounted.current||request!==detection.current||currentImage.current!==image)return;
   if(revision!==protectRevision.current){setFaces({state:'idle'});return}
   if(boxes.length){
    const ctx=m().protect.getContext('2d')!;ctx.fillStyle='#fff';
    for(const b of boxes){const f=faceProtection(b);ctx.beginPath();ctx.ellipse(f.cx,f.cy,f.rx,f.ry,0,0,Math.PI*2);ctx.fill()}
    repaint('protect');emit(true);
   }
   setFaces({state:'done',count:boxes.length});
  }catch{if(mounted.current&&request===detection.current&&currentImage.current===image)setFaces({state:'error'})}
 }
 // Runs once per image when the area tool opens and no protection was saved yet.
 useEffect(()=>{
  if(!active||protect||autoRan.current===image)return;
  autoRan.current=image;void findFaces();
 },[active,image]); // eslint-disable-line react-hooks/exhaustive-deps
 function paint(ctx:CanvasRenderingContext2D,color:string,from:{x:number;y:number},to:{x:number;y:number}){
  ctx.globalCompositeOperation=erase?'destination-out':'source-over';ctx.strokeStyle=color;ctx.lineWidth=brush;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();ctx.globalCompositeOperation='source-over';
 }
 function stroke(a:{x:number;y:number},b:{x:number;y:number}){
  paint(m()[layer].getContext('2d')!,'#fff',a,b);const d=displays[layer].current?.getContext('2d');if(d)paint(d,colors[layer],a,b);
 }
 function point(e:PointerEvent<HTMLDivElement>){const r=e.currentTarget.getBoundingClientRect();return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*HEIGHT/r.height}}
 function down(e:PointerEvent<HTMLDivElement>){if(!active)return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);last.current=p;stroke(p,p)}
 function move(e:PointerEvent<HTMLDivElement>){if(!last.current)return;const p=point(e);stroke(last.current,p);last.current=p}
 function up(){if(!last.current)return;last.current=null;emit(layer==='protect')}
 function fill([x0,y0,x1,y1]:[number,number,number,number]){
  // A região escolhida substitui a área para a IA, mas só acrescenta à proteção: nunca apaga rostos já marcados.
  const ctx=m()[layer].getContext('2d')!;if(layer==='edit')ctx.clearRect(0,0,WIDTH,HEIGHT);ctx.fillStyle='#fff';ctx.fillRect(x0*WIDTH,y0*HEIGHT,(x1-x0)*WIDTH,(y1-y0)*HEIGHT);
  repaint(layer);emit(layer==='protect');
 }
 const percent=(v:number)=>Math.max(1,Math.round(v*100));
 const status=editShare>0
  ?'Área para a IA: '+percent(editShare)+'% da imagem.'+(protectShare>0?' Zona protegida: '+percent(protectShare)+'%.':'')+(removed?' A parte da área que cobria a zona protegida foi retirada.':'')
  :protectShare>0?'Nenhuma área pintada: a correção atuará na imagem inteira, exceto a zona protegida ('+percent(protectShare)+'%).':'Nenhuma área selecionada. A correção atuará na imagem inteira.';
 return <>
  <div className="area-stack">{children}
   {shown&&<div className={'area-overlays '+(active?'is-active':'')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <canvas ref={displays.edit} className="area-overlay" width={WIDTH} height={HEIGHT} aria-hidden="true"/>
    <canvas ref={displays.protect} className="area-overlay" width={WIDTH} height={HEIGHT} aria-hidden="true"/>
   </div>}
  </div>
  {active&&<div className="area-tools" role="group" aria-label="Área e proteção para correção por IA">
   <div className="area-row" role="group" aria-label="O que pintar">
    <button type="button" className={'chip '+(layer==='edit'?'active':'')} aria-pressed={layer==='edit'} onClick={()=>setLayer('edit')}><Crop size={13}/> Área para a IA</button>
    <button type="button" className={'chip protect '+(layer==='protect'?'active':'')} aria-pressed={layer==='protect'} onClick={()=>setLayer('protect')}><ShieldCheck size={13}/> Proteger rosto</button>
   </div>
   <p className="subtle">{layer==='protect'
    ?'Pinte os rostos e tudo que não pode mudar. Essa zona nunca é enviada para alteração e permanece idêntica à imagem atual.'
    :'Pinte a parte da imagem que a IA pode mudar. Não pinte rostos: a IA reconstrói o rosto e a pessoa pode deixar de ser reconhecível. Marque-os em Proteger rosto.'}</p>
   <div className="area-row">
    <button type="button" className={'chip '+(!erase?'active':'')} aria-pressed={!erase} onClick={()=>setErase(false)}><Brush size={13}/> Pincel</button>
    <button type="button" className={'chip '+(erase?'active':'')} aria-pressed={erase} onClick={()=>setErase(true)}><Eraser size={13}/> Borracha</button>
    <label className="area-size">Tamanho<input aria-label="Tamanho do pincel" type="range" min="20" max="220" value={brush} onChange={e=>setBrush(+e.target.value)}/></label>
    <button type="button" className="text-button" onClick={()=>clear(layer)} disabled={!(layer==='edit'?editShare:protectShare)}><Trash2 size={13}/> {layer==='edit'?'Limpar área':'Limpar proteção'}</button>
   </div>
   <div className="area-row">
    <button type="button" className="chip" onClick={()=>void findFaces()} disabled={faces.state==='loading'}><ScanFace size={13}/> Detectar rostos</button>
    <p className="subtle" role="status">{faces.state==='loading'?'Procurando rostos no seu computador, sem custo…'
     :faces.state==='error'?'Não foi possível detectar rostos. Marque-os manualmente em Proteger rosto.'
     :faces.state==='done'?(faces.count?faces.count+(faces.count>1?' rostos protegidos':' rosto protegido')+' automaticamente. Confira e ajuste com pincel ou borracha.':'Nenhum rosto encontrado automaticamente. Se há pessoas na imagem, marque-as em Proteger rosto.')
     :'A detecção é automática e pode falhar com rostos pequenos, de perfil ou cobertos.'}</p>
   </div>
   <div className="area-row" role="group" aria-label="Atalhos de região">{regions.map(r=><button type="button" key={r.id} className="chip" onClick={()=>fill(r.rect)}>{r.label}</button>)}</div>
   <p className="area-status" role="status">{status}</p>
  </div>}
 </>;
}
