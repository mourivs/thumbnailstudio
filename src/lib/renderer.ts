import {fontWeight} from './fonts';
import type {Composition, TextLayer, ShapeLayer} from './model';
const canvasWeight=fontWeight;
export const WIDTH=1280, HEIGHT=720;
export const exportWidths=[1280,1920,2560,3840] as const;
export type ExportWidth=typeof exportWidths[number];
export interface Bounds {x:number;y:number;width:number;height:number}
const cache=new Map<string,Promise<HTMLImageElement>>();
export function loadImage(src:string) {
 let existing=cache.get(src);
 if(!existing){
  existing=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>{cache.delete(src);reject(new Error('Não foi possível carregar a imagem.'))};img.src=src});
  cache.set(src,existing);
  // Keep decoded high-resolution images bounded as versions/previews change.
  if(cache.size>8)cache.delete(cache.keys().next().value!);
 }
 return existing;
}
function prepare(ctx:CanvasRenderingContext2D,l:TextLayer) {
 ctx.font=`${canvasWeight(l.font)} ${l.size}px "${l.font}"`;ctx.textBaseline='top';ctx.textAlign='left';ctx.lineJoin='round';
 ctx.letterSpacing=`${l.spacing}px`;
}
function linesOf(ctx:CanvasRenderingContext2D,l:TextLayer) {
 const lines:string[]=[];
 for(const paragraph of l.text.split('\n')){
  let line='';
  for(const word of paragraph.split(' ')){
   const candidate=line?line+' '+word:word;
   if(line&&ctx.measureText(candidate).width>l.width){lines.push(line);line=word}else line=candidate;
  }
  lines.push(line);
 }
 return lines.slice(0,6);
}
export function textBounds(ctx:CanvasRenderingContext2D,l:TextLayer):Bounds {
 prepare(ctx,l);const lines=linesOf(ctx,l);
 return {x:l.x-12,y:l.y-10,width:l.width+24,height:lines.length*l.size*1.16+20+l.depth};
}
function drawTextBody(ctx:CanvasRenderingContext2D,l:TextLayer,pixelScale=1){
 ctx.save();prepare(ctx,l);
 const lines=linesOf(ctx,l);
 lines.forEach((line,i)=>{
  const measured=ctx.measureText(line).width;
  const width=Math.min(measured,l.width);
  const x=l.x+(l.align==='center'?(l.width-width)/2:l.align==='right'?l.width-width:0);
  const y=l.y+i*l.size*1.16;
  if(l.preset==='paper'){
   const chars=[...line];const raw=chars.map(c=>ctx.measureText(c).width);const scale=Math.min(1,l.width/Math.max(1,raw.reduce((a,b)=>a+b,0)+chars.length*4));
   let cursor=x;
   chars.forEach((c,j)=>{
    const w=(raw[j]+4)*scale;
    ctx.save();ctx.translate(cursor+w/2,y+l.size*.53);ctx.rotate(((j%3)-1)*.055);
    if(c!==' '){ctx.fillStyle=l.accent;ctx.shadowColor='#0008';ctx.shadowBlur=l.shadow*pixelScale;ctx.shadowOffsetY=3*pixelScale;
     ctx.beginPath();ctx.moveTo(-w/2-3,-l.size*.56);ctx.lineTo(w/2+3,-l.size*.51);ctx.lineTo(w/2+1,l.size*.59);ctx.lineTo(-w/2-4,l.size*.55);ctx.closePath();ctx.fill();
     ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle=l.color;ctx.fillText(c,-w/2,-l.size*.51,w);}
    ctx.restore();cursor+=w;
   });
  }else{
   if(l.preset==='headline'){ctx.fillStyle=l.accent;ctx.fillRect(x-10,y-4,width+20,l.size*1.1);}
   if(l.glow){ctx.save();ctx.shadowColor=l.accent;ctx.shadowBlur=l.glow*2*pixelScale;ctx.shadowOffsetY=0;ctx.fillStyle=l.accent;ctx.fillText(line,x,y,l.width);ctx.fillText(line,x,y,l.width);ctx.restore();}
   ctx.shadowColor='#000b';ctx.shadowBlur=l.shadow*pixelScale;ctx.shadowOffsetY=l.shadow/2*pixelScale;
   if(l.preset==='sticker'){ctx.strokeStyle=l.accent;ctx.lineWidth=l.outline+14;ctx.strokeText(line,x,y,l.width);}
   if(l.preset==='solid'||l.preset==='chrome'){
    ctx.fillStyle=l.accent;ctx.strokeStyle='#1a0d0b';ctx.lineWidth=l.outline;
    for(let d=l.depth;d>0;d--){if(l.outline)ctx.strokeText(line,x+d*.75,y+d,l.width);ctx.fillText(line,x+d*.75,y+d,l.width);}
   }
   if(l.preset==='arcade'){ctx.fillStyle=l.accent;ctx.fillText(line,x+5,y+5,l.width);ctx.fillStyle='#55dbf8';ctx.fillText(line,x-3,y-2,l.width);}
   if(['solid','chrome','sticker','arcade'].includes(l.preset)){ctx.shadowBlur=0;ctx.shadowOffsetY=0;}
   ctx.strokeStyle='#171211';ctx.lineWidth=l.outline;
   if(l.outline&&l.preset!=='sticker')ctx.strokeText(line,x,y,l.width);
   if(l.preset==='chrome'){
    const gradient=ctx.createLinearGradient(0,y,0,y+l.size);gradient.addColorStop(0,'#fff');gradient.addColorStop(.45,l.color);gradient.addColorStop(.5,l.accent);gradient.addColorStop(1,'#e5edf5');ctx.fillStyle=gradient;
   }else ctx.fillStyle=l.color;
   ctx.fillText(line,x,y,l.width);
  }
 });ctx.restore();
}

export function rotated(ctx:CanvasRenderingContext2D,cx:number,cy:number,degrees:number,draw:()=>void){
 if(!degrees){draw();return}
 ctx.save();ctx.translate(cx,cy);ctx.rotate(degrees*Math.PI/180);ctx.translate(-cx,-cy);draw();ctx.restore();
}
function drawText(ctx:CanvasRenderingContext2D,l:TextLayer,pixelScale=1){
 const b=textBounds(ctx,l);
 ctx.save();ctx.globalAlpha=l.opacity??1;
 rotated(ctx,b.x+b.width/2,b.y+b.height/2,l.rotation??0,()=>drawTextBody(ctx,l,pixelScale));
 ctx.restore();
}
function shapePath(ctx:CanvasRenderingContext2D,s:ShapeLayer){
 const {x,y,width:w,height:h}=s;ctx.beginPath();
 if(s.kind==='arrow'){
  const t=h*.3,head=w*.38,mid=y+h/2;
  ctx.moveTo(x,mid-t/2);ctx.lineTo(x+w-head,mid-t/2);ctx.lineTo(x+w-head,y);ctx.lineTo(x+w,mid);ctx.lineTo(x+w-head,y+h);ctx.lineTo(x+w-head,mid+t/2);ctx.lineTo(x,mid+t/2);ctx.closePath();
 }else if(s.kind==='circle')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
 else if(s.kind==='rect'){const r=Math.min(24,w/4,h/4);ctx.roundRect(x,y,w,h,r)}
 else if(s.kind==='burst'||s.kind==='star'){
  const n=s.kind==='burst'?14:5,inner=s.kind==='burst'?.72:.42,cx=x+w/2,cy=y+h/2;
  for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,k=i%2?inner:1;const px=cx+Math.cos(a)*w/2*k,py=cy+Math.sin(a)*h/2*k;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}
  ctx.closePath();
 }else{ // underline: traço de marcador com leve ondulação
  const mid=y+h/2;ctx.moveTo(x,mid+h*.15);ctx.bezierCurveTo(x+w*.25,mid-h*.35,x+w*.45,mid+h*.35,x+w*.7,mid-h*.1);ctx.quadraticCurveTo(x+w*.85,mid-h*.3,x+w,mid-h*.2);
 }
}
function drawShape(ctx:CanvasRenderingContext2D,s:ShapeLayer,pixelScale=1){
 ctx.save();ctx.globalAlpha=s.opacity;ctx.lineJoin='round';ctx.lineCap='round';
 rotated(ctx,s.x+s.width/2,s.y+s.height/2,s.rotation,()=>{
  shapePath(ctx,s);
  const line=s.kind==='underline'||!s.filled||s.kind==='circle'||s.kind==='rect';
  ctx.shadowColor='#000a';ctx.shadowBlur=10*pixelScale;ctx.shadowOffsetY=4*pixelScale;
  // contorno escuro externo, no estilo das thumbnails
  ctx.strokeStyle='#14100f';ctx.lineWidth=(line?s.stroke:Math.max(6,s.stroke*.6))+8;ctx.stroke();
  ctx.shadowColor='transparent';
  if(s.filled&&s.kind!=='underline'){ctx.fillStyle=s.color;ctx.fill();}
  if(line||s.kind==='arrow'||s.filled){ctx.strokeStyle=s.color;ctx.lineWidth=line?s.stroke:Math.max(2,s.stroke*.2);if(!s.filled||line)ctx.stroke();}
 });
 ctx.restore();
}
// Safari não suporta ctx.filter em canvas; aplica os mesmos ajustes pixel a pixel.
function adjustPixels(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,contrast:number,saturation:number,brightness:number){
 const px=Math.max(0,Math.round(x)),py=Math.max(0,Math.round(y)),pw=Math.round(w),ph=Math.round(h);
 const img=ctx.getImageData(px,py,pw,ph),d=img.data;
 for(let i=0;i<d.length;i+=4){
  // Mesma ordem do filtro nativo: contraste, saturação (luminância sRGB), brilho.
  let r=(d[i]-127.5)*contrast+127.5,g=(d[i+1]-127.5)*contrast+127.5,b=(d[i+2]-127.5)*contrast+127.5;
  const gray=.2126*r+.7152*g+.0722*b;r=gray+(r-gray)*saturation;g=gray+(g-gray)*saturation;b=gray+(b-gray)*saturation;
  d[i]=r*brightness;d[i+1]=g*brightness;d[i+2]=b*brightness;
 }
 ctx.putImageData(img,px,py);
}
export async function renderScene(canvas:HTMLCanvasElement,scene:Composition,width:ExportWidth=WIDTH) {
 if(!exportWidths.includes(width))throw new Error('Resolução de exportação inválida.');
 await document.fonts.ready;
 await Promise.all(scene.texts.map(l=>document.fonts.load(`${canvasWeight(l.font)} ${l.size}px "${l.font}"`)));
 const [background,logo]=await Promise.all([loadImage(scene.background),scene.logo?loadImage(scene.logo.src):null]);
 const ctx=canvas.getContext('2d')!;
 canvas.width=width;canvas.height=width*HEIGHT/WIDTH;
 const pixelScale=width/WIDTH;ctx.scale(pixelScale,pixelScale);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.fillStyle='#111317';ctx.fillRect(0,0,WIDTH,HEIGHT);
 const scale=Math.min(WIDTH/background.width,HEIGHT/background.height),w=background.width*scale,h=background.height*scale;
 const contrast=scene.contrast,saturation=scene.saturation??1,brightness=scene.brightness??1;
 const adjusted=contrast!==1||saturation!==1||brightness!==1;
 if(adjusted&&'filter' in ctx){ctx.filter=`contrast(${contrast}) saturate(${saturation}) brightness(${brightness})`;ctx.drawImage(background,(WIDTH-w)/2,(HEIGHT-h)/2,w,h);ctx.filter='none';}
 else{
  ctx.drawImage(background,(WIDTH-w)/2,(HEIGHT-h)/2,w,h);
  if(adjusted){ctx.save();ctx.setTransform(1,0,0,1,0,0);adjustPixels(ctx,((WIDTH-w)/2)*pixelScale,((HEIGHT-h)/2)*pixelScale,w*pixelScale,h*pixelScale,contrast,saturation,brightness);ctx.restore();}
 }
 if(scene.warmth){ctx.fillStyle=`rgba(236,125,42,${scene.warmth})`;ctx.fillRect(0,0,WIDTH,HEIGHT);}
 if(scene.vignette){const g=ctx.createRadialGradient(WIDTH/2,HEIGHT/2,HEIGHT*.35,WIDTH/2,HEIGHT/2,WIDTH*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${scene.vignette})`);ctx.fillStyle=g;ctx.fillRect(0,0,WIDTH,HEIGHT);}
 for(const shape of scene.shapes??[])drawShape(ctx,shape,pixelScale);
 for(const layer of scene.texts)drawText(ctx,layer,pixelScale);
 if(logo&&scene.logo)ctx.drawImage(logo,scene.logo.x,scene.logo.y,scene.logo.width,scene.logo.width/scene.logo.ratio);
}
export async function exportScene(scene:Composition,format:'png'|'jpeg',width:ExportWidth=WIDTH) {
 const canvas=document.createElement('canvas');await renderScene(canvas,scene,width);
 try{
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Falha na exportação.')), 'image/'+format,.95));
 return blob;
 }finally{canvas.width=1;canvas.height=1;}
}
