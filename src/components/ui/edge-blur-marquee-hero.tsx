/**
 * Edge Blur Marquee Hero — adaptado de Cycloto (https://cycloto.com) via 21st.dev.
 * Fileiras infinitas de imagens que derretem nas bordas (WebGL, uma passada), com conteúdo no centro.
 * Sem WebGL ou com imagens sem CORS, cai para uma faixa plana. Respeita movimento reduzido.
 * Adaptação: textos vêm por `children`, cores pelos tokens do estúdio; removidos defaults em inglês.
 */
import * as React from "react";
import {useEffect,useRef,useState} from "react";

/** Uma imagem da faixa. Com `title`, vira uma thumbnail composta: foto + manchete com contorno, desenhada no canvas. */
/** Efeito da manchete: contorno simples, extrusão 3D, plano inclinado em perspectiva, neon, faixa de destaque ou sombra longa. */
export type EdgeBlurMarqueeFx="stroke"|"extrude"|"tilt"|"neon"|"band"|"long";
export interface EdgeBlurMarqueeImage {src:string;alt?:string;title?:string;accent?:string;font?:string;align?:"left"|"right";fx?:EdgeBlurMarqueeFx;angle?:number}
export interface EdgeBlurMarqueeHeroProps {
 images?:EdgeBlurMarqueeImage[];rowImages?:EdgeBlurMarqueeImage[][];rows?:number;directions?:Array<"ltr"|"rtl">;
 speed?:number;draggable?:boolean;cardWidth?:number;cardHeight?:number;phoneCardWidth?:number;phoneCardHeight?:number;
 cardGap?:number;rowGap?:number;phoneRowGap?:number;radius?:number;sharp?:number;curve?:number;depth?:number;blur?:number;stretch?:number;
 smear?:number;rainbow?:number;wobble?:number;sideFade?:number;edgeFade?:number;
 backdrop?:boolean;backdropWidth?:number;backdropHeight?:number;backdropSoftness?:number;backdropOpacity?:number;backdropBlur?:number;
 background?:string;backdropColor?:string;label?:string;maxDpr?:number;samples?:number;children?:React.ReactNode;className?:string;style?:React.CSSProperties;
}

const mod=(n:number,m:number)=>((n%m)+m)%m;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
function rotate<T>(list:T[],by:number){if(!list.length)return list;const k=mod(by,list.length);return list.slice(k).concat(list.slice(0,k))}
function useReducedMotion(){const [r,setR]=useState(false);useEffect(()=>{const mq=window.matchMedia?.("(prefers-reduced-motion: reduce)");if(!mq)return;const u=()=>setR(mq.matches);u();mq.addEventListener("change",u);return()=>mq.removeEventListener("change",u)},[]);return r}
function useInView(ref:React.RefObject<HTMLElement|null>){const [v,setV]=useState(false);useEffect(()=>{const el=ref.current;if(!el)return;if(typeof IntersectionObserver==="undefined"){setV(true);return}const io=new IntersectionObserver(([e])=>setV(e.isIntersecting),{threshold:.05});io.observe(el);return()=>io.disconnect()},[ref]);return v}

const VERT="attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }";
const fragSource=(samples:number)=>`precision highp float;
#define SAMPLES ${samples}

uniform vec2 uRes;uniform vec2 uCard;uniform vec2 uGrid;uniform float uPos[6];uniform float uCnt[6];uniform float uOff[6];
uniform float uRows;uniform float uPitch;uniform float uStep;uniform float uRadius;uniform float uBlur;uniform float uStretch;uniform float uSmear;uniform float uRainbow;
uniform float uFade;uniform float uFadeY;uniform float uTime;uniform float uWobble;uniform float uEdge;uniform float uStart;uniform float uDepth;uniform float uCurve;
uniform sampler2D uTex;
float pickPos(float r){float v=0.0;for(int k=0;k<6;k++){if(abs(float(k)-r)<0.5)v=uPos[k];}return v;}
float pickCnt(float r){float v=1.0;for(int k=0;k<6;k++){if(abs(float(k)-r)<0.5)v=uCnt[k];}return v;}
float pickOff(float r){float v=0.0;for(int k=0;k<6;k++){if(abs(float(k)-r)<0.5)v=uOff[k];}return v;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
vec4 card(vec2 q){vec2 c=uRes*0.5;float dy=q.y-c.y;float rr=floor(dy/uPitch+uRows*0.5);if(rr<0.0||rr>uRows-1.0)return vec4(0.0);
 float rc=(rr-(uRows-1.0)*0.5)*uPitch;float r=rr;float f=(q.x-c.x)/uStep+pickPos(r);float s=floor(f+0.5);
 vec2 l=vec2((f-s)*uStep,dy-rc);float a=clamp(0.5-box(l,uCard*0.5,uRadius),0.0,1.0);if(a<=0.0)return vec4(0.0);
 float cnt=max(pickCnt(r),1.0);float idx=floor(mod(s+0.5,cnt))+pickOff(r);float col=floor(mod(idx+0.5,uGrid.x));float row=floor((idx+0.5)/uGrid.x);
 vec2 uv=clamp(l/uCard+0.5,0.002,0.998);vec3 rgb=texture2D(uTex,(vec2(col,row)+uv)/uGrid).rgb;return vec4(rgb*a,a);}
vec2 warp(vec2 d,float k,float e){float e2=e*e;float ny=min(abs(d.y)/max(1.0,uRes.y*0.5),1.2);float z=1.0+uDepth*e2*k;
 float sy=d.y/(z*(1.0+uStretch*e2*k*(0.55+0.45*ny)));float sx=d.x*(1.0-uSmear*e2*k*0.35)/z;
 sx+=uWobble*e*uCard.x*0.05*sin(d.y*6.0/uCard.y+uTime*1.3);sy+=uWobble*e*uCard.y*0.03*sin(d.x*4.0/uCard.x-uTime*1.1);return uRes*0.5+vec2(sx,sy);}
void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 d0=p-uRes*0.5;float xn=d0.x/uEdge;vec2 d=vec2(d0.x,d0.y/(1.0+uCurve*xn*xn));
 float e=smoothstep(uStart,1.1,abs(d.x)/uEdge);vec4 col;
 if(e<0.003){col=card(uRes*0.5+d);}else{vec3 acc=vec3(0.0);vec3 ws=vec3(0.0);float aSum=0.0;float dir=d.x<0.0?-1.0:1.0;
  for(int i=0;i<SAMPLES;i++){float t=float(i)/(float(SAMPLES)-1.0);float k=1.0+(t-0.5)*uRainbow*0.9;vec2 j=vec2((t-0.5)*uBlur*e*2.0*dir,(fract(t*7.13)-0.5)*uBlur*e*0.7);
   vec4 sm=card(warp(d+j,k,e));vec3 w=vec3(1.0-smoothstep(0.0,0.55,t),1.0-abs(t-0.5)*1.8,smoothstep(0.45,1.0,t));w=mix(vec3(1.0),max(w,0.0),clamp(uRainbow,0.0,1.0));
   acc+=sm.rgb*w;ws+=w;aSum+=sm.a;}col=vec4(acc/max(ws,vec3(0.0001)),aSum/float(SAMPLES));}
 float fx=p.x/uRes.x;float fy=p.y/uRes.y;float fd=max(uFade,0.0001);float fe=max(uFadeY,0.0001);
 col*=smoothstep(0.0,fd,fx)*smoothstep(0.0,fd,1.0-fx);col*=smoothstep(0.0,fe,fy)*smoothstep(0.0,fe,1.0-fy);gl_FragColor=col;}`;
const UNIFORMS=["uRes","uCard","uGrid","uPos[0]","uCnt[0]","uOff[0]","uRows","uPitch","uStep","uRadius","uBlur","uStretch","uSmear","uRainbow","uFade","uFadeY","uTime","uWobble","uEdge","uStart","uDepth","uCurve","uTex"];

interface GLState{gl:WebGLRenderingContext;prog:WebGLProgram;tex:WebGLTexture;buf:WebGLBuffer;u:Record<string,WebGLUniformLocation|null>;maxTex:number}
function compile(gl:WebGLRenderingContext,t:number,src:string){const s=gl.createShader(t);if(!s)return null;gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}return s}
function initGL(canvas:HTMLCanvasElement,samples=12):GLState|null{
 const gl=canvas.getContext("webgl",{premultipliedAlpha:true,antialias:false,alpha:true});if(!gl)return null;
 const vs=compile(gl,gl.VERTEX_SHADER,VERT),fs=compile(gl,gl.FRAGMENT_SHADER,fragSource(samples)),prog=vs&&fs?gl.createProgram():null;if(!vs||!fs||!prog)return null;
 gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return null;gl.useProgram(prog);
 const buf=gl.createBuffer(),tex=gl.createTexture();if(!buf||!tex)return null;
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(prog,"aPos");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,tex);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const u:Record<string,WebGLUniformLocation|null>={};UNIFORMS.forEach(n=>u[n]=gl.getUniformLocation(prog,n));
 return {gl,prog,tex,buf,u,maxTex:Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048)};
}
function freeGL(s:GLState){const {gl}=s;if(gl.isContextLost())return;gl.useProgram(null);gl.deleteProgram(s.prog);gl.deleteBuffer(s.buf);gl.deleteTexture(s.tex)}
function loadImage(src:string):Promise<HTMLImageElement|null>{return new Promise(res=>{const i=new Image();i.crossOrigin="anonymous";i.decoding="async";i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src})}
const DEFAULT_FONT='"Anton", "Bebas Neue", Impact, sans-serif';
function shadeHex(hex:string,k:number){const m=/^#?([0-9a-f]{6})$/i.exec(hex);if(!m)return hex;const n=parseInt(m[1],16),f=(v:number)=>Math.round(clamp(v*k,0,255));return `rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`}
function drawCaption(ctx:CanvasRenderingContext2D,p:EdgeBlurMarqueeImage,x:number,y:number,w:number,h:number){
 if(!p.title)return;const right=p.align==="right",lines=p.title.split("\n").slice(0,3),pad=w*.06,fx=p.fx||"stroke",accent=p.accent||"#ffd84a";
 // Gradação de cor: vinheta + luz da cor de destaque atrás da manchete, como numa thumbnail tratada.
 const shade=ctx.createLinearGradient(right?x+w:x,0,right?x+w*.3:x+w*.7,0);shade.addColorStop(0,"rgba(8,9,12,.86)");shade.addColorStop(1,"rgba(8,9,12,0)");
 ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);
 const glow=ctx.createRadialGradient(right?x+w*.78:x+w*.22,y+h*.55,0,right?x+w*.78:x+w*.22,y+h*.55,w*.5);glow.addColorStop(0,accent+"44");glow.addColorStop(1,accent+"00");
 ctx.fillStyle=glow;ctx.fillRect(x,y,w,h);
 const vig=ctx.createRadialGradient(x+w/2,y+h/2,h*.35,x+w/2,y+h/2,w*.72);vig.addColorStop(0,"rgba(0,0,0,0)");vig.addColorStop(1,"rgba(0,0,0,.45)");ctx.fillStyle=vig;ctx.fillRect(x,y,w,h);
 let size=h*(lines.length>2?.2:.26);const font=p.font||DEFAULT_FONT;ctx.font=`${Math.round(size)}px ${font}`;
 const widest=Math.max(...lines.map(l=>ctx.measureText(l).width)),max=w*(fx==="tilt"?.56:.6);if(widest>max){size*=max/widest;ctx.font=`${Math.round(size)}px ${font}`}
 const lh=size*1.02,block=lh*lines.length,top=y+(h-block)/2+h*.04,ax=right?x+w-pad:x+pad;
 ctx.save();ctx.textBaseline="top";ctx.textAlign=right?"right":"left";ctx.lineJoin="round";
 // Inclinação: a manchete vira um plano no espaço (rotação + cisalhamento), ancorada no canto do texto.
 const ang=(p.angle??(fx==="tilt"?-7:fx==="extrude"?-3:0))*Math.PI/180;
 ctx.translate(ax,top+block/2);ctx.rotate(ang);if(fx==="tilt")ctx.transform(1,0,right?.18:-.18,1,0,0);ctx.translate(-ax,-(top+block/2));
 const colorOf=(i:number)=>i===lines.length-1&&lines.length>1?accent:"#ffffff";
 lines.forEach((l,i)=>{const ty=top+i*lh,c=colorOf(i),tw=ctx.measureText(l).width;
  if(fx==="band"&&i===lines.length-1){ctx.fillStyle=accent;const bx=right?ax-tw-size*.18:ax-size*.18;ctx.fillRect(bx,ty-size*.02,tw+size*.36,size*.98);
   ctx.fillStyle="#0b0c0f";ctx.fillText(l,ax,ty);return}
  if(fx==="extrude"){const depth=Math.max(6,Math.round(size*.16)),dark=shadeHex(c==="#ffffff"?"#9aa3b2":c,.42);
   for(let d=depth;d>0;d--){ctx.fillStyle=d===depth?"rgba(0,0,0,.55)":dark;ctx.fillText(l,ax+(right?-d:d)*.7,ty+d)}
   ctx.lineWidth=size*.08;ctx.strokeStyle="#0b0c0f";ctx.strokeText(l,ax,ty);
   const g=ctx.createLinearGradient(0,ty,0,ty+size);g.addColorStop(0,"#ffffff");g.addColorStop(1,c==="#ffffff"?"#d6dbe4":c);ctx.fillStyle=g;ctx.fillText(l,ax,ty);return}
  if(fx==="long"){for(let d=1;d<=Math.round(size*.45);d+=2){ctx.fillStyle=`rgba(0,0,0,${.32-d/(size*1.6)})`;ctx.fillText(l,ax+(right?-d:d),ty+d)}}
  if(fx==="neon"){ctx.shadowColor=c==="#ffffff"?accent:c;ctx.shadowBlur=size*.5;ctx.lineWidth=size*.05;ctx.strokeStyle=c;ctx.strokeText(l,ax,ty);ctx.shadowBlur=size*.2;ctx.fillStyle="#ffffff";ctx.fillText(l,ax,ty);ctx.shadowBlur=0;return}
  ctx.shadowColor="rgba(0,0,0,.55)";ctx.shadowBlur=size*.25;ctx.shadowOffsetY=size*.08;
  ctx.lineWidth=size*.16;ctx.strokeStyle="#0b0c0f";ctx.strokeText(l,ax,ty);ctx.shadowColor="transparent";ctx.fillStyle=c;ctx.fillText(l,ax,ty)});
 ctx.restore();
}
async function buildAtlas(items:EdgeBlurMarqueeImage[],ratio:number,maxTex:number){
 const srcs=items.map(p=>p.src),n=Math.max(1,srcs.length),cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols);let cw=Math.min(720,Math.floor(maxTex/cols)),ch=Math.round(cw/ratio);
 if(ch*rows>maxTex){ch=Math.floor(maxTex/rows);cw=Math.round(ch*ratio)}
 const canvas=document.createElement("canvas");canvas.width=cols*cw;canvas.height=rows*ch;const ctx=canvas.getContext("2d");
 const fonts=[...new Set(items.filter(p=>p.title).map(p=>p.font||DEFAULT_FONT))];
 const [imgs]=await Promise.all([Promise.all(srcs.map(loadImage)),Promise.all(fonts.map(f=>document.fonts?.load(`64px ${f}`).catch(()=>null)))]);if(!ctx)return null;
 imgs.forEach((img,i)=>{const x=(i%cols)*cw,y=Math.floor(i/cols)*ch;if(!img||!img.naturalWidth){ctx.fillStyle="#2a2d33";ctx.fillRect(x,y,cw,ch);return}
  const s=Math.max(cw/img.naturalWidth,ch/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;ctx.save();ctx.beginPath();ctx.rect(x,y,cw,ch);ctx.clip();ctx.drawImage(img,x+(cw-w)/2,y+(ch-h)/2,w,h);drawCaption(ctx,items[i],x,y,cw,ch);ctx.restore()});
 return {canvas,cols,rows};
}

export function EdgeBlurMarqueeHero({images=[],rowImages,rows=3,directions=["ltr","rtl","ltr"],speed=36,draggable=true,cardWidth=360,cardHeight=203,phoneCardWidth=170,phoneCardHeight=96,
 cardGap=28,rowGap=28,phoneRowGap,radius=18,sharp=52,curve=90,depth=70,blur=18,stretch=140,smear=55,rainbow=60,wobble=20,sideFade=4,edgeFade=6,
 backdrop=true,backdropWidth=58,backdropHeight=64,backdropSoftness=20,backdropOpacity=88,backdropBlur=10,background="var(--bg)",backdropColor,label="Exemplos",maxDpr=1.5,samples=12,children,className="",style}:EdgeBlurMarqueeHeroProps){
 const reduce=useReducedMotion();const rowCount=clamp(Math.round(rows||3),1,6);
 const rootRef=useRef<HTMLDivElement>(null),canvasRef=useRef<HTMLCanvasElement>(null);const inView=useInView(rootRef);
 const clean=(l?:EdgeBlurMarqueeImage[])=>(l||[]).filter(p=>p&&p.src);const perRow=(rowImages||[]).map(clean);const first=perRow.find(l=>l.length)||clean(images);
 const rowLists:EdgeBlurMarqueeImage[][]=[];for(let r=0;r<rowCount;r++)rowLists.push(perRow[r]?.length?perRow[r]:rotate(first,Math.ceil(first.length*r/rowCount)));
 const counts=rowLists.map(l=>l.length),offsets:number[]=[];let total=0;rowLists.forEach(l=>{offsets.push(total);total+=l.length});
 const allItems=rowLists.flat(),srcKey=allItems.map(p=>p.src+"#"+(p.title||"")+"#"+(p.fx||"")+"#"+(p.angle??"")).join("|");
 const [size,setSize]=useState({w:1200,h:640});
 useEffect(()=>{const el=rootRef.current;if(!el)return;const read=()=>{const r=el.getBoundingClientRect();if(r.width>0&&r.height>0)setSize({w:r.width,h:r.height})};read();const ro=new ResizeObserver(read);ro.observe(el);return()=>ro.disconnect()},[]);
 const small=size.w<810,gapY=small?(phoneRowGap??Math.round(rowGap*.6)):rowGap,gapX=small?Math.round(cardGap*.6):cardGap,cardW=small?phoneCardWidth:cardWidth,cardH=small?phoneCardHeight:cardHeight;
 const pitch=cardH+gapY,step=cardW+gapX,ratio=Math.round(clamp(cardW/cardH,.2,5)*50)/50,edgeSpan=Math.max(size.w/2,300);
 const posRef=useRef([.15,.55,.35,.75,.25,.6]),velRef=useRef([0,0,0,0,0,0]),dragRef=useRef({active:false,row:0,x:0,start:0,lastX:0,lastT:0,v:0});
 const [dragging,setDragging]=useState(false),[glOk,setGlOk]=useState<boolean|null>(null);
 const glRef=useRef<GLState|null>(null),atlasRef=useRef<{cols:number;rows:number}|null>(null),dirty=useRef(true);
 useEffect(()=>{const c=canvasRef.current;if(!c)return;const s=initGL(c,Math.round(clamp(samples,4,16)));glRef.current=s;setGlOk(!!s);if(!s)return;const lost=(e:Event)=>{e.preventDefault();glRef.current=null;setGlOk(false)};c.addEventListener("webglcontextlost",lost);return()=>{c.removeEventListener("webglcontextlost",lost);freeGL(s);glRef.current=null}},[]);
 useEffect(()=>{const s=glRef.current;if(!glOk||!s||!allItems.length)return;let cancelled=false;
  void buildAtlas(allItems,ratio,s.maxTex).then(a=>{if(cancelled||!a||!glRef.current)return;const gl=s.gl;gl.bindTexture(gl.TEXTURE_2D,s.tex);
   try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a.canvas)}catch{setGlOk(false);return}atlasRef.current={cols:a.cols,rows:a.rows};dirty.current=true});
  return()=>{cancelled=true}
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[glOk,srcKey,ratio]);
 const dpr=Math.min(window.devicePixelRatio||1,maxDpr);
 const params={w:size.w,h:size.h,cardW,cardH,step,pitch,radius,rowCount,counts,offsets,dirs:directions,speed:reduce?0:speed,wobble:reduce?0:wobble,edgeSpan,sharp,curve,depth,blur,stretch,smear,rainbow,sideFade,edgeFade};
 const pRef=useRef(params);pRef.current=params;useEffect(()=>{dirty.current=true});
 useEffect(()=>{if(!glOk)return;let raf=0,alive=true,last=0;
  const draw=(time:number)=>{const pr=pRef.current,pos=posRef.current,s=glRef.current,a=atlasRef.current,c=canvasRef.current;if(!s||!a||!c)return false;
   const W=Math.max(1,Math.round(pr.w*dpr)),H=Math.max(1,Math.round(pr.h*dpr));if(c.width!==W||c.height!==H){c.width=W;c.height=H}
   const {gl,u}=s;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uCard,pr.cardW*dpr,pr.cardH*dpr);gl.uniform2f(u.uGrid,a.cols,a.rows);gl.uniform1fv(u["uPos[0]"],pos);
   gl.uniform1fv(u["uCnt[0]"],Array.from({length:6},(_,k)=>pr.counts[k]||1));gl.uniform1fv(u["uOff[0]"],Array.from({length:6},(_,k)=>pr.offsets[k]||0));
   gl.uniform1f(u.uRows,pr.rowCount);gl.uniform1f(u.uPitch,pr.pitch*dpr);gl.uniform1f(u.uStep,pr.step*dpr);gl.uniform1f(u.uRadius,Math.min(pr.radius,pr.cardW/2,pr.cardH/2)*dpr);
   gl.uniform1f(u.uBlur,pr.blur*dpr);gl.uniform1f(u.uStretch,pr.stretch/100);gl.uniform1f(u.uDepth,pr.depth/100);gl.uniform1f(u.uCurve,pr.curve/100);
   gl.uniform1f(u.uSmear,pr.smear/100);gl.uniform1f(u.uRainbow,pr.rainbow/100);gl.uniform1f(u.uFade,pr.sideFade/100);gl.uniform1f(u.uFadeY,pr.edgeFade/100);
   gl.uniform1f(u.uTime,time/1000);gl.uniform1f(u.uWobble,pr.wobble/100);gl.uniform1f(u.uEdge,pr.edgeSpan*dpr);gl.uniform1f(u.uStart,clamp(pr.sharp/100,0,.95));gl.uniform1i(u.uTex,0);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return true};
  const loop=(time:number)=>{if(!alive)return;const pr=pRef.current,dt=last?Math.min(.05,(time-last)/1000):0;last=time;let moved=false;
   for(let r=0;r<pr.rowCount;r++){if(dragRef.current.active&&dragRef.current.row===r)continue;const target=(pr.dirs[r]==="rtl"?1:-1)*pr.speed/Math.max(1,pr.step);
    velRef.current[r]+=(target-velRef.current[r])*(1-Math.exp(-dt*2.5));if(Math.abs(velRef.current[r])>1e-5){posRef.current[r]+=velRef.current[r]*dt;moved=true}}
   if(moved||dirty.current||pr.wobble>0||dragRef.current.active){if(draw(time))dirty.current=false}
   if(inView)raf=requestAnimationFrame(loop)};
  raf=requestAnimationFrame(loop);return()=>{alive=false;cancelAnimationFrame(raf)}
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[glOk,inView,dpr]);
 const rowAt=(y:number)=>{const el=rootRef.current;if(!el)return 0;const r=el.getBoundingClientRect();return clamp(Math.floor((y-r.top-r.height/2)/pitch+rowCount/2),0,rowCount-1)};
 const onDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(!draggable||e.button!==0||(e.target as HTMLElement).closest("a,button,input"))return;const row=rowAt(e.clientY);
  dragRef.current={active:true,row,x:e.clientX,start:posRef.current[row],lastX:e.clientX,lastT:performance.now(),v:0};setDragging(true);e.currentTarget.setPointerCapture(e.pointerId)};
 const onMove=(e:React.PointerEvent)=>{const d=dragRef.current;if(!d.active)return;const now=performance.now();d.v=d.v*.4+(e.clientX-d.lastX)/Math.max(1,now-d.lastT)*.6;d.lastX=e.clientX;d.lastT=now;posRef.current[d.row]=d.start-(e.clientX-d.x)/step;dirty.current=true};
 const onUp=()=>{const d=dragRef.current;if(!d.active)return;velRef.current[d.row]=performance.now()-d.lastT>80?0:clamp(-d.v*1000/step,-25,25);d.active=false;setDragging(false)};
 const soft=clamp(backdropSoftness,0,50),edge=(dir:string)=>`linear-gradient(${dir}, transparent 0%, #000 ${soft}%, #000 ${100-soft}%, transparent 100%)`;
 const mask=`${edge("to right")}, ${edge("to bottom")}`;
 const panel:React.CSSProperties={width:`${small?Math.max(backdropWidth,92):backdropWidth}%`,height:`${small?Math.min(backdropHeight,60):backdropHeight}%`,WebkitMaskImage:mask,maskImage:mask,WebkitMaskComposite:"source-in",maskComposite:"intersect"};
 const flat=glOk===false;
 return <div ref={rootRef} role="region" aria-label={label} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
  className={"relative flex w-full select-none items-center justify-center overflow-hidden "+className} style={{background,touchAction:draggable?"pan-y":"auto",cursor:draggable?(dragging?"grabbing":"grab"):"default",...style}}>
  <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" style={{display:flat?"none":"block"}}/>
  {flat&&<div aria-hidden="true" className="ebm-flat keep-colors pointer-events-none absolute inset-0">{rowLists.map((l,r)=><div key={r} className="ebm-flat-row" style={{top:size.h/2+(r-(rowCount-1)/2)*pitch-cardH/2,height:cardH,gap:gapX}}>
   {[...l,...l].map((p,i)=><figure key={i} className={"ebm-flat-card"+(p.align==="right"?" is-right":"")+" fx-"+(p.fx||"stroke")} style={{width:cardW,height:cardH,borderRadius:radius,"--ebm-accent":p.accent||"#ffd84a"} as React.CSSProperties}>
    <img src={p.src} alt="" draggable={false} loading="lazy"/>{p.title&&<figcaption style={{fontFamily:p.font||DEFAULT_FONT}}>{p.title.split("\n").map((t,j)=><span key={j}>{t}</span>)}</figcaption>}</figure>)}</div>)}</div>}
  {backdrop&&<div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{...panel,backdropFilter:`blur(${backdropBlur}px)`,WebkitBackdropFilter:`blur(${backdropBlur}px)`}}/>}
  {backdrop&&<div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{...panel,background:backdropColor||background,opacity:backdropOpacity/100}}/>}
  {children&&<div className="pointer-events-none relative z-[2] flex w-full items-center justify-center" style={{padding:small?"48px 20px":"72px 32px"}}><div className="pointer-events-auto">{children}</div></div>}
 </div>;
}
export default EdgeBlurMarqueeHero;
