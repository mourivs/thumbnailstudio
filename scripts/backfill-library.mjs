// Grava no index.json o handle e as visualizações vindos de metricas.json (itens importados antes
// de o servidor registrar esses campos) e lista os itens que continuam sem handle.
// Uso: node scripts/backfill-library.mjs [--apply]   (sem --apply só mostra o que mudaria)
// Pare o servidor e qualquer importação em lote antes de usar --apply.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,rename} from 'node:fs/promises';
import {acquireLibraryWriteLock} from './library-write-lock.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const apply=process.argv.includes('--apply');
const release=apply?await acquireLibraryWriteLock(path.join(root,'.local')):null;
try{
const index=path.join(root,'.local/references/index.json');
const metrics=JSON.parse(await readFile(path.join(root,'references/canais-por-pais-2026-10/metricas.json'),'utf8')).items??{};
const items=JSON.parse(await readFile(index,'utf8'));
let handles=0,views=0;const still=[];
for(const item of items){
 const m=metrics[item.id];
 if(!item.handle&&m?.handle){item.handle=m.handle;handles++;}
 if(!Number.isFinite(item.views)&&Number.isFinite(m?.views)){item.views=m.views;views++;}
 if(!item.handle)still.push(item.id+' · '+item.channel);
}
console.log({itens:items.length,handlesGravados:handles,viewsGravadas:views,semHandle:still.length});
if(still.length)console.log('sem handle (reimporte esses canais):\n'+still.join('\n'));
if(apply){
 await writeFile(index+'.tmp',JSON.stringify(items,null,2),{mode:0o600});await rename(index+'.tmp',index);
 console.log('index.json atualizado.');
}else console.log('Nada gravado. Use --apply.');
}finally{await release?.();}
