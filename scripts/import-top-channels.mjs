// Importa os vídeos mais vistos (entre os 50 mais recentes) de cada canal do catálogo por país.
// Uso: node scripts/import-top-channels.mjs [vídeos por canal=3] [posição máxima=20] [lote inicial]
// Sem lote inicial, retoma do último lote concluído no log. Escreve direto no acervo local e
// recusa rodar com o servidor de geração ativo (.local/server.lock), para não competir pela escrita do índice.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,appendFile} from 'node:fs/promises';
import {createLibrary,parseSource} from '../server/library.mjs';
import {acquireLibraryWriteLock} from './library-write-lock.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const perChannel=Number(process.argv[2]??3),maxRank=Number(process.argv[3]??20);
if(!Number.isInteger(perChannel)||perChannel<1||perChannel>5||!Number.isInteger(maxRank)||maxRank<1||maxRank>20)throw new Error('Use 1 a 5 vídeos por canal e posição máxima entre 1 e 20.');
const logFile=path.join(root,'.local','import-top-channels.log');
const release=await acquireLibraryWriteLock(path.join(root,'.local'));
try{
const lastDone=async()=>{try{const rows=(await readFile(logFile,'utf8')).trim().split(String.fromCharCode(10)).filter(Boolean).map(l=>JSON.parse(l));return rows.filter(r=>r.status==='done').reduce((n,r)=>Math.max(n,r.batch),0)}catch{return 0}};
const firstBatch=process.argv[4]?Number(process.argv[4]):(await lastDone())+1;
if(!Number.isSafeInteger(firstBatch)||firstBatch<1)throw new Error('O lote inicial deve ser um inteiro positivo.');
console.log('iniciando no lote',firstBatch);
const {countries}=JSON.parse(await readFile(path.join(root,'references/canais-por-pais-2026-10/top20-por-pais.json'),'utf8'));
const handles=[],skipped=[],seen=new Set();
for(let rank=1;rank<=maxRank;rank++)for(const rows of Object.values(countries)){const r=rows.find(x=>x[0]===rank);if(!r||seen.has(r[2].toLowerCase()))continue;seen.add(r[2].toLowerCase());try{parseSource(r[2]);handles.push(r[2]);}catch{skipped.push(r[2]);}}
const library=await createLibrary({directory:path.join(root,'.local')});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let added=0,failed=0;
if(skipped.length)console.log('handles ignorados (formato não aceito):',skipped.join(' '));
for(let i=(firstBatch-1)*10;i<handles.length;i+=10){
 const batch=handles.slice(i,i+10);
 try{
  for(;;){try{library.start({provider:'ytdlp',perChannel,popular:true,urls:batch});break;}catch(e){if(e.status===429||e.status===409){await sleep(3000);continue;}throw e;}}
 }catch(e){
  await appendFile(logFile,JSON.stringify({t:new Date().toISOString(),batch:i/10+1,of:Math.ceil(handles.length/10),handles:batch,status:'error',error:String(e.message??e)})+String.fromCharCode(10));
  console.error('lote',i/10+1,'não iniciou:',e.message);continue;
 }
 let job;do{await sleep(2000);job=library.state().job;}while(job.status==='running');
 added+=job.added;failed+=job.failed;
 await appendFile(logFile,JSON.stringify({t:new Date().toISOString(),batch:i/10+1,of:Math.ceil(handles.length/10),handles:batch,...job,total:library.state().items.length})+'\n');
 if(job.status==='failed'&&/limite local/.test(job.error??''))break;
 if(job.blocked||/limitou o acesso/.test(job.error??'')){console.error('O YouTube limitou o acesso. Parando; retome depois com o mesmo comando.');break;}
 await sleep(10500);
}
console.log('fim',{added,failed,total:library.state().items.length});
}finally{await release();}
