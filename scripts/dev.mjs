import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const children=[spawn(process.execPath,['server/app.mjs'],{cwd:root,stdio:'inherit',windowsHide:true}),spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5174','--strictPort'],{cwd:root,stdio:'inherit',windowsHide:true})];
let stopping=false;
const stop=()=>{if(stopping)return;stopping=true;for(const p of children)p.kill();};
for(const p of children)p.on('exit',code=>{if(!stopping){process.exitCode=code||0;stop();}});
process.on('SIGINT',stop);process.on('SIGTERM',stop);process.on('exit',stop);
