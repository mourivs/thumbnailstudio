import {useState} from 'react';
import {Heart,Bookmark} from 'lucide-react';
import {useCollection} from '../lib/collection';
import {SaveDialog} from './home/CollectionDialogs';

// Favoritar (coração) e salvar em pastas (marcador). Não gera imagem nem custo.
export function SaveControls({referenceKey,title,size=17}:{referenceKey:string;title:string;size?:number}){
 const store=useCollection(),[open,setOpen]=useState(false);
 const favorite=store.isFavorite(referenceKey),saved=store.isSaved(referenceKey);
 return <>
  <button type="button" className={'icon-button save-heart'+(favorite?' on':'')} aria-label={'Favoritar '+title} aria-pressed={favorite} aria-keyshortcuts="F" onClick={()=>store.toggleFavorite(referenceKey)}><Heart size={size} fill={favorite?'currentColor':'none'}/></button>
  <button type="button" className={'icon-button save-mark'+(saved?' on':'')} aria-label={'Salvar em pastas: '+title} aria-haspopup="dialog" aria-pressed={saved} onClick={()=>setOpen(true)}><Bookmark size={size} fill={saved?'currentColor':'none'}/></button>
  {open&&<SaveDialog referenceKey={referenceKey} title={title} onClose={()=>setOpen(false)}/>}
 </>;
}
