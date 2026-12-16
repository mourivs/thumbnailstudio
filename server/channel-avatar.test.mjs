import test from 'node:test';
import assert from 'node:assert/strict';
import {createChannelAvatars} from './channel-avatar.mjs';
import {searchChannels} from './channel-catalog.mjs';

const page=img=>new Response('<html><meta property="og:image" content="'+img+'"></html>',{status:200});
const png=()=>new Response(new Uint8Array([137,80,78,71]),{status:200,headers:{'content-type':'image/png'}});

test('autocompletar procura no catálogo local pelo @ e pelo nome',()=>{
 const byHandle=searchChannels('@luccas');
 assert.ok(byHandle.length>0);assert.ok(byHandle[0].handle.startsWith('luccas'));
 assert.deepEqual(searchChannels(''),[]);
 assert.ok(searchChannels('mr',3).length<=3);
});

test('foto do canal: baixa o og:image permitido, guarda em cache e recusa o resto',async()=>{
 const calls=[];
 const fetcher=async url=>{calls.push(String(url));return String(url).startsWith('https://www.youtube.com/')?page('https://yt3.googleusercontent.com/abc=s900-c-k'):png()};
 const avatars=createChannelAvatars({fetcher});
 const first=await avatars.get('@Canal_Teste');
 assert.equal(first.type,'image/png');
 assert.match(calls[1],/=s176-c-k$/);
 await avatars.get('canal_teste');
 assert.equal(calls.length,2,'segunda consulta vem do cache');
 assert.equal(await avatars.get('canal com espaço'),null);
 assert.equal(await avatars.get('../etc'),null);
 const evil=createChannelAvatars({fetcher:async url=>String(url).includes('youtube.com')?page('https://evil.example/x.png'):png()});
 assert.equal(await evil.get('qualquer'),null,'host fora da lista não é baixado');
});

test('foto do canal: @ que não existe no YouTube vira "missing", não erro genérico',async()=>{
 const avatars=createChannelAvatars({fetcher:async()=>new Response('not found',{status:404})});
 assert.equal((await avatars.get('@nao_existe'))?.missing,true);
 const offline=createChannelAvatars({fetcher:async()=>{throw new Error('offline')}});
 assert.equal(await offline.get('@qualquer'),null,'falha de rede não afirma que o canal não existe');
});
