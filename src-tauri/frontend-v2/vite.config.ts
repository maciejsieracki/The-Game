import { defineConfig } from 'vite';

// `base: './'` keeps generated bundle URLs valid in the packaged Tauri webview.
export default defineConfig({
  base: './',
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
  },
});
