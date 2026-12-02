import {mergeConfig,normalizePath,type Plugin} from 'vite';
import {execFileSync} from 'node:child_process';
import {relative} from 'node:path';
import base from '../vite.config.ts';

// A comparação usa somente os oito módulos auditados do commit-base; não altera
// o working tree, fixtures, model, Home ou dados do navegador habitual.
const audited=new Set(['src/components/Editor.tsx','src/components/SceneCanvas.tsx','src/components/AreaMask.tsx','src/components/ExportDialog.tsx','src/lib/renderer.ts','src/lib/transform.ts','src/lib/storage.ts','src/lib/useProjectPersistence.ts']);
const baseline:Plugin={name:'editor-audit-baseline',enforce:'pre',load(id){
 const path=normalizePath(relative(process.cwd(),id.split('?')[0]));
 if(process.env.EDITOR_AUDIT_BASELINE==='1'&&audited.has(path))return execFileSync('git',['show',`HEAD:${path}`],{encoding:'utf8'});
}};
export default mergeConfig(base,{
 cacheDir:'node_modules/.vite-editor-audit',plugins:[baseline],
 server:{watch:{ignored:['**/test-results-editor-audit/**','**/test-results/**','**/playwright-report/**','**/design/auditoria-integral/**','**/tests/editor-regressions*']}},
});
