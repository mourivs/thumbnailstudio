import type {LibraryItem} from './useLibrary';

/*
 * Política editorial do estúdio (pedido do proprietário, 19/12/2026): nada infantil e nada religioso
 * em nenhuma tela. Só esconde: os originais continuam no acervo local. Uma área "kids" própria pode vir depois.
 */
export const blockedThemes=['Infantil','Religioso'];
const norm=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const religious=/\b(biblia|biblic\w*|bible|jesus|cristo|christ|deus|god|gospel|igreja|church|pastor|bispo|bishop|oracao|prayer|pray|salmo|psalm|versiculo|verse|evangel\w*|catolic\w*|catholic|louvor|worship|religi\w*|ateu|atheist|allah|quran|alcorao)\b/;
const kids=/\b(infantil|infantis|criancas?|kids?|children|child|bebes?|baby|babies|nursery|toddlers?|cocomelon|pinkfong|desenho animado|cartoons?|cancoes infantis|kids songs?|for kids|para criancas|brinquedos?|toys?)\b/;

export function allowedReference(item:Pick<LibraryItem,'title'|'channel'|'themes'>):boolean{
 if(item.themes?.some(t=>blockedThemes.includes(t)))return false;
 const text=norm(item.title+' '+item.channel);
 return !religious.test(text)&&!kids.test(text);
}
