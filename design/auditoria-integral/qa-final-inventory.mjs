// Auditoria estática local. Não executa módulos da aplicação, não usa rede nem lê .env/.local.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import postcss from 'postcss';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const rel=p=>path.relative(root,p).replaceAll('\\','/');
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>readFile(path.resolve(root,p));
async function walk(dir){const out=[];for(const e of await readdir(path.resolve(root,dir),{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await walk(p));else out.push(p)}return out.sort()}
async function fileInfo(p){const b=await read(p);return {path:p,bytes:b.length,lines:b.toString().split('\n').length,sha256:sha(b)}}
const tests=[];
for(const p of await walk('tests')){
 if(p==='tests/unit/account-state.mjs')continue;
 const source=(await read(p)).toString();
 const cases=[...source.matchAll(/\btest(?:\.(?:skip|only|fixme))?\(\s*(['"`])([^\n]*?)\1\s*,/g)].map(m=>({line:source.slice(0,m.index).split('\n').length,title:m[2]}));
 tests.push({...await fileInfo(p),caseDeclarationSites:cases,routePatterns:[...source.matchAll(/(?:page|context)\.route\(([^,\n]+)/g)].map(m=>m[1]),historicStyles:[...new Set(source.match(/Descoberta surpreendente|Aventura imersiva/g)??[])]});
}
const css=[];
for(const n of (await readdir(path.join(root,'src'))).filter(n=>n.endsWith('.css')).sort()){
 const p='src/'+n,text=(await read(p)).toString(),ast=postcss.parse(text,{from:p});let rules=0;const media=[],imports=[];
 ast.walkRules(()=>rules++);ast.walkAtRules('media',n=>media.push(n.params));ast.walkAtRules('import',n=>imports.push(n.params));
 css.push({...await fileInfo(p),parse:'ok',rules,media,imports,remoteUrls:[...text.matchAll(/(?:url\(|@import\s+)["']?https?:[^\s)"';]+/g)].map(m=>m[0])});
}
const pkg=JSON.parse(await read('package.json')),lock=JSON.parse(await read('package-lock.json'));
const dependencies=[];
for(const [name,declared] of Object.entries({...pkg.dependencies,...pkg.devDependencies})){
 const dir='node_modules/'+name,installed=JSON.parse(await read(dir+'/package.json'));
 const names=(await readdir(path.join(root,dir))).filter(n=>/^(license|licence|notice|copying)([.\-_]|$)/i.test(n));
 const notices=[];for(const n of names)notices.push(await fileInfo(dir+'/'+n));
 dependencies.push({name,declared,installed:installed.version,license:installed.license??null,locked:lock.packages[dir]?.version??null,notices});
}
const licenses=[];
for(const p of [...await walk('public/licenses'),...await walk('third-party')]){
 const text=(await read(p)).toString(),font=p.match(/^public\/licenses\/fonts\/(.+)\.txt$/)?.[1];
 let packageMatch=null;
 if(font){const dir='node_modules/@fontsource/'+font;const names=(await readdir(path.join(root,dir))).filter(n=>/^(license|licence|ofl)([.\-_]|$)/i.test(n));
  for(const n of names){const b=await read(dir+'/'+n);if(b.toString().replaceAll('\r\n','\n').trim()===text.replaceAll('\r\n','\n').trim())packageMatch=dir+'/'+n}
 }
 licenses.push({...await fileInfo(p),font,kind:/SIL OPEN FONT LICENSE/.test(text)?'OFL-1.1':/Apache License/.test(text)?'Apache-2.0':/BSD 3-Clause/.test(text)?'MIT + BSD-3-Clause':'unclassified',copyrightLines:text.split('\n').filter(l=>/Copyright|Reserved Font Name/i.test(l)).map(l=>l.trim()),installedPackageTextMatch:packageMatch});
}
const vendor=[];
for(const p of await walk('public/vendor')){
 const b=await read(p),n=path.basename(p),installed='node_modules/@mediapipe/tasks-vision/wasm/'+n;
 let installedMatch=null;try{installedMatch=sha(await read(installed))===sha(b)}catch{}
 vendor.push({...await fileInfo(p),installedMatch});
}
const configs=[];
for(const p of ['AGENTS.md','README.md','design/projeto-consolidado-v1.md','design/editor-fluxo-v1.md','package.json','package-lock.json','vite.config.ts','playwright.config.ts','tsconfig.json','components.json','.gitignore','index.html','scripts/dev.mjs','scripts/setup-face-detector.mjs','scripts/setup-upscale.ps1','scripts/review-api.mjs'])configs.push(await fileInfo(p));
const licenseCounts={};for(const v of Object.values(lock.packages)){const l=v.license??'UNDECLARED';licenseCounts[l]=(licenseCounts[l]??0)+1}
const result={generatedAt:new Date().toISOString(),scope:'read-only local inventory, no browser, no credentials',excluded:['tests/unit/account-state.mjs'],tests,css,configs,licenses,dependencies,vendor,lockLicenseMetadataCounts:licenseCounts};
await writeFile(path.join(here,'qa-final-inventory.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({testsRead:tests.length,specFiles:tests.filter(t=>t.path.endsWith('.spec.ts')).length,css:css.length,fontLicenses:licenses.filter(l=>l.font).length,fontLicenseMatches:licenses.filter(l=>l.installedPackageTextMatch).length,licenseTypes:licenses.map(l=>[l.path,l.kind]),vendor:vendor.map(v=>[v.path,v.installedMatch]),dependencies:dependencies.map(d=>[d.name,d.installed,d.license,d.notices.map(n=>n.path)])},null,2));
