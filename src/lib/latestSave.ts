// Serializa gravações e, se o valor muda durante a escrita, salva o mais recente
// antes de liberar a navegação. Uma falha não bloqueia a próxima tentativa.
export function createLatestSaver<T>({current,saved,write,onSaved}:{current:()=>T;saved:()=>T|null;write:(value:T)=>Promise<void>;onSaved:(value:T)=>void}){
 let queue=Promise.resolve();
 return ()=>{
  const flush=async()=>{
   while(saved()!==current()){
    const snapshot=current();await write(snapshot);onSaved(snapshot);
   }
  };
  queue=queue.catch(()=>{}).then(flush);return queue;
 };
}
