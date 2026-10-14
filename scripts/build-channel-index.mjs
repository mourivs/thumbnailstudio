// Gera references/canais-por-pais-2026-10/INDICE.md: país > canal > vídeos, com tema e visualizações.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {describeItem} from '../server/channel-catalog.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const items=JSON.parse(await readFile(path.join(root,'.local/references/index.json'),'utf8'));
const compact=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1});
const tree=new Map();
for(const item of items){
 const meta=describeItem(item),country=meta.country??'Sem país',channel=item.channel.trim()||'Sem canal';
 if(!tree.has(country))tree.set(country,new Map());
 const channels=tree.get(country);if(!channels.has(channel))channels.set(channel,{theme:meta.themes?.[0]??'Sem tema',videos:[]});
 channels.get(channel).videos.push({...item,views:meta.views,score:meta.viralScore});
}
const out=['# Acervo de canais por país','',`Gerado em ${new Date().toISOString().slice(0,10)} a partir do acervo local (${items.length} thumbnails). País e posição: HypeAuditor (out/2026). Tema: classificação manual, sujeita a revisão. Visualizações: coletadas via yt-dlp na importação.`,''];
for(const [country,channels] of [...tree].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR'))){
 const total=[...channels.values()].reduce((n,c)=>n+c.videos.length,0);
 out.push(`## ${country} (${channels.size} canais · ${total} thumbs)`,'');
 for(const [channel,data] of [...channels].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR'))){
  out.push(`### ${channel} · ${data.theme}`,'');
  for(const v of data.videos.sort((a,b)=>(b.views??-1)-(a.views??-1)))out.push(`- ${v.views!==undefined?compact.format(v.views)+' views · ':''}[${v.title.replace(/[\[\]]/g,'')}](${v.url})`);
  out.push('');
 }
}
await writeFile(path.join(root,'references/canais-por-pais-2026-10/INDICE.md'),out.join('\n'));
console.log('ok',tree.size,'países');
