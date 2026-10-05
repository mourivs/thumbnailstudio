import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {renderScene,textBounds,WIDTH,HEIGHT,type Bounds} from '../lib/renderer';
import type {Composition} from '../lib/model';
export function SceneCanvas({scene,selected,onSelect,onMove,small=false}:{scene:Composition;selected?:string|null;onSelect?:(id:string|null)=>void;onMove?:(id:string,x:number,y:number)=>void;small?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),host=useRef<HTMLDivElement>(null);
 const [error,setError]=useState(''),[bounds,setBounds]=useState<Bounds|null>(null),[drag,setDrag]=useState<{id:string;x:number;y:number;px:number;py:number}|null>(null);
 useEffect(()=>{
  let alive=true;
  const temp=document.createElement('canvas');
  renderScene(temp,scene).then(()=>{if(!alive||!ref.current)return;const c=ref.current;c.width=WIDTH;c.height=HEIGHT;c.getContext('2d')!.drawImage(temp,0,0);
   const l=scene.texts.find(t=>t.id===selected);setBounds(l?textBounds(c.getContext('2d')!,l):scene.logo&&scene.logo.id===selected?{x:scene.logo.x,y:scene.logo.y,width:scene.logo.width,height:scene.logo.width/scene.logo.ratio}:null);setError('');
  }).catch(e=>{if(alive)setError(e.message)});
  return()=>{alive=false};
 },[scene,selected]);
 function down(e:PointerEvent<HTMLDivElement>){
  if(!onSelect||!ref.current)return;
  const rect=e.currentTarget.getBoundingClientRect(),x=(e.clientX-rect.left)*WIDTH/rect.width,y=(e.clientY-rect.top)*HEIGHT/rect.height;
  const candidates=[...scene.texts.map(t=>({id:t.id,b:textBounds(ref.current!.getContext('2d')!,t),x:t.x,y:t.y})),...(scene.logo?[{id:scene.logo.id,b:{x:scene.logo.x,y:scene.logo.y,width:scene.logo.width,height:scene.logo.width/scene.logo.ratio},x:scene.logo.x,y:scene.logo.y}]:[])];
  const hit=candidates.reverse().find(({b})=>x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height);
  onSelect(hit?.id??null);
  if(hit){e.currentTarget.setPointerCapture(e.pointerId);setDrag({id:hit.id,x:hit.x,y:hit.y,px:e.clientX,py:e.clientY});}
 }
 function finish(e:PointerEvent<HTMLDivElement>){
  if(!drag)return;
  const rect=e.currentTarget.getBoundingClientRect(),x=drag.x+(e.clientX-drag.px)*WIDTH/rect.width,y=drag.y+(e.clientY-drag.py)*HEIGHT/rect.height;
  onMove?.(drag.id,Math.max(0,Math.min(WIDTH-80,x)),Math.max(0,Math.min(HEIGHT-80,y)));setDrag(null);
 }
 return <div ref={host} className={'scene '+(small?'scene-small':'')} onPointerDown={small?undefined:down} onPointerMove={e=>{if(drag&&bounds){const r=e.currentTarget.getBoundingClientRect();setBounds({...bounds,x:drag.x+(e.clientX-drag.px)*WIDTH/r.width,y:drag.y+(e.clientY-drag.py)*HEIGHT/r.height})}}} onPointerUp={finish} onPointerCancel={()=>setDrag(null)}>
  <canvas ref={ref} width={WIDTH} height={HEIGHT} role="img" aria-label={'Thumbnail: '+scene.texts.map(t=>t.text).join(' ')}/>
  {!small&&bounds&&<div className="selection" style={{left:bounds.x/WIDTH*100+'%',top:bounds.y/HEIGHT*100+'%',width:bounds.width/WIDTH*100+'%',height:bounds.height/HEIGHT*100+'%'}}><i/><i/><i/><i/></div>}
  {error&&<div role="alert" className="canvas-error">{error}</div>}
 </div>
}
