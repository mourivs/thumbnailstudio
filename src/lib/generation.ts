import {clone,createProject,type Attachment,type GenerationQuality,type GenerationText,type Project,type Reference} from './model';
import {listProjects,saveProject} from './storage';
import {getSupabase,hasAccountSession} from './account';
export interface ModelOption {id:string;label:string;model:string;reserveUsd:number;configured:boolean;available:boolean}
export interface GenerationConfig {token:string;accountCredits?:boolean;budgetUsd:number;reservedUsd:number;requestsUsed:number;maxRequests:number|null;accounting?:{reservedUsd:number;estimatedUsd:number;confirmedUsd:number|null;availableUsd:number;committedUsd:number};busy:boolean;models:ModelOption[]}
export interface GenerationJob {id:string;status:'running'|'succeeded'|'failed'|'unknown';model:string;provider:string;startedAt:string;elapsedMs:number;reservedUsd:number;error?:string;hasResult:boolean;recipeVersion:string}
const pendingKey='ts-pending-generation';
export const pendingGeneration=()=>{try{return localStorage.getItem(pendingKey)}catch{return null}};
export async function config():Promise<GenerationConfig>{
 const response=await fetch('/api/generation/config',{cache:'no-store'});
 if(!response.ok)throw new Error('O servidor de geração está indisponível. Inicie o projeto com npm run dev.');
 try{return await response.json()}catch{throw new Error('A conexão de geração não está disponível nesta prévia.');}
}
// Com créditos de conta ativos no servidor, o token da sessão acompanha o pedido; sem sessão, nada é enviado.
const sessionHeaders=async():Promise<Record<string,string>>=>{
 try{if(!hasAccountSession())return {};const supabase=await getSupabase();const session=(await supabase?.auth.getSession())?.data.session;return session?{Authorization:'Bearer '+session.access_token}:{}}catch{return {}}
};
async function api<T>(url:string,token:string,options:RequestInit={}):Promise<T>{
 const response=await fetch(url,{...options,headers:{'Content-Type':'application/json','X-Studio-Token':token,...await sessionHeaders(),...options.headers},cache:'no-store'});
 const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'Não foi possível concluir o pedido.'),{status:response.status});return result;
}
export async function prepareGeneration(description:string,title:string,reference:Reference,attachments:Attachment[],model:string,generationText:GenerationText={mode:'without-text',text:''},libraryReferenceId='',extra:{quality?:GenerationQuality;exportWidth?:Project['exportWidth']}={}){
 const project=createProject(description,title,reference,attachments);
 project.generationText=generationText;project.libraryReferenceId=libraryReferenceId;
 if(extra.quality)project.generationQuality=extra.quality;
 if(extra.exportWidth)project.exportWidth=extra.exportWidth;
 project.origin='pending';project.scene.texts=[];project.versions=[];project.messages=[];
 project.generation={jobId:crypto.randomUUID(),model,provider:'',elapsedMs:0,reservedUsd:0,recipeVersion:'thumbnail-v1'};
 await saveProject(project);
 try{localStorage.setItem(pendingKey,project.id)}catch{throw new Error('Ative o armazenamento local antes de gerar. Nenhum pedido foi enviado.');}
 return project;
}
export const findPending=async()=>{const id=pendingGeneration();return (await listProjects()).find(p=>p.id===id)??null};
export const sendGeneration=async(project:Project,model:string,token:string)=>api<GenerationJob>('/api/generation/jobs',token,{method:'POST',headers:await sessionHeaders(),body:JSON.stringify({requestId:project.generation!.jobId,confirmed:true,model,description:project.description,title:project.title,referenceId:project.referenceId,attachments:project.attachments,generationText:project.generationText,...(project.generationQuality?{quality:project.generationQuality}:{}),libraryReferenceId:project.libraryReferenceId,edit:project.pendingEdit})});
export const getJob=(id:string,token:string)=>api<GenerationJob>('/api/generation/jobs/'+encodeURIComponent(id),token);
export async function finishGeneration(project:Project,job:GenerationJob,token:string){
 const response=await fetch(`/api/generation/jobs/${job.id}/image?original=1`,{headers:{'X-Studio-Token':token,...await sessionHeaders()},cache:'no-store'});
 if(!response.ok)throw new Error('Não foi possível recuperar a imagem. Retome este pedido; não gere outro.');
 const blob=await response.blob();
 const image=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result as string);reader.onerror=reject;reader.readAsDataURL(blob)});
 const scene={...project.scene,background:image,texts:project.pendingEdit?project.scene.texts:[]};
 const result:Project={...project,origin:'generated',scene,versions:[...(project.pendingEdit?[...project.versions,{id:crypto.randomUUID(),label:'Antes da correção',scene:clone(project.scene),date:new Date().toISOString()}]:[]),{id:crypto.randomUUID(),label:project.pendingEdit?project.pendingEdit.mask?'Correção por IA em área':'Correção por IA':'Original gerado por IA',scene:clone(scene),date:new Date().toISOString()}],generation:{jobId:job.id,provider:job.provider,model:job.model,elapsedMs:job.elapsedMs,reservedUsd:job.reservedUsd,recipeVersion:job.recipeVersion},resultJobIds:[...new Set([...(project.resultJobIds??[]),job.id])],pendingEdit:undefined,messages:[...project.messages,...(project.pendingEdit?[{id:crypto.randomUUID(),role:'user' as const,text:project.pendingEdit.instruction}]:[]),{id:crypto.randomUUID(),role:'assistant',text:'Imagem criada por '+job.model+'. Confira rosto, mãos, texto e composição. Textos editáveis e logo foram preservados; compare com a versão anterior.'+(project.pendingEdit?.mask?' Somente a área selecionada foi recomposta; o restante vem da imagem anterior. Confira as bordas da área.':'')}],updatedAt:new Date().toISOString()};
 await saveProject(result);if(pendingGeneration()===project.id)localStorage.removeItem(pendingKey);return result;
}
export async function removeRemoteResult(project:Project){
 if(!project.generation)return;
 const c=await config();
 for(const id of new Set([...(project.resultJobIds??[]),project.generation.jobId]))try{await api('/api/generation/jobs/'+id,c.token,{method:'DELETE'})}catch(e){
  if((e as Error).message!=='Pedido não encontrado.')throw e;
 }
 if(pendingGeneration()===project.id)localStorage.removeItem(pendingKey);
}

export async function prepareEdit(project:Project,instruction:string,model:string,mask?:string|null){
 if(project.versions.length>18)throw new Error('Limite de versões: crie outro projeto antes de corrigir por IA.');
 const draft:Project={...clone(project),pendingEdit:{instruction:instruction.trim(),image:project.scene.background,...(mask?{mask}:{})},resultJobIds:[...new Set([...(project.resultJobIds??[]),...(project.generation?[project.generation.jobId]:[])])],generation:{jobId:crypto.randomUUID(),model,provider:'',elapsedMs:0,reservedUsd:0,recipeVersion:'thumbnail-v2'}};
 await saveProject(draft);localStorage.setItem(pendingKey,draft.id);return draft;
}

export async function discardEdit(project:Project){
 const c=await config();
 try{const job=await getJob(project.generation!.jobId,c.token);if(job.status==='running'||job.status==='succeeded')throw new Error('Retome o pedido para recuperar o resultado antes de continuar.');}catch(e){if((e as {status?:number}).status!==404)throw e;}
 const result={...project,pendingEdit:undefined};await saveProject(result);if(pendingGeneration()===project.id)localStorage.removeItem(pendingKey);return result;
}
