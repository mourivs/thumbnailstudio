import {fontCatalog} from './fonts';
const canvasWeight=(name:string)=>fontCatalog.slice(8).find(f=>f.name===name)?.weight??700;
import type {Composition, TextLayer} from './model';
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
function drawText(ctx:CanvasRenderingContext2D,l:TextLayer,pixelScale=1){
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
 ctx.filter=`contrast(${scene.contrast})`;ctx.drawImage(background,(WIDTH-w)/2,(HEIGHT-h)/2,w,h);ctx.filter='none';
 if(scene.warmth){ctx.fillStyle=`rgba(236,125,42,${scene.warmth})`;ctx.fillRect(0,0,WIDTH,HEIGHT);}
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
