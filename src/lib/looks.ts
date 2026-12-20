// Luz e textura: camadas de iluminação no estilo de edição do Photoshop (modos de mesclagem
// sobre a imagem de fundo). Operação manual, sem IA e sem custo: tudo é desenhado no canvas.
export type LookId = 'tealOrange' | 'neonRim' | 'goldenLeak' | 'coldPunch' | 'redDrama' | 'cleanPop' | 'sunset' | 'matrix';
export interface LookLayer { id: LookId; amount: number }

type Stop = [number, string];
interface Pass { mode: GlobalCompositeOperation; kind: 'linear' | 'radial'; at: number[]; stops: Stop[] }
export interface LookDef { id: LookId; name: string; hint: string; swatch: string; passes: Pass[] }

const W = 1280, H = 720;
export const looks: LookDef[] = [
 {id:'tealOrange',name:'Cinema',hint:'Sombras azul-petróleo, pele alaranjada',swatch:'linear-gradient(90deg,#0b5e6b,#e98a3c)',passes:[
  {mode:'soft-light',kind:'linear',at:[0,0,W,H],stops:[[0,'#0a5d6e'],[.55,'#5d6b62'],[1,'#f08a3a']]},
  {mode:'multiply',kind:'radial',at:[W/2,H/2,H*.2,W/2,H/2,W*.7],stops:[[0,'rgba(255,255,255,0)'],[1,'rgba(8,40,52,.55)']]}]},
 {id:'neonRim',name:'Neon',hint:'Luz de recorte magenta e ciano nas bordas',swatch:'linear-gradient(90deg,#ff2fb4,#1d1430 50%,#22e4ff)',passes:[
  {mode:'screen',kind:'radial',at:[0,H*.45,0,0,H*.45,W*.5],stops:[[0,'rgba(255,40,180,.85)'],[1,'rgba(255,40,180,0)']]},
  {mode:'screen',kind:'radial',at:[W,H*.55,0,W,H*.55,W*.5],stops:[[0,'rgba(30,220,255,.8)'],[1,'rgba(30,220,255,0)']]},
  {mode:'multiply',kind:'linear',at:[0,0,0,H],stops:[[0,'rgba(60,30,110,.35)'],[1,'rgba(20,10,40,.5)']]}]},
 {id:'goldenLeak',name:'Dourada',hint:'Vazamento de luz quente pelo canto',swatch:'radial-gradient(circle at 15% 15%,#ffd56a,#b85d1e 55%,#2b1a10)',passes:[
  {mode:'screen',kind:'radial',at:[W*.1,H*.05,0,W*.1,H*.05,W*.65],stops:[[0,'rgba(255,214,110,.95)'],[.45,'rgba(255,150,60,.35)'],[1,'rgba(255,120,40,0)']]},
  {mode:'soft-light',kind:'linear',at:[0,0,W,H],stops:[[0,'#ffcf7a'],[1,'#6a3a1e']]}]},
 {id:'coldPunch',name:'Frio',hint:'Luz branca no topo, sombra azul embaixo',swatch:'linear-gradient(180deg,#eaf6ff,#2a5b9a 60%,#0b1830)',passes:[
  {mode:'soft-light',kind:'linear',at:[0,0,0,H],stops:[[0,'#ffffff'],[.5,'#7aa6d8'],[1,'#0c2448']]},
  {mode:'screen',kind:'radial',at:[W/2,-H*.1,0,W/2,-H*.1,H*.9],stops:[[0,'rgba(220,240,255,.5)'],[1,'rgba(220,240,255,0)']]}]},
 {id:'redDrama',name:'Drama',hint:'Vermelho intenso e bordas escuras',swatch:'radial-gradient(circle,#ff5a4a,#7a0d14 60%,#140306)',passes:[
  {mode:'soft-light',kind:'radial',at:[W/2,H/2,0,W/2,H/2,W*.6],stops:[[0,'#ff6a50'],[1,'#7a0c12']]},
  {mode:'multiply',kind:'radial',at:[W/2,H/2,H*.25,W/2,H/2,W*.62],stops:[[0,'rgba(255,255,255,0)'],[1,'rgba(60,0,8,.75)']]}]},
 {id:'cleanPop',name:'Pop limpo',hint:'Centro iluminado, cores vivas',swatch:'radial-gradient(circle,#ffffff,#ffe36a 45%,#3a8cff)',passes:[
  {mode:'soft-light',kind:'radial',at:[W/2,H*.45,0,W/2,H*.45,W*.55],stops:[[0,'rgba(255,255,255,.95)'],[1,'rgba(255,255,255,0)']]},
  {mode:'overlay',kind:'linear',at:[0,0,W,0],stops:[[0,'rgba(60,140,255,.35)'],[.5,'rgba(255,230,120,.15)'],[1,'rgba(255,90,140,.35)']]}]},
 {id:'sunset',name:'Pôr do sol',hint:'Céu laranja e roxo, contraluz',swatch:'linear-gradient(180deg,#ff9a3c,#d0406e 55%,#3a1a5e)',passes:[
  {mode:'soft-light',kind:'linear',at:[0,0,0,H],stops:[[0,'#ffa040'],[.6,'#d0406e'],[1,'#3a1a5e']]},
  {mode:'screen',kind:'radial',at:[W*.78,H*.3,0,W*.78,H*.3,W*.45],stops:[[0,'rgba(255,190,90,.7)'],[1,'rgba(255,190,90,0)']]}]},
 {id:'matrix',name:'Hacker',hint:'Verde frio de tela, sombras profundas',swatch:'linear-gradient(135deg,#a8ff9a,#13702e 50%,#03140a)',passes:[
  {mode:'soft-light',kind:'linear',at:[0,0,W,H],stops:[[0,'#9cff8a'],[1,'#063418']]},
  {mode:'multiply',kind:'radial',at:[W/2,H/2,H*.3,W/2,H/2,W*.65],stops:[[0,'rgba(255,255,255,0)'],[1,'rgba(0,30,10,.6)']]}]},
];
export const lookById = (id: LookId) => looks.find(l => l.id === id);

let noise: HTMLCanvasElement | null = null;
function noiseTile() {
 if (noise) return noise;
 const c = document.createElement('canvas'); c.width = c.height = 160;
 const x = c.getContext('2d')!, img = x.createImageData(160, 160), d = img.data;
 for (let i = 0; i < d.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
 x.putImageData(img, 0, 0); noise = c; return c;
}

/** Desenha as camadas de luz e o grão sobre o fundo já pintado (coordenadas de 1280×720). */
export function drawLooks(ctx: CanvasRenderingContext2D, layers: LookLayer[] | undefined, grain: number | undefined) {
 for (const layer of layers ?? []) {
  const def = lookById(layer.id); const amount = Math.max(0, Math.min(1, layer.amount));
  if (!def || !amount) continue;
  for (const p of def.passes) {
   const a = p.at;
   const g = p.kind === 'linear' ? ctx.createLinearGradient(a[0], a[1], a[2], a[3]) : ctx.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]);
   for (const [o, c] of p.stops) g.addColorStop(o, c);
   ctx.save(); ctx.globalCompositeOperation = p.mode; ctx.globalAlpha = amount; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
 }
 const gr = Math.max(0, Math.min(1, grain ?? 0));
 if (gr) {
  const pattern = ctx.createPattern(noiseTile(), 'repeat');
  if (pattern) { ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = gr * .55; ctx.fillStyle = pattern; ctx.fillRect(0, 0, W, H); ctx.restore(); }
 }
}
