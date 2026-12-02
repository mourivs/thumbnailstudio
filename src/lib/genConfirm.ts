// Legado sem consumidores na aplicação. A política atual exige confirmação a cada
// novo pedido; não usar estas preferências antigas para dispensar consentimento.
// A chave é por conta (e-mail); sem conta, vale "local" neste navegador.
const key=(owner:string)=>'ts-gen-confirmed:'+(owner.trim().toLowerCase()||'local');

export function skipsConfirm(owner:string):boolean{
 try{return localStorage.getItem(key(owner))==='1'}catch{return false}
}
export function setSkipsConfirm(owner:string,skip:boolean){
 try{if(skip)localStorage.setItem(key(owner),'1');else localStorage.removeItem(key(owner))}catch{/* vale só nesta sessão */}
}
