import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base so the build runs from any static host or subfolder
// (Vercel, GitHub Pages, an artifact URL, or a PWA scope).
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), preview: resolve(__dirname, 'preview.html') },
    },
  },
});
