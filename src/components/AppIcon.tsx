import type {LucideIcon} from 'lucide-react';
export type Tone='coral'|'blue'|'violet'|'green'|'amber'|'pink'|'slate';
// Ícone no estilo de aplicativo do iOS: quadrado "squircle", gradiente, brilho interno e glifo branco.
// Os glifos vêm da biblioteca Lucide; nenhum recurso da Apple é usado.
export function AppIcon({icon:Icon,tone='coral',size=40,className=''}:{icon:LucideIcon;tone?:Tone;size?:number;className?:string}){
 return <span className={'app-tile tone-'+tone+' '+className} style={{width:size,height:size}} aria-hidden="true"><Icon size={Math.round(size*.52)} strokeWidth={2}/></span>;
}
