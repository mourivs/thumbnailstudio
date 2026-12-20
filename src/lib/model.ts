import type {LookLayer} from './looks';
export type Family = 'Impacto' | '3D' | 'Recorte' | 'Gaming' | 'Editorial' | 'Vlog';
export type PresetId = 'impact' | 'solid' | 'paper' | 'arcade' | 'headline' | 'marker' | 'chrome' | 'sticker'
  | 'clean' | 'comic' | 'modern' | 'neon' | 'block' | 'cartoon3d' | 'floor' | 'wall' | 'hero';
export interface TextLayer {
  id: string; text: string; x: number; y: number; width: number; size: number;
  font: string; color: string; accent: string; outline: number; depth: number;
  shadow: number; spacing: number; align: 'left' | 'center' | 'right'; preset: PresetId;
  rotation?: number; opacity?: number; glow?: number;
  /** Texto 3D real: inclinação em graus nos eixos X/Y, extrusão em px e espelhamento. */
  tiltX?: number; tiltY?: number; extrude?: number; flipX?: boolean; flipY?: boolean;
}
export type ShapeKind = 'arrow' | 'circle' | 'rect' | 'burst' | 'star' | 'underline';
export interface ShapeLayer {
  id: string; kind: ShapeKind; x: number; y: number; width: number; height: number;
  rotation: number; color: string; stroke: number; filled: boolean; opacity: number;
}
export interface LogoLayer { id: string; src: string; x: number; y: number; width: number; ratio: number }
export interface Composition {
  background: string; texts: TextLayer[]; logo: LogoLayer | null; contrast: number; warmth: number;
  shapes?: ShapeLayer[]; saturation?: number; brightness?: number; vignette?: number;
  /** Luz e textura (camadas de iluminação) e grão, de 0 a 1. */
  looks?: LookLayer[]; grain?: number;
}
export interface Attachment { id: string; name: string; kind: 'photo' | 'frame' | 'script'; src?: string; content?: string }
export interface Version { id: string; label: string; scene: Composition; date: string }
export interface Message { id: string; role: 'user' | 'assistant'; text: string }
export type GenerationQuality = 'low' | 'medium' | 'high';
export interface GenerationText { mode: 'with-text' | 'without-text'; text: string }
export interface Project {
  libraryReferenceId?:string;
  resultJobIds?:string[];
  protect?:string;
  pendingEdit?:{instruction:string;image:string;mask?:string};
  generationText?: GenerationText;
  generationQuality?: GenerationQuality;
  exportWidth?: 1280 | 1920 | 2560 | 3840;
  origin?: 'demo' | 'pending' | 'generated';
  generation?: {jobId:string;model:string;provider:string;elapsedMs:number;reservedUsd:number;recipeVersion:string};
  id: string; title: string; description: string; referenceId: string; attachments: Attachment[];
  scene: Composition; versions: Version[]; messages: Message[]; updatedAt: string;
}
export interface Reference { id: string; title: string; description: string; niche: string[]; image: string; phrase: string }
export const references: Reference[] = [
  { id: 'discovery', title: 'Descoberta surpreendente', description: 'Um acontecimento inesperado em primeiro plano.', niche: ['IRL', 'Vlog'], image: '/assets/burger-demo.png', phrase: 'ISSO É UM\nHAMBÚRGUER?' },
  { id: 'characters', title: 'Interação entre personagens', description: 'Uma cena que conta a história antes do play.', niche: ['Gameplay'], image: '/assets/gameplay.png', phrase: 'QUE DUPLA!' },
  { id: 'object', title: 'Objeto em destaque', description: 'Dê protagonismo ao detalhe que muda tudo.', niche: ['Gameplay', 'Vlog'], image: '/assets/card.png', phrase: 'A CARTA\nIMPOSSÍVEL' },
  { id: 'adventure', title: 'Aventura imersiva', description: 'Coloque quem assiste dentro da experiência.', niche: ['IRL', 'Vlog'], image: '/assets/adventure.png', phrase: 'FUI LONGE\nDEMAIS!' },
  { id: 'story', title: 'Uma história, dois olhares', description: 'Expressões e uma manchete que se completam.', niche: ['Gameplay', 'IRL'], image: '/assets/podcast.png', phrase: 'NINGUÉM\nESPERAVA' },
];
export {fonts} from './fonts';
/**
 * Estilos prontos. 2D: letra chapada com contorno, sombra e brilho. 3D: profundidade empilhada
 * ou perspectiva real (inclinação e extrusão). Fontes escolhidas entre as mais usadas em thumbnails
 * (Anton, Bebas Neue, Montserrat, Bangers, Poppins, Archivo Black, Luckiest Guy), todas Google Fonts com uso comercial livre.
 */
export interface Preset {id: PresetId; name: string; family: Family; dim: '2D' | '3D'; sample: string; font: string; color: string; accent: string;
  depth?: number; outline?: number; shadow?: number; glow?: number; tiltX?: number; tiltY?: number; extrude?: number}
export const presets: Preset[] = [
  {id:'impact', name:'Impacto', family:'Impacto', dim:'2D', sample:'BAM!', font:'Anton', color:'#fff6e9', accent:'#101114'},
  {id:'solid', name:'3D sólido', family:'3D', dim:'3D', sample:'WOW', font:'Anton', color:'#ffe6a3', accent:'#c44731'},
  {id:'paper', name:'Papel recortado', family:'Recorte', dim:'2D', sample:'HEY!', font:'Barlow Condensed', color:'#141519', accent:'#fff5dd'},
  {id:'arcade', name:'Arcade', family:'Gaming', dim:'2D', sample:'PLAY', font:'Silkscreen', color:'#ffffff', accent:'#9356fa'},
  {id:'headline', name:'Manchete', family:'Editorial', dim:'2D', sample:'AGORA', font:'Bebas Neue', color:'#141519', accent:'#f7d167'},
  {id:'marker', name:'Marcador', family:'Vlog', dim:'2D', sample:'OLHA!', font:'Permanent Marker', color:'#fff1d8', accent:'#17191d'},
  {id:'chrome', name:'Metal', family:'3D', dim:'3D', sample:'LEVEL', font:'Oswald', color:'#eef2ff', accent:'#535f7c'},
  {id:'sticker', name:'Adesivo', family:'Recorte', dim:'2D', sample:'OPA!', font:'Anton', color:'#ed9888', accent:'#fff7ef'},
  {id:'clean', name:'Clássico', family:'Impacto', dim:'2D', sample:'TOP 10', font:'Montserrat', color:'#ffffff', accent:'#0b0c10', outline:7, shadow:12},
  {id:'comic', name:'Quadrinho', family:'Vlog', dim:'2D', sample:'POW!', font:'Bangers', color:'#ffe14a', accent:'#d6261f', outline:7, shadow:4, depth:5},
  {id:'modern', name:'Moderno', family:'Editorial', dim:'2D', sample:'NOVO', font:'Poppins', color:'#ffffff', accent:'#ff3d5a', outline:0, shadow:16, glow:6},
  {id:'neon', name:'Neon', family:'Gaming', dim:'2D', sample:'LIVE', font:'Bungee', color:'#fff4ff', accent:'#ff2fd0', outline:0, shadow:0, glow:20},
  {id:'block', name:'Bloco 3D', family:'3D', dim:'3D', sample:'GG', font:'Rubik Mono One', color:'#ffffff', accent:'#1f5fff', outline:3, depth:12},
  {id:'cartoon3d', name:'Cartoon 3D', family:'3D', dim:'3D', sample:'UAU', font:'Luckiest Guy', color:'#86f25e', accent:'#0f4a1c', outline:5, depth:10},
  {id:'floor', name:'Chão 3D', family:'3D', dim:'3D', sample:'FIM', font:'Archivo Black', color:'#ffd84a', accent:'#7a2d0c', outline:3, tiltX:50, extrude:30},
  {id:'wall', name:'Parede 3D', family:'3D', dim:'3D', sample:'VEJA', font:'Anton', color:'#ffffff', accent:'#d92d26', outline:3, tiltY:-42, extrude:34},
  {id:'hero', name:'Herói 3D', family:'3D', dim:'3D', sample:'EPIC', font:'Bowlby One SC', color:'#fff1c2', accent:'#b8321e', outline:3, tiltX:-24, tiltY:-30, extrude:42},
];
export const clone = <T,>(value: T): T => structuredClone(value);
export function sameComposition(a:Composition,b:Composition){
 const pick=(c:Composition)=>JSON.stringify([c.background,c.contrast,c.warmth,c.saturation??1,c.brightness??1,c.vignette??0,c.looks??[],c.grain??0,c.texts,c.shapes??[],c.logo&&[c.logo.src,c.logo.id,c.logo.x,c.logo.y,c.logo.width,c.logo.ratio]]);
 return pick(a)===pick(b);
}
export const shapeKinds:{id:ShapeKind;name:string;color:string}[]=[
 {id:'arrow',name:'Seta',color:'#ffdd33'},
 {id:'circle',name:'Círculo',color:'#ff3b3b'},
 {id:'rect',name:'Retângulo',color:'#ffffff'},
 {id:'burst',name:'Explosão',color:'#ffdd33'},
 {id:'star',name:'Estrela',color:'#ffdd33'},
 {id:'underline',name:'Sublinhado',color:'#ff3b3b'},
];
export function createShape(kind:ShapeKind,id=crypto.randomUUID()):ShapeLayer{
 const meta=shapeKinds.find(k=>k.id===kind)!;
 const size:Record<ShapeKind,[number,number]>={arrow:[300,150],circle:[260,260],rect:[360,220],burst:[240,240],star:[200,200],underline:[420,70]};
 const [width,height]=size[kind];
 return {id,kind,x:(1280-width)/2,y:(720-height)/2,width,height,rotation:kind==='arrow'?-20:0,color:meta.color,stroke:kind==='circle'||kind==='rect'?14:10,filled:kind==='burst'||kind==='star'||kind==='arrow',opacity:1};
}
export function createText(text='SEU TEXTO', id=crypto.randomUUID()): TextLayer {
 return {id,text,x:42,y:492,width:800,size:82,font:'Anton',color:'#ffe6a3',accent:'#c44731',outline:4,depth:8,shadow:5,spacing:0,align:'left',preset:'solid'};
}
export function applyPreset(layer: TextLayer, id: PresetId): TextLayer {
 const p=presets.find(p=>p.id===id)!;
 const perspective=(q?:Preset)=>Boolean(q&&(q.tiltX||q.tiltY||q.extrude));
 const prev=presets.find(q=>q.id===layer.preset);
 const tilt=perspective(p)?{tiltX:p.tiltX??0,tiltY:p.tiltY??0,extrude:p.extrude??0}:perspective(prev)?{tiltX:0,tiltY:0,extrude:0}:{};
 return {...layer,...tilt,preset:id,font:p.font,color:p.color,accent:p.accent,
  depth:p.depth??(id==='solid'||id==='chrome'?8:0),outline:p.outline??(id==='paper'||id==='headline'?0:4),shadow:p.shadow??3,glow:p.glow??0};
}
export function createProject(description: string, title: string, ref: Reference, attachments: Attachment[]): Project {
 const scene:Composition={background:ref.image,texts:[createText(ref.phrase)],logo:null,contrast:1,warmth:0};
 const date=new Date().toISOString();
 return {id:crypto.randomUUID(),title:title.trim()||description.trim().slice(0,60),description,referenceId:ref.id,attachments,scene,
  versions:[{id:crypto.randomUUID(),label:'Original demonstrativo',scene:clone(scene),date}],
  messages:[{id:crypto.randomUUID(),role:'assistant',text:'Esta é uma imagem de demonstração. Edite textos e logo livremente. Nenhuma IA foi chamada e seus anexos não foram usados para gerar a imagem.'}],updatedAt:date};
}
