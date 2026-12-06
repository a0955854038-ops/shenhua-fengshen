import { defineConfig } from 'vite';
// 《神話封神》獨立專案：遊戲 index.html＋GM 編輯器 gm.html
export default defineConfig({ base: './', build: { outDir: 'dist', chunkSizeWarningLimit: 1500, rollupOptions: { input: { main: 'index.html', gm: 'gm.html' } } }, server: { host: true } });
