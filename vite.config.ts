import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// The page lives in web/. It imports data/seed.cypher and queries/*.cypher as raw text,
// so the dev server may read the repo root. BASE_PATH sets the GitHub Pages sub-path.
export default defineConfig({
  root: 'web',
  base: process.env.BASE_PATH ?? './',
  server: { fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
  optimizeDeps: { exclude: ['@relate/relate-wasm'] },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022' },
});
