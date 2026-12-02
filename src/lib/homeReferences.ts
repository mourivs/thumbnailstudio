import type {LibraryItem} from './useLibrary';
import {references} from './model';

// Dois exemplos históricos têm ambientação rejeitada; continuam disponíveis aos
// projetos antigos, mas saem das sugestões e dos novos briefings.
export const homeStyles=references.filter(r=>r.id!=='discovery'&&r.id!=='adventure');

const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
// Curadoria editorial pedida pelo proprietário. Não remove originais do acervo.
export function eligibleHomeReference(item:LibraryItem&{foodArtApproved?:boolean}):boolean{
 const country=normalize(item.country??'');
 const text=normalize([item.title,item.channel,...(item.themes??[])].join(' '));
 if(/^(japao|japan|china|中国|日本)$/.test(country))return false;
 if(/\b(japao|japan|japanese|japones[ae]?s?|china|chinese|chines[ae]?s?|tokyo|toquio|beijing|pequim|shanghai|xangai)\b/.test(text))return false;
 const food=/\b(culinaria|mukbang|asmr|food|comida|receita|recipe|burger|hamburguer|churrasco|eating|eat|cozinha|cooking|cook|sushi|noodles|ramen|candy)\b/.test(text);
 return !food||item.foodArtApproved===true;
}

// Rodízio entre canais, sem pontuação inventada de qualidade ou viralidade.
export function diverseReferences(items:LibraryItem[]):LibraryItem[]{
 const channels=new Map<string,LibraryItem[]>();
 for(const item of [...items].reverse()){
  const group=channels.get(item.channel)??[];group.push(item);channels.set(item.channel,group);
 }
 const result:LibraryItem[]=[];
 const featured=['manual do mundo','alanzoka','mrbeast','dude perfect','mark rober','jon vlogs','casimiro','leo stronda','canal foco'];
 const priority=(name:string)=>{const index=featured.indexOf(normalize(name).trim());return index<0?featured.length:index};
 const groups=[...channels].sort(([a],[b])=>priority(a)-priority(b)).map(([,group])=>group);
 for(let index=0;;index++){
  let added=false;for(const group of groups)if(group[index]){result.push(group[index]);added=true}
  if(!added)return result;
 }
}
