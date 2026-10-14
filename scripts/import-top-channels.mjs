// Importa os vídeos mais vistos (entre os 50 mais recentes) de cada canal do catálogo por país.
// Uso: node scripts/import-top-channels.mjs [vídeos por canal=3] [posição máxima=20] [lote inicial=1]
// Escreve direto no acervo local; pare o servidor de geração antes ou reinicie-o depois.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,appendFile} from 'node:fs/promises';
import {createLibrary,parseSource} from '../server/library.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const perChannel=Number(process.argv[2]??3),maxRank=Number(process.argv[3]??20),firstBatch=Number(process.argv[4]??1);
const logFile=path.join(root,'.local','import-top-channels.log');
const {countries}=JSON.parse(await readFile(path.join(root,'references/canais-por-pais-2026-10/top20-por-pais.json'),'utf8'));
const handles=[],skipped=[],seen=new Set();
for(let rank=1;rank<=maxRank;rank++)for(const rows of Object.values(countries)){const r=rows.find(x=>x[0]===rank);if(!r||seen.has(r[2].toLowerCase()))continue;seen.add(r[2].toLowerCase());try{parseSource(r[2]);handles.push(r[2]);}catch{skipped.push(r[2]);}}
const library=await createLibrary({directory:path.join(root,'.local')});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let added=0,failed=0;
if(skipped.length)console.log('handles ignorados (formato não aceito):',skipped.join(' '));
for(let i=(firstBatch-1)*10;i<handles.length;i+=10){
 const batch=handles.slice(i,i+10);
 for(;;){try{library.start({provider:'ytdlp',perChannel,popular:true,urls:batch});break;}catch(e){if(e.status===429||e.status===409){await sleep(3000);continue;}throw e;}}
 let job;do{await sleep(2000);job=library.state().job;}while(job.status==='running');
 added+=job.added;failed+=job.failed;
 await appendFile(logFile,JSON.stringify({t:new Date().toISOString(),batch:i/10+1,of:Math.ceil(handles.length/10),handles:batch,...job,total:library.state().items.length})+'\n');
 if(job.status==='failed'&&/limite local/.test(job.error??''))break;
 await sleep(10500);
}
console.log('fim',{added,failed,total:library.state().items.length});
