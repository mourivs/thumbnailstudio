import {Sparkles,FolderOpen,Compass,LayoutDashboard,Settings} from 'lucide-react';
// Ícones só de contorno: a cor vem do texto do item (currentColor), sem fundo preenchido.
const icons={studio:Sparkles,projects:FolderOpen,references:Compass,dashboard:LayoutDashboard,settings:Settings};
export function NavIcon({kind}:{kind:'studio'|'projects'|'references'|'dashboard'|'settings'}){
 const Icon=icons[kind];
 return <Icon className="nav-icon" size={17} strokeWidth={1.4} fill="none" aria-hidden="true"/>;
}
