import {mkdir,writeFile,unlink} from 'node:fs/promises';
import path from 'node:path';

// Same exclusive lock as the local API. Never remove another writer's lock,
// including stale locks: the operator must review them before writing.
export async function acquireLibraryWriteLock(directory){
 await mkdir(directory,{recursive:true});
 const lock=path.join(directory,'server.lock');
 try{await writeFile(lock,String(process.pid),{flag:'wx',mode:0o600});}
 catch(error){
  if(error.code==='EEXIST')throw new Error('O acervo está bloqueado por outra API ou script. Pare o escritor ativo; revise bloqueios antigos antes de tentar novamente.');
  throw error;
 }
 let released=false;
 return async()=>{if(!released){await unlink(lock);released=true;}};
}
