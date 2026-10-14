import {Sparkles,FolderOpen,Compass,ChartNoAxesColumn,Settings} from 'lucide-react';
import {AppIcon} from './AppIcon';
export function NavIcon({kind}:{kind:'studio'|'projects'|'references'|'dashboard'|'settings'}){
 return kind==='studio'?<AppIcon icon={Sparkles} tone="coral" size={38} className="nav-icon"/>
  :kind==='projects'?<AppIcon icon={FolderOpen} tone="coral" size={38} className="nav-icon"/>
  :kind==='references'?<AppIcon icon={Compass} tone="coral" size={38} className="nav-icon"/>
  :kind==='dashboard'?<AppIcon icon={ChartNoAxesColumn} tone="coral" size={38} className="nav-icon"/>
  :<AppIcon icon={Settings} tone="slate" size={38} className="nav-icon"/>;
}

