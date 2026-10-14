// Escolhas guiadas da cena. Viram frases curtas que acompanham a descrição do vídeo
// na geração com IA; nada aqui chama fornecedor nem cobra.
export interface SceneOptions{
 people:number;      // 0 = sem pessoas
 who:string;         // quem são, em texto livre
 action:string;
 holding:string;
 expression:string;
 place:string;
 mood:string;
 framing:string;
 extras:string[];
 avoid:string;
}
export const emptyScene=():SceneOptions=>({people:1,who:'',action:'',holding:'',expression:'',place:'',mood:'',framing:'',extras:[],avoid:''});

export const FIELD_MAX=60;
// Limite do briefing no servidor (descrição + detalhes da cena).
export const BRIEF_MAX=2000;

export interface Choice{label:string;hint?:string}
export const actions:Choice[]=[
 {label:'segurando algo'},{label:'apontando para algo'},{label:'olhando para algo incrível'},{label:'correndo'},
 {label:'pulando de alegria'},{label:'comendo'},{label:'usando o celular'},{label:'mostrando um produto'},
 {label:'rindo'},{label:'pensando'},
];
export const holdings:Choice[]=[
 {label:'um celular'},{label:'um troféu'},{label:'um controle de videogame'},{label:'uma comida'},
 {label:'um livro'},{label:'uma câmera'},{label:'uma caixa misteriosa'},{label:'um produto'},
];
export const expressions:Choice[]=[
 {label:'surpresa'},{label:'alegria'},{label:'medo'},{label:'curiosidade'},{label:'concentração'},{label:'choque'},{label:'bravo'},
];
export const places:Choice[]=[
 {label:'em casa'},{label:'na rua'},{label:'em um estúdio'},{label:'na natureza'},{label:'em uma loja'},{label:'em um quarto gamer'},
];
export const moods:Choice[]=[
 {label:'divertido e colorido'},{label:'misterioso e escuro'},{label:'épico'},{label:'calmo e limpo'},{label:'urgente e cheio de energia'},
];
export const framings:Choice[]=[
 {label:'rosto bem de perto'},{label:'do peito para cima'},{label:'corpo inteiro'},
];
export const extras:Choice[]=[
 {label:'setas chamando atenção'},{label:'círculo de destaque'},{label:'faíscas e brilho'},{label:'fundo desfocado'},
];

const clean=(v:string)=>v.replace(/\s+/g,' ').trim().slice(0,FIELD_MAX);
const peopleText=(s:SceneOptions)=>s.people===0?'sem pessoas':s.people===1?'1 pessoa':s.people+' pessoas';

// Frases em linguagem simples, usadas na prévia ao vivo e no resumo.
export function sceneParts(scene:SceneOptions):string[]{
 const s={...scene,who:clean(scene.who),action:clean(scene.action),holding:clean(scene.holding),expression:clean(scene.expression),place:clean(scene.place),mood:clean(scene.mood),framing:clean(scene.framing),avoid:clean(scene.avoid)};
 const parts:string[]=[];
 parts.push(peopleText(s)+(s.who&&s.people>1?' ('+s.who+')':''));
 if(s.people>0){
  if(s.action)parts.push(s.action);
  if(s.holding)parts.push('com '+s.holding+(/segurando/.test(s.action)?'':' por perto'));
  if(s.expression)parts.push('com cara de '+s.expression);
 }else if(s.holding)parts.push('destaque para '+s.holding);
 if(s.framing)parts.push('enquadramento: '+s.framing);
 if(s.place)parts.push(s.place);
 if(s.mood)parts.push('clima '+s.mood);
 if(s.extras.length)parts.push('com '+s.extras.join(', '));
 return parts;
}

// Bloco anexado à descrição na hora de gerar. Vazio quando nada foi escolhido
// além da contagem padrão, para não mudar pedidos que já funcionavam.
export function sceneBlock(scene:SceneOptions):string{
 const s=scene,touched=s.people!==1||s.who||s.action||s.holding||s.expression||s.place||s.mood||s.framing||s.extras.length||s.avoid;
 if(!touched)return '';
 const lines=['Detalhes da cena escolhidos pelo usuário:',...sceneParts(s).map(p=>'- '+p)];
 if(clean(s.avoid))lines.push('- evitar: '+clean(s.avoid));
 return '\n\n'+lines.join('\n');
}
export const withScene=(description:string,scene:SceneOptions)=>description.trimEnd()+sceneBlock(scene);
