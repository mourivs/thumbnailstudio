import type {Composition,LogoLayer,ShapeLayer,TextLayer} from './model';
import {textBounds,WIDTH,HEIGHT} from './renderer';

// Transformações diretas no canvas (arrastar, escalar, girar). Tudo opera na caixa da camada,
// a mesma usada pelo renderizador, e preserva o canto oposto ao puxar uma alça.
export type Handle='nw'|'ne'|'sw'|'se'|'e'|'w';
export type LayerKind='text'|'shape'|'logo';
export type AnyLayer=TextLayer|ShapeLayer|LogoLayer;
export interface Box{cx:number;cy:number;w:number;h:number;rot:number}
export interface Found{kind:LayerKind;id:string;box:Box}
export type Patch=Partial<TextLayer>&Partial<ShapeLayer>&Partial<LogoLayer>;
export const MIN_TEXT=18,MAX_TEXT=280;

let measureCtx:CanvasRenderingContext2D|undefined;
const measure=()=>measureCtx??=document.createElement('canvas').getContext('2d')!;
const rad=(d:number)=>d*Math.PI/180;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export const rotate=(x:number,y:number,deg:number)=>{const c=Math.cos(rad(deg)),s=Math.sin(rad(deg));return {x:x*c-y*s,y:x*s+y*c}};

export function textBox(l:TextLayer):Box{const b=textBounds(measure(),l);return {cx:b.x+b.width/2,cy:b.y+b.height/2,w:b.width,h:b.height,rot:l.rotation??0}}
export const shapeBox=(s:ShapeLayer):Box=>({cx:s.x+s.width/2,cy:s.y+s.height/2,w:s.width,h:s.height,rot:s.rotation});
export const logoBox=(l:LogoLayer):Box=>{const h=l.width/l.ratio;return {cx:l.x+l.width/2,cy:l.y+h/2,w:l.width,h,rot:0}};
export const boxOfLayer=(kind:LayerKind,layer:AnyLayer):Box=>kind==='text'?textBox(layer as TextLayer):kind==='shape'?shapeBox(layer as ShapeLayer):logoBox(layer as LogoLayer);

export function find(scene:Composition,id:string|null|undefined):Found|null{
 if(!id)return null;
 const t=scene.texts.find(t=>t.id===id);if(t)return {kind:'text',id,box:textBox(t)};
 const s=(scene.shapes??[]).find(s=>s.id===id);if(s)return {kind:'shape',id,box:shapeBox(s)};
 if(scene.logo?.id===id)return {kind:'logo',id,box:logoBox(scene.logo)};
 return null;
}
export function layerOf(scene:Composition,f:Found):AnyLayer{
 return f.kind==='text'?scene.texts.find(t=>t.id===f.id)!:f.kind==='shape'?scene.shapes!.find(s=>s.id===f.id)!:scene.logo!;
}
// Ordem de desenho: formas, textos, logo. A busca começa pelo topo.
export function hitTest(scene:Composition,x:number,y:number):string|null{
 const all:Found[]=[];
 for(const s of scene.shapes??[])all.push({kind:'shape',id:s.id,box:shapeBox(s)});
 for(const t of scene.texts)all.push({kind:'text',id:t.id,box:textBox(t)});
 if(scene.logo)all.push({kind:'logo',id:scene.logo.id,box:logoBox(scene.logo)});
 for(const f of all.reverse()){
  const p=rotate(x-f.box.cx,y-f.box.cy,-f.box.rot);
  if(Math.abs(p.x)<=f.box.w/2+4&&Math.abs(p.y)<=f.box.h/2+4)return f.id;
 }
 return null;
}

// Patch que coloca a caixa da camada centrada em (cx,cy). O centro nunca sai da imagem.
export function movePatch(kind:LayerKind,layer:AnyLayer,cx:number,cy:number):Patch{
 cx=clamp(cx,0,WIDTH);cy=clamp(cy,0,HEIGHT);
 if(kind==='text'){const t=layer as TextLayer;return {x:Math.round(cx-t.width/2),y:Math.round(cy-textBox(t).h/2+10)}}
 if(kind==='shape'){const s=layer as ShapeLayer;return {x:Math.round(cx-s.width/2),y:Math.round(cy-s.height/2)}}
 const l=layer as LogoLayer;return {x:Math.round(cx-l.width/2),y:Math.round(cy-l.width/l.ratio/2)};
}

// Escala uniforme pelo fator s. `anchor` (-1..1 nos dois eixos) é o ponto da caixa que fica parado.
export function scaleUniform(kind:LayerKind,layer:AnyLayer,s:number,anchor:{x:number;y:number}={x:0,y:0}):Patch{
 const before=boxOfLayer(kind,layer);
 let scaled:AnyLayer,patch:Patch;
 if(kind==='text'){
  const t=layer as TextLayer;
  const size=clamp(Math.round(t.size*s),MIN_TEXT,MAX_TEXT),k=size/t.size;
  patch={size,width:clamp(Math.round(t.width*k),120,1240),depth:clamp(Math.round(t.depth*k),0,22),outline:clamp(Math.round(t.outline*k),0,12)};
  scaled={...t,...patch} as TextLayer;
 }else if(kind==='shape'){
  const sh=layer as ShapeLayer;
  const maxScale=1200/Math.max(sh.width,sh.height);
  const k=clamp(s,Math.min(maxScale,40/Math.min(sh.width,sh.height)),maxScale);
  patch={width:Math.round(sh.width*k),height:Math.round(sh.height*k),stroke:clamp(Math.round(sh.stroke*(.6+.4*k)),3,32)};
  scaled={...sh,...patch} as ShapeLayer;
 }else{
  const l=layer as LogoLayer;
  const maxWidth=Math.min(1000,720*l.ratio);
  patch={width:clamp(Math.round(l.width*s),Math.min(40,maxWidth),maxWidth)};
  scaled={...l,...patch} as LogoLayer;
 }
 const after=boxOfLayer(kind,scaled);
 const o=rotate(anchor.x*before.w/2,anchor.y*before.h/2,before.rot),o2=rotate(anchor.x*after.w/2,anchor.y*after.h/2,before.rot);
 return {...patch,...movePatch(kind,scaled,before.cx+o.x-o2.x,before.cy+o.y-o2.y)};
}

const DIR:Record<Handle,{x:number;y:number}>={nw:{x:-1,y:-1},ne:{x:1,y:-1},sw:{x:-1,y:1},se:{x:1,y:1},e:{x:1,y:0},w:{x:-1,y:0}};
// Arraste de alça. `p` é o ponteiro em coordenadas da cena e `layer` o estado no início do gesto.
export function dragHandle(kind:LayerKind,layer:AnyLayer,handle:Handle,p:{x:number;y:number},shift=false):Patch{
 const box=boxOfLayer(kind,layer),d=DIR[handle];
 const a=rotate(-d.x*box.w/2,-d.y*box.h/2,box.rot);
 const anchor={x:box.cx+a.x,y:box.cy+a.y};
 const v=rotate(p.x-anchor.x,p.y-anchor.y,-box.rot);
 const side=d.y===0;
 if(side&&kind==='text'){ // alças laterais mudam só a largura (quebra de linha)
  const t=layer as TextLayer;const width=Math.round(clamp(d.x*v.x,150,1240)-24);
  const scaled={...t,width};const nb=textBox(scaled);
  const o=rotate(d.x*nb.w/2,0,box.rot);
  return {width,...movePatch('text',scaled,anchor.x+o.x,anchor.y+o.y)};
 }
 if(kind==='shape'&&!shift){ // formas: redimensionamento livre (Shift mantém a proporção)
  const sh=layer as ShapeLayer;
  const w=d.x===0?sh.width:clamp(d.x*v.x,30,1200),h=d.y===0?sh.height:clamp(d.y*v.y,30,1200);
  const o=rotate(d.x*w/2,d.y*h/2,box.rot);
  return {width:Math.round(w),height:Math.round(h),...movePatch('shape',{...sh,width:w,height:h},anchor.x+o.x,anchor.y+o.y)};
 }
 const along=side?d.x*v.x/box.w:(d.x*v.x*box.w+d.y*v.y*box.h)/(box.w*box.w+box.h*box.h);
 return scaleUniform(kind,layer,Math.max(.05,along),{x:-d.x,y:-d.y});
}

export function snapRotation(deg:number,strict:boolean){
 const n=((deg+180)%360+360)%360-180;
 if(strict)return Math.round(n/15)*15;
 const near=Math.round(n/45)*45;
 return Math.abs(n-near)<4?near:Math.round(n);
}
export function snapCenter(cx:number,cy:number,threshold=7){
 const guides={v:false,h:false};
 if(Math.abs(cx-WIDTH/2)<threshold){cx=WIDTH/2;guides.v=true}
 if(Math.abs(cy-HEIGHT/2)<threshold){cy=HEIGHT/2;guides.h=true}
 return {cx,cy,guides};
}
