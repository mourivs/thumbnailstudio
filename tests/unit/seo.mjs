import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSitemap,buildRobots,normalizeOrigin,publicPages} from '../../scripts/seo-plugin.mjs';

test('sitemap lista só páginas públicas com URL absoluta e escapada',()=>{
 const xml=buildSitemap('https://a.com','2026-12-15');
 assert.equal((xml.match(/<url>/g)||[]).length,publicPages.length);
 assert.match(xml,/<loc>https:\/\/a\.com\/\?view=precos<\/loc>/);
 assert.doesNotMatch(xml,/view=(settings|dashboard|editor|projects)/);
});
test('robots só aponta sitemap quando há domínio',()=>{
 assert.match(buildRobots('https://a.com'),/Sitemap: https:\/\/a\.com\/sitemap\.xml/);
 assert.doesNotMatch(buildRobots(''),/Sitemap/);
 assert.match(buildRobots(''),/Disallow: \/api\//);
});
test('SITE_URL é normalizado e rejeita protocolos estranhos',()=>{
 assert.equal(normalizeOrigin('https://a.com/qualquer/'),'https://a.com');
 assert.equal(normalizeOrigin(undefined),'');
 assert.throws(()=>normalizeOrigin('javascript:alert(1)'));
});
