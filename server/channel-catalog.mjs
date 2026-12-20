import {readFileSync} from 'node:fs';
// Catálogo dos canais importados por país: país, posição e inscritos vêm do HypeAuditor (out/2026);
// o tema foi atribuído manualmente a partir do conteúdo conhecido do canal e pode ser revisado.
const folder=new URL('../references/canais-por-pais-2026-10/',import.meta.url);
const read=name=>{try{return JSON.parse(readFileSync(new URL(name,folder),'utf8'))}catch{return null}};

export const themeOrder=['Gameplay','IRL','Vlog','Humor','Desafios','Música','Infantil','Religioso','Esportes','Educação','Culinária & DIY','Filmes & Séries','Notícias & TV'];
const themes={
 'Gameplay':'gronkh rezendeevil pewdiepie mrbeastgaming mikecrack juegagerman fernanfloo vegetta777 miniminter dazgames kotasena2023 luca doktorlight icrimax squeezie furiousjumper michou thegrefg thewillyrex makiman131 auron elrubius bigchungusyt robleisiutu augustowtf nachitojuegajuegos elmaxz-x glentyoutube mrmarmok thebrianmaps jessnolimit frostdiamond rezigiusz blowek naruciakgaming pacpactv gameeverydayz wojangames isamuxpompa ipantellas favijtv whengamersfail mod3rnst3pny carbeamngshorts pondzzy goldcraft_studios mrstiventc mjrmgames909 misfitmindss spanian',
 'IRL':'ishowspeed luisitocomunica tiboinshape ibaillanos',
 'Vlog':' lucanpevidor rafaeluizoficial renatogarciayoutuber kimpro828 klbrobijurithvik1 deji niko yosipapa- mokomaru_10 uchiyamasan7322 boramtubevlog4821 huba3 fedevigevani yoloaventuras juandediospantojaa karlabustillos mariano_razo susymouriz cainguzman secretvlog mo.moussalli حسام.الحلبي mohamad_dimo997 obada_sykh ciliaghass inoxtag chustertv lulipampin_oficial alextis paulferrerz celiareinah benjacalero lyna asbelnazar el_chico_estrella vilyambruno argenby sofiadelmonstroo ricisofficial1795 attahalilintar ransentertainment klara_tania miwanda_tanz yudistardhana mehmetdemircann begumbehlice erownie ornellazocco1824 thequinettos redk7yt lafamilleventura youngmerkules a_b_u_wesamsy downielive mizumayuuki1 evoau empirefamily 4wd247 jimijacksontv ivanaalawi nianaguerrero zeinabharakevlogs alexgonzagaofficial ranzkyle whitesocksfamily congthevlogger zbingz jjaipan amirodriguezz federicomillanv santioficialll dannieljaramillo senoritainfluencer amaraquelinda kikeysufamilia carlosferiag yargilred lulu99 salmannomanofficial ak_ultra alianaskhan kashifnazir1419 mansoorofficial22 musatanveer minsasaimomer aboflah shongxxbong mmoshaya banderitax ranoshome123 bo3di عائلة.ابو.رعد saudchannel4 falsaif twinsstyle mamiko ozyrys _juliyav_ akkamist enzoknol ade-kk dylanhaegens meisjedjamila touzanitv sevimtarhan jimijacksontv',
 'Humor':'natanporai enaldinho felipeneto whindersson topperguild zhong issei0806 zamzam_brotherss_official jamienyland rickylimon badabunoficial thedonato gonzok dannyfitt maumcmahon normanfaitdesvideos lamafache lefatshow alejoigoa albertisment yosoycactus ikerunzu natupuboldi matispano_ arishnev slivkishow pognalishow dhot team1llusion seungbini67 somacguffin willibed superwog isaacbutterfield fairbairnfilms friendlyjordies joker-1439 im_siowei junelldominic spdnoo1 winnermax jesussulbaran6123 kawkab.intenet czajnikdaily abstrachujetv stuktv topnotchnl dutchtuber clipsmixxx',
 'Desafios':'stokestwins dudeperfect mrbeast mrbeast2 sidemen moresidemen hikakintv hajimesyacho fischers tokaionair amixem tuestaok noelgoescrazy sam.fricker mymatenate',
 'Música':'kondzilla gr6explode hybelabels taylorswift tseries zeemusiccompany bts tseriesbhaktisagar tipsofficial eurovisionsongcontest the_firsttake ado1024 maniajapansong yoasobi_official mrsgreenapple_official 1thek mnet pledis17 mbckpop officialstonemusic rammsteinofficial kontorrecords alshamimusic arkivashqip youtubepresents gims paulolondra maluma_official codiscos camilo myketowers jeisongiraldo cokestudio heeragoldofficial hitechislamic rotanamusic khalejiatv steprecords sbm_label avalonmusic noahsarklabel wabashir_alsabireen-w6m triplej muzikplay gmmgrammy grammygoldofficial rsiammusic genierock bietheska wishfm1075official',
 // Reclassificados em 19/12/2026 a pedido do proprietário: conteúdo para crianças e religioso não aparece no estúdio.
 'Religioso':'bispobrunoleonardo pandahistoria',
 'Infantil':'valentinapontesofc cacauhaxkar luccasneto mariaclaraejp galinhapintadinha dudumoura emillyvickof cocomelon vladandniki kidsdianashow likenastyaofficial pinkfong toysandcolors loolookids alanchikinchow chuchutv anayakandhal mashaoso dianaandromaesp pocoyo kidstvsongs wildbrainninos disneyjuniores lagranjadezenon ianlucasoficial elcanaldeplimplim disneyjrla elreinoajugar mashabearrussian chapitosiki evabravoplay misskaty1133 mrmaxlife likenastya_vlog vladsamokatchik supermaxim teremoktv babybusid korayzeynep tayobahasaindonesia lescopaque miawaug vilmei likenastya_idn mashabearturkey mido_jana sevimli.dostlar afacan trtcocuk beterböcüktürki̇ye niloyatv cartoonitoturkiye farmermumita cartoonnetworkturkiye talkingfriendstr disneykidstr alpivearkadaslartv mecontrote mashabearitalian wbkidsitaliano amelitvit danierobbi pokemonkidstv alinasaito oyabakatousan boramtubetoysreview9575 bokyemtv withkids2063 crazygreapa 핑크퐁 zigandsharko grizzyleslemmings mashabearfrancais kidifun mashabearGerman chapitosikifriends hurrakinderlieder singkinderlieder disneyuk toycantando lagranjadelborrego katakit_baby wanasahtv1 mashabeararab abunoo7 bazylland wbkidsinternational sofynia cartoonitopl mashabearpolish disneynl dimaenautos mashabeardutch disneykidsbenl cartoonitonl vladandnikithai peeppeep',
 'Esportes':'wwe cazetv cristiano futcrunch johnnellis profootballacademyofficial liverpoolfc premierleague matarmstrongbmx toyotagazooracingjpchannel psg laliga fcbayern juventus inter seriea asroma nhl ballefans coachjeremy sportsnet omar_abdulrahman afcajax',
 'Educação':'vocesabia markrober thediaryofaceo ryogakucho thepoznavatel corbuzier nutrientmatters fryrsquared agencypodcast',
 'Culinária & DIY':'5minutecraftsyoutube kimagurecook dona_mukbang hongyuasmr hamzymukbang tzuyang6145 eatwithboki fastgoodcuisine williesalim 5dakikadahallet 5minuticreativi tahinisrestaurants jiujiuhaowu 5minutenknutselen',
 'Filmes & Séries':'movieclips goldminestelefilms kamuianimation cinemacinemas shamdrama getmovies karasevdatv filmandclips douluojuchang absstarcinema gmmtv tabii.urdu toppakistanidramas mbcshahid',
 'Notícias & TV':'bgt bbcnews bbc skynews setindia sonysab zeetv colorstv tvkde france24 rai eltrece cctv globalnews cbcnews ctvnews cbcthenational rebelnewsonline abcnewsaustralia abcnewsindepth 7news 9newsaus thevoiceaustralia abscbnentertainment gmanetwork raffytulfoinaction gmapublicaffairs abscbnnews one31official workpointofficial ch3thailand amarintvhd thairathnews ch7hd thaich8 gmm25thailand morningnewstv3 harpalgeoofficial arydigitalasia humtv geonews arynewstvofficial samaatv atvturkiye indosiar_ivm trans7official startvresmi mbc1',
};
// Canais que já estavam no acervo antes da coleta por país (identificados pelo nome exibido).
const legacyChannels={'leo stronda':{country:'Brasil',themes:['IRL']},'canal foco':{country:'Brasil',themes:['Humor']}};

const themeOf=new Map();
for(const [theme,list] of Object.entries(themes))for(const h of list.split(/\s+/).filter(Boolean))if(!themeOf.has(h.toLowerCase()))themeOf.set(h.toLowerCase(),theme);

const subscribers=text=>{const m=/^([\d.]+)\s*([MK]?)/i.exec(text??'');return m?Number(m[1])*({M:1e6,K:1e3}[m[2].toUpperCase()]??1):0;};
const catalog=new Map();
const top=read('top20-por-pais.json');
for(const [country,rows] of Object.entries(top?.countries??{}))for(const [rank,name,handle,subs] of rows){
 const key=handle.replace(/^@/,'').toLowerCase();
 if(catalog.has(key))continue;
 catalog.set(key,{country,rank,name,subscribers:subscribers(subs),themes:themeOf.has(key)?[themeOf.get(key)]:[]});
}
// id do vídeo -> {handle, views} para itens importados antes de o servidor gravar esses campos.
const backfill=read('metricas.json')?.items??{};

export function describeItem(item){
 const handle=(item.handle??backfill[item.id]?.handle??'').replace(/^@/,'').toLowerCase();
 const meta=catalog.get(handle)??legacyChannels[String(item.channel??'').trim().toLowerCase()];
 const views=Number.isFinite(item.views)?item.views:backfill[item.id]?.views;
 const out={};
 if(meta?.country)out.country=meta.country;
 if(meta?.themes?.length)out.themes=meta.themes;
 if(Number.isFinite(views))out.views=views;
 if(Number.isFinite(views)&&meta?.subscribers>0)out.viralScore=Number((views/meta.subscribers).toFixed(4));
 return out;
}
export const catalogSummary=()=>({channels:catalog.size,unclassified:[...catalog].filter(([,m])=>!m.themes.length).map(([h])=>h)});

// Política editorial: o estúdio não trabalha com conteúdo infantil nem religioso (igual a src/lib/contentPolicy.ts).
const BLOCKED_THEMES=['Infantil','Religioso'];
// Autocompletar do @ na importação: só o catálogo local, sem chamada externa.
const normal=v=>String(v??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
export function searchChannels(query,limit=8){
 const q=normal(query).replace(/^@/,'').trim();
 if(!q||q.length>100)return [];
 const scored=[];
 for(const [handle,meta] of catalog){
 if(meta.themes?.some(t=>BLOCKED_THEMES.includes(t)))continue;
 const name=normal(meta.name);
 const score=handle.startsWith(q)?0:name.startsWith(q)?1:handle.includes(q)?2:name.includes(q)?3:-1;
 if(score>=0)scored.push({score,handle,name:meta.name,country:meta.country,subscribers:meta.subscribers,themes:meta.themes});
 }
 return scored.sort((a,b)=>a.score-b.score||b.subscribers-a.subscribers).slice(0,Math.max(1,Math.min(20,limit))).map(({score,...rest})=>rest);
}
