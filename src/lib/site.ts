// Dados institucionais do site. Valores vazios = ainda não definidos pelo proprietário; a interface
// esconde o que depende deles em vez de inventar contato, preço ou rede social.
export const site={
 name:'Thumbnail Studio',
 supportEmail:'',            // ex.: suporte@seudominio.com.br
 social:[] as {label:string;url:string}[],
 termsVersion:'2026-12-14',
};

// Planos espelham a tabela `plans` do Supabase. Preço indefinido até aprovação: nunca exibir valor inventado.
export const plans=[
 {id:'free',name:'Grátis',daily:3,bonus:0,projects:'10 projetos',upscale:false,price:null as string|null},
 {id:'medium',name:'Intermediário',daily:3,bonus:5,projects:'50 projetos',upscale:true,price:null as string|null},
 {id:'advanced',name:'Avançado',daily:3,bonus:15,projects:'Projetos ilimitados',upscale:true,price:null as string|null},
] as const;

const TERMS_KEY='ts-terms-accepted';
export function termsAccepted(){try{return localStorage.getItem(TERMS_KEY)===site.termsVersion}catch{return false}}
export function acceptTerms(){try{localStorage.setItem(TERMS_KEY,site.termsVersion)}catch{/* segue só na sessão */}}

const ONBOARD_KEY='ts-onboarding-done';
export function onboardingDone(){try{return localStorage.getItem(ONBOARD_KEY)==='1'}catch{return true}}
export function finishOnboarding(){try{localStorage.setItem(ONBOARD_KEY,'1')}catch{/* ignora */}}
