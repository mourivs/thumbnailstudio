// Copies the MediaPipe wasm runtime from node_modules to public/ so face detection runs fully local (no CDN).
import {cpSync,existsSync,mkdirSync} from 'node:fs';
const from='node_modules/@mediapipe/tasks-vision/wasm',to='public/vendor/mediapipe/wasm';
if(!existsSync(from)){console.warn('setup-face-detector: @mediapipe/tasks-vision ausente; detecção de rosto indisponível.');process.exit(0)}
mkdirSync(to,{recursive:true});
for(const f of ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm'])cpSync(from+'/'+f,to+'/'+f);
