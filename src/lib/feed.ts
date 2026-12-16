import {useCallback,useEffect,useState} from 'react';
import {getSupabase,hasAccountSession} from './account';

// Preferências do acervo: o que a pessoa quer ver nas referências (país, nichos, canais).
// Ficam neste navegador e, com a conta conectada, também nos dados da conta.
export interface FeedPrefs{countries:string[];niches:string[];channels:string[];done:boolean;on:boolean}
const KEY='ts-feed-prefs',EVENT='ts-feed-prefs-change';
export const emptyFeed=():FeedPrefs=>({countries:[],niches:[],channels:[],done:false,on:true});

const clean=(v:unknown):string[]=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string').slice(0,200):[];
function parse(raw:unknown):FeedPrefs|null{
 if(!raw||typeof raw!=='object')return null;
 const r=raw as Record<string,unknown>;
 return {countries:clean(r.countries),niches:clean(r.niches),channels:clean(r.channels),done:Boolean(r.done),on:r.on!==false};
}
export function loadFeed():FeedPrefs{
 try{return parse(JSON.parse(localStorage.getItem(KEY)??'null'))??emptyFeed()}catch{return emptyFeed()}
}
function persist(next:FeedPrefs){
 try{localStorage.setItem(KEY,JSON.stringify(next))}catch{/* sem armazenamento: vale só nesta sessão */}
 window.dispatchEvent(new Event(EVENT));
 // Melhor esforço: guarda também na conta, quando há sessão.
 void (async()=>{try{if(!hasAccountSession())return;const supabase=await getSupabase();const s=(await supabase?.auth.getSession())?.data.session;if(s)await supabase?.auth.updateUser({data:{feed_prefs:next}})}catch{/* offline */}})();
}

export const feedActive=(p:FeedPrefs)=>p.on&&p.done&&(p.countries.length+p.niches.length+p.channels.length)>0;

// Estilos do estúdio sempre aparecem. Thumbnails de canais passam pelos filtros escolhidos;
// canais favoritos entram sempre, mesmo fora do país ou do nicho.
export function matchesFeed(e:{kind:string;country?:string;niche:string[];subtitle:string},raw:FeedPrefs):boolean{
 // Sem cadastro feito, vale o padrão (português, espanhol e inglês): o resto do mundo só entra por escolha.
 if(!raw.done&&!e.country)return true;
 const p=raw.done?raw:{...raw,countries:countriesOf(defaultLanguages),done:true,on:true};
 if(!feedActive(p)||e.kind==='style')return true;
 if(p.channels.includes(e.subtitle))return true;
 if(!p.countries.length&&!p.niches.length)return false;
 const country=!p.countries.length||Boolean(e.country&&p.countries.includes(e.country));
 const niche=!p.niches.length||e.niche.some(n=>p.niches.includes(n));
 return country&&niche;
}

export function useFeedPrefs(){
 const [prefs,setPrefs]=useState<FeedPrefs>(loadFeed);
 useEffect(()=>{
  const sync=()=>setPrefs(loadFeed());
  window.addEventListener(EVENT,sync);window.addEventListener('storage',sync);
  // Conta conectada em outro aparelho: adota as preferências salvas, se este navegador ainda não definiu as suas.
  void (async()=>{try{
   if(loadFeed().done)return;
   if(!hasAccountSession())return;
   const supabase=await getSupabase();
   const s=(await supabase?.auth.getSession())?.data.session;
   const remote=parse((s?.user.user_metadata as Record<string,unknown>|undefined)?.feed_prefs);
   if(remote?.done){try{localStorage.setItem(KEY,JSON.stringify(remote))}catch{/* ignore */}setPrefs(remote)}
  }catch{/* offline */}})();
  return()=>{window.removeEventListener(EVENT,sync);window.removeEventListener('storage',sync)};
 },[]);
 const save=useCallback((next:FeedPrefs)=>{persist(next);setPrefs(next)},[]);
 return {prefs,save};
}

// Idiomas dos canais → países (pelos nomes usados no acervo). Escolher um idioma marca seus países.
export const languages:{id:string;label:string;countries:string[]}[]=[
 {id:'pt',label:'Português',countries:['Brasil','Portugal','Angola','Moçambique']},
 {id:'es',label:'Espanhol',countries:['México','Espanha','Argentina','Colômbia','Chile','Peru','Venezuela','Equador','Uruguai','Paraguai','Bolívia']},
 {id:'en',label:'Inglês',countries:['Estados Unidos','Reino Unido','Canadá','Austrália','Irlanda','Nova Zelândia']},
 {id:'hi',label:'Hindi',countries:['Índia']},
 {id:'ja',label:'Japonês',countries:['Japão']},
 {id:'ko',label:'Coreano',countries:['Coreia do Sul']},
 {id:'fr',label:'Francês',countries:['França']},
 {id:'de',label:'Alemão',countries:['Alemanha']},
 {id:'ru',label:'Russo',countries:['Rússia']},
 {id:'tr',label:'Turco',countries:['Turquia']},
 {id:'id',label:'Indonésio',countries:['Indonésia']},
 {id:'ar',label:'Árabe',countries:['Egito','Arábia Saudita','Emirados Árabes Unidos']},
 {id:'it',label:'Italiano',countries:['Itália']},
 {id:'pl',label:'Polonês',countries:['Polônia']},
 {id:'nl',label:'Holandês',countries:['Países Baixos']},
 {id:'fil',label:'Filipino',countries:['Filipinas']},
 {id:'th',label:'Tailandês',countries:['Tailândia']},
 {id:'ur',label:'Urdu',countries:['Paquistão']},
];

// Idiomas marcados de partida no cadastro: o resto do mundo só entra se a pessoa escolher.
export const defaultLanguages=['pt','es','en'];
export const countriesOf=(ids:string[])=>[...new Set(languages.filter(l=>ids.includes(l.id)).flatMap(l=>l.countries))];
