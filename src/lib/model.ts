export type Family = 'Impacto' | '3D' | 'Recorte' | 'Gaming' | 'Editorial' | 'Vlog';
export type PresetId = 'impact' | 'solid' | 'paper' | 'arcade' | 'headline' | 'marker' | 'chrome' | 'sticker';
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
export const presets: {id: PresetId; name: string; family: Family; sample: string; font: string; color: string; accent: string}[] = [
  {id:'impact', name:'Impacto', family:'Impacto', sample:'BAM!', font:'Anton', color:'#fff6e9', accent:'#101114'},
  {id:'solid', name:'3D sólido', family:'3D', sample:'WOW', font:'Anton', color:'#ffe6a3', accent:'#c44731'},
  {id:'paper', name:'Papel recortado', family:'Recorte', sample:'HEY!', font:'Barlow Condensed', color:'#141519', accent:'#fff5dd'},
  {id:'arcade', name:'Arcade', family:'Gaming', sample:'PLAY', font:'Silkscreen', color:'#ffffff', accent:'#9356fa'},
  {id:'headline', name:'Manchete', family:'Editorial', sample:'AGORA', font:'Bebas Neue', color:'#141519', accent:'#f7d167'},
  {id:'marker', name:'Marcador', family:'Vlog', sample:'OLHA!', font:'Permanent Marker', color:'#fff1d8', accent:'#17191d'},
  {id:'chrome', name:'Metal', family:'3D', sample:'LEVEL', font:'Oswald', color:'#eef2ff', accent:'#535f7c'},
  {id:'sticker', name:'Adesivo', family:'Recorte', sample:'OPA!', font:'Anton', color:'#ed9888', accent:'#fff7ef'},
];
export const clone = <T,>(value: T): T => structuredClone(value);
export function sameComposition(a:Composition,b:Composition){
 const pick=(c:Composition)=>JSON.stringify([c.background,c.contrast,c.warmth,c.saturation??1,c.brightness??1,c.vignette??0,c.texts,c.shapes??[],c.logo&&[c.logo.src,c.logo.id,c.logo.x,c.logo.y,c.logo.width,c.logo.ratio]]);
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
 return {...layer,preset:id,font:p.font,color:p.color,accent:p.accent,
  depth:id==='solid'||id==='chrome'?8:0,outline:id==='paper'||id==='headline'?0:4,shadow:3};
}
export function createProject(description: string, title: string, ref: Reference, attachments: Attachment[]): Project {
 const scene:Composition={background:ref.image,texts:[createText(ref.phrase)],logo:null,contrast:1,warmth:0};
 const date=new Date().toISOString();
 return {id:crypto.randomUUID(),title:title.trim()||description.trim().slice(0,60),description,referenceId:ref.id,attachments,scene,
  versions:[{id:crypto.randomUUID(),label:'Original demonstrativo',scene:clone(scene),date}],
  messages:[{id:crypto.randomUUID(),role:'assistant',text:'Esta é uma imagem de demonstração. Edite textos e logo livremente. Nenhuma IA foi chamada e seus anexos não foram usados para gerar a imagem.'}],updatedAt:date};
}
