import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='http://127.0.0.1:5175/api/generation';
const output=path.join(root,'.local','benchmark');
const cases=[
 {id:'irl-object',title:'Objeto e descoberta',description:'Vlog no Japão: descobri um hambúrguer com pão preto e frango crocante. O hambúrguer é protagonista, com uma rua japonesa ao fundo. Não incluir pessoas.',referenceId:'discovery'},
 {id:'identity-adventure',title:'Identidade sintética',description:'Use a mesma pessoa da foto ilustrativa como ciclista em uma estrada com cachoeira. Preserve seu rosto, cabelo e características físicas. Roupa: camiseta branca. A pessoa da imagem foi gerada por IA para este teste.',referenceId:'adventure',subject:true},
 {id:'gameplay-story',title:'Gameplay e humor',description:'Gameplay de FPS: um operador tático carrega outro jogador de pijama azul durante uma partida. Duas pessoas fictícias, humor e uma cena clara. Sem sangue e sem texto.',referenceId:'characters'},
];
const modelIds=['openai-sunburst','gemini-pro'];
if(!process.argv.includes('--run')){
 console.log('PLANO APENAS: nenhuma chamada de geração.');
 console.log(JSON.stringify({models:modelIds,cases:cases.map(c=>({id:c.id,title:c.title})),images:6,totalReservationUsd:9,metrics:['tempo real','uso reportado pelo fornecedor','identidade visual','hierarquia a 320px','coerência anatômica','aderência ao briefing'],execution:'npm run benchmark -- --run'},null,2));
}else{
 await mkdir(output,{recursive:true});
 const file=path.join(output,'results.json');let state={};
 try{state=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const persist=()=>writeFile(file,JSON.stringify(state,null,2),{mode:0o600});
 benchmark: for(const c of cases)for(const model of modelIds){
  const config=await (await fetch(base+'/config')).json();
  const headers={'Content-Type':'application/json','X-Studio-Token':config.token};
  const pair=c.id+'--'+model;
  if(state[pair]?.status==='succeeded'&&await access(path.join(output,pair+'.png')).then(()=>true,()=>false))continue;
  if(state[pair]&&['failed','unknown'].includes(state[pair].status)){console.log(pair+': resultado pendente de revisão; não reenviado.');continue;}
  let record=state[pair];
  if(!record){
   if(!config.models.find(m=>m.id===model)?.available){console.log(pair+': interrompido por falta de chave ou limite. Nenhum pedido enviado.');await persist();process.exitCode=2;break benchmark;}
   record=state[pair]={id:randomUUID(),status:'prepared',case:c.id,model,title:c.title};await persist();
  }
  let response=await fetch(base+'/jobs/'+record.id,{headers});let job;
  if(response.status===404){
   const attachments=c.subject?[{kind:'photo',src:'data:image/png;base64,'+(await readFile(path.join(root,'public/assets/burger-demo.png'))).toString('base64')}]:[];
   response=await fetch(base+'/jobs',{method:'POST',headers,body:JSON.stringify({requestId:record.id,confirmed:true,model,description:c.description,title:c.title,referenceId:c.referenceId,attachments})});
  }
  job=await response.json();if(!response.ok){console.log(pair+': '+job.error);process.exitCode=2;break benchmark;}
  while(job.status==='running'){
   await new Promise(resolve=>setTimeout(resolve,1500));
   response=await fetch(base+'/jobs/'+record.id,{headers});if(!response.ok)throw new Error('Falha na consulta. Retome o benchmark; não apague seus resultados.');job=await response.json();
  }
  Object.assign(record,job,{visualReview:null,actualInvoiceCostUsd:null});await persist();
  if(job.status==='succeeded'){
   const image=await fetch(base+'/jobs/'+record.id+'/image',{headers});if(!image.ok)throw new Error('Imagem indisponível.');
   await writeFile(path.join(output,pair+'.png'),Buffer.from(await image.arrayBuffer()),{mode:0o600});
  }
  console.log(pair+': '+job.status+' · '+Math.round(job.elapsedMs/1000)+'s');
  if(job.status!=='succeeded'){console.log('Rodada interrompida para revisar a falha, sem novos pedidos.');process.exitCode=2;break benchmark;}
 }
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const cards=Object.entries(state).map(([pair,r])=>`<article><h2>${escape(r.title)} · ${escape(r.model)}</h2><p>${escape(r.status)} · ${r.elapsedMs?Math.round(r.elapsedMs/1000)+' s':'sem medição'}</p>${r.status==='succeeded'?`<img src="${escape(pair)}.png" alt="Resultado do teste"><p>Inspecione rosto, mãos, recorte, composição e leitura a 320px.</p>`:''}<p>Custo faturado: ainda não reconciliado.</p></article>`).join('');
 await writeFile(path.join(output,'compare.html'),`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Comparação privada de geração</title><style>body{background:#15171b;color:#eee;font:16px system-ui;margin:40px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:24px}article{border:1px solid #444;padding:20px;border-radius:12px}img{width:100%;max-width:640px}h2{font-size:18px}p{color:#bbc0c8}</style><h1>Comparação privada de fornecedores</h1><p>Mesmos briefs e materiais. Sem notas automáticas de viralidade ou de identidade. Custo e qualidade exigem revisão; reservas não são preços.</p><main>${cards}</main></html>`,{mode:0o600});
 console.log('Resultados privados em .local/benchmark. A execução é retomável pelos mesmos IDs.');
}
