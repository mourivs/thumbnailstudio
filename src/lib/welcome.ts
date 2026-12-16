import {useEffect,useState} from 'react';

// Respostas do welcome: moldam referências (via preferências do acervo), atalhos e saudações.
// Ficam neste navegador; nada é enviado a terceiros.
export type WelcomeUse='own'|'clients'|'team'|'explore';
export type WelcomeCraft='scratch'|'ai'|'hire'|'new';
export interface WelcomeAnswers{use:WelcomeUse|null;niches:string[];countries:string[];craft:WelcomeCraft|null;skipped?:boolean}

const KEY='ts-welcome',EVENT='ts-welcome-change';

// Mesma ordem e nomes de server/channel-catalog.mjs (themeOrder): o filtro do acervo compara por nome.
export const welcomeNiches=['Gameplay','IRL','Vlog','Humor','Desafios','Música','Infantil','Esportes','Educação','Culinária & DIY','Filmes & Séries','Notícias & TV'];
// Nomes iguais aos do catálogo de canais por país.
export const welcomeCountries:{name:string;code:string}[]=[
 {name:'Brasil',code:'BR'},{name:'Portugal',code:'PT'},{name:'Estados Unidos',code:'US'},{name:'Reino Unido',code:'UK'},
 {name:'México',code:'MX'},{name:'Espanha',code:'ES'},{name:'Argentina',code:'AR'},{name:'Colômbia',code:'CO'},
];

export function loadWelcome():WelcomeAnswers|null{
 try{const r=JSON.parse(localStorage.getItem(KEY)??'null');if(!r||typeof r!=='object')return null;
  const list=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==='string').slice(0,20):[];
  return {use:['own','clients','team','explore'].includes(r.use)?r.use:null,niches:list(r.niches),countries:list(r.countries),craft:['scratch','ai','hire','new'].includes(r.craft)?r.craft:null,skipped:Boolean(r.skipped)};
 }catch{return null}
}
export function saveWelcome(a:WelcomeAnswers){
 try{localStorage.setItem(KEY,JSON.stringify(a))}catch{/* sem armazenamento: vale só nesta sessão */}
 window.dispatchEvent(new Event(EVENT));
}
export function useWelcome(){
 const [answers,setAnswers]=useState<WelcomeAnswers|null>(loadWelcome);
 useEffect(()=>{const sync=()=>setAnswers(loadWelcome());window.addEventListener(EVENT,sync);window.addEventListener('storage',sync);
  return()=>{window.removeEventListener(EVENT,sync);window.removeEventListener('storage',sync)}},[]);
 return answers;
}

// Atalhos do briefing conforme o nicho principal.
const starterSets:Record<string,{label:string;text:string}[]>={
 Gameplay:[{label:'Momento épico',text:'O momento mais épico da partida: '},{label:'Fail engraçado',text:'O fail mais engraçado do vídeo: '},{label:'Primeira vez jogando',text:'Minha primeira vez jogando '},{label:'Desafio impossível',text:'Tentei zerar com uma regra impossível: '}],
 IRL:[{label:'Reação ao vivo',text:'Eu reagi ao vivo quando '},{label:'Lugar inusitado',text:'Fui parar num lugar que ninguém esperava: '},{label:'Encontro marcante',text:'Encontrei alguém que mudou o vídeo: '},{label:'Desafio na rua',text:'Fiz um desafio na rua: '}],
 Vlog:[{label:'Um dia comigo',text:'Um dia inteiro fazendo '},{label:'Viagem',text:'Viajei para '},{label:'Antes e depois',text:'O antes e depois de '},{label:'Bastidores',text:'Os bastidores de '}],
 'Culinária & DIY':[{label:'Receita impossível',text:'Tentei fazer a receita mais difícil: '},{label:'Comida estranha',text:'Provei a comida mais estranha de '},{label:'Feito à mão',text:'Construí do zero '},{label:'Barato x caro',text:'O mais barato contra o mais caro: '}],
 Esportes:[{label:'Lance decisivo',text:'O lance que decidiu o jogo: '},{label:'Treino extremo',text:'Treinei como um profissional por '},{label:'Desafio físico',text:'Aceitei um desafio físico: '},{label:'Análise',text:'Por que o time '}],
 Educação:[{label:'Explicado fácil',text:'Explico em poucos minutos como '},{label:'Mito ou verdade',text:'Testei se é verdade que '},{label:'Erro comum',text:'O erro que quase todo mundo comete em '},{label:'Experimento',text:'Fiz um experimento para descobrir '}],
};
export function startersFor(a:WelcomeAnswers|null){
 for(const n of a?.niches??[])if(starterSets[n])return starterSets[n];
 return null;
}
export function greetingFor(a:WelcomeAnswers|null){
 if(a?.use==='clients')return 'O que vamos criar para o seu cliente hoje?';
 if(a?.use==='team')return 'O que a equipe vai criar hoje?';
 if(a?.use==='own')return 'O que vamos criar para o seu canal hoje?';
 return 'O que vamos criar hoje?';
}
