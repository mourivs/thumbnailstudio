import {useEffect,useMemo,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {renderScene,WIDTH,HEIGHT} from '../lib/renderer';
import type {Composition} from '../lib/model';
import {dragHandle,find,hitTest,layerOf,movePatch,scaleUniform,snapCenter,snapRotation,type AnyLayer,type Handle,type LayerKind,type Patch} from '../lib/transform';

type Gesture=
 |{mode:'move';id:string;kind:LayerKind;layer:AnyLayer;start:{x:number;y:number};cx:number;cy:number}
 |{mode:'handle';id:string;kind:LayerKind;layer:AnyLayer;handle:Handle}
 |{mode:'rotate';id:string;kind:LayerKind;layer:AnyLayer;cx:number;cy:number;startAngle:number;startRot:number}
 |{mode:'pinch';id:string;kind:LayerKind;layer:AnyLayer;d0:number;a0:number;startRot:number};
const HANDLES:{h:Handle;label:string}[]=[{h:'nw',label:'Redimensionar'},{h:'ne',label:'Redimensionar'},{h:'sw',label:'Redimensionar'},{h:'se',label:'Redimensionar'},{h:'w',label:'Largura'},{h:'e',label:'Largura'}];
const withPatch=(scene:Composition,id:string,patch:Patch):Composition=>({
 ...scene,
 texts:scene.texts.map(t=>t.id===id?{...t,...patch}:t),
 shapes:scene.shapes?.map(s=>s.id===id?{...s,...patch}:s),
 logo:scene.logo&&scene.logo.id===id?{...scene.logo,...patch}:scene.logo,
});

export function SceneCanvas({scene,selected,onSelect,onTransform,onActivate,small=false,guides=false}:{scene:Composition;selected?:string|null;onSelect?:(id:string|null)=>void;onTransform?:(id:string,patch:Patch)=>void;onActivate?:(id:string)=>void;small?:boolean;guides?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),host=useRef<HTMLDivElement>(null);
 const [error,setError]=useState(''),[tick,setTick]=useState(0);
 const [live,setLive]=useState<{id:string;patch:Patch}|null>(null),[snap,setSnap]=useState({v:false,h:false});
 const gesture=useRef<Gesture|null>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),liveRef=useRef<typeof live>(null);
 const shown=useMemo(()=>live?withPatch(scene,live.id,live.patch):scene,[scene,live]);
 // Fila de renderização: nunca cancela um quadro em andamento (o que travava a imagem durante o arraste);
 // ao terminar, desenha de novo só se chegou uma cena mais nova.
 const latest=useRef(shown),busy=useRef(false),dirty=useRef(false),mounted=useRef(true),temp=useRef<HTMLCanvasElement|null>(null),raf=useRef(0);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;cancelAnimationFrame(raf.current)}},[]);
 const pump=useRef(async()=>{
  if(busy.current){dirty.current=true;return}
  busy.current=true;
  try{
   do{
    dirty.current=false;
    const tmp=temp.current??=document.createElement('canvas');
    try{
     await renderScene(tmp,latest.current);
     const c=ref.current;if(!mounted.current||!c)break;
     if(c.width!==WIDTH||c.height!==HEIGHT){c.width=WIDTH;c.height=HEIGHT}
     const ctx=c.getContext('2d')!;ctx.clearRect(0,0,WIDTH,HEIGHT);ctx.drawImage(tmp,0,0);
     setTick(t=>t+1);setError('');
    }catch(e){if(mounted.current)setError((e as Error).message)}
   }while(dirty.current&&mounted.current);
  }finally{busy.current=false}
 });
 useEffect(()=>{latest.current=shown;void pump.current()},[shown]);
 const found=small?null:find(shown,selected);
 void tick;

 function point(e:{clientX:number;clientY:number}){const r=host.current!.getBoundingClientRect();return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*HEIGHT/r.height}}
 // O gesto lê liveRef na hora; a tela só atualiza uma vez por quadro, mesmo com mouses de alta frequência.
 function setLiveBoth(next:typeof live,now=false){
  liveRef.current=next;
  if(now||!next){cancelAnimationFrame(raf.current);raf.current=0;setLive(next);return}
  if(!raf.current)raf.current=requestAnimationFrame(()=>{raf.current=0;setLive(liveRef.current)});
 }
 function begin(id:string,mode:Exclude<Gesture['mode'],'pinch'>,e:{clientX:number;clientY:number},handle?:Handle){
  const f=find(scene,id);if(!f)return;const layer=layerOf(scene,f),p=point(e);
  if(mode==='move')gesture.current={mode,id,kind:f.kind,layer,start:p,cx:f.box.cx,cy:f.box.cy};
  else if(mode==='handle')gesture.current={mode,id,kind:f.kind,layer,handle:handle!};
  else gesture.current={mode,id,kind:f.kind,layer,cx:f.box.cx,cy:f.box.cy,startAngle:Math.atan2(p.y-f.box.cy,p.x-f.box.cx)*180/Math.PI,startRot:f.box.rot};
 }
 function down(e:ReactPointerEvent<HTMLDivElement>){
  if(!onSelect||small||(e.pointerType==='mouse'&&e.button!==0))return;
  host.current!.setPointerCapture(e.pointerId);
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.current.size===2&&selected){ // pinça: escala e gira a camada selecionada
   const start=liveRef.current?withPatch(scene,liveRef.current.id,liveRef.current.patch):scene;
   const f=find(start,selected);if(!f)return;
   const [a,b]=[...pointers.current.values()];
   gesture.current={mode:'pinch',id:f.id,kind:f.kind,layer:layerOf(start,f),d0:Math.hypot(b.x-a.x,b.y-a.y)||1,a0:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,startRot:f.box.rot};
   return;
  }
  if(pointers.current.size>1)return;
  const handle=(e.target as HTMLElement).closest<HTMLElement>('[data-handle]')?.dataset.handle;
  if(handle&&selected){begin(selected,handle==='rotate'?'rotate':'handle',e,handle as Handle);return}
  const hit=hitTest(scene,point(e).x,point(e).y);
  onSelect(hit);
  if(hit)begin(hit,'move',e);
 }
 function move(e:ReactPointerEvent<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const g=gesture.current;if(!g)return;
  let patch:Patch|null=null;
  if(g.mode==='pinch'){
   const [a,b]=[...pointers.current.values()];if(!b)return;
   const d=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
   patch={...scaleUniform(g.kind,g.layer,d/g.d0),...(g.kind==='logo'?{}:{rotation:snapRotation(g.startRot+ang-g.a0,false)})};
  }else{
   const p=point(e);
   if(g.mode==='move'){
    const c=snapCenter(g.cx+p.x-g.start.x,g.cy+p.y-g.start.y);
    setSnap(c.guides);patch=movePatch(g.kind,g.layer,c.cx,c.cy);
   }else if(g.mode==='handle')patch=dragHandle(g.kind,g.layer,g.handle,p,e.shiftKey);
   else{
    const ang=Math.atan2(p.y-g.cy,p.x-g.cx)*180/Math.PI;
    patch={rotation:snapRotation(g.startRot+ang-g.startAngle,e.shiftKey)};
   }
  }
  if(patch)setLiveBoth({id:g.id,patch});
 }
 function end(e:ReactPointerEvent<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return;
  pointers.current.delete(e.pointerId);
  if(host.current?.hasPointerCapture(e.pointerId))host.current.releasePointerCapture(e.pointerId);
  const g=gesture.current;if(!g)return;
  if(liveRef.current&&e.type==='pointerup')onTransform?.(liveRef.current.id,liveRef.current.patch);
  gesture.current=null;setLiveBoth(null);setSnap({v:false,h:false});
 }
 // Trackpad: Ctrl + roda (ou pinça do trackpad) escala a camada selecionada.
 useEffect(()=>{
  const el=host.current;if(!el||small||!onTransform)return;
  const wheel=(e:WheelEvent)=>{
   if(!e.ctrlKey||!selected)return;
   const f=find(scene,selected);if(!f)return;
   e.preventDefault();
   onTransform(selected,scaleUniform(f.kind,layerOf(scene,f),Math.exp(-e.deltaY*.01)));
  };
  el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
 },[scene,selected,small,onTransform]);

 const box=found?.box;
 const overlay=box&&<div className={'selection '+(live?'is-active':'')} aria-hidden="true" style={{left:(box.cx-box.w/2)/WIDTH*100+'%',top:(box.cy-box.h/2)/HEIGHT*100+'%',width:box.w/WIDTH*100+'%',height:box.h/HEIGHT*100+'%',transform:`rotate(${box.rot}deg)`}}>
  {HANDLES.filter(h=>(h.h!=='e'&&h.h!=='w')||found!.kind!=='logo').map(({h})=><i key={h} className={'handle handle-'+h} data-handle={h}/>)}
  {found!.kind!=='logo'&&<i className="handle handle-rotate" data-handle="rotate"><b/></i>}
  {live&&<span className="selection-readout">{live.patch.rotation!==undefined&&Object.keys(live.patch).length===1?Math.round(live.patch.rotation)+'°':found!.kind==='text'&&live.patch.size?live.patch.size+' px':Math.round(box.w)+' × '+Math.round(box.h)}</span>}
 </div>;
 return <div ref={host} className={'scene '+(small?'scene-small ':'')+(selected?'scene-has-selection':'')} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onDoubleClick={e=>{if(small||!onActivate)return;const p=point(e),id=hitTest(scene,p.x,p.y);if(id)onActivate(id)}}>
  <canvas ref={ref} width={WIDTH} height={HEIGHT} role="img" aria-label={'Thumbnail: '+scene.texts.map(t=>t.text).join(' ')}/>
  {!small&&guides&&<div className="safe-guides" aria-hidden="true"><i className="third v1"/><i className="third v2"/><i className="third h1"/><i className="third h2"/><i className="safe-margin"/><span className="yt-badge">Indicador de duração</span></div>}
  {!small&&snap.v&&<i className="snap-line snap-v" aria-hidden="true"/>}{!small&&snap.h&&<i className="snap-line snap-h" aria-hidden="true"/>}
  {!small&&overlay}
  {error&&<div role="alert" className="canvas-error">{error}</div>}
 </div>
}
