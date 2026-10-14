// Entrada amigável de canais: o usuário digita só o @ (ex.: @AM3NlC) e nós montamos a fonte.
// Links completos de vídeo, playlist ou canal continuam aceitos.
export interface ChannelLine{input:string;source:string|null;error?:string}
const handle=/^[\p{L}\p{N}_.-]{1,100}$/u;

export function normalizeChannel(raw:string):ChannelLine{
 const input=raw.trim();
 if(!input)return {input,source:null,error:'Linha vazia.'};
 if(/^https?:\/\//i.test(input))return {input,source:input};
 if(/^(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(input))return {input,source:'https://'+input};
 const bare=input.replace(/^@/,'');
 if(handle.test(bare))return {input,source:'@'+bare};
 return {input,source:null,error:'Use o @ do canal, sem espaços (ex.: @AM3NlC). O nome de exibição com espaços não funciona.'};
}
export function parseChannelLines(text:string):ChannelLine[]{
 return text.split(/\n/).map(l=>l.trim()).filter(Boolean).map(normalizeChannel);
}
