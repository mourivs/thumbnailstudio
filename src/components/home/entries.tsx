import {useMemo} from 'react';
import {homeStyles} from '../../lib/homeReferences';
import {libraryKey,parseKey,styleKey,type Collection} from '../../lib/collection';
import type {LibraryItem} from '../../lib/useLibrary';
import type {VisualStudy} from '../ReferenceStudy';
import {ReferencePreview} from '../ReferencePreview';

// Uma referência exibível: estilo do estúdio (imagem local) ou thumbnail do acervo dos canais.
export interface Entry{
 key:string;kind:'style'|'library';id:string;title:string;subtitle:string;description:string;
 niche:string[];image?:string;study?:VisualStudy;missing?:boolean;url?:string;
 country?:string;views?:number;viralScore?:number;
}

export function buildEntries(items:LibraryItem[],collection:Collection,libraryReady:boolean):Entry[]{
 const styles:Entry[]=homeStyles.map(r=>({key:styleKey(r.id),kind:'style',id:r.id,title:r.title,subtitle:'Estilo do estúdio',description:r.description,niche:r.niche,image:r.image}));
 // Mais recentes primeiro: o acervo é anexado em ordem de importação.
 const library:Entry[]=[...items].reverse().map(i=>({key:libraryKey(i.id),kind:'library',id:i.id,title:i.title,subtitle:i.channel,description:'Thumbnail importada de '+i.channel+'.',niche:i.themes??[],study:i.study,url:i.url,country:i.country,views:i.views,viralScore:i.viralScore}));
 const known=new Set([...styles,...library].map(e=>e.key));
 // Itens salvos cujo original saiu do acervo: mantidos visíveis para o usuário decidir.
 const missing:Entry[]=libraryReady?collection.items.filter(i=>!known.has(i.key)&&parseKey(i.key)?.kind==='library').map(i=>({key:i.key,kind:'library',id:parseKey(i.key)!.id,title:'Referência removida do acervo',subtitle:'Indisponível',description:'A imagem original não está mais no acervo local.',niche:[],missing:true})):[];
 return [...styles,...library,...missing];
}
export const useEntries=(items:LibraryItem[],collection:Collection,libraryReady:boolean)=>useMemo(()=>buildEntries(items,collection,libraryReady),[items,collection,libraryReady]);

export function EntryImage({entry,token,alt='',eager=false}:{entry:Entry;token:string;alt?:string;eager?:boolean}){
 if(entry.missing)return <div className="reference-placeholder">Imagem indisponível</div>;
 if(entry.image)return <img src={entry.image} alt={alt} width={640} height={360} loading={eager?'eager':'lazy'} draggable={false}/>;
 return <ReferencePreview id={entry.id} token={token} alt={alt}/>;
}
