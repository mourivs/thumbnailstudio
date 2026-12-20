import type {EdgeBlurMarqueeFx} from '../ui/edge-blur-marquee-hero';

// Thumbnails do fundo da Conheça: imagens originais geradas para o projeto (OpenAI GPT Image 2,
// 19/12/2026), com pessoas fictícias e sem texto na imagem. As manchetes são desenhadas por cima no canvas,
// em camadas, como o editor faz. Arquivos estáticos em public/hero/.
export interface HeroThumb{id:string;niche:string;title?:string;fx?:EdgeBlurMarqueeFx;accent?:string;align?:'left'|'right'}
const A=['#ffd84a','#ff5a4e','#5ee0b0','#7cc4ff','#ff8a3d','#f2f2f2'];
const raw:[string,string,string,EdgeBlurMarqueeFx,('left'|'right')?][]=[
 ['game1','Gameplay','ZEREI SEM\nMORRER','extrude','right'],['game2','Gameplay','NÃO\nACREDITO','neon','right'],['game3','Gameplay','BAÚ\nLENDÁRIO','tilt'],['game4','Gameplay','VENCI MEU\nAMIGO','band','right'],
 ['vlog1','Vlog','ACHEI O\nPARAÍSO','long'],['vlog2','Vlog','COMI TUDO\nDA FEIRA','stroke'],['vlog3','Vlog','NOSSA CASA\nNO MAR','band'],['vlog4','Vlog','MORO EM\n8 m²','extrude'],
 ['chal1','Desafios','1 MILHÃO DE\nBOLINHAS','tilt'],['chal2','Desafios','QUANTO\nTEM AQUI?','extrude'],['chal3','Desafios','QUEM SAIR\nPERDE','stroke'],['chal4','Desafios','EU\nVENCI!','neon'],
 ['humor1','Humor','TORTA NA\nCARA','band'],['humor2','Humor','O SUSTO\nDO ANO','long','right'],['humor3','Humor','FUI ASSIM\nTRABALHAR','stroke'],['humor4','Humor','BANHO DE\nREFRI','tilt'],
 ['sport1','Esportes','O GOL\nDO ANO','extrude'],['sport2','Esportes','ENTERRADA\nIMPOSSÍVEL','long'],['sport3','Esportes','1 ROUND\nCOM ELA','neon'],['sport4','Esportes','PULEI 20\nDEGRAUS','band'],
 ['food1','Culinária','O MAIOR\nHAMBÚRGUER','stroke'],['food2','Culinária','QUASE\nDEU RUIM','extrude'],['food3','Culinária','PIZZA\nGIGANTE','tilt','right'],['food4','Culinária','PIMENTA\nNÍVEL 10','long'],
 ['tech1','Tecnologia','O CELULAR\nDO FUTURO','neon','right'],['tech2','Tecnologia','PC DOS\nSONHOS','extrude','right'],['tech3','Tecnologia','30 DIAS\nNO VR','tilt'],
 ['money1','Finanças','MEU PRIMEIRO\nSALÁRIO','band'],['money2','Finanças','ISSO MUDOU\nMINHA VIDA','long','right'],
 ['travel1','Viagem','O MAR MAIS\nAZUL','stroke'],['travel2','Viagem','DORMI EM\nCIMA DO MAR','extrude'],['travel3','Viagem','1.000 KM\nNO DESERTO','long'],
 ['fit1','Fitness','TREINO\nINSANO','band'],['car1','Carros','ACHEI ISSO\nNO CELEIRO','tilt'],
 ['sci1','Ciência','NÃO FAÇA\nISSO EM CASA','neon'],['sci2','Ciência','O MAIOR\nPLANETA','stroke'],
 ['pet1','Pets','ELE NÃO\nPARA!','band'],['pet2','Pets','O MENOR\nPET DO MUNDO','extrude'],
 ['diy2','Faça você','CONSTRUÍ\nSOZINHO','long','right'],['myst1','Mistério','O QUE TEM\nNESSA CASA?','tilt'],['myst2','Mistério','ABRI O BAÚ\nDA VÓ','stroke'],
 ['fashion1','Moda','LOOK DE\nR$ 50','neon'],['fashion2','Moda','CASACO\nGIGANTE','band'],['cook2','Culinária','FOGO NA\nCOZINHA','extrude'],['camp1','Aventura','24H NA\nNEVE','long'],
];
// Jogos no estilo de gêneros conhecidos (battle royale, tático, terror...), sem personagem, logo ou mapa reais, e sem texto.
const games=['g-br','g-fps','g-race','g-br2','g-horror','g-moba','g-fps2','g-open','g-mobile'].map(id=>({id,niche:'Jogos'}));
export const heroThumbs:HeroThumb[]=[...raw.map(([id,niche,title,fx,align],i)=>({id,niche,title,fx,accent:A[i%A.length],...(align?{align}:{})})),...games];
