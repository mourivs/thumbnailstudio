import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import seo from './scripts/seo-plugin.mjs';
export default defineConfig({
  plugins: [react(), tailwindcss(), seo()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 5174, strictPort: true,
    proxy: { '/api/generation': {target:'http://127.0.0.1:5175',timeout:30000,proxyTimeout:30000} },
    fs: {deny:['**/.env*','**/.git/**','**/.local/**','**/.tools/**','**/*.{crt,pem}']},
  },
  preview: {host:'127.0.0.1',port:4174,proxy:{'/api/generation':'http://127.0.0.1:5175'}},
});
