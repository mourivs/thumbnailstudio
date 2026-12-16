// Gera no build: sitemap.xml, robots.txt com Sitemap:, 404.html (fallback de hosts estáticos)
// e URLs absolutas de canonical/og:image. O domínio vem de SITE_URL (ex.: https://thumbnails.com.br).
// Sem SITE_URL, o sitemap não é emitido: ele exige endereços absolutos e não inventamos domínio.
import fs from 'node:fs';
import path from 'node:path';

// Só páginas públicas e indexáveis. Estúdio, projetos, painel e configurações dependem do usuário.
export const publicPages=[
 {path:'/?view=inicio',priority:'1.0',changefreq:'weekly'},
 {path:'/',priority:'0.9',changefreq:'weekly'},
 {path:'/?view=precos',priority:'0.8',changefreq:'monthly'},
 {path:'/?view=ajuda',priority:'0.6',changefreq:'monthly'},
 {path:'/?view=privacidade',priority:'0.3',changefreq:'yearly'},
 {path:'/?view=termos',priority:'0.3',changefreq:'yearly'},
];

const xmlEscape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

export function buildSitemap(origin,today=new Date().toISOString().slice(0,10)){
 const urls=publicPages.map(p=>`  <url><loc>${xmlEscape(origin+p.path)}</loc><lastmod>${today}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority}</priority></url>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobots(origin){
 return `User-agent: *\nAllow: /\nDisallow: /api/\n`+(origin?`\nSitemap: ${origin}/sitemap.xml\n`:'');
}

export function normalizeOrigin(raw){
 if(!raw)return '';
 const u=new URL(raw);
 if(!/^https?:$/.test(u.protocol))throw new Error('SITE_URL precisa começar com http(s)://');
 return u.origin;
}

export default function seo(){
 let outDir='dist',origin='';
 return {
  name:'thumbnail-studio-seo',
  configResolved(c){outDir=path.resolve(c.root,c.build.outDir);origin=normalizeOrigin(process.env.SITE_URL);},
  transformIndexHtml(html){
   if(!origin)return html;
   return html.replace('content="/og-image.png"',`content="${origin}/og-image.png"`)
    .replace('</title>',`</title>\n    <link rel="canonical" href="${origin}/" />\n    <meta property="og:url" content="${origin}/" />`);
  },
  closeBundle(){
   if(!fs.existsSync(outDir))return;
   fs.writeFileSync(path.join(outDir,'robots.txt'),buildRobots(origin));
   const index=path.join(outDir,'index.html');
   if(fs.existsSync(index))fs.copyFileSync(index,path.join(outDir,'404.html'));
   if(origin)fs.writeFileSync(path.join(outDir,'sitemap.xml'),buildSitemap(origin));
   else this.warn('SITE_URL não definido: sitemap.xml não gerado. Defina SITE_URL=https://seu-dominio no build de produção.');
  },
 };
}
