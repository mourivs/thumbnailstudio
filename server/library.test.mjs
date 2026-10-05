import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {parseSource,youtubeItems,createLibrary} from './library.mjs';
test('links são normalizados e rejeitam host externo, credenciais e argumentos',()=>{
 assert.equal(parseSource('https://www.youtube.com/@AM3NlC/videos').type,'handle');
 assert.equal(parseSource('https://youtu.be/abcdefghijk?t=2').id,'abcdefghijk');
 for(const link of ['http://127.0.0.1','https://youtube.com.evil.com/watch?v=abcdefghijk','https://x:pass@youtube.com/watch?v=abcdefghijk','--exec cmd','https://youtube.com:8080/watch?v=abcdefghijk'])assert.throws(()=>parseSource(link));
});
test('API oficial resolve handle para uploads e limita playlist',async()=>{
 const calls=[];const rows=await youtubeItems(parseSource('@AM3NlC'),2,'test-key',async(url,options)=>{calls.push(String(url));assert.equal(options.headers['X-Goog-Api-Key'],'test-key');assert.ok(!String(url).includes('test-key'));return new Response(JSON.stringify(calls.length===1?{items:[{contentDetails:{relatedPlaylists:{uploads:'UUexample'}}}]}:{items:[{contentDetails:{videoId:'abcdefghijk'},snippet:{title:'Vídeo',videoOwnerChannelTitle:'Canal'}}]}));});
 assert.equal(rows[0].id,'abcdefghijk');assert.match(calls[0],/forHandle/);assert.match(calls[1],/maxResults=2/);
});
test('biblioteca persiste imagens, evita duplicatas e exclui sem depender da IA',async()=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'thumb-library-'));
 try{const image=await sharp({create:{width:320,height:180,channels:3,background:'#123456'}}).jpeg().toBuffer();const fetcher=async url=>String(url).includes('googleapis')?new Response(JSON.stringify({items:[{id:'abcdefghijk',snippet:{title:'Teste',channelTitle:'Canal'}}]})):new Response(image);const library=await createLibrary({directory,env:{YOUTUBE_API_KEY:'test'},fetcher});
 library.start({provider:'youtube',limit:1,urls:['https://youtu.be/abcdefghijk','https://youtu.be/abcdefghijk']});
 while(library.state().job.status==='running')await new Promise(r=>setTimeout(r,10));
 assert.equal(library.state().items.length,1);assert.equal(library.state().job.added,1);assert.ok((await library.image('abcdefghijk')).length);
 const reopened=await createLibrary({directory,env:{YOUTUBE_API_KEY:'test'},fetcher});reopened.start({provider:'youtube',limit:1,urls:['https://youtu.be/abcdefghijk']});while(reopened.state().job.status==='running')await new Promise(r=>setTimeout(r,10));assert.equal(reopened.state().job.duplicates,1);
 await reopened.remove('abcdefghijk');assert.equal(reopened.state().items.length,0);await assert.rejects(()=>reopened.image('abcdefghijk'));
 }finally{await rm(directory,{recursive:true,force:true});}
});
